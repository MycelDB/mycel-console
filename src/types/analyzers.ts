export type AnalyzerParameterValue = string | number | boolean | string[];

export type AnalyzerComponentInput = Readonly<{
  componentId?: string;
  implementation: string;
  parameters?: Record<string, AnalyzerParameterValue>;
}>;

export type AnalyzerPipelineInput = Readonly<{
  characterFilters?: AnalyzerComponentInput[];
  tokenizer: AnalyzerComponentInput;
  tokenFilters?: AnalyzerComponentInput[];
  emitPositions?: boolean;
  emitOffsets?: boolean;
  offsetUnit?: string;
}>;

export type ManagedAnalyzerInfo = Readonly<{
  analyzerId: string;
  spaceId: string;
  domainId: string;
  key: string;
  displayName: string;
  description: string;
  activeVersionId: string;
  builtIn: boolean;
  labels: Record<string, string>;
  createTime: string;
  updateTime: string;
  deleteTime: string;
}>;

export type AnalyzerComponentInfo = Readonly<{
  componentId: string;
  kind: string;
  implementation: string;
  parameters: Record<string, AnalyzerParameterValue>;
}>;

export type AnalyzerPipelineInfo = Readonly<{
  characterFilters: AnalyzerComponentInfo[];
  tokenizer: AnalyzerComponentInfo | null;
  tokenFilters: AnalyzerComponentInfo[];
  emitPositions: boolean;
  emitOffsets: boolean;
  offsetUnit: string;
}>;

export type AnalyzerDiagnosticInfo = Readonly<{
  code: string;
  severity: string;
  path: string;
  message: string;
  metadata: Record<string, string>;
}>;

export type ManagedAnalyzerVersionInfo = Readonly<{
  analyzerVersionId: string;
  analyzerId: string;
  version: string;
  spaceId: string;
  domainId: string;
  indexPipeline: AnalyzerPipelineInfo;
  searchPipeline: AnalyzerPipelineInfo;
  lifecycle: string;
  readiness: string;
  diagnostics: AnalyzerDiagnosticInfo[];
  createRevision: string;
  createTime: string;
  updateTime: string;
}>;

export type AnalyzerUsageInfo = Readonly<{
  resourceType: string;
  resourceId: string;
  versionId: string;
  spaceId: string;
  domainId: string;
  usageKind: string;
  ownerRevision: string;
  createTime: string;
}>;

export type AnalyzerOperationInfo = Readonly<{
  operationId: string;
  operationType: string;
  state: string;
  logicalIntentRevision: string;
}>;

export type ManagedAnalyzerVersionMutationResponse = Readonly<{
  analyzer: ManagedAnalyzerInfo | null;
  analyzerVersion: ManagedAnalyzerVersionInfo | null;
  operation: AnalyzerOperationInfo | null;
}>;

export type ListManagedAnalyzersInput = Readonly<{
  spaceId: string;
  domainId: string;
  includeDeleted?: boolean;
}>;

export type CreateManagedAnalyzerInput = Readonly<{
  spaceId: string;
  domainId: string;
  analyzerId: string;
  key: string;
  displayName: string;
  description?: string;
  labels?: Record<string, string>;
  idempotencyKey: string;
}>;

export type ManagedAnalyzerVersionsInput = Readonly<{
  spaceId: string;
  domainId: string;
  analyzerId: string;
}>;

export type CreateManagedAnalyzerVersionInput = Readonly<{
  spaceId: string;
  domainId: string;
  analyzerId: string;
  analyzerVersionId: string;
  indexPipeline: AnalyzerPipelineInput;
  searchPipeline: AnalyzerPipelineInput;
  idempotencyKey: string;
}>;

export type ManagedAnalyzerVersionActionInput = Readonly<{
  spaceId: string;
  domainId: string;
  analyzerVersionId: string;
  action: "activate" | "deprecate" | "reactivate" | "retire";
  reason?: string;
  idempotencyKey: string;
}>;

export type DeleteManagedAnalyzerInput = Readonly<{
  spaceId: string;
  domainId: string;
  analyzerId: string;
  idempotencyKey: string;
}>;

export type ManagedAnalyzerUsageInput = Readonly<{
  spaceId: string;
  domainId: string;
  analyzerId: string;
  analyzerVersionId?: string;
}>;
