export type EmbeddingTypeComponentFormat = "float32";
export type EmbeddingTypeMetric = "cosine" | "inner_product" | "squared_l2";
export type EmbeddingTypeNormalization = "none" | "unit_l2";

export type ManagedEmbeddingTypeInfo = Readonly<{
  embeddingTypeId: string;
  key: string;
  displayName: string;
  description: string;
  spaceId: string;
  dimensions: number;
  componentFormat: string;
  metric: string;
  normalization: string;
  preserveFiniteSubnormals: boolean;
  preserveSignedZeroBytes: boolean;
  unitL2Tolerance: number;
  lifecycle: string;
  readiness: string;
  diagnostics: EmbeddingTypeDiagnosticInfo[];
  labels: Record<string, string>;
  createTime: string;
  updateTime: string;
  deleteTime: string;
}>;

export type EmbeddingTypeDiagnosticInfo = Readonly<{
  code: string;
  severity: string;
  path: string;
  message: string;
  metadata: Record<string, string>;
}>;

export type ManagedEmbeddingTypeClaimInfo = Readonly<{
  usageClaimId: string;
  embeddingTypeId: string;
  ownerPartitionId: string;
  rootResourceType: string;
  rootResourceId: string;
  rootVersionId: string;
  rootSpaceId: string;
  rootDomainId: string;
  rootClass: string;
  state: string;
  partitionFence: string;
  retirementAcknowledged: boolean;
  diagnostics: EmbeddingTypeDiagnosticInfo[];
  updateTime: string;
}>;

export type EmbeddingTypeOperationInfo = Readonly<{
  operationId: string;
  operationType: string;
  state: string;
  cancellable: boolean;
  logicalIntentRevision: string;
}>;

export type ManagedEmbeddingTypeMutationResponse = Readonly<{
  resource: ManagedEmbeddingTypeInfo | null;
  operation: EmbeddingTypeOperationInfo | null;
}>;

export type ListManagedEmbeddingTypesInput = Readonly<{
  includeDeleted?: boolean;
}>;

export type CreateManagedEmbeddingTypeInput = Readonly<{
  embeddingTypeId: string;
  key: string;
  displayName: string;
  description?: string;
  spaceId?: string;
  dimensions: number;
  componentFormat: EmbeddingTypeComponentFormat;
  metric: EmbeddingTypeMetric;
  normalization: EmbeddingTypeNormalization;
  preserveFiniteSubnormals?: boolean;
  preserveSignedZeroBytes?: boolean;
  unitL2Tolerance?: number;
  labels?: Record<string, string>;
  idempotencyKey: string;
}>;

export type UpdateManagedEmbeddingTypeInput = Readonly<{
  embeddingTypeId: string;
  displayName: string;
  description?: string;
  labels?: Record<string, string>;
  idempotencyKey: string;
}>;

export type ManagedEmbeddingTypeActionInput = Readonly<{
  embeddingTypeId: string;
  action: "deprecate" | "reactivate" | "retire" | "delete";
  reason?: string;
  idempotencyKey: string;
}>;

export type ManagedEmbeddingTypeClaimsInput = Readonly<{
  embeddingTypeId: string;
}>;

export type ReconcileManagedEmbeddingTypeClaimsInput = Readonly<{
  embeddingTypeId: string;
  ownerPartitionIds?: string[];
  idempotencyKey: string;
}>;
