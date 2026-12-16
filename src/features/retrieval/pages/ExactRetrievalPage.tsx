import {
  FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
} from "react";
import { PageHeader } from "../../../components/layout/PageHeader";
import {
  Alert,
  Button,
  Input,
  ResourceIdText,
  Select,
  Text,
  themeClasses,
} from "../../../components/typography";
import {
  cancelExactRetrieval as defaultCancel,
  continueExactRetrieval as defaultContinue,
  executeExactRetrieval as defaultExecute,
  explainExactRetrieval as defaultExplain,
  listDomains as defaultListDomains,
  listSpaces as defaultListSpaces,
  normalizeAppError,
} from "../../../services/adminService";
import type { AppError } from "../../../types/auth";
import type {
  DomainInfo,
  ListDomainsInput,
  ListDomainsResponse,
} from "../../../types/domains";
import type {
  ExecuteExactRetrievalInput,
  ExplainRetrievalInfo,
  LexicalExpressionInput,
  RetrievalPageInfo,
  RetrievalQueryMode,
} from "../../../types/retrieval";
import type {
  ListSpacesInput,
  ListSpacesResponse,
  SpaceInfo,
} from "../../../types/spaces";
import { canUseCapability, type ConsolePrincipalContext } from "../../console";

export type ExactRetrievalPageProps = {
  listSpacesService?: (input?: ListSpacesInput) => Promise<ListSpacesResponse>;
  listDomainsService?: (
    input: ListDomainsInput,
  ) => Promise<ListDomainsResponse>;
  executeService?: (
    input: ExecuteExactRetrievalInput,
  ) => Promise<RetrievalPageInfo>;
  continueService?: (input: {
    retrievalSessionId: string;
  }) => Promise<RetrievalPageInfo>;
  cancelService?: (input: { retrievalSessionId: string }) => Promise<void>;
  explainService?: (
    input: ExecuteExactRetrievalInput,
  ) => Promise<ExplainRetrievalInfo>;
  principalContext?: ConsolePrincipalContext | null;
};

