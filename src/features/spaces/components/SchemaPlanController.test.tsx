import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { DomainInfo } from "../../../types/domains";
import type {
  ApplyDomainSchemaPlanInput,
  PlanDomainSchemaResponse,
  SchemaPlanToken,
} from "../../../types/schemas";
import { SchemaPlanController } from "./SchemaPlanController";

const domain: DomainInfo = {
  spaceId: "space-1",
  domainId: "domain-1",
  key: "content",
  name: "Content",
  description: "",
  state: "DOMAIN_STATE_ACTIVE",
  isDefault: true,
  system: false,
};

const destructivePlan: PlanDomainSchemaResponse = {
  planToken: "server-retained-plan" as SchemaPlanToken,
  schemaPlanId: "plan-1",
  domainId: domain.domainId,
  baseRevision: "42",
  applicable: true,
  createTime: "100",
  expireTime: "200",
  actions: [
    {
      kind: "delete_field",
      path: "node.Article.legacy",
      resourceType: "",
      resourceId: "",
      versionId: "",
      previousName: "legacy",
      nextName: "",
      dynamicPath: "",
      destructive: true,
      diagnostics: [],
    },
  ],
  dependencyDiagnostics: [],
  ambiguityDiagnostics: [],
  destructiveChangeDiagnostics: [],
};

test("requires explicit destructive review and applies only the opaque plan token", async () => {
  const applySchemaPlanService = jest.fn(
    async (_input: ApplyDomainSchemaPlanInput) => ({
      schemaPlanId: "plan-1",
      schemaRevision: "43",
      createdResources: [],
    }),
  );
  render(
    <SchemaPlanController
      domains={[domain]}
      schemas={{
        [domain.domainId]: {
          domainId: domain.domainId,
          gwl: "node Article {}",
        },
      }}
      canPlan
      canApply
      planSchemaService={async () => destructivePlan}
      applySchemaPlanService={applySchemaPlanService}
    />,
  );

  fireEvent.click(screen.getByRole("button", { name: "Create plan" }));
  const applyButton = await screen.findByRole("button", {
    name: "Apply reviewed plan",
  });
  expect(applyButton).toBeDisabled();

  fireEvent.click(screen.getByLabelText(/reviewed the 1 destructive action/i));
  expect(applyButton).not.toBeDisabled();
  fireEvent.click(applyButton);

  await waitFor(() => expect(applySchemaPlanService).toHaveBeenCalledTimes(1));
  const submitted = applySchemaPlanService.mock.calls[0][0];
  expect(submitted.planToken).toBe("server-retained-plan");
  expect(submitted.idempotencyKey).not.toBe("");
  expect(Object.keys(submitted).sort()).toEqual([
    "idempotencyKey",
    "planToken",
  ]);
});

test("invalidates a reviewed plan whenever the draft changes", async () => {
  render(
    <SchemaPlanController
      domains={[domain]}
      schemas={{
        [domain.domainId]: {
          domainId: domain.domainId,
          gwl: "node Article {}",
        },
      }}
      canPlan
      canApply
      planSchemaService={async () => ({ ...destructivePlan, actions: [] })}
    />,
  );

  fireEvent.click(screen.getByRole("button", { name: "Create plan" }));
  expect(
    await screen.findByRole("button", { name: "Apply reviewed plan" }),
  ).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText("GWL schema draft"), {
    target: { value: "node Article { title: string }" },
  });
  expect(
    screen.queryByRole("button", { name: "Apply reviewed plan" }),
  ).not.toBeInTheDocument();
});

test("capability gates schema planning", () => {
  render(
    <SchemaPlanController
      domains={[domain]}
      schemas={{}}
      canPlan={false}
      canApply={false}
    />,
  );
  expect(screen.getByText(/lacks schema.read/i)).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Create plan" }),
  ).not.toBeInTheDocument();
});
