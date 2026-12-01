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

export const isTerminalOperation = (operation: LongRunningOperation): boolean =>
  operation.state === "succeeded" ||
  operation.state === "failed" ||
  operation.state === "cancelled";
