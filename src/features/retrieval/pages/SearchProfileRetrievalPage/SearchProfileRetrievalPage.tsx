import {
  FormEvent,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
} from "react";
import { PageHeader } from "../../../../components/layout/PageHeader";
import {
  Alert,
  Button,
  Input,
  ResourceIdText,
  Select,
  Text,
  themeClasses,
} from "../../../../components/typography";
import {
  cancelSearchProfile as defaultCancel,
  continueSearchProfile as defaultContinue,
  executeSearchProfile as defaultExecute,
  explainSearchProfile as defaultExplain,
  listDomains as defaultListDomains,
  listSpaces as defaultListSpaces,
  normalizeAppError,
} from "../../../../services/adminService";
import type { AppError } from "../../../../types/auth";
import type {
  DomainInfo,
  ListDomainsInput,
  ListDomainsResponse,
} from "../../../../types/domains";
import type {
  ExecuteSearchProfileInput,
  ExplainRetrievalInfo,
  RetrievalPageInfo,
  SearchProfileParameterInput,
} from "../../../../types/retrieval";
import type {
  ListSpacesInput,
  ListSpacesResponse,
  SpaceInfo,
} from "../../../../types/spaces";
import {
  canUseCapability,
  type ConsolePrincipalContext,
} from "../../../console";

export type SearchProfileRetrievalPageProps = {
  listSpacesService?: (input?: ListSpacesInput) => Promise<ListSpacesResponse>;
  listDomainsService?: (
    input: ListDomainsInput,
  ) => Promise<ListDomainsResponse>;
  executeService?: (
    input: ExecuteSearchProfileInput,
  ) => Promise<RetrievalPageInfo>;
  continueService?: (input: {
    searchProfileSessionId: string;
  }) => Promise<RetrievalPageInfo>;
  cancelService?: (input: { searchProfileSessionId: string }) => Promise<void>;
  explainService?: (
    input: ExecuteSearchProfileInput,
  ) => Promise<ExplainRetrievalInfo>;
  principalContext?: ConsolePrincipalContext | null;
};

