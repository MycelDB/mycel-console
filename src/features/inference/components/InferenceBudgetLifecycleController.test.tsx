import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type {
  ActivateManagedInferenceBudgetVersionInput,
  CreateManagedInferenceBudgetVersionInput,
  GetManagedInferenceBudgetUsageInput,
  ManagedInferenceBudgetInfo,
  ManagedInferenceBudgetUsageInfo,
  ManagedInferenceBudgetVersionInfo,
} from "../../../types/inferenceBudgets";
import { InferenceBudgetLifecycleController } from "./InferenceBudgetLifecycleController";

const scope = { spaceId: "space-1", domainId: "domain-1" };
const budget: ManagedInferenceBudgetInfo = {
  inferenceBudgetPolicyId: "budget-1",
  ...scope,
  key: "interactive-chat",
  displayName: "Interactive chat",
  description: "",
  activeVersionId: "",
  labels: {},
  createTime: "1",
  updateTime: "1",
};
const version: ManagedInferenceBudgetVersionInfo = {
  inferenceBudgetPolicyVersionId: "budget-version-1",
  inferenceBudgetPolicyId: budget.inferenceBudgetPolicyId,
  version: "9007199254740993",
  ...scope,
  operations: ["chat"],
  usageModes: ["interactive"],
  limits: {
    maximumRequests: "9007199254740993",
    maximumAttempts: "9007199254740994",
    maximumRetryAttempts: "1",
    maximumConcurrentProviderCalls: "4",
    batchingMode: "single",
    maximumBatchItems: "0",
    maximumInputTokensPerRequest: "4096",
    maximumOutputTokensPerRequest: "1024",
    maximumInputTokens: "9007199254740995",
    maximumOutputTokens: "9007199254740996",
    maximumProviderMillisPerRequest: "30000",
    maximumProviderMillis: "9007199254740997",
    currency: "USD",
    priceDefinitionVersionId: "price-version-1",
    maximumEstimatedCostMicros: "9007199254740998",
  },
  resolvedDependencies: [
    {
      resourceType: "inference_price_definition_version",
      resourceId: "price-1",
      versionId: "price-version-1",
      ...scope,
      dependencyKind: "price_definition_version",
    },
  ],
  lifecycle: "active",
  readiness: "ready",
  diagnostics: [],
  createRevision: "9007199254740999",
  createTime: "1",
  updateTime: "1",
};
const usage: ManagedInferenceBudgetUsageInfo = {
  inferenceBudgetPolicyVersionId: version.inferenceBudgetPolicyVersionId,
  workloadScope: {
    ...scope,
    principalId: "",
    definitionVersionId: "",
    procedureId: "",
    automationId: "",
    invocationId: "",
    runId: "",
  },
  effectiveLimits: version.limits,
  usage: {
    requests: "9007199254741000",
    attempts: "9007199254741001",
    retryAttempts: "2",
    batchItems: "0",
    activeProviderCalls: "3",
    inputTokens: "9007199254741002",
    outputTokens: "9007199254741003",
    providerMillis: "9007199254741004",
    estimatedCostMicros: "9007199254741005",
    ambiguousAttempts: "1",
    accountingOverflow: false,
  },
  windowStartTime: "10",
  windowEndTime: "20",
  observedRevision: "9007199254741006",
};

test("rejects a budget domain scope without a space", async () => {
  const listBudgetsService = jest.fn(async () => [budget]);
  render(
    <InferenceBudgetLifecycleController
      scope={{ spaceId: "", domainId: "domain-1" }}
      canManage
      listBudgetsService={listBudgetsService}
    />,
  );
  expect(screen.getByText(/domain scope requires a space scope/i)).toBeInTheDocument();
  await waitFor(() => expect(listBudgetsService).not.toHaveBeenCalled());
});

