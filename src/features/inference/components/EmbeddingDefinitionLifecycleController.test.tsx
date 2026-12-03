import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type {
  CreateManagedEmbeddingDefinitionVersionInput,
  ManagedEmbeddingDefinitionInfo,
  ManagedEmbeddingDefinitionVersionActionInput,
  ManagedEmbeddingDefinitionVersionInfo,
} from "../../../types/embeddingDefinitions";
import { EmbeddingDefinitionLifecycleController } from "./EmbeddingDefinitionLifecycleController";

const scope = { spaceId: "space-1", domainId: "domain-1" };
const definition: ManagedEmbeddingDefinitionInfo = {
  embeddingDefinitionId: "definition-1",
  ...scope,
  key: "article-text",
  displayName: "Article text",
  description: "",
  activeVersionId: "",
  labels: {},
  createTime: "1",
  updateTime: "1",
  deleteTime: "",
};
const version: ManagedEmbeddingDefinitionVersionInfo = {
  embeddingDefinitionVersionId: "definition-version-1",
  embeddingDefinitionId: definition.embeddingDefinitionId,
  version: "9007199254740993",
  ...scope,
  embeddingTypeId: "type-1",
  embeddingTypeUsageClaimId: "claim-1",
  generationMode: "external",
  fieldBindings: [
    {
      bindingId: "binding-1",
      outputName: "text",
      order: 0,
      valueKind: "dynamic_path",
      entityTypeId: "",
      fieldId: "",
      dynamicPath: "properties.text",
      subpath: "",
      cardinality: "single",
      required: true,
    },
  ],
  managedGenerationProfileVersionId: "",
  queryInferenceProfileVersionId: "",
  budgetPolicyVersionId: "",
  resolvedParameters: {},
  lifecycle: "deprecated",
  readiness: "ready",
  diagnostics: [],
  createRevision: "9007199254740995",
  createTime: "1",
  updateTime: "1",
};

test("waits for complete scope before listing embedding definitions", async () => {
  const listDefinitionsService = jest.fn(async () => [definition]);
  render(
    <EmbeddingDefinitionLifecycleController
      scope={{ spaceId: "", domainId: "" }}
      canManage
      listDefinitionsService={listDefinitionsService}
    />,
  );
  expect(screen.getByText(/enter both space and domain scope/i)).toBeInTheDocument();
  await waitFor(() => expect(listDefinitionsService).not.toHaveBeenCalled());
});

test("capability gates definition and version mutations", async () => {
  render(
    <EmbeddingDefinitionLifecycleController
      scope={scope}
      canManage={false}
      listDefinitionsService={async () => [definition]}
    />,
  );
  expect(await screen.findByText("Article text")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Create embedding definition" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "New version" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
});

test("creates typed dynamic-path bindings without a client etag or fingerprint", async () => {
  const createVersionService = jest.fn(
    async (_input: CreateManagedEmbeddingDefinitionVersionInput) => ({
      ...version,
      lifecycle: "active",
    }),
  );
  render(
    <EmbeddingDefinitionLifecycleController
      scope={scope}
      canManage
      listDefinitionsService={async () => [definition]}
      createVersionService={createVersionService}
    />,
  );

  expect(await screen.findByText("Article text")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "New version" }));
  fireEvent.change(screen.getByLabelText("Embedding type ID"), {
    target: { value: "type-1" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Create definition version" }));

  await waitFor(() => expect(createVersionService).toHaveBeenCalledTimes(1));
  const submitted = createVersionService.mock.calls[0][0];
  expect(submitted.generationMode).toBe("external");
  expect(submitted.fieldBindings[0].source.dynamicPath).toBe("properties.text");
  expect(submitted.embeddingDefinitionVersionId).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  );
  expect("etag" in submitted).toBe(false);
  expect("embeddingTypeFingerprint" in submitted).toBe(false);
});

test("renders exact claim and revision identities and confirms retirement", async () => {
  const manageVersionService = jest.fn(
    async (_input: ManagedEmbeddingDefinitionVersionActionInput) => ({
      definition: null,
      definitionVersion: null,
      operation: {
        operationId: "operation-1",
        operationType: "embedding_definition_version.retire",
        state: "succeeded",
        logicalIntentRevision: "9007199254740997",
      },
    }),
  );
  render(
    <EmbeddingDefinitionLifecycleController
      scope={scope}
      canManage
      listDefinitionsService={async () => [definition]}
      listVersionsService={async () => [version]}
      manageVersionService={manageVersionService}
    />,
  );

  fireEvent.click(await screen.findByRole("button", { name: "Versions" }));
  expect(await screen.findByText(/revision 9007199254740995/i)).toBeInTheDocument();
  expect(screen.getByText(/claim claim-1/i)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Retire" }));
  const confirm = screen.getByRole("button", { name: "Confirm retire" });
  fireEvent.click(confirm);
  expect(await screen.findByText(/confirm retirement before continuing/i)).toBeInTheDocument();
  expect(manageVersionService).not.toHaveBeenCalled();

  fireEvent.click(screen.getByLabelText(/embedding-type usage claim retirement fence/i));
  fireEvent.click(confirm);
  await waitFor(() => expect(manageVersionService).toHaveBeenCalledTimes(1));
  expect(manageVersionService.mock.calls[0][0].embeddingDefinitionVersionId).toBe(
    "definition-version-1",
  );
  expect("etag" in manageVersionService.mock.calls[0][0]).toBe(false);
});
