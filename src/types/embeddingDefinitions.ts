export type EmbeddingParameterValue = string | number | boolean | string[];
export type EmbeddingGenerationMode = "mycel_managed" | "external" | "either";
export type EmbeddingSourceValueKind =
  | "node_property"
  | "edge_property"
  | "edge_payload"
  | "edge_meta"
  | "dynamic_path";
export type EmbeddingSourceCardinality = "single" | "multiple";

export type EmbeddingSourceSelectorInput = Readonly<{
  valueKind: EmbeddingSourceValueKind;
  entityTypeId?: string;
  fieldId?: string;
  dynamicPath?: string;
  subpath?: string;
  cardinality: EmbeddingSourceCardinality;
  required?: boolean;
}>;

export type EmbeddingFieldBindingInput = Readonly<{
  bindingId?: string;
  outputName: string;
  source: EmbeddingSourceSelectorInput;
  order: number;
}>;

export type ManagedEmbeddingDefinitionInfo = Readonly<{
  embeddingDefinitionId: string;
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

export type EmbeddingFieldBindingInfo = Readonly<{
  bindingId: string;
  outputName: string;
  order: number;
  valueKind: string;
  entityTypeId: string;
  fieldId: string;
  dynamicPath: string;
  subpath: string;
  cardinality: string;
  required: boolean;
}>;

export type EmbeddingDefinitionDiagnosticInfo = Readonly<{
  code: string;
  severity: string;
  path: string;
  message: string;
  metadata: Record<string, string>;
}>;

export type ManagedEmbeddingDefinitionVersionInfo = Readonly<{
  embeddingDefinitionVersionId: string;
  embeddingDefinitionId: string;
  version: string;
  spaceId: string;
  domainId: string;
  embeddingTypeId: string;
  embeddingTypeUsageClaimId: string;
  generationMode: string;
  fieldBindings: EmbeddingFieldBindingInfo[];
  managedGenerationProfileVersionId: string;
  queryInferenceProfileVersionId: string;
  budgetPolicyVersionId: string;
  resolvedParameters: Record<string, EmbeddingParameterValue | null>;
  lifecycle: string;
  readiness: string;
  diagnostics: EmbeddingDefinitionDiagnosticInfo[];
  createRevision: string;
  createTime: string;
  updateTime: string;
}>;

export type EmbeddingDefinitionUsageInfo = Readonly<{
  resourceType: string;
  resourceId: string;
  versionId: string;
  spaceId: string;
  domainId: string;
  usageKind: string;
  ownerRevision: string;
  createTime: string;
}>;

export type EmbeddingDefinitionOperationInfo = Readonly<{
  operationId: string;
  operationType: string;
  state: string;
  logicalIntentRevision: string;
}>;

export type ManagedEmbeddingDefinitionVersionMutationResponse = Readonly<{
  definition: ManagedEmbeddingDefinitionInfo | null;
  definitionVersion: ManagedEmbeddingDefinitionVersionInfo | null;
  operation: EmbeddingDefinitionOperationInfo | null;
}>;

export type ListManagedEmbeddingDefinitionsInput = Readonly<{
  spaceId: string;
  domainId: string;
  includeDeleted?: boolean;
}>;

export type CreateManagedEmbeddingDefinitionInput = Readonly<{
  spaceId: string;
  domainId: string;
  embeddingDefinitionId: string;
  key: string;
  displayName: string;
  description?: string;
  labels?: Record<string, string>;
  idempotencyKey: string;
}>;

export type ManagedEmbeddingDefinitionVersionsInput = Readonly<{
  spaceId: string;
  domainId: string;
  embeddingDefinitionId: string;
}>;

export type CreateManagedEmbeddingDefinitionVersionInput = Readonly<{
  spaceId: string;
  domainId: string;
  embeddingDefinitionId: string;
  embeddingDefinitionVersionId: string;
  embeddingTypeId: string;
  generationMode: EmbeddingGenerationMode;
  fieldBindings: EmbeddingFieldBindingInput[];
  managedGenerationProfileVersionId?: string;
  queryInferenceProfileVersionId?: string;
  budgetPolicyVersionId?: string;
  parameters?: Record<string, EmbeddingParameterValue>;
  idempotencyKey: string;
}>;

export type ManagedEmbeddingDefinitionVersionActionInput = Readonly<{
  spaceId: string;
  domainId: string;
  embeddingDefinitionVersionId: string;
  action: "activate" | "deprecate" | "reactivate" | "retire";
  reason?: string;
  idempotencyKey: string;
}>;

export type DeleteManagedEmbeddingDefinitionInput = Readonly<{
  spaceId: string;
  domainId: string;
  embeddingDefinitionId: string;
  idempotencyKey: string;
}>;

export type ManagedEmbeddingDefinitionUsageInput = Readonly<{
  spaceId: string;
  domainId: string;
  embeddingDefinitionId: string;
  embeddingDefinitionVersionId?: string;
}>;
