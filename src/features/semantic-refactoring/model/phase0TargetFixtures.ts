export const PHASE0_TARGET_CONTRACT_FIXTURE = {
  compatibility: {
    apiContractId: "mycel-retrieval-v1",
    daemonBuildVersion: "0.0.0-phase0-fixture",
    featureContracts: {
      retrieval: "1",
      catalog: "1",
      operations: "1",
      structuredErrors: "1",
    },
    gqlRetrievalExtensionVersion: "1",
    plannerResourcePolicyVersion: "1",
  },
  revisionEvidence: {
    consistencyDomainId: "domain_fixture",
    requestedRevision: "9007199254740993",
    servedRevision: "9007199254740995",
    visibleRevision: "9007199254740995",
    authorizationRevisionToken: "opaque-authz-fixture",
  },
  error: {
    grpcCode: "FAILED_PRECONDITION",
    domain: "myceldb.io",
    reason: "FUTURE_REASON_NOT_KNOWN_TO_THIS_CONSOLE",
    retryDisposition: "OPERATOR_ACTION",
    message: "Sanitized fixture failure",
    details: [
      {
        kind: "precondition",
        subject: "index/index_fixture",
        description: "A compatible READY generation is required.",
      },
    ],
  },
  operation: {
    operationId: "operation_fixture",
    operationType: "RETRIEVAL_STORAGE_APPLY",
    state: "WAITING_FOR_CONFIRMATION",
    progress: {
      completedUnits: "0",
      totalUnits: "1",
    },
    watchCursor: "opaque-operation-cursor",
    cancellable: true,
  },
  sensitiveInputPolicies: [
    { kind: "credential_secret", writeOnly: true, serialized: false },
    { kind: "query_text", memoryOnly: true, serialized: false },
    { kind: "raw_vector", memoryOnly: true, serialized: false },
  ],
} as const;

export const PHASE0_FORBIDDEN_SERIALIZED_KEYS = new Set([
  "credentialValue",
  "password",
  "providerBody",
  "queryText",
  "rawVector",
  "secret",
  "token",
]);
