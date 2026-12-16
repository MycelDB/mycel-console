export type ManagedInferenceOperation =
  | "embeddings"
  | "chat"
  | "rerank"
  | "summarize"
  | "classify"
  | "image_analysis";

export type ManagedInferenceWorkloadMode =
  | "interactive"
  | "automation"
  | "background"
  | "retrieval"
  | "managed_generation";

export type ManagedInferencePrivacyClass =
  | "local_only"
  | "private"
  | "third_party";

export type InferenceParameterValue = string | number | boolean | string[];

export type InferenceRouteTargetInput = Readonly<{
  endpointVersionId: string;
  modelVersionId: string;
  capabilityVersionId: string;
  credentialId?: string;
  priority: number;
  failoverEligible?: boolean;
}>;

export type ManagedInferenceProfileInfo = Readonly<{
  inferenceProfileId: string;
  spaceId: string;
  domainId: string;
  key: string;
  displayName: string;
  description: string;
  activeVersionId: string;
  labels: Record<string, string>;
  createTime: string;
  updateTime: string;
  deleteTime: string;
}>;

export type InferencePreprocessingInfo = Readonly<{
  contractId: string;
  contractVersion: number;
  orderedSteps: string[];
  parameters: Record<string, InferenceParameterValue>;
}>;

export type InferenceOutputInfo = Readonly<{
  embeddingTypeId: string;
  outputSchemaId: string;
}>;

export type InferencePrivacyInfo = Readonly<{
  allowedPrivacyClasses: string[];
  requireLocalEndpoint: boolean;
  disallowThirdParty: boolean;
}>;

export type InferenceRouteTargetInfo = Readonly<{
  endpointVersionId: string;
  modelVersionId: string;
  capabilityVersionId: string;
  credentialId: string;
  priority: number;
  failoverEligible: boolean;
}>;

export type InferenceRoutePolicyInfo = Readonly<{
  orderedTargets: InferenceRouteTargetInfo[];
  retryAmbiguousOutcomes: boolean;
  maximumAttempts: number;
}>;

export type InferenceParameterDefinitionInfo = Readonly<{
  name: string;
  displayName: string;
  description: string;
  valueType: string;
  required: boolean;
  sensitive: boolean;
  defaultValue: InferenceParameterValue | null;
  allowedValues: InferenceParameterValue[];
  minimumNumber: number;
  maximumNumber: number;
  maximumLength: number;
}>;

export type InferenceProfileDependencyInfo = Readonly<{
  resourceType: string;
  resourceId: string;
  versionId: string;
  spaceId: string;
  domainId: string;
  dependencyKind: string;
}>;

export type InferenceProfileDiagnosticInfo = Readonly<{
  code: string;
  severity: string;
  path: string;
  message: string;
  metadata: Record<string, string>;
}>;

export type ManagedInferenceProfileVersionInfo = Readonly<{
  inferenceProfileVersionId: string;
  inferenceProfileId: string;
  version: string;
  spaceId: string;
  domainId: string;
  operation: string;
  usageModes: string[];
  embeddingTypeId: string;
  embeddingTypeUsageClaimId: string;
  modelVersionId: string;
  preprocessing: InferencePreprocessingInfo;
  output: InferenceOutputInfo;
  privacy: InferencePrivacyInfo;
  routePolicy: InferenceRoutePolicyInfo;
  budgetPolicyVersionId: string;
  parameterDefinitions: InferenceParameterDefinitionInfo[];
  defaultParameters: Record<string, InferenceParameterValue>;
  resolvedDependencies: InferenceProfileDependencyInfo[];
  lifecycle: string;
  readiness: string;
  diagnostics: InferenceProfileDiagnosticInfo[];
  createRevision: string;
  createTime: string;
  updateTime: string;
}>;

export type InferenceProfileUsageInfo = Readonly<{
  resourceType: string;
  resourceId: string;
  versionId: string;
  spaceId: string;
  domainId: string;
  usageKind: string;
  ownerRevision: string;
  createTime: string;
}>;

export type InferenceProfileOperationInfo = Readonly<{
  operationId: string;
  operationType: string;
  state: string;
  logicalIntentRevision: string;
}>;

export type ManagedInferenceProfileVersionMutationResponse = Readonly<{
  profile: ManagedInferenceProfileInfo | null;
  profileVersion: ManagedInferenceProfileVersionInfo | null;
  operation: InferenceProfileOperationInfo | null;
}>;

export type ListManagedInferenceProfilesInput = Readonly<{
  spaceId?: string;
  domainId?: string;
  includeDeleted?: boolean;
}>;

export type CreateManagedInferenceProfileInput = Readonly<{
  spaceId?: string;
  domainId?: string;
  inferenceProfileId: string;
  key: string;
  displayName: string;
  description?: string;
  labels?: Record<string, string>;
  idempotencyKey: string;
}>;

export type ManagedInferenceProfileVersionsInput = Readonly<{
  spaceId?: string;
  domainId?: string;
  inferenceProfileId: string;
}>;

export type CreateManagedInferenceProfileVersionInput = Readonly<{
  spaceId?: string;
  domainId?: string;
  inferenceProfileId: string;
  inferenceProfileVersionId: string;
  operation: ManagedInferenceOperation;
  usageModes: ManagedInferenceWorkloadMode[];
  embeddingTypeId?: string;
  modelVersionId: string;
  allowedPrivacyClasses?: ManagedInferencePrivacyClass[];
  requireLocalEndpoint?: boolean;
  disallowThirdParty?: boolean;
  routeTargets: InferenceRouteTargetInput[];
  retryAmbiguousOutcomes?: boolean;
  maximumAttempts: number;
  budgetPolicyVersionId?: string;
  defaultParameters?: Record<string, InferenceParameterValue>;
  idempotencyKey: string;
}>;

export type ManagedInferenceProfileVersionActionInput = Readonly<{
  spaceId?: string;
  domainId?: string;
  inferenceProfileVersionId: string;
  action: "activate" | "deprecate" | "reactivate" | "retire";
  reason?: string;
  idempotencyKey: string;
}>;

export type DeleteManagedInferenceProfileInput = Readonly<{
  spaceId?: string;
  domainId?: string;
  inferenceProfileId: string;
  idempotencyKey: string;
}>;

export type ManagedInferenceProfileUsageInput = Readonly<{
  spaceId?: string;
  domainId?: string;
  inferenceProfileId: string;
  inferenceProfileVersionId?: string;
}>;
