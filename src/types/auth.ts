export const DEFAULT_CLUSTER_ADDR = "127.0.0.1:19091";

export type AppErrorKind =
  | "validation"
  | "connectivity"
  | "authentication"
  | "authorization"
  | "not_found"
  | "conflict"
  | "rate_limited"
  | "unavailable"
  | "timeout"
  | "internal"
  | "unknown";

export type AppErrorSeverity = "info" | "warning" | "error";

export type AppError = {
  kind: AppErrorKind;
  severity: AppErrorSeverity;
  message: string;
  detail?: string;
  reason?: string;
  domain?: string;
  retryDisposition?: string;
  metadata?: Record<string, string>;
  resourceType?: string;
  resourceId?: string;
  revision?: string;
  retrieval?: {
    requestedCoverage: string;
    requestedAccuracy: string;
    indexId: string;
    indexVersionId: string;
    requestedRevision?: string;
    searchableRevision?: string;
    durableRevision?: string;
    attemptedFallback: string;
  };
  limit?: {
    limitName: string;
    requested: string;
    effectiveLimit: string;
    unit: string;
  };
  inference?: {
    inferenceProfileVersionId: string;
    inferenceAttemptId: string;
    endpointVersionId: string;
    modelVersionId: string;
    providerEffectMayHaveStarted: boolean;
  };
  storageCompatibility?: {
    classification: string;
    planId: string;
    action: string;
    requiresDomainQuiescence: boolean;
    requiresVerifiedBackup: boolean;
    requiresExternalDataAcknowledgement: boolean;
  };
};

export type LoginInput = {
  addr: string;
  username: string;
  password: string;
};

export type ServerCompatibility = {
  daemonBuildVersion: string;
  apiContractId: string;
  featureContractVersions: Record<string, string>;
  enabledServices: string[];
};

export type PrincipalSession = {
  addr: string;
  principalId: string;
  username: string;
  compatibility?: ServerCompatibility;
};

export type ConnectionDiagnosticCheck = {
  id: string;
  label: string;
  status: "pass" | "warn" | "fail" | string;
  detail: string;
};

export type ConnectionDiagnosticsResponse = {
  addr: string;
  checks: ConnectionDiagnosticCheck[];
};
