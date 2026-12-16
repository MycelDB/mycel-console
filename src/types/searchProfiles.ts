export type SearchProfileScopeInput = { spaceId: string; domainId: string };
export type SearchProfileInfo = {
  searchProfileId: string;
  key: string;
  displayName: string;
  description: string;
  activeVersionId: string;
  labels: Record<string, string>;
  createTime: string;
  updateTime: string;
};
export type ProfileDependencyInfo = {
  kind: string;
  resourceId: string;
  versionId: string;
  fingerprintHex: string;
};
export type ProfileFusionInput = { pathId: string; weight: number };
export type SearchProfileVersionInfo = {
  searchProfileVersionId: string;
  searchProfileId: string;
  version: string;
  parameterNames: string[];
  pathIds: string[];
  graphTraversalIds: string[];
  projectionTarget: string;
  fusionInputs: ProfileFusionInput[];
  resultLimit: number;
  lifecycle: string;
  readiness: string;
  structuralFingerprintHex: string;
  dependencies: ProfileDependencyInfo[];
  diagnostics: string[];
  createTime: string;
  updateTime: string;
};
export type SearchProfileValidationInfo = {
  validationPlanId: string;
  searchProfileVersionId: string;
  baseRevision?: string;
  valid: boolean;
  validationDigestHex: string;
  diagnostics: string[];
  dependencies: ProfileDependencyInfo[];
  expireTime: string;
};
export type CreateSearchProfileInput = SearchProfileScopeInput & {
  searchProfileId?: string;
  key: string;
  displayName: string;
  description?: string;
  labels: Record<string, string>;
  idempotencyKey: string;
};
export type CreateSearchProfileVersionInput = SearchProfileScopeInput & {
  searchProfileId: string;
  searchProfileVersionId?: string;
  parameters: Array<Record<string, unknown>>;
  retrievalPaths: Array<Record<string, unknown>>;
  graphTraversals: Array<Record<string, unknown>>;
  projectionTarget: "matchedEntity" | "traversalTarget";
  projectionTraversalId?: string;
  reciprocalRankConstant?: number;
  fusionInputs: ProfileFusionInput[];
  resultLimit: number;
  freshness: "currentOnly" | "allowStale";
  coverage: "indexOnly" | "snapshotComplete" | "waitForIndex";
  accuracy: "exact" | "auto";
  partialResults: "disallow" | "allow";
  executionLimits?: Record<string, unknown>;
  inferenceBudgetPolicyVersionId?: string;
  idempotencyKey: string;
};
export type SearchProfileVersionActionInput = SearchProfileScopeInput & {
  searchProfileVersionId: string;
  action: "activate" | "reactivate" | "deprecate" | "retire";
  reason?: string;
  validationPlanId?: string;
  validationDigestHex?: string;
  idempotencyKey: string;
};
export type DeleteSearchProfileInput = SearchProfileScopeInput & {
  searchProfileId: string;
  idempotencyKey: string;
};