export function SearchProfileRetrievalPage({
  listSpacesService = defaultListSpaces,
  listDomainsService = defaultListDomains,
  executeService = defaultExecute,
  continueService = defaultContinue,
  cancelService = defaultCancel,
  explainService = defaultExplain,
  principalContext,
}: SearchProfileRetrievalPageProps) {
  const [spaces, setSpaces] = useState<SpaceInfo[]>([]);
  const [domains, setDomains] = useState<DomainInfo[]>([]);
  const [spaceId, setSpaceId] = useState("");
  const [domainId, setDomainId] = useState("");
  const [profileId, setProfileId] = useState("");
  const [versionId, setVersionId] = useState("");
  const [parametersJson, setParametersJson] = useState(
    '{"query":{"kind":"scalar","value":"graph recovery"}}',
  );
  const [exactRevision, setExactRevision] = useState("");
  const [pageSize, setPageSize] = useState(20);
  const [maximumCandidates, setMaximumCandidates] = useState("");
  const [maximumOutputRows, setMaximumOutputRows] = useState("");
  const [maximumExecutionMilliseconds, setMaximumExecutionMilliseconds] =
    useState("");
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
        if (!cancelled) {
          setSpaces(value.spaces);
          setSpaceId(value.spaces[0]?.spaceId || "");
        }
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
        if (!cancelled) {
          setDomains(value.domains);
          setDomainId(
            value.domains.find((domain) => domain.isDefault)?.domainId ||
              value.domains[0]?.domainId ||
              "",
          );
        }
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
      if (continuationRef.current)
        void cancelService({ searchProfileSessionId: continuationRef.current });
    },
    [cancelService],
  );

  function request(): ExecuteSearchProfileInput {
    const parameters = JSON.parse(parametersJson) as Record<
      string,
      SearchProfileParameterInput
    >;
    return {
      spaceId,
      domainId,
      searchProfileId: profileId.trim(),
      searchProfileVersionId: versionId.trim() || undefined,
      parameters,
      exactRevision: exactRevision.trim() || undefined,
      retrievalRequestId: crypto.randomUUID(),
      pageSize,
      executionLimits:
        maximumCandidates.trim() ||
        maximumOutputRows.trim() ||
        maximumExecutionMilliseconds.trim()
          ? {
              maximumCandidatesExamined: maximumCandidates.trim() || undefined,
              maximumOutputRows: maximumOutputRows.trim() || undefined,
              maximumExecutionMilliseconds: maximumExecutionMilliseconds.trim()
                ? Number(maximumExecutionMilliseconds)
                : undefined,
            }
          : undefined,
    };
  }

  async function execute(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setExplanation(null);
    try {
      if (continuationRef.current)
        await cancelService({
          searchProfileSessionId: continuationRef.current,
        });
      const value = await executeService(request());
      continuationRef.current = value.retrievalSessionId || "";
      setResponse(value);
    } catch (reason) {
      setError(normalizeAppError(reason, "Search Profile execution failed"));
    } finally {
      setLoading(false);
    }
  }

  async function explain() {
    setLoading(true);
    setError(null);
    try {
      setExplanation(await explainService(request()));
    } catch (reason) {
      setError(normalizeAppError(reason, "Unable to explain Search Profile"));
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
        searchProfileSessionId: continuationRef.current,
      });
      continuationRef.current = value.retrievalSessionId || "";
      setResponse((current) =>
        current
          ? { ...value, results: [...current.results, ...value.results] }
          : value,
      );
    } catch (reason) {
      setError(normalizeAppError(reason, "Unable to continue Search Profile"));
    } finally {
      setLoading(false);
    }
  }

  async function cancel() {
    if (!continuationRef.current) return;
    setLoading(true);
    try {
      await cancelService({ searchProfileSessionId: continuationRef.current });
      continuationRef.current = "";
      setResponse((current) =>
        current
          ? { ...current, hasMore: false, retrievalSessionId: undefined }
          : current,
      );
    } catch (reason) {
      setError(
        normalizeAppError(
          reason,
          "Unable to cancel Search Profile continuation",
        ),
      );
    } finally {
      setLoading(false);
    }
  }

  const canExplain = canUseCapability(principalContext, "retrieval.explain");
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Search"
        title="Search Profiles"
        description="Execute one immutable profile version or pin the active version before retrieval."
      />
      <Alert variant="info" title="Immutable execution contract">
        Profiles execute exact retrieval only. Explain resolves metadata and
        parameters without graph-data, index, vector, provider, mutation, or
        budget work.
      </Alert>
      {error ? (
        <Alert variant="error" title={error.reason || "Search Profile failed"}>
          {error.message}
        </Alert>
      ) : null}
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
          <LabeledInput
            label="Search Profile ID"
            value={profileId}
            onChange={(event) => setProfileId(event.target.value)}
            required
          />
          <LabeledInput
            label="Version ID (optional; active version is pinned when omitted)"
            value={versionId}
            onChange={(event) => setVersionId(event.target.value)}
          />
          <div className="md:col-span-2">
            <LabeledInput
              label="Typed parameters (JSON)"
              description='Each value is {"kind":"scalar","value":...} or {"kind":"typedVector","embeddingTypeId":"...","vectorComponents":[...]}. Values are cleared from local continuation state.'
              value={parametersJson}
              onChange={(event) => setParametersJson(event.target.value)}
              required
            />
          </div>
          <LabeledInput
            label="Exact revision (optional)"
            value={exactRevision}
            onChange={(event) => setExactRevision(event.target.value)}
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
            label="Maximum candidates examined (optional)"
            value={maximumCandidates}
            onChange={(event) => setMaximumCandidates(event.target.value)}
          />
          <LabeledInput
            label="Maximum output rows (optional)"
            value={maximumOutputRows}
            onChange={(event) => setMaximumOutputRows(event.target.value)}
          />
          <LabeledInput
            label="Maximum execution milliseconds (optional)"
            type="number"
            min={1}
            max={30000}
            value={maximumExecutionMilliseconds}
            onChange={(event) =>
              setMaximumExecutionMilliseconds(event.target.value)
            }
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="submit"
            disabled={loading || !spaceId || !domainId || !profileId.trim()}
          >
            {loading ? "Working…" : "Execute profile"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={loading || !canExplain || !profileId.trim()}
            onClick={explain}
          >
            Explain without executing
          </Button>
        </div>
      </form>
      {explanation ? (
        <section
          className={`rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} space-y-3 p-5`}
        >
          <h2 className={`text-lg font-semibold ${themeClasses.text.heading}`}>
            Resolved profile plan
          </h2>
          <Text>
            <ResourceIdText value={explanation.resolvedSearchProfileId} /> /{" "}
            <ResourceIdText
              value={explanation.resolvedSearchProfileVersionId}
            />
          </Text>
          <Text intent="muted">
            Fingerprint{" "}
            {explanation.resolvedSearchProfileStructuralFingerprintHex ||
              "unavailable"}
            ; provider required:{" "}
            {explanation.providerInvocationRequiredAtExecution ? "yes" : "no"}.
          </Text>
          {explanation.operators.map((operator) => (
            <Text key={operator.operatorId}>
              {operator.kind} · {operator.estimatedItems} items
            </Text>
          ))}
        </section>
      ) : null}
      {response ? (
        <section
          className={`rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} space-y-3 p-5`}
        >
          <h2 className={`text-lg font-semibold ${themeClasses.text.heading}`}>
            Profile results
          </h2>
          <Text>
            <ResourceIdText value={response.searchProfileId} /> /{" "}
            <ResourceIdText value={response.searchProfileVersionId} />; served
            revision {response.servedRevision || "—"}
          </Text>
          <div className="space-y-2">
            {response.results.map((result) => (
              <div
                key={`${result.entityKind}:${result.entityId}`}
                className={`rounded-lg border ${themeClasses.border.default} p-3`}
              >
                <ResourceIdText value={result.entityId} />
                <Text intent="muted">
                  Rank {result.rank}; fused score {result.score}; paths{" "}
                  {result.pathEvidence
                    .map(
                      (path) =>
                        `${path.pathId}:${path.reciprocalRankContribution}`,
                    )
                    .join(", ") || "none"}
                </Text>
              </div>
            ))}
          </div>
          {response.hasMore ? (
            <div className="flex gap-2">
              <Button type="button" disabled={loading} onClick={nextPage}>
                Load next page
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={loading}
                onClick={cancel}
              >
                Cancel continuation
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

type LabeledInputProps = ComponentProps<typeof Input> & {
  label: string;
  description?: string;
};
function LabeledInput({ label, description, ...props }: LabeledInputProps) {
  return (
    <label className={`space-y-1 text-sm ${themeClasses.text.body}`}>
      <span>{label}</span>
      {description ? <Text intent="muted">{description}</Text> : null}
      <Input {...props} />
    </label>
  );
}
