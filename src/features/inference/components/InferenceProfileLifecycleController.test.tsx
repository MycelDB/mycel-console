import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type {
  CreateManagedInferenceProfileVersionInput,
  ManagedInferenceProfileInfo,
  ManagedInferenceProfileVersionActionInput,
  ManagedInferenceProfileVersionInfo,
} from "../../../types/inferenceProfiles";
import { InferenceProfileLifecycleController } from "./InferenceProfileLifecycleController";

const scope = { spaceId: "space-1", domainId: "domain-1" };
const profile: ManagedInferenceProfileInfo = {
  inferenceProfileId: "profile-1",
  ...scope,
  key: "summarize",
  displayName: "Summarize",
  description: "",
  activeVersionId: "",
  labels: {},
  createTime: "1",
  updateTime: "1",
  deleteTime: "",
};
const version: ManagedInferenceProfileVersionInfo = {
  inferenceProfileVersionId: "profile-version-1",
  inferenceProfileId: profile.inferenceProfileId,
  version: "9007199254740993",
  ...scope,
  operation: "chat",
  usageModes: ["interactive", "automation"],
  embeddingTypeId: "",
  embeddingTypeUsageClaimId: "",
  modelVersionId: "model-version-1",
  preprocessing: {
    contractId: "preprocessing-1",
    contractVersion: 2,
    orderedSteps: ["normalize"],
    parameters: {},
  },
  output: { embeddingTypeId: "", outputSchemaId: "text-v1" },
  privacy: {
    allowedPrivacyClasses: ["private"],
    requireLocalEndpoint: false,
    disallowThirdParty: true,
  },
  routePolicy: {
    orderedTargets: [
      {
        endpointVersionId: "endpoint-version-1",
        modelVersionId: "model-version-1",
        capabilityVersionId: "capability-version-1",
        credentialId: "credential-1",
        priority: 1,
        failoverEligible: false,
      },
    ],
    retryAmbiguousOutcomes: false,
    maximumAttempts: 1,
  },
  budgetPolicyVersionId: "budget-version-1",
  parameterDefinitions: [
    {
      name: "temperature",
      displayName: "Temperature",
      description: "",
      valueType: "number",
      required: false,
      sensitive: false,
      defaultValue: null,
      allowedValues: [],
      minimumNumber: 0,
      maximumNumber: 2,
      maximumLength: 0,
    },
  ],
  defaultParameters: { temperature: 0.2 },
  resolvedDependencies: [
    {
      resourceType: "inference_model_version",
      resourceId: "model-1",
      versionId: "model-version-1",
      ...scope,
      dependencyKind: "model_version",
    },
  ],
  lifecycle: "deprecated",
  readiness: "ready",
  diagnostics: [],
  createRevision: "9007199254740995",
  createTime: "1",
  updateTime: "1",
};

test("rejects a domain scope without a space before listing profiles", async () => {
  const listProfilesService = jest.fn(async () => [profile]);
  render(
    <InferenceProfileLifecycleController
      scope={{ spaceId: "", domainId: "domain-1" }}
      canManage
      listProfilesService={listProfilesService}
    />,
  );
  expect(screen.getByText(/domain scope requires a space scope/i)).toBeInTheDocument();
  await waitFor(() => expect(listProfilesService).not.toHaveBeenCalled());
});

test("profile capability gates all managed mutations", async () => {
  render(
    <InferenceProfileLifecycleController
      scope={scope}
      canManage={false}
      listProfilesService={async () => [profile]}
    />,
  );
  expect(await screen.findByText("Summarize")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Create managed profile" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "New version" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
});

test("creates an exact route request without client model contracts, etags, or fingerprints", async () => {
  const createVersionService = jest.fn(
    async (_input: CreateManagedInferenceProfileVersionInput) => ({
      ...version,
      lifecycle: "active",
    }),
  );
  render(
    <InferenceProfileLifecycleController
      scope={scope}
      canManage
      listProfilesService={async () => [profile]}
      listVersionsService={async () => []}
      createVersionService={createVersionService}
    />,
  );

  expect(await screen.findByText("Summarize")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "New version" }));
  fireEvent.change(screen.getByLabelText("Pinned model version ID"), {
    target: { value: "model-version-1" },
  });
  fireEvent.change(screen.getByLabelText("Profile budget policy version ID"), {
    target: { value: "budget-version-1" },
  });
  fireEvent.change(screen.getByLabelText("Ordered route targets JSON"), {
    target: {
      value: JSON.stringify([
        {
          endpointVersionId: "endpoint-version-1",
          modelVersionId: "model-version-1",
          capabilityVersionId: "capability-version-1",
          credentialId: "credential-1",
          priority: 1,
          failoverEligible: false,
        },
      ]),
    },
  });
  fireEvent.change(screen.getByLabelText("Default profile parameters JSON"), {
    target: { value: JSON.stringify({ temperature: 0.2 }) },
  });
  fireEvent.click(screen.getByRole("button", { name: "Create profile version" }));

  await waitFor(() => expect(createVersionService).toHaveBeenCalledTimes(1));
  const submitted = createVersionService.mock.calls[0][0];
  expect(submitted.operation).toBe("chat");
  expect(submitted.routeTargets[0].capabilityVersionId).toBe(
    "capability-version-1",
  );
  expect(submitted.budgetPolicyVersionId).toBe("budget-version-1");
  expect(submitted.inferenceProfileVersionId).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  );
  expect("preprocessingContract" in submitted).toBe(false);
  expect("outputContract" in submitted).toBe(false);
  expect("etag" in submitted).toBe(false);
  expect("structuralFingerprint" in submitted).toBe(false);
});

test("renders exact revisions and dependencies and confirms profile retirement", async () => {
  const manageVersionService = jest.fn(
    async (_input: ManagedInferenceProfileVersionActionInput) => ({
      profile: null,
      profileVersion: null,
      operation: {
        operationId: "operation-1",
        operationType: "inference_profile_version.retire",
        state: "succeeded",
        logicalIntentRevision: "9007199254740997",
      },
    }),
  );
  render(
    <InferenceProfileLifecycleController
      scope={scope}
      canManage
      listProfilesService={async () => [profile]}
      listVersionsService={async () => [version]}
      manageVersionService={manageVersionService}
    />,
  );

  fireEvent.click(await screen.findByRole("button", { name: "Versions" }));
  expect(await screen.findByText(/revision 9007199254740995/i)).toBeInTheDocument();
  expect(screen.getByText(/model version · inference_model_version:model-1:model-version-1/i)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Retire" }));
  const confirm = screen.getByRole("button", { name: "Confirm retire" });
  fireEvent.click(confirm);
  expect(await screen.findByText(/confirm profile retirement before continuing/i)).toBeInTheDocument();
  expect(manageVersionService).not.toHaveBeenCalled();

  fireEvent.click(
    screen.getByLabelText(/embedding-type claim retirement fences/i),
  );
  fireEvent.click(confirm);
  await waitFor(() => expect(manageVersionService).toHaveBeenCalledTimes(1));
  expect(manageVersionService.mock.calls[0][0].inferenceProfileVersionId).toBe(
    "profile-version-1",
  );
  expect("etag" in manageVersionService.mock.calls[0][0]).toBe(false);
});
