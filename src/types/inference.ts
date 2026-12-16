export type JsonObject = Record<string, unknown>;

export type InferencePackageInfo = {
  inferencePackageId: string;
  name: string;
  version: string;
  source: string;
  checksum: string;
  definitionCounts: Record<string, number>;
  installedAt: string;
  installedBy: string;
};

export type ListInferencePackagesInput = {
  pageSize?: number;
  pageToken?: string;
};

export type ListInferencePackagesResponse = {
  packages: InferencePackageInfo[];
  nextPageToken: string;
};

export type ModelEndpointInfo = {
  modelEndpointId: string;
  key: string;
  name: string;
  connectorType: string;
  endpointUrl: string;
  networkClass: string;
  privacyClass: string;
  authModes: string[];
  operations: string[];
  enabled: boolean;
  metadata?: JsonObject | null;
};

export type InferenceModelInfo = {
  modelId: string;
  key: string;
  kind: string;
  modelName: string;
  connectorTypes: string[];
  dimensions: number;
  inputModalities: string[];
  outputModalities: string[];
  vectorSpaceKey: string;
  contextTokens?: number;
  maxOutputTokens?: number;
  enabled?: boolean;
  metadata?: JsonObject | null;
};

export type VectorStoreInfo = {
  vectorStoreId: string;
  key: string;
  name: string;
  type: string;
  privacyClass: string;
  enabled: boolean;
  config?: JsonObject | null;
};

export type ModelEndpointCapabilityInfo = {
  modelEndpointCapabilityId: string;
  modelEndpointId: string;
  modelEndpointKey?: string;
  modelId: string;
  modelKey?: string;
  operation: string;
  enabled: boolean;
  metadata?: JsonObject | null;
};

export type ListModelEndpointsInput = {
  pageSize?: number;
  pageToken?: string;
  includeDisabled?: boolean;
};

export type ListModelsInput = {
  pageSize?: number;
  pageToken?: string;
  kind?: string;
};

export type ListVectorStoresInput = {
  pageSize?: number;
  pageToken?: string;
  includeDisabled?: boolean;
};

export type ListModelEndpointCapabilitiesInput = {
  pageSize?: number;
  pageToken?: string;
  modelEndpointId?: string;
  modelId?: string;
  operation?: string;
  includeDisabled?: boolean;
};

export type ListModelEndpointsResponse = {
  modelEndpoints: ModelEndpointInfo[];
  nextPageToken: string;
};

export type ListModelsResponse = {
  models: InferenceModelInfo[];
  nextPageToken: string;
};

export type ListVectorStoresResponse = {
  vectorStores: VectorStoreInfo[];
  nextPageToken: string;
};

export type ListModelEndpointCapabilitiesResponse = {
  modelEndpointCapabilities: ModelEndpointCapabilityInfo[];
  nextPageToken: string;
};

export type ModelEndpointInput = {
  key: string;
  name?: string;
  connector_type?: string;
  endpoint_url?: string;
  network_class?: string;
  privacy_class?: string;
  auth_modes?: string[];
  operations?: string[];
  enabled?: boolean;
  metadata?: JsonObject;
};

export type InferenceModelInput = {
  key: string;
  kind?: string;
  model_name?: string;
  connector_types?: string[];
  dimensions?: number;
  input_modalities?: string[];
  output_modalities?: string[];
  vector_space_key?: string;
  context_tokens?: number;
  max_output_tokens?: number;
  enabled?: boolean;
  metadata?: JsonObject;
};

export type VectorStoreInput = {
  vector_store_id?: string;
  key: string;
  name?: string;
  type?: string;
  privacy_class?: string;
  enabled?: boolean;
  config?: JsonObject;
};

export type ModelEndpointCapabilityDefinitionInput = {
  model_endpoint?: string;
  model_endpoint_id?: string;
  model?: string;
  model_id?: string;
  operation?: string;
  enabled?: boolean;
  metadata?: JsonObject;
};

export type InferencePackageDocument = {
  name: string;
  version: string;
  source?: string;
  checksum?: string;
  model_endpoints?: ModelEndpointInput[];
  models?: InferenceModelInput[];
  vector_stores?: VectorStoreInput[];
  model_endpoint_capabilities?: ModelEndpointCapabilityDefinitionInput[];
};

export type ApplyInferencePackageResponse = {
  package?: InferencePackageInfo | null;
  modelEndpointCount: number;
  modelCount: number;
  vectorStoreCount: number;
  capabilityCount: number;
};

