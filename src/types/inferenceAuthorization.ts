import type {
  ManagedInferenceOperation,
  ManagedInferencePrivacyClass,
  ManagedInferenceWorkloadMode,
} from "./inferenceProfiles";

export type ManagedInferenceAuthorizationState =
  "active" | "expired" | "revoked";

export type ManagedInferencePolicyAction = "allow" | "restrict" | "deny";

export type InferenceWorkloadScopeInput = Readonly<{
  workloadSpaceId?: string;
  workloadDomainId?: string;
  principalId?: string;
  definitionVersionId?: string;
  procedureId?: string;
  automationId?: string;
  invocationId?: string;
  runId?: string;
}>;

export type InferenceWorkloadScopeInfo = Readonly<{
  spaceId: string;
  domainId: string;
  principalId: string;
  definitionVersionId: string;
  procedureId: string;
  automationId: string;
  invocationId: string;
  runId: string;
}>;

export type ListManagedInferenceAuthorizationInput = Readonly<{
  spaceId?: string;
  domainId?: string;
  includeInactive?: boolean;
  inferenceCredentialId?: string;
}>;

export type ManagedInferenceCredentialGrantInfo = Readonly<{
  inferenceCredentialGrantId: string;
  revision: string;
  spaceId: string;
  domainId: string;
  inferenceCredentialId: string;
  workloadScope: InferenceWorkloadScopeInfo;
  operations: string[];
  usageModes: string[];
  inferenceProfileVersionIds: string[];
  capabilityVersionIds: string[];
  actorPrincipalIds: string[];
  onBehalfOfPrincipalIds: string[];
  priority: string;
  state: ManagedInferenceAuthorizationState;
  createTime: string;
  expireTime: string;
  revokeTime: string;
  revokeReason: string;
}>;

export type CreateManagedInferenceCredentialGrantInput = Readonly<{
  spaceId?: string;
  domainId?: string;
  inferenceCredentialGrantId: string;
  inferenceCredentialId: string;
  operations: ManagedInferenceOperation[];
  usageModes: ManagedInferenceWorkloadMode[];
  inferenceProfileVersionIds?: string[];
  capabilityVersionIds?: string[];
  actorPrincipalIds: string[];
  onBehalfOfPrincipalIds?: string[];
  priority: string;
  expireTimeSeconds?: string;
  idempotencyKey: string;
}> &
  InferenceWorkloadScopeInput;

export type ManagedInferenceAuthorizationPolicyInfo = Readonly<{
  inferenceAuthorizationPolicyId: string;
  revision: string;
  spaceId: string;
  domainId: string;
  workloadScope: InferenceWorkloadScopeInfo;
  operations: string[];
  usageModes: string[];
  inferenceProfileVersionIds: string[];
  endpointVersionIds: string[];
  modelVersionIds: string[];
  capabilityVersionIds: string[];
  action: ManagedInferencePolicyAction;
  noInference: boolean;
  allowedPrivacyClasses: string[];
  requireLocalEndpoint: boolean;
  disallowThirdParty: boolean;
  maximumInputTokens: string;
  maximumOutputTokens: string;
  maximumRequestsPerRun: string;
  dataClasses: string[];
  priority: string;
  state: ManagedInferenceAuthorizationState;
  createTime: string;
  expireTime: string;
  expireReason: string;
}>;

export type CreateManagedInferenceAuthorizationPolicyInput = Readonly<{
  spaceId?: string;
  domainId?: string;
  inferenceAuthorizationPolicyId: string;
  operations: ManagedInferenceOperation[];
  usageModes: ManagedInferenceWorkloadMode[];
  inferenceProfileVersionIds?: string[];
  endpointVersionIds?: string[];
  modelVersionIds?: string[];
  capabilityVersionIds?: string[];
  action: ManagedInferencePolicyAction;
  noInference?: boolean;
  allowedPrivacyClasses?: ManagedInferencePrivacyClass[];
  requireLocalEndpoint?: boolean;
  disallowThirdParty?: boolean;
  maximumInputTokens: string;
  maximumOutputTokens: string;
  maximumRequestsPerRun: string;
  dataClasses?: string[];
  priority: string;
  expireTimeSeconds?: string;
  idempotencyKey: string;
}> &
  InferenceWorkloadScopeInput;

export type ManagedInferenceAuthorizationActionInput = Readonly<{
  spaceId?: string;
  domainId?: string;
  resourceId: string;
  reason: string;
  idempotencyKey: string;
}>;
