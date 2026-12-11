export type EmbeddingScopeInput = {
  spaceId: string;
  domainId: string;
};

export type ListEmbeddingSetsInput = EmbeddingScopeInput & {
  embeddingDefinitionVersionId?: string;
  includeDeleted?: boolean;
};

export type EmbeddingOwnerInfo = {
  entityKind: string;
  entityId: string;
};

export type EmbeddingSetInfo = {
  embeddingSetId: string;
  spaceId: string;
  domainId: string;
  owner: EmbeddingOwnerInfo;
  embeddingDefinitionVersionId: string;
  embeddingTypeId: string;
  generation: string;
  state: string;
  origin: string;
  sourceCount: string;
  expectedCount: string;
  embeddingCount: string;
  vectorBytes: string;
  committedBatchCount: string;
  workEpochId: string;
  revision: string;
  createTime: string;
  updateTime: string;
  finalizeTime: string;
  publishTime: string;
  abortTime: string;
  deleteTime: string;
};

export type DerivedDataWorkInfo = {
  workEpochId: string;
  spaceId: string;
  domainId: string;
  owner: EmbeddingOwnerInfo;
  embeddingDefinitionVersionId: string;
  embeddingTypeId: string;
  generationMode: string;
  cardinality: string;
  required: boolean;
  freshness: string;
  sourceCount: string;
  currentEmbeddingSetId: string;
  nextGeneration: string;
  expectedCount: string;
  workRevision: string;
  createTime: string;
  updateTime: string;
};

export type StartDerivedEmbeddingUploadInput = EmbeddingScopeInput & {
  workEpochId: string;
  embeddingSetId: string;
  idempotencyKey: string;
};

export type EmbeddingVectorDraftInput = {
  embeddingId: string;
  instanceKey: string;
  values: number[];
};

export type UploadEmbeddingBatchInput = EmbeddingScopeInput & {
  embeddingSetId: string;
  batchIdentity: string;
  vectors: EmbeddingVectorDraftInput[];
};

export type EmbeddingSetActionInput = EmbeddingScopeInput & {
  embeddingSetId: string;
  idempotencyKey: string;
  reason?: string;
};

export type ExportEmbeddingSetInput = EmbeddingScopeInput & {
  embeddingSetId: string;
  destinationPath: string;
};

export type EmbeddingExportInfo = {
  embeddingSetId: string;
  destinationPath: string;
  vectorCount: string;
  chunkCount: string;
  byteCount: string;
};
