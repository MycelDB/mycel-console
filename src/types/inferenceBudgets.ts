import type {
  ManagedInferenceOperation,
  ManagedInferenceWorkloadMode,
} from "./inferenceProfiles";

export type InferenceBudgetLimitsInput = Readonly<{
  maximumRequests?: string;
  maximumAttempts?: string;
  maximumRetryAttempts?: string;
  maximumConcurrentProviderCalls?: string;
  batchingMode: "single" | "batch";
  maximumBatchItems?: string;
  maximumInputTokensPerRequest?: string;
  maximumOutputTokensPerRequest?: string;
  maximumInputTokens?: string;
  maximumOutputTokens?: string;
  maximumProviderMillisPerRequest?: string;
  maximumProviderMillis?: string;
  currency?: string;
  priceDefinitionVersionId?: string;
  maximumEstimatedCostMicros?: string;
}>;

export type InferenceBudgetLimitsInfo = Readonly<{
  maximumRequests: string;
  maximumAttempts: string;
  maximumRetryAttempts: string;
  maximumConcurrentProviderCalls: string;
  batchingMode: string;
  maximumBatchItems: string;
  maximumInputTokensPerRequest: string;
  maximumOutputTokensPerRequest: string;
  maximumInputTokens: string;
  maximumOutputTokens: string;
  maximumProviderMillisPerRequest: string;
  maximumProviderMillis: string;
  currency: string;
  priceDefinitionVersionId: string;
  maximumEstimatedCostMicros: string;
}>;

export type ManagedInferenceBudgetInfo = Readonly<{
  inferenceBudgetPolicyId: string;
  spaceId: string;
  domainId: string;
  key: string;
  displayName: string;
  description: string;
  activeVersionId: string;
  labels: Record<string, string>;
  createTime: string;
  updateTime: string;
}>;

export type InferenceBudgetDependencyInfo = Readonly<{
  resourceType: string;
  resourceId: string;
  versionId: string;
  spaceId: string;
  domainId: string;
  dependencyKind: string;
}>;

export type InferenceBudgetDiagnosticInfo = Readonly<{
  code: string;
  severity: string;
  path: string;
  message: string;
  metadata: Record<string, string>;
}>;

export type ManagedInferenceBudgetVersionInfo = Readonly<{
  inferenceBudgetPolicyVersionId: string;
  inferenceBudgetPolicyId: string;
  version: string;
  spaceId: string;
  domainId: string;
  operations: string[];
  usageModes: string[];
  limits: InferenceBudgetLimitsInfo;
  resolvedDependencies: InferenceBudgetDependencyInfo[];
  lifecycle: string;
  readiness: string;
  diagnostics: InferenceBudgetDiagnosticInfo[];
  createRevision: string;
  createTime: string;
  updateTime: string;
}>;

export type InferenceBudgetWorkloadScopeInfo = Readonly<{
  spaceId: string;
  domainId: string;
  principalId: string;
  definitionVersionId: string;
  procedureId: string;
  automationId: string;
  invocationId: string;
  runId: string;
}>;

export type InferenceBudgetUsageInfo = Readonly<{
  requests: string;
  attempts: string;
  retryAttempts: string;
  batchItems: string;
  activeProviderCalls: string;
  inputTokens: string;
  outputTokens: string;
  providerMillis: string;
  estimatedCostMicros: string;
  ambiguousAttempts: string;
  accountingOverflow: boolean;
}>;

export type ManagedInferenceBudgetUsageInfo = Readonly<{
  inferenceBudgetPolicyVersionId: string;
  workloadScope: InferenceBudgetWorkloadScopeInfo;
  effectiveLimits: InferenceBudgetLimitsInfo;
  usage: InferenceBudgetUsageInfo;
  windowStartTime: string;
  windowEndTime: string;
  observedRevision: string;
}>;

export type ActivateManagedInferenceBudgetVersionResponse = Readonly<{
  budget: ManagedInferenceBudgetInfo;
  budgetVersion: ManagedInferenceBudgetVersionInfo;
}>;

export type ListManagedInferenceBudgetsInput = Readonly<{
  spaceId?: string;
  domainId?: string;
}>;

export type CreateManagedInferenceBudgetInput = Readonly<{
  spaceId?: string;
  domainId?: string;
  inferenceBudgetPolicyId: string;
  key: string;
  displayName: string;
  description?: string;
  labels?: Record<string, string>;
  idempotencyKey: string;
}>;

export type ManagedInferenceBudgetVersionsInput = Readonly<{
  spaceId?: string;
  domainId?: string;
  inferenceBudgetPolicyId: string;
}>;

export type CreateManagedInferenceBudgetVersionInput = Readonly<{
  spaceId?: string;
  domainId?: string;
  inferenceBudgetPolicyId: string;
  inferenceBudgetPolicyVersionId: string;
  operations: ManagedInferenceOperation[];
  usageModes: ManagedInferenceWorkloadMode[];
  limits: InferenceBudgetLimitsInput;
  idempotencyKey: string;
}>;

export type ActivateManagedInferenceBudgetVersionInput = Readonly<{
  spaceId?: string;
  domainId?: string;
  inferenceBudgetPolicyVersionId: string;
  idempotencyKey: string;
}>;

export type GetManagedInferenceBudgetUsageInput = Readonly<{
  spaceId?: string;
  domainId?: string;
  inferenceBudgetPolicyVersionId: string;
  workloadSpaceId?: string;
  workloadDomainId?: string;
  principalId?: string;
  definitionVersionId?: string;
  procedureId?: string;
  automationId?: string;
  invocationId?: string;
  runId?: string;
}>;