export function ExactRetrievalPage({
  listSpacesService = defaultListSpaces,
  listDomainsService = defaultListDomains,
  executeService = defaultExecute,
  continueService = defaultContinue,
  cancelService = defaultCancel,
  explainService = defaultExplain,
  principalContext,
}: ExactRetrievalPageProps) {
  const [spaces, setSpaces] = useState<SpaceInfo[]>([]);
  const [domains, setDomains] = useState<DomainInfo[]>([]);
  const [spaceId, setSpaceId] = useState("");
  const [domainId, setDomainId] = useState("");
  const [queryMode, setQueryMode] =
    useState<RetrievalQueryMode>("naturalLanguage");
  const [queryText, setQueryText] = useState("");
  const [vectorComponents, setVectorComponents] = useState("");
  const [lexicalExpressionJson, setLexicalExpressionJson] = useState(
    '{"kind":"term","value":"graph"}',
  );
  const [projectionIds, setProjectionIds] = useState("");
  const [embeddingTypeId, setEmbeddingTypeId] = useState("");
  const [embeddingDefinitionVersionId, setEmbeddingDefinitionVersionId] =
    useState("");
  const [inferenceProfileVersionId, setInferenceProfileVersionId] =
    useState("");
  const [indexId, setIndexId] = useState("");
  const [indexVersionId, setIndexVersionId] = useState("");
  const [coverage, setCoverage] =
    useState<ExecuteExactRetrievalInput["coverage"]>("snapshotComplete");
  const [accuracy, setAccuracy] =
    useState<ExecuteExactRetrievalInput["accuracy"]>("exact");
  const [freshness, setFreshness] =
    useState<ExecuteExactRetrievalInput["freshness"]>("currentOnly");
  const [partialResults, setPartialResults] =
    useState<ExecuteExactRetrievalInput["partialResults"]>("disallow");
  const [limit, setLimit] = useState(20);
  const [pageSize, setPageSize] = useState(20);
  const [minimumScore, setMinimumScore] = useState("");
  const [exactRevision, setExactRevision] = useState("");
  const [maximumWaitMilliseconds, setMaximumWaitMilliseconds] = useState("");
  const [response, setResponse] = useState<RetrievalPageInfo | null>(null);
  const [explanation, setExplanation] = useState<ExplainRetrievalInfo | null>(
    null,
  );
  const [error, setError] = useState<AppError | null>(null);
  const [loading, setLoading] = useState(false);
  const continuationRef = useRef("");

  useEffect(() => {
    let cancelled = false;
    listSpacesService({ pageSize: 100 })
      .then((value) => {
        if (cancelled) return;
        setSpaces(value.spaces);
        setSpaceId(value.spaces[0]?.spaceId || "");
      })
      .catch(
        (reason) =>
          !cancelled &&
          setError(normalizeAppError(reason, "Unable to load spaces")),
      );
    return () => {
      cancelled = true;
    };
  }, [listSpacesService]);

  useEffect(() => {
    let cancelled = false;
    setDomains([]);
    setDomainId("");
    if (!spaceId)
      return () => {
        cancelled = true;
      };
    listDomainsService({ spaceId, pageSize: 100, includeSystem: false })
      .then((value) => {
        if (cancelled) return;
        setDomains(value.domains);
        setDomainId(
          value.domains.find((domain) => domain.isDefault)?.domainId ||
            value.domains[0]?.domainId ||
            "",
        );
      })
      .catch(
        (reason) =>
          !cancelled &&
          setError(normalizeAppError(reason, "Unable to load domains")),
      );
    return () => {
      cancelled = true;
    };
  }, [listDomainsService, spaceId]);

  useEffect(
    () => () => {
      if (continuationRef.current) {
        void cancelService({ retrievalSessionId: continuationRef.current });
      }
    },
    [cancelService],
  );

  const canExplain = canUseCapability(principalContext, "retrieval.explain");
  const selectedSpace = useMemo(
    () => spaces.find((value) => value.spaceId === spaceId),
    [spaceId, spaces],
  );
  const selectedDomain = useMemo(
    () => domains.find((value) => value.domainId === domainId),
    [domainId, domains],
  );

  function request(): ExecuteExactRetrievalInput {
    const components =
      queryMode === "typedVector" ? parseVector(vectorComponents) : undefined;
    const lexicalExpression =
      queryMode === "lexical"
        ? (JSON.parse(lexicalExpressionJson) as LexicalExpressionInput)
        : undefined;
    return {
      spaceId,
      domainId,
      queryMode,
      queryText: queryMode === "naturalLanguage" ? queryText.trim() : undefined,
      vectorComponents: components,
      embeddingTypeId:
        queryMode === "typedVector" ? embeddingTypeId.trim() : undefined,
      embeddingDefinitionVersionId: embeddingDefinitionVersionId.trim(),
      inferenceProfileVersionId:
        queryMode === "naturalLanguage"
          ? inferenceProfileVersionId.trim()
          : undefined,
      lexicalExpression,
      projectionIds:
        queryMode === "lexical"
          ? projectionIds
              .split(",")
              .map((value) => value.trim())
              .filter(Boolean)
          : undefined,
      indexId: indexId.trim() || undefined,
      indexVersionId: indexVersionId.trim() || undefined,
      limit,
      minimumScore: minimumScore.trim() ? Number(minimumScore) : undefined,
      pageSize,
      freshness,
      coverage,
      accuracy: queryMode === "lexical" && accuracy === "approximate" ? "exact" : accuracy,
      partialResults,
      budget: maximumWaitMilliseconds.trim()
        ? { maximumWaitMilliseconds: Number(maximumWaitMilliseconds) }
        : undefined,
      exactRevision: exactRevision.trim() || undefined,
      retrievalRequestId: crypto.randomUUID(),
    };
  }

  async function execute(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setExplanation(null);
    try {
      if (continuationRef.current)
        await cancelService({ retrievalSessionId: continuationRef.current });
      const value = await executeService(request());
      continuationRef.current = value.retrievalSessionId || "";
      setResponse(value);
    } catch (reason) {
      setError(normalizeAppError(reason, "Exact retrieval failed"));
    } finally {
      setQueryText("");
      setVectorComponents("");
      setLoading(false);
    }
  }

  async function explain() {
    setLoading(true);
    setError(null);
    try {
      setExplanation(await explainService(request()));
    } catch (reason) {
      setError(normalizeAppError(reason, "Unable to explain retrieval"));
    } finally {
      setLoading(false);
    }
  }

  async function cancelRetainedPagination() {
    if (!continuationRef.current) return;
    setLoading(true);
    try {
      await cancelService({ retrievalSessionId: continuationRef.current });
      continuationRef.current = "";
      setResponse((current) =>
        current
          ? { ...current, hasMore: false, retrievalSessionId: undefined }
          : current,
      );
    } catch (reason) {
      setError(
        normalizeAppError(reason, "Unable to cancel retained pagination"),
      );
    } finally {
      setLoading(false);
    }
  }

  async function nextPage() {
    if (!continuationRef.current) return;
    setLoading(true);
    setError(null);
    try {
      const value = await continueService({
        retrievalSessionId: continuationRef.current,
      });
      continuationRef.current = value.retrievalSessionId || "";
      setResponse((current) =>
        current
          ? { ...value, results: [...current.results, ...value.results] }
          : value,
      );
    } catch (reason) {
      setError(normalizeAppError(reason, "Unable to continue retrieval"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Search"
        title="Typed Retrieval"
        description="Run vector or exact lexical retrieval with explicit freshness, coverage, accuracy, and partial-result policies."
      />
      <Alert variant="info" title="Execution contract">
        Typed vectors and lexical expressions never invoke inference.
        Natural-language vector execution may invoke the selected managed
        profile once. Explain is read-only and side-effect free.
      </Alert>
      {error ? <RetrievalErrorPanel error={error} /> : null}
      <form
        className={`rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} space-y-5 p-5`}
        onSubmit={execute}
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Select
            label="Space"
            value={spaceId}
            onChange={setSpaceId}
            placeholder="Select a space"
            options={spaces.map((space) => ({
              value: space.spaceId,
              label: space.name,
            }))}
          />
          <Select
            label="Domain"
            value={domainId}
            onChange={setDomainId}
            placeholder="Select a domain"
            options={domains.map((domain) => ({
              value: domain.domainId,
              label: domain.name,
            }))}
          />
          <Select
            label="Input"
            value={queryMode}
            onChange={(value) => setQueryMode(value as RetrievalQueryMode)}
            options={[
              { value: "naturalLanguage", label: "Natural language" },
              { value: "typedVector", label: "Typed vector" },
              { value: "lexical", label: "Typed lexical expression" },
            ]}
          />
          {queryMode !== "lexical" ? (
            <LabeledInput
              label={
                queryMode === "naturalLanguage"
                  ? "Embedding definition version ID"
                  : "Embedding definition version ID (optional with index)"
              }
              value={embeddingDefinitionVersionId}
              onChange={(event) =>
                setEmbeddingDefinitionVersionId(event.target.value)
              }
              required={queryMode === "naturalLanguage"}
            />
          ) : null}
          {queryMode === "naturalLanguage" ? (
            <>
              <LabeledInput
                label="Query text"
                value={queryText}
                onChange={(event) => setQueryText(event.target.value)}
                required
              />
              <LabeledInput
                label="Inference profile version ID"
                value={inferenceProfileVersionId}
                onChange={(event) =>
                  setInferenceProfileVersionId(event.target.value)
                }
                required
              />
            </>
          ) : queryMode === "typedVector" ? (
            <>
              <LabeledInput
                label="Float32 components"
                description="Comma-separated finite values. Components are encoded as exact little-endian Float32 bytes inside the desktop boundary."
                value={vectorComponents}
                onChange={(event) => setVectorComponents(event.target.value)}
                required
              />
              <LabeledInput
                label="Embedding type ID"
                value={embeddingTypeId}
                onChange={(event) => setEmbeddingTypeId(event.target.value)}
                required
              />
            </>
          ) : (
            <>
              <LabeledInput
                label="Typed lexical expression (JSON)"
                description='Examples: {"kind":"term","value":"graph"}; {"kind":"field","lexicalFieldId":"title","child":{"kind":"phrase","value":"knowledge graph"}}'
                value={lexicalExpressionJson}
                onChange={(event) => setLexicalExpressionJson(event.target.value)}
                required
              />
              <LabeledInput
                label="Projection IDs (optional)"
                description="Comma-separated immutable projection IDs."
                value={projectionIds}
                onChange={(event) => setProjectionIds(event.target.value)}
              />
            </>
          )}
          <LabeledInput
            label={queryMode === "lexical" ? "Index ID" : "Index ID (optional)"}
            value={indexId}
            onChange={(event) => setIndexId(event.target.value)}
          />
          <LabeledInput
            label="Index version ID (optional)"
            value={indexVersionId}
            onChange={(event) => setIndexVersionId(event.target.value)}
          />
          <Select
            label="Coverage"
            value={coverage}
            onChange={(value) =>
              setCoverage(value as ExecuteExactRetrievalInput["coverage"])
            }
            options={[
              {
                value: "indexOnly",
                label: "Index only",
                hint: "never wait or fall back",
              },
              {
                value: "waitForIndex",
                label: "Wait for index",
                hint: "bounded wait only",
              },
              {
                value: "snapshotComplete",
                label: "Snapshot complete",
                hint: "prove authorized coverage",
              },
            ]}
          />
          <Select
            label="Accuracy"
            value={accuracy}
            onChange={(value) =>
              setAccuracy(value as ExecuteExactRetrievalInput["accuracy"])
            }
            options={
              queryMode === "lexical"
                ? [
                    { value: "exact", label: "Exact" },
                    { value: "auto", label: "Auto (resolves exact)" },
                  ]
                : [
                    { value: "exact", label: "Exact" },
                    { value: "approximate", label: "Approximate" },
                    { value: "auto", label: "Auto" },
                  ]
            }
          />
          <Select
            label="Freshness"
            value={freshness}
            onChange={(value) =>
              setFreshness(value as ExecuteExactRetrievalInput["freshness"])
            }
            options={[
              { value: "currentOnly", label: "Current only" },
              { value: "allowStale", label: "Allow stale" },
            ]}
          />
          <Select
            label="Partial results"
            value={partialResults}
            onChange={(value) =>
              setPartialResults(
                value as ExecuteExactRetrievalInput["partialResults"],
              )
            }
            options={[
              { value: "disallow", label: "Disallow" },
              { value: "allow", label: "Allow" },
            ]}
          />
          <LabeledInput
            label="Exact revision (optional)"
            value={exactRevision}
            onChange={(event) => setExactRevision(event.target.value)}
          />
          <LabeledInput
            label="Result limit"
            type="number"
            min={1}
            max={10000}
            value={limit}
            onChange={(event) => setLimit(Number(event.target.value))}
          />
          <LabeledInput
            label="Page size"
            type="number"
            min={1}
            max={10000}
            value={pageSize}
            onChange={(event) => setPageSize(Number(event.target.value))}
          />
          <LabeledInput
            label="Minimum score (optional)"
            type="number"
            step="any"
            value={minimumScore}
            onChange={(event) => setMinimumScore(event.target.value)}
          />
          <LabeledInput
            label="Maximum wait in milliseconds (optional)"
            type="number"
            min={0}
            max={30000}
            value={maximumWaitMilliseconds}
            onChange={(event) => setMaximumWaitMilliseconds(event.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={loading || !spaceId || !domainId}>
            {loading ? "Working…" : "Execute"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={loading || !canExplain}
            onClick={explain}
          >
            Explain without executing
          </Button>
        </div>
      </form>
      {explanation ? <ExplainPanel value={explanation} /> : null}
      {response ? (
        <ResultsPanel
          value={response}
          loading={loading}
          onNext={nextPage}
          onCancel={cancelRetainedPagination}
        />
      ) : null}
      <Text intent="muted">
        Scope: {selectedSpace?.name || "—"} / {selectedDomain?.name || "—"}
      </Text>
    </div>
  );
}

function RetrievalErrorPanel({ error }: { error: AppError }) {
  return (
    <Alert variant="error" title={error.reason || "Retrieval failed"}>
      <div className="space-y-2">
        <Text>{error.message}</Text>
        {error.retrieval ? (
          <Text intent="muted">
            Requested {error.retrieval.requestedCoverage} /{" "}
            {error.retrieval.requestedAccuracy}; searchable revision{" "}
            {error.retrieval.searchableRevision || "unavailable"}; durable
            revision {error.retrieval.durableRevision || "unavailable"};
            fallback {error.retrieval.attemptedFallback}.
          </Text>
        ) : null}
        {error.limit ? (
          <Text intent="muted">
            Limit {error.limit.limitName}: requested {error.limit.requested},
            effective {error.limit.effectiveLimit} {error.limit.unit}.
          </Text>
        ) : null}
        {error.retryDisposition ? (
          <Text intent="muted">
            Retry disposition: {error.retryDisposition}
          </Text>
        ) : null}
      </div>
    </Alert>
  );
}

function ExplainPanel({ value }: { value: ExplainRetrievalInfo }) {
  return (
    <section
      className={`rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} space-y-3 p-5`}
    >
      <h2 className={`text-lg font-semibold ${themeClasses.text.heading}`}>
        Read-only plan
      </h2>
      <Text>
        Coverage {value.requestedCoverage}; accuracy {value.requestedAccuracy};
        planned fallback {value.plannedFallback}; provider required at execution:{" "}
        {value.providerInvocationRequiredAtExecution ? "yes" : "no"}.
      </Text>
      {value.preconditions.map((precondition) => (
        <Alert
          key={precondition.code}
          variant={precondition.satisfied ? "success" : "warning"}
          title={precondition.code}
        >
          {precondition.description}
        </Alert>
      ))}
      <ul className="space-y-2">
        {value.operators.map((operator) => (
          <li key={operator.operatorId}>
            <ResourceIdText value={operator.kind} /> — {operator.estimatedItems}{" "}
            items / {operator.estimatedBytes} bytes
          </li>
        ))}
      </ul>
    </section>
  );
}

function ResultsPanel({
  value,
  loading,
  onNext,
  onCancel,
}: {
  value: RetrievalPageInfo;
  loading: boolean;
  onNext: () => void;
  onCancel: () => void;
}) {
  return (
    <section
      className={`rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} space-y-4 p-5`}
    >
      <div>
        <h2 className={`text-lg font-semibold ${themeClasses.text.heading}`}>
          Results
        </h2>
        <Text intent="muted">
          Requested revision {value.requestedRevision || "latest"}; served{" "}
          {value.servedRevision || "—"}; coverage {value.achievedCoverage};
          accuracy {value.requestedAccuracy} → {value.achievedAccuracy}; fallback{" "}
          {value.fallback}; vectors scored {value.vectorsScored}; postings decoded{" "}
          {value.postingsDecoded}; lexical documents analyzed{" "}
          {value.lexicalDocumentsAnalyzed}.
        </Text>
      </div>
      {value.partial || value.truncated ? (
        <Alert variant="warning" title="Incomplete result evidence">
          Partial: {value.partial ? "yes" : "no"}; truncated:{" "}
          {value.truncated ? "yes" : "no"}.
        </Alert>
      ) : null}
      {value.paths.length ? (
        <div className="space-y-2">
          <h3 className={`font-medium ${themeClasses.text.heading}`}>
            Access paths
          </h3>
          {value.paths.map((path) => (
            <div
              key={path.pathId}
              className={`rounded-lg border ${themeClasses.border.default} p-3 text-sm`}
            >
              <ResourceIdText value={path.kind} />
              <div>
                Searchable revision {path.searchableRevision || "—"}; durable
                revision {path.durableRevision || "—"}; fallback {path.fallback}
                .
              </div>
              <div>
                Missing derived data {path.missingDerivedData}; outstanding work{" "}
                {path.outstandingWork}; partial {path.partial ? "yes" : "no"}.
              </div>
            </div>
          ))}
        </div>
      ) : null}
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left">
              <th className="p-2">Rank</th>
              <th className="p-2">Entity</th>
              <th className="p-2">Score</th>
              <th className="p-2">Freshness</th>
              <th className="p-2">Generation / lexical evidence</th>
            </tr>
          </thead>
          <tbody>
            {value.results.map((result) => (
              <tr
                key={`${result.entityKind}:${result.entityId}:${result.rank}`}
                className="border-t border-slate-800"
              >
                <td className="p-2">{result.rank}</td>
                <td className="p-2">
                  <ResourceIdText
                    value={`${result.entityKind}:${result.entityId}`}
                  />
                </td>
                <td className="p-2">{result.score}</td>
                <td className="p-2">{result.freshness}</td>
                <td className="p-2">
                  <ResourceIdText
                    value={result.indexGenerationId || "authoritative fallback"}
                  />
                  {result.lexicalDocumentId ? (
                    <div className={themeClasses.text.muted}>
                      Document {result.lexicalDocumentId}; projection{" "}
                      {result.projectionId}; ranking {result.rankingAlgorithm}; fields{" "}
                      {result.matchedLexicalFieldIds.join(", ") || "—"}
                    </div>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {value.hasMore ? (
        <div className="flex gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={loading}
            onClick={onNext}
          >
            Load next retained page
          </Button>
          <Button
            type="button"
            variant="danger"
            disabled={loading}
            onClick={onCancel}
          >
            Cancel retained pagination
          </Button>
        </div>
      ) : null}
    </section>
  );
}

function LabeledInput({
  label,
  description,
  ...props
}: ComponentProps<typeof Input> & { label: string; description?: string }) {
  return (
    <label className={`block text-sm font-medium ${themeClasses.text.primary}`}>
      {label}
      <Input className="mt-1" {...props} />
      {description ? (
        <span className={`mt-1 block text-xs ${themeClasses.text.muted}`}>
          {description}
        </span>
      ) : null}
    </label>
  );
}

function parseVector(value: string): number[] {
  const values = value.split(",").map((part) => Number(part.trim()));
  if (
    !values.length ||
    values.some((component) => !Number.isFinite(component))
  ) {
    throw new Error(
      "Typed vector components must be finite comma-separated numbers",
    );
  }
  return values;
}
