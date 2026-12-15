export type RetrievalStorageAction =
  | "validate"
  | "rebuildDerived"
  | "archiveAmbiguousLegacy"
  | "resetAuthoritativeEmbeddings";

export type RetrievalStorageScopeInput = Readonly<{
  spaceId: string;
  domainId: string;
}>;

export type RetrievalStorageDiagnostic = Readonly<{
  code: string;
  severity: string;
  message: string;
}>;

export type RetrievalStorageItem = Readonly<{
  itemId: string;
  classification: string;
  kind: string;
  state: string;
  resourceId: string;
  versionId: string;
  nodeId: string;
  formatId: string;
  regenerable: boolean;
  externallyGenerated: boolean;
  diagnostics: RetrievalStorageDiagnostic[];
}>;

export type RetrievalStorageInspection = Readonly<{
  inspectionHandle: string;
  inspectedRevision?: string;
  readinessBlocked: boolean;
  items: RetrievalStorageItem[];
  diagnostics: RetrievalStorageDiagnostic[];
  inspectTime: string;
}>;

export type RetrievalStorageRequirements = Readonly<{
  requiresDomainQuiescence: boolean;
  requiresVerifiedBackup: boolean;
  requiresExternalDataAcknowledgement: boolean;
  developmentOnly: boolean;
}>;

export type RetrievalStoragePlan = Readonly<{
  planHandle: string;
  planId: string;
  action: RetrievalStorageAction | "unspecified";
  baseRevision?: string;
  selectedItemIds: string[];
  consequences: string[];
  requirements: RetrievalStorageRequirements;
  diagnostics: RetrievalStorageDiagnostic[];
  applicable: boolean;
  expireTime: string;
  requiredConfirmation: string;
}>;

export type RetrievalStorageOperation = Readonly<{
  operationId: string;
  operationType: string;
  state: string;
  completedUnits: string;
  totalUnits: string;
  unit: string;
  stage: string;
  cancellable: boolean;
  logicalIntentRevision?: string;
  terminalReason: string;
  retryDisposition: string;
  createTime: string;
  updateTime: string;
}>;

export type PlanRetrievalStorageInput = Readonly<{
  inspectionHandle: string;
  action: RetrievalStorageAction;
  selectedItemIds: string[];
}>;

export type ApplyRetrievalStorageInput = Readonly<{
  planHandle: string;
  confirmation: string;
  idempotencyKey: string;
  verifiedBackupSetId?: string;
  acknowledgeExternalDataCannotBeRegenerated: boolean;
}>;

export type RetrievalStorageOperationInput = RetrievalStorageScopeInput &
  Readonly<{ operationId: string }>;
