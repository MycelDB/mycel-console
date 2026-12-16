import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type {
  CreateManagedInferenceAuthorizationPolicyInput,
  CreateManagedInferenceCredentialGrantInput,
  ManagedInferenceAuthorizationActionInput,
  ManagedInferenceAuthorizationPolicyInfo,
  ManagedInferenceCredentialGrantInfo,
} from "../../../types/inferenceAuthorization";
import { InferenceAuthorizationLifecycleController } from "./InferenceAuthorizationLifecycleController";

const scope = { spaceId: "space-1", domainId: "domain-1" };
const workloadScope = {
  spaceId: "space-1",
  domainId: "domain-1",
  principalId: "11111111-1111-4111-8111-111111111111",
  definitionVersionId: "",
  procedureId: "",
  automationId: "",
  invocationId: "",
  runId: "",
};
const grant: ManagedInferenceCredentialGrantInfo = {
  inferenceCredentialGrantId: "grant-1",
  revision: "9007199254740993",
  ...scope,
  inferenceCredentialId: "22222222-2222-4222-8222-222222222222",
  workloadScope,
  operations: ["chat"],
  usageModes: ["interactive"],
  inferenceProfileVersionIds: ["33333333-3333-4333-8333-333333333333"],
  capabilityVersionIds: ["44444444-4444-4444-8444-444444444444"],
  actorPrincipalIds: ["11111111-1111-4111-8111-111111111111"],
  onBehalfOfPrincipalIds: [],
  priority: "-5",
  state: "active",
  createTime: "10",
  expireTime: "",
  revokeTime: "",
  revokeReason: "",
};
const policy: ManagedInferenceAuthorizationPolicyInfo = {
  inferenceAuthorizationPolicyId: "policy-1",
  revision: "9007199254740994",
  ...scope,
  workloadScope,
  operations: ["chat"],
  usageModes: ["interactive"],
  inferenceProfileVersionIds: ["33333333-3333-4333-8333-333333333333"],
  endpointVersionIds: ["55555555-5555-4555-8555-555555555555"],
  modelVersionIds: ["66666666-6666-4666-8666-666666666666"],
  capabilityVersionIds: ["44444444-4444-4444-8444-444444444444"],
  action: "restrict",
  noInference: false,
  allowedPrivacyClasses: ["local_only", "private"],
  requireLocalEndpoint: true,
  disallowThirdParty: true,
  maximumInputTokens: "4096",
  maximumOutputTokens: "1024",
  maximumRequestsPerRun: "4",
  dataClasses: ["customer_private"],
  priority: "10",
  state: "active",
  createTime: "10",
  expireTime: "",
  expireReason: "",
};

function renderController(
  overrides: Partial<
    Parameters<typeof InferenceAuthorizationLifecycleController>[0]
  > = {},
) {
  const services = {
    scope,
    canManage: true,
    listGrantsService: jest.fn(
      async () => [] as ManagedInferenceCredentialGrantInfo[],
    ),
    listPoliciesService: jest.fn(
      async () => [] as ManagedInferenceAuthorizationPolicyInfo[],
    ),
    createGrantService: jest.fn(async () => grant),
    createPolicyService: jest.fn(async () => policy),
    revokeGrantService: jest.fn(async () => ({
      ...grant,
      state: "revoked" as const,
    })),
    expirePolicyService: jest.fn(async () => ({
      ...policy,
      state: "expired" as const,
    })),
    ...overrides,
  };
  render(<InferenceAuthorizationLifecycleController {...services} />);
  return services;
}

test("rejects a domain authorization scope without a space", async () => {
  const listGrantsService = jest.fn(async () => [grant]);
  renderController({
    scope: { spaceId: "", domainId: "domain-1" },
    listGrantsService,
  });
  expect(
    screen.getByText(/domain scope requires a space scope/i),
  ).toBeInTheDocument();
  await waitFor(() => expect(listGrantsService).not.toHaveBeenCalled());
});

test("authorization capability gates grant, policy, revoke, and expire mutations", async () => {
  renderController({
    canManage: false,
    listGrantsService: async () => [grant],
    listPoliciesService: async () => [policy],
  });
  expect(await screen.findByText("grant-1")).toBeInTheDocument();
  expect(screen.getByText("policy-1")).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Create credential grant" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Create authorization policy" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Revoke" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Expire" }),
  ).not.toBeInTheDocument();
});

