export type DomainRevision = Readonly<{
  consistencyDomainId: string;
  revision: string;
}>;

export type ReadContext =
  | Readonly<{ mode: "latest" }>
  | Readonly<{ mode: "exactRevision"; revision: DomainRevision }>
  | Readonly<{ mode: "minimumRevision"; revision: DomainRevision }>
  | Readonly<{ mode: "readOnlyTransaction"; transactionId: string }>;

declare const opaqueSecurityEvidenceBrand: unique symbol;
export type OpaqueSecurityEvidence = string & {
  readonly [opaqueSecurityEvidenceBrand]: never;
};

declare const opaqueOperationCursorBrand: unique symbol;
export type OpaqueOperationCursorToken = string & {
  readonly [opaqueOperationCursorBrand]: never;
};

declare const opaqueEtagBrand: unique symbol;
export type OpaqueEtag = string & {
  readonly [opaqueEtagBrand]: never;
};

export type ReadSecurityEvidence = Readonly<{
  authorizationRevision: OpaqueSecurityEvidence;
  principalId?: string;
  authSessionId?: string;
  securityPopulationId?: string;
  evaluatedAt?: string;
}>;

export type RetryDisposition =
  | "unspecified"
  | "sameIdentity"
  | "newIdentity"
  | "afterStateChange"
  | "operatorAction"
  | "noRetry";

export type StructuredMycelError = Readonly<{
  code: string;
  reason: string;
  domain: "myceldb.io" | string;
  retryDisposition: RetryDisposition;
  metadata: Record<string, string>;
}>;

export type OperationState =
  | "pending"
  | "running"
  | "waitingForConfirmation"
  | "succeeded"
  | "failed"
  | "cancelled";

export type OperationWatchCursor = Readonly<{
  operationId: string;
  eventSequence: string;
  token: OpaqueOperationCursorToken;
  expireTime?: string;
}>;

export type LongRunningOperation = Readonly<{
  operationId: string;
  operationType: string;
  state: OperationState;
  logicalIntentRevision?: DomainRevision;
  watchCursor?: OperationWatchCursor;
  terminalError?: StructuredMycelError;
}>;

export type ResourceLifecycle =
  | "active"
  | "deprecated"
  | "retired"
  | "deleted";

export type EmbeddingMetric = "cosine" | "innerProduct" | "squaredL2";
export type EmbeddingNormalization = "none" | "unitL2";

export type EmbeddingType = Readonly<{
  embeddingTypeId: string;
  key: string;
  displayName: string;
  description?: string;
  spaceId: string;
  dimensions: number;
  componentFormat: "float32";
  metric: EmbeddingMetric;
  normalization: EmbeddingNormalization;
  structuralFingerprint: string;
  lifecycle: ResourceLifecycle;
  etag: OpaqueEtag;
  labels: Record<string, string>;
}>;

export type EmbeddingTypeUsageClaimState =
  | "reserved"
  | "bound"
  | "released"
  | "unresolved";

export type EmbeddingTypeUsageClaim = Readonly<{
  usageClaimId: string;
  embeddingTypeId: string;
  embeddingTypeFingerprint: string;
  ownerPartitionId: string;
  rootResourceType: string;
  rootResourceId: string;
  rootVersionId?: string;
  state: EmbeddingTypeUsageClaimState;
  retirementAcknowledged: boolean;
}>;

export const canReserveEmbeddingType = (type: EmbeddingType): boolean =>
  type.lifecycle === "active";

export const canReactivateEmbeddingType = (type: EmbeddingType): boolean =>
  type.lifecycle === "deprecated";

export const canRetireEmbeddingType = (type: EmbeddingType): boolean =>
  type.lifecycle === "deprecated";

export const canDeleteEmbeddingType = (type: EmbeddingType): boolean =>
  type.lifecycle === "retired";

export const isTerminalOperation = (operation: LongRunningOperation): boolean =>
  operation.state === "succeeded" ||
  operation.state === "failed" ||
  operation.state === "cancelled";
