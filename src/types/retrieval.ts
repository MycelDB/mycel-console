import type { AppError } from "./auth";

export type RetrievalQueryMode = "typedVector" | "naturalLanguage" | "lexical";

export type LexicalExpressionInput =
  | { kind: "term"; value: string }
  | { kind: "phrase"; value: string }
  | { kind: "and"; children: LexicalExpressionInput[] }
  | { kind: "or"; children: LexicalExpressionInput[] }
  | { kind: "not"; child: LexicalExpressionInput }
  | { kind: "field"; lexicalFieldId: string; child: LexicalExpressionInput }
  | { kind: "keyword"; lexicalFieldId: string; value: string };
export type RetrievalFreshnessPolicy = "currentOnly" | "allowStale";
export type RetrievalCoveragePolicy =
  "indexOnly" | "snapshotComplete" | "waitForIndex";
export type RetrievalAccuracyPolicy = "exact" | "approximate" | "auto";
export type RetrievalPartialResultPolicy = "disallow" | "allow";

export type RetrievalBudgetInput = {
  maximumPendingRevisionSpan?: string;
  maximumPendingExactVectors?: string;
  maximumFullFallbackPopulation?: string;
  maximumAuthoritativeVectorBytes?: string;
  maximumWorkingMemoryBytes?: string;
  maximumQueryLocalLexicalDocuments?: string;
  maximumLexicalSourceBytes?: string;
  maximumLexicalFallbackDocuments?: string;
  maximumWaitMilliseconds?: number;
};

export type ExecuteExactRetrievalInput = {
  spaceId: string;
  domainId: string;
  queryMode: RetrievalQueryMode;
  queryText?: string;
  vectorComponents?: number[];
  embeddingTypeId?: string;
  embeddingDefinitionVersionId?: string;
  inferenceProfileVersionId?: string;
  lexicalExpression?: LexicalExpressionInput;
  projectionIds?: string[];
  indexId?: string;
  indexVersionId?: string;
  limit: number;
  minimumScore?: number;
  pageSize: number;
  freshness: RetrievalFreshnessPolicy;
  coverage: RetrievalCoveragePolicy;
  accuracy: RetrievalAccuracyPolicy;
  partialResults: RetrievalPartialResultPolicy;
  budget?: RetrievalBudgetInput;
  exactRevision?: string;
  retrievalRequestId: string;
};

export type RetrievalResultInfo = {
  entityKind: string;
  entityId: string;
  score: number;
  rank: number;
  freshness: string;
  embeddingId: string;
  embeddingSetId: string;
  embeddingDefinitionVersionId: string;
  indexId: string;
  indexVersionId: string;
  indexGenerationId: string;
  metric: string;
  rawMetricValue: number;
  rawMetricOrientation: string;
  lexicalDocumentId: string;
  projectionId: string;
  rankingAlgorithm: string;
  matchedLexicalFieldIds: string[];
};

export type RetrievalPathEvidenceInfo = {
  pathId: string;
  kind: string;
  indexId: string;
  indexVersionId: string;
  indexGenerationId: string;
  baseRevision?: string;
  searchableRevision?: string;
  durableRevision?: string;
  statisticsRevision?: string;
  fallback: string;
  missingDerivedData: string;
  outstandingWork: string;
  partial: boolean;
  truncated: boolean;
};

export type RetrievalPageInfo = {
  results: RetrievalResultInfo[];
  requestedRevision?: string;
  servedRevision?: string;
  visibleRevision?: string;
  requestedCoverage: string;
  achievedCoverage: string;
  requestedAccuracy: string;
  achievedAccuracy: string;
  fallback: string;
  paths: RetrievalPathEvidenceInfo[];
  partial: boolean;
  truncated: boolean;
  candidatesExamined: string;
  vectorsScored: string;
  authoritativeVectorBytesRead: string;
  pendingRevisionsProcessed: string;
  lexicalDocumentsAnalyzed: string;
  lexicalSourceBytesRead: string;
  postingsDecoded: string;
  retainedMemoryBytes: string;
  elapsedMilliseconds: string;
  hasMore: boolean;
  retrievalSessionId?: string;
};

export type ContinueExactRetrievalInput = {
  retrievalSessionId: string;
};

export type ExplainExactRetrievalInput = ExecuteExactRetrievalInput;

export type ExplainRetrievalInfo = {
  operators: Array<{
    operatorId: string;
    kind: string;
    estimatedItems: string;
    estimatedBytes: string;
    properties: Record<string, string>;
  }>;
  preconditions: Array<{
    code: string;
    description: string;
    satisfied: boolean;
  }>;
  requestedCoverage: string;
  requestedAccuracy: string;
  plannedFallback: string;
  resolvedIndexId: string;
  resolvedIndexVersionId: string;
  resolvedEmbeddingDefinitionVersionId: string;
  resolvedInferenceProfileVersionId: string;
  providerInvocationRequiredAtExecution: boolean;
  executableInSelectedTransaction: boolean;
};

export type RetrievalFailure = AppError;
