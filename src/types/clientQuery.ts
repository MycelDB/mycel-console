import type { ServerCompatibility } from "./auth";

export type ClientQueryLoginInput = { addr: string; username: string; password: string };
export type ClientQuerySessionInfo = { addr: string; username: string; compatibility?: ServerCompatibility };
export type QueryParameterInput =
  | { kind: "value"; value: unknown }
  | { kind: "vector"; embeddingTypeId: string; vectorFloat32Le: number[] };
export type QueryResourceLimitsInput = {
  maximumRetrievalPaths?: number;
  maximumTermExpansions?: number;
  maximumPostingsOrIndexEntries?: number;
  maximumCandidatesExamined?: number;
  maximumVectorsScored?: number;
  maximumGraphStartNodes?: number;
  maximumNodesLoaded?: number;
  maximumEdgesLoaded?: number;
  maximumAdjacencyCalls?: number;
  maximumIntermediateRows?: number;
  maximumOutputRows?: number;
  maximumRetainedMemoryBytes?: number;
  maximumParallelWorkers?: number;
  maximumTraversalDepth?: number;
  maximumExecutionMillis?: number;
};
export type QueryDiagnostics = {
  plan?: string;
  planner?: string;
  plannerVersion?: string;
  planKind?: string;
  indexes?: string[];
  fullScan?: boolean;
  explainOnly?: boolean;
  executableInSelectedTransaction?: boolean;
  gqlRetrievalExtensionVersion?: string;
  plannerResourcePolicyVersion?: string;
  resourceLimitEvidence?: unknown[];
  executionPreconditions?: Array<{ code: string; description: string; satisfied: boolean }>;
  planCacheStatistics?: { hits: string; misses: string; evictions: string; entries: string; retainedBytes: string } | null;
};
export type ExecuteGqlInput = { spaceId: string; domainId: string; query: string; parameters?: Record<string, QueryParameterInput>; resourceLimits?: QueryResourceLimitsInput; pageSize?: number; pageToken?: string; readWrite?: boolean };
export type ExecuteGqlResponse = { result: unknown; diagnostics: QueryDiagnostics | null };
export type ExplainGqlInput = { spaceId: string; domainId: string; query: string; parameters?: Record<string, QueryParameterInput>; resourceLimits?: QueryResourceLimitsInput; readWrite?: boolean };
export type ExplainGqlResponse = { diagnostics: QueryDiagnostics | null };
export type ExecuteGqlScriptInput = { spaceId: string; domainId: string; script: string; parameters?: Record<string, QueryParameterInput>; resourceLimits?: QueryResourceLimitsInput; pageSize?: number; stopOnError?: boolean; readWrite?: boolean };
export type ExecuteGqlScriptResponse = { statements: unknown[]; result: unknown };
export type ExecuteGraphQueryInput = { spaceId: string; domainId: string; queryJson: string; pageSize?: number; pageToken?: string };
export type ExecuteGraphQueryResponse = { rows: unknown; nextPageToken: string };
export type CreateBlobAttachmentInput = {
  spaceId: string;
  domainId: string;
  parentNodeId: string;
  fileName: string;
  mimeType?: string;
  content: number[];
  labels?: string[];
  properties?: Record<string, unknown>;
  meta?: Record<string, unknown>;
};
export type BlobAttachmentResponse = {
  node: unknown;
  blob: unknown;
  edge: unknown;
};
