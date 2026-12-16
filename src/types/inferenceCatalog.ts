export type ManagedInferenceCatalogResourceKind =
  | "endpoint"
  | "model"
  | "capability"
  | "price_definition";

export type CatalogParameterValue = string | number | boolean | string[];

export type CatalogParameterDefinitionInput = Readonly<{
  name: string;
  displayName?: string;
  description?: string;
  valueType: "string" | "integer" | "number" | "boolean" | "string_list";
  required?: boolean;
  sensitive?: boolean;
  defaultValue?: CatalogParameterValue | null;
  allowedValues?: CatalogParameterValue[];
  minimumNumber?: string;
  maximumNumber?: string;
  maximumLength?: string;
}>;

export type InferenceEndpointVersionInput = Readonly<{
  connectorType: string;
  endpointUrl: string;
  networkClass: "local" | "private_network" | "public_internet";
  privacyClass: "local_only" | "private" | "third_party";
  credentialAuthTypes?: ("none" | "api_key" | "bearer" | "basic")[];
  parameterDefinitions?: CatalogParameterDefinitionInput[];
  resolvedParameters?: Record<string, CatalogParameterValue>;
}>;

export type InferenceModelVersionInput = Readonly<{
  contractSourceVersionId: string;
  providerModelName: string;
  inputModalities?: string[];
  outputModalities?: string[];
  contextTokens?: string;
  maximumOutputTokens?: string;
}>;

export type InferenceCapabilityVersionInput = Readonly<{
  endpointVersionId: string;
  modelVersionId: string;
  operation:
    | "embeddings"
    | "chat"
    | "rerank"
    | "summarize"
    | "classify"
    | "image_analysis";
  supportsJsonMode?: boolean;
  supportsToolCalls?: boolean;
  batchingMode: "single" | "batch";
  maximumBatchItems?: string;
  maximumInputTokens?: string;
  maximumOutputTokens?: string;
  parameterDefinitions?: CatalogParameterDefinitionInput[];
  defaultParameters?: Record<string, CatalogParameterValue>;
}>;

export type InferencePriceDefinitionVersionInput = Readonly<{
  currency: string;
  capabilityVersionIds: string[];
  fixedRequestMicros?: string;
  batchItemMicros?: string;
  inputMicrosPerMillionTokens?: string;
  outputMicrosPerMillionTokens?: string;
}>;

export type ManagedInferenceCatalogContractInput =
  | Readonly<{
      endpoint: InferenceEndpointVersionInput;
      model?: never;
      capability?: never;
      priceDefinition?: never;
    }>
  | Readonly<{
      endpoint?: never;
      model: InferenceModelVersionInput;
      capability?: never;
      priceDefinition?: never;
    }>
  | Readonly<{
      endpoint?: never;
      model?: never;
      capability: InferenceCapabilityVersionInput;
      priceDefinition?: never;
    }>
  | Readonly<{
      endpoint?: never;
      model?: never;
      capability?: never;
      priceDefinition: InferencePriceDefinitionVersionInput;
    }>;

export type ManagedInferenceCatalogScopeInput = Readonly<{
  spaceId?: string;
  domainId?: string;
  resourceKind: ManagedInferenceCatalogResourceKind;
}>;

export type ManagedInferenceCatalogVersionsInput = Readonly<{
  spaceId?: string;
  domainId?: string;
  resourceKind: ManagedInferenceCatalogResourceKind;
  resourceId: string;
}>;

export type CreateManagedInferenceCatalogResourceInput = Readonly<{
  spaceId?: string;
  domainId?: string;
  resourceKind: ManagedInferenceCatalogResourceKind;
  resourceId: string;
  key: string;
  displayName: string;
  description?: string;
  labels?: Record<string, string>;
  contract: ManagedInferenceCatalogContractInput;
  idempotencyKey: string;
}>;

export type CreateManagedInferenceCatalogVersionInput = Readonly<{
  spaceId?: string;
  domainId?: string;
  resourceKind: ManagedInferenceCatalogResourceKind;
  resourceId: string;
  inferenceCatalogVersionId: string;
  contract: ManagedInferenceCatalogContractInput;
  idempotencyKey: string;
}>;