test("creates an exact credential grant without client authorization evidence or etags", async () => {
  const createGrantService = jest.fn(
    async (_input: CreateManagedInferenceCredentialGrantInput) => grant,
  );
  renderController({ createGrantService });

  fireEvent.click(
    await screen.findByRole("button", { name: "Create credential grant" }),
  );
  fireEvent.change(screen.getByLabelText("Grant credential ID"), {
    target: { value: "22222222-2222-4222-8222-222222222222" },
  });
  fireEvent.change(screen.getByLabelText("Grant profile version IDs"), {
    target: { value: "33333333-3333-4333-8333-333333333333" },
  });
  fireEvent.change(screen.getByLabelText("Grant capability version IDs"), {
    target: { value: "44444444-4444-4444-8444-444444444444" },
  });
  fireEvent.change(screen.getByLabelText("Grant actor principal IDs"), {
    target: { value: "11111111-1111-4111-8111-111111111111" },
  });
  fireEvent.change(screen.getByLabelText("Grant workload principal ID"), {
    target: { value: "11111111-1111-4111-8111-111111111111" },
  });
  fireEvent.change(screen.getByLabelText("Grant priority"), {
    target: { value: "-5" },
  });
  fireEvent.click(
    screen.getAllByRole("button", { name: "Create credential grant" })[0],
  );

  await waitFor(() => expect(createGrantService).toHaveBeenCalledTimes(1));
  const submitted = createGrantService.mock.calls[0][0];
  expect(submitted).toEqual(
    expect.objectContaining({
      ...scope,
      principalId: "11111111-1111-4111-8111-111111111111",
      inferenceCredentialId: "22222222-2222-4222-8222-222222222222",
      operations: ["chat"],
      usageModes: ["interactive"],
      priority: "-5",
    }),
  );
  expect(submitted.inferenceCredentialGrantId).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  );
  expect("etag" in submitted).toBe(false);
  expect("authorizationRevision" in submitted).toBe(false);
});

test("requires explicit review before creating a restrictive policy", async () => {
  const createPolicyService = jest.fn(
    async (_input: CreateManagedInferenceAuthorizationPolicyInput) => policy,
  );
  renderController({ createPolicyService });

  fireEvent.click(
    await screen.findByRole("button", { name: "Create authorization policy" }),
  );
  fireEvent.change(screen.getByLabelText("Policy action"), {
    target: { value: "deny" },
  });
  fireEvent.change(screen.getByLabelText("Policy endpoint version IDs"), {
    target: { value: "55555555-5555-4555-8555-555555555555" },
  });
  fireEvent.change(screen.getByLabelText("Maximum input tokens"), {
    target: { value: "4096" },
  });
  fireEvent.click(
    screen.getAllByRole("button", { name: "Create authorization policy" })[0],
  );
  expect(
    await screen.findByText(/confirm review of this restrictive/i),
  ).toBeInTheDocument();
  expect(createPolicyService).not.toHaveBeenCalled();

  fireEvent.click(
    screen.getByLabelText(/reviewed this restrictive or deny policy/i),
  );
  fireEvent.click(
    screen.getAllByRole("button", { name: "Create authorization policy" })[0],
  );

  await waitFor(() => expect(createPolicyService).toHaveBeenCalledTimes(1));
  const submitted = createPolicyService.mock.calls[0][0];
  expect(submitted.action).toBe("deny");
  expect(submitted.maximumInputTokens).toBe("4096");
  expect(submitted.endpointVersionIds).toEqual([
    "55555555-5555-4555-8555-555555555555",
  ]);
  expect("etag" in submitted).toBe(false);
  expect("authorizationRevision" in submitted).toBe(false);
});

test("revokes and expires only after reasoned confirmation without accepting etags", async () => {
  const revokeGrantService = jest.fn(
    async (_input: ManagedInferenceAuthorizationActionInput) => ({
      ...grant,
      state: "revoked" as const,
    }),
  );
  const expirePolicyService = jest.fn(
    async (_input: ManagedInferenceAuthorizationActionInput) => ({
      ...policy,
      state: "expired" as const,
    }),
  );
  renderController({
    listGrantsService: async () => [grant],
    listPoliciesService: async () => [policy],
    revokeGrantService,
    expirePolicyService,
  });

  fireEvent.click(await screen.findByRole("button", { name: "Revoke" }));
  fireEvent.change(screen.getByLabelText("Revocation reason"), {
    target: { value: "operator revocation" },
  });
  fireEvent.click(screen.getByLabelText(/reviewed the exact workload scope/i));
  fireEvent.click(screen.getByRole("button", { name: "Confirm revocation" }));
  await waitFor(() => expect(revokeGrantService).toHaveBeenCalledTimes(1));
  expect(revokeGrantService.mock.calls[0][0]).toEqual(
    expect.objectContaining({
      resourceId: "grant-1",
      reason: "operator revocation",
    }),
  );
  expect("etag" in revokeGrantService.mock.calls[0][0]).toBe(false);

  fireEvent.click(await screen.findByRole("button", { name: "Expire" }));
  fireEvent.change(screen.getByLabelText("Expiration reason"), {
    target: { value: "policy superseded" },
  });
  fireEvent.click(screen.getByLabelText(/reviewed the exact workload scope/i));
  fireEvent.click(screen.getByRole("button", { name: "Confirm expiration" }));
  await waitFor(() => expect(expirePolicyService).toHaveBeenCalledTimes(1));
  expect(expirePolicyService.mock.calls[0][0]).toEqual(
    expect.objectContaining({
      resourceId: "policy-1",
      reason: "policy superseded",
    }),
  );
  expect("etag" in expirePolicyService.mock.calls[0][0]).toBe(false);
});