export type ManagedInferenceAttemptState =
  | "admitted"
  | "budget_reserved"
  | "provider_started"
  | "succeeded"
  | "failed"
  | "cancelled"
  | "ambiguous"
  | "denied";

export type ManagedInferenceAttemptInfo = Readonly<{
  inferenceAttemptId: string;
  requestId: string;
  duplicateOfAttemptId: string;
  spaceId: string;
  domainId: string;
  workloadPrincipalId: string;
  operation: string;
  usageMode: string;
  state: ManagedInferenceAttemptState;
  inferenceProfileVersionId: string;
  endpointVersionId: string;
  modelVersionId: string;
  capabilityVersionId: string;
  inferenceCredentialId: string;
  credentialGrantId: string;
  authorizationPolicyId: string;
  budgetPolicyVersionId: string;
  budgetReservationId: string;
  priceDefinitionVersionId: string;
  reservedCostMicros: number;
  sequence: number;
  providerStartFenced: boolean;
  usageKnown: boolean;
  outcomeKnown: boolean;
  providerDurationKnown: boolean;
  inputTokens: number;
  outputTokens: number;
  providerMillis: number;
  chargedCostMicros: number;
  providerRequestId: string;
  errorReason: string;
  sanitizedEvidence: Record<string, string>;
  admittedTime: string;
  providerStartTime: string;
  completedTime: string;
  updateTime: string;
}>;

export type ListManagedInferenceAttemptsInput = Readonly<{
  spaceId?: string;
  domainId?: string;
  states?: ManagedInferenceAttemptState[];
  inferenceProfileVersionId?: string;
  pageSize?: number;
  pageToken?: string;
}>;

export type ListManagedInferenceAttemptsResponse = Readonly<{
  attempts: ManagedInferenceAttemptInfo[];
  nextPageToken: string;
}>;

export type Phase3ResourceSummary = Readonly<{
  resourceId: string;
  key: string;
  displayName: string;
  activeVersionId: string;
  state: string;
  spaceId: string;
  domainId: string;
}>;

export type Phase3CredentialSummary = Readonly<{
  inferenceCredentialId: string;
  key: string;
  displayName: string;
  endpointId: string;
  authType: "api_key" | "bearer" | "basic" | "none";
  status: "active" | "disabled" | "revoked";
  currentSecretVersion: string;
  secretSuffix: string;
  spaceId: string;
  domainId: string;
  createTime: string;
  updateTime: string;
  rotateTime: string;
  revokeTime: string;
}>;

export type Phase3AuthorizationSummary = Readonly<{
  resourceId: string;
  credentialId: string;
  state: string;
  priority: number;
}>;

export type Phase3ControlPlaneInput = Readonly<{
  spaceId?: string;
  domainId?: string;
  includeInactive?: boolean;
}>;

export type Phase3ControlPlaneResponse = Readonly<{
  profiles: Phase3ResourceSummary[];
  credentials: Phase3CredentialSummary[];
  budgets: Phase3ResourceSummary[];
  analyzers: Phase3ResourceSummary[];
  grants: Phase3AuthorizationSummary[];
  policies: Phase3AuthorizationSummary[];
  unresolvedEmbeddingClaims: number;
}>;

export type CreatePhase3CredentialInput = Readonly<{
  spaceId: string;
  domainId?: string;
  inferenceCredentialId: string;
  key: string;
  displayName?: string;
  endpointId: string;
  authType?: "api_key" | "bearer" | "basic" | "none";
  secretValue: number[];
  idempotencyKey: string;
}>;

export type RotatePhase3CredentialInput = Readonly<{
  spaceId: string;
  domainId?: string;
  inferenceCredentialId: string;
  secretValue: number[];
  idempotencyKey: string;
}>;

export type SetPhase3CredentialStatusInput = Readonly<{
  spaceId: string;
  domainId?: string;
  inferenceCredentialId: string;
  status: "active" | "disabled" | "revoked";
  reason?: string;
  idempotencyKey: string;
}>;

export type DeletePhase3CredentialInput = Readonly<{
  spaceId: string;
  domainId?: string;
  inferenceCredentialId: string;
  idempotencyKey: string;
}>;

export type DeletePhase3CredentialResponse = Readonly<{
  inferenceCredentialId: string;
  deleteTime: string;
}>;

export const isManagedInferenceAttemptTerminal = (
  attempt: ManagedInferenceAttemptInfo,
): boolean =>
  attempt.state === "succeeded" ||
  attempt.state === "failed" ||
  attempt.state === "cancelled" ||
  attempt.state === "ambiguous" ||
  attempt.state === "denied";