export type ManageInferenceCatalogVersionInput = Readonly<{
  spaceId?: string;
  domainId?: string;
  inferenceCatalogVersionId: string;
  action: "activate" | "retire";
  idempotencyKey: string;
}>;

export type ManagedInferenceCatalogResourceInfo = Readonly<{
  resourceKind: ManagedInferenceCatalogResourceKind;
  resourceId: string;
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

export type CatalogParameterDefinitionInfo = Readonly<{
  name: string;
  displayName: string;
  description: string;
  valueType: string;
  required: boolean;
  sensitive: boolean;
  defaultValue: CatalogParameterValue | null;
  allowedValues: CatalogParameterValue[];
  minimumNumber: string;
  maximumNumber: string;
  maximumLength: string;
}>;

export type InferenceEndpointVersionInfo = Readonly<{
  connectorType: string;
  endpointUrl: string;
  networkClass: string;
  privacyClass: string;
  credentialAuthTypes: string[];
  parameterDefinitions: CatalogParameterDefinitionInfo[];
  resolvedParameters: Record<string, CatalogParameterValue>;
}>;

export type InferenceModelVersionInfo = Readonly<{
  kind: string;
  providerModelName: string;
  inputModalities: string[];
  outputModalities: string[];
  contextTokens: string;
  maximumOutputTokens: string;
  embeddingTypeId: string;
  preprocessingContractId: string;
  preprocessingContractVersion: string;
  preprocessingOrderedSteps: string[];
  preprocessingParameters: Record<string, CatalogParameterValue>;
  outputEmbeddingTypeId: string;
  outputSchemaId: string;
}>;

export type InferenceCapabilityVersionInfo = Readonly<{
  endpointVersionId: string;
  modelVersionId: string;
  operation: string;
  supportsJsonMode: boolean;
  supportsToolCalls: boolean;
  batchingMode: string;
  maximumBatchItems: string;
  maximumInputTokens: string;
  maximumOutputTokens: string;
  parameterDefinitions: CatalogParameterDefinitionInfo[];
  defaultParameters: Record<string, CatalogParameterValue>;
}>;

export type InferencePriceDefinitionVersionInfo = Readonly<{
  currency: string;
  capabilityVersionIds: string[];
  fixedRequestMicros: string;
  batchItemMicros: string;
  inputMicrosPerMillionTokens: string;
  outputMicrosPerMillionTokens: string;
}>;

export type InferenceCatalogDependencyInfo = Readonly<{
  resourceType: string;
  resourceId: string;
  versionId: string;
  spaceId: string;
  domainId: string;
  dependencyKind: string;
}>;

export type InferenceCatalogDiagnosticInfo = Readonly<{
  code: string;
  severity: string;
  path: string;
  message: string;
  metadata: Record<string, string>;
}>;

export type ManagedInferenceCatalogVersionInfo = Readonly<{
  inferenceCatalogVersionId: string;
  resourceKind: ManagedInferenceCatalogResourceKind;
  resourceId: string;
  version: string;
  spaceId: string;
  domainId: string;
  endpoint: InferenceEndpointVersionInfo | null;
  model: InferenceModelVersionInfo | null;
  capability: InferenceCapabilityVersionInfo | null;
  priceDefinition: InferencePriceDefinitionVersionInfo | null;
  resolvedDependencies: InferenceCatalogDependencyInfo[];
  lifecycle: string;
  readiness: string;
  diagnostics: InferenceCatalogDiagnosticInfo[];
  createTime: string;
  updateTime: string;
}>;

export type InferenceCatalogOperationInfo = Readonly<{
  operationId: string;
  operationType: string;
  state: string;
  logicalIntentRevision: string;
}>;

export type ManagedInferenceCatalogMutationResponse = Readonly<{
  resource: ManagedInferenceCatalogResourceInfo | null;
  catalogVersion: ManagedInferenceCatalogVersionInfo | null;
  operation: InferenceCatalogOperationInfo | null;
}>;
