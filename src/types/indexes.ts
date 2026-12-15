export type IndexScopeInput = { spaceId: string; domainId: string };

export type IndexInfo = {
  indexId: string;
  key: string;
  displayName: string;
  description: string;
  kind: string;
  activeVersionId: string;
  labels: Record<string, string>;
  createTime: string;
  updateTime: string;
  deleteTime: string;
};

export type LexicalFieldConfigurationInfo = {
  lexicalFieldId: string;
  sourceFieldId: string;
  indexAnalyzerVersionId: string;
  searchAnalyzerVersionId: string;
  emitPositions: boolean;
  emitOffsets: boolean;
};

export type LexicalDocumentProjectionInfo = {
  projectionId: string;
  entityKind: string;
  fields: LexicalFieldConfigurationInfo[];
};

export type LexicalFieldRankingInfo = {
  lexicalFieldId: string;
  weight: number;
  b?: number;
};

export type LexicalRankingConfigurationInfo = {
  algorithm: string;
  k1?: number;
  b?: number;
  fields: LexicalFieldRankingInfo[];
};

export type IndexVersionInfo = {
  indexVersionId: string;
  indexId: string;
  version: string;
  kind: string;
  embeddingDefinitionVersionIds: string[];
  partitionMode: string;
  partitionFieldId: string;
  embeddingTypeId: string;
  metric: string;
  permittedAlgorithms: string[];
  hnswMaximumConnections?: number;
  hnswConstructionEffort?: number;
  lexicalProjections: LexicalDocumentProjectionInfo[];
  lexicalDefaultRanking?: LexicalRankingConfigurationInfo;
  lifecycle: string;
  readiness: string;
  diagnostics: Array<{ code: string; severity: string; message: string }>;
  activationRevision?: string;
  createTime: string;
  updateTime: string;
  operation?: RetrievalMaintenanceOperationInfo;
};

export type IndexGenerationInfo = {
  indexGenerationId: string;
  indexVersionId: string;
  partitionKey: string;
  nodeId: string;
  algorithm: string;
  state: string;
  buildRevision?: string;
  appliedRevision?: string;
  durableRevision?: string;
  entryCount: string;
  storageBytes: string;
  diagnostics: Array<{ code: string; severity: string; message: string }>;
  createTime: string;
  updateTime: string;
};

export type ListIndexesInput = IndexScopeInput & { includeDeleted?: boolean };
export type ListIndexVersionsInput = IndexScopeInput & { indexId: string };
export type ListIndexGenerationsInput = IndexScopeInput & {
  indexId?: string;
  indexVersionId?: string;
  partitionKey?: string;
  nodeId?: string;
};

export type ManageIndexVersionInput = IndexScopeInput & {
  indexVersionId: string;
  action: "activate" | "deprecate" | "reactivate" | "retire";
  reason?: string;
  idempotencyKey: string;
};

export type DeleteIndexInput = IndexScopeInput & {
  indexId: string;
  idempotencyKey: string;
};

export type RetrievalMaintenanceTargetInput = {
  indexId?: string;
  indexVersionId?: string;
  indexGenerationId?: string;
  partitionKey?: string;
  nodeId?: string;
  embeddingDefinitionVersionId?: string;
};

export type RetrievalMaintenanceInput = IndexScopeInput & {
  target: RetrievalMaintenanceTargetInput;
  idempotencyKey: string;
};

export type RetrievalMaintenanceStatusInfo = {
  visibleRevision?: string;
  desiredRevision?: string;
  outstandingWork: string;
  generations: IndexGenerationInfo[];
  diagnostics: Array<{ code: string; severity: string; message: string }>;
};

export type RetrievalMaintenanceValidationInfo = {
  valid: boolean;
  validatedRevision?: string;
  diagnostics: Array<{ code: string; severity: string; message: string }>;
};

export type RetrievalMaintenanceOperationInfo = {
  operationId: string;
  operationType: string;
  state: string;
  cancellable: boolean;
  resourceType: string;
  resourceId: string;
  versionId: string;
  terminalReason: string;
  retryDisposition: string;
  createTime: string;
  updateTime: string;
};

export type RetrievalGenerationInput = IndexScopeInput & {
  embeddingDefinitionVersionId: string;
  idempotencyKey: string;
};

export type ListRetrievalMaintenanceOperationsInput = IndexScopeInput;

export type CancelRetrievalMaintenanceInput = IndexScopeInput & {
  operationId: string;
};