test("budget capability gates parent and version mutations", async () => {
  render(
    <InferenceBudgetLifecycleController
      scope={scope}
      canManage={false}
      listBudgetsService={async () => [budget]}
    />,
  );
  expect(await screen.findByText("Interactive chat")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Create managed budget" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "New version" })).not.toBeInTheDocument();
});

test("creates exact decimal-string limits without client etags", async () => {
  const createVersionService = jest.fn(
    async (_input: CreateManagedInferenceBudgetVersionInput) => version,
  );
  render(
    <InferenceBudgetLifecycleController
      scope={scope}
      canManage
      listBudgetsService={async () => [budget]}
      listVersionsService={async () => []}
      createVersionService={createVersionService}
    />,
  );

  fireEvent.click(await screen.findByRole("button", { name: "New version" }));
  fireEvent.change(screen.getByLabelText("Maximum requests"), {
    target: { value: "9007199254740993" },
  });
  fireEvent.change(screen.getByLabelText("Maximum attempts"), {
    target: { value: "9007199254740994" },
  });
  fireEvent.change(screen.getByLabelText("Maximum estimated cost micros"), {
    target: { value: "9007199254740998" },
  });
  fireEvent.change(screen.getByLabelText("Budget currency"), {
    target: { value: "usd" },
  });
  fireEvent.change(screen.getByLabelText("Price definition version ID"), {
    target: { value: "price-version-1" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Create budget version" }));

  await waitFor(() => expect(createVersionService).toHaveBeenCalledTimes(1));
  const submitted = createVersionService.mock.calls[0][0];
  expect(submitted.limits.maximumRequests).toBe("9007199254740993");
  expect(submitted.limits.maximumEstimatedCostMicros).toBe(
    "9007199254740998",
  );
  expect(submitted.limits.currency).toBe("USD");
  expect(submitted.inferenceBudgetPolicyVersionId).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  );
  expect("etag" in submitted).toBe(false);
});

test("activates a server-fetched version without accepting an etag", async () => {
  const activateVersionService = jest.fn(
    async (_input: ActivateManagedInferenceBudgetVersionInput) => ({
      budget: { ...budget, activeVersionId: version.inferenceBudgetPolicyVersionId },
      budgetVersion: version,
    }),
  );
  render(
    <InferenceBudgetLifecycleController
      scope={scope}
      canManage
      listBudgetsService={async () => [budget]}
      listVersionsService={async () => [version]}
      activateVersionService={activateVersionService}
    />,
  );

  fireEvent.click(await screen.findByRole("button", { name: "Versions" }));
  expect(await screen.findByText(/revision 9007199254740999/i)).toBeInTheDocument();
  expect(screen.getByText(/price definition version/i)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Activate" }));
  await waitFor(() => expect(activateVersionService).toHaveBeenCalledTimes(1));
  expect(
    activateVersionService.mock.calls[0][0].inferenceBudgetPolicyVersionId,
  ).toBe("budget-version-1");
  expect("etag" in activateVersionService.mock.calls[0][0]).toBe(false);
});

test("queries scoped authoritative usage and renders exact counters", async () => {
  const getUsageService = jest.fn(
    async (_input: GetManagedInferenceBudgetUsageInput) => usage,
  );
  render(
    <InferenceBudgetLifecycleController
      scope={scope}
      canManage={false}
      listBudgetsService={async () => [budget]}
      listVersionsService={async () => [version]}
      getUsageService={getUsageService}
    />,
  );

  fireEvent.click(await screen.findByRole("button", { name: "Versions" }));
  fireEvent.click(await screen.findByRole("button", { name: "Inspect usage" }));
  fireEvent.click(screen.getByRole("button", { name: "Load authoritative usage" }));

  await waitFor(() => expect(getUsageService).toHaveBeenCalledTimes(1));
  expect(getUsageService.mock.calls[0][0]).toEqual(
    expect.objectContaining({
      inferenceBudgetPolicyVersionId: "budget-version-1",
      workloadSpaceId: "space-1",
      workloadDomainId: "domain-1",
    }),
  );
  expect(await screen.findByText("9007199254741000")).toBeInTheDocument();
  expect(screen.getAllByText(/revision 9007199254741006/i)).toHaveLength(2);
});
