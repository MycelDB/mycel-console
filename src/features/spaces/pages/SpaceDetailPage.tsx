import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { PageHeader } from "../../../components/layout/PageHeader";
import {
  Button,
  Alert,
  ConfirmationDialog,
  errorMessage,
  DomainLabel,
  EnumBadge,
  formatEnumLabel,
  PrincipalLabel,
  ResourceIdText,
  Select,
  SpaceLabel,
  Tabs,
  Text,
  themeClasses,
  TableHead,
} from "../../../components/typography";
import { canUseCapability, type ConsolePrincipalContext } from "../../console";
import {
  AutomationRunDetails,
} from "../../intelligence/automations/components/AutomationRunDetails";
import { SchemaPlanController } from "../components/SchemaPlanController";
import {
  createBlobAttachment as defaultCreateBlobAttachment,
  createAutomation as defaultCreateAutomation,
  deleteAutomation as defaultDeleteAutomation,
  disableAutomation as defaultDisableAutomation,
  enableAutomation as defaultEnableAutomation,
  executeGql,
  executeGqlScript,
  explainGql,
  getAutomation as defaultGetAutomation,
  getAutomationRun as defaultGetAutomationRun,
  getClientQuerySession as defaultGetClientQuerySession,
  getDomainSchema as defaultGetDomainSchema,
  getSpace as defaultGetSpace,
  listAutomationInvocations as defaultListAutomationInvocations,
  listAutomations as defaultListAutomations,
  listDomains as defaultListDomains,
  listManagedInferenceProfiles as defaultListManagedInferenceProfiles,
  listPrincipals as defaultListPrincipals,
  lookupSpaceRoute as defaultLookupSpaceRoute,
  updateAutomation as defaultUpdateAutomation,
  validateAutomation as defaultValidateAutomation,
} from "../../../services/adminService";
import type {
  AutomationActionInput,
  AutomationDefinitionInfo,
  AutomationDefinitionInput,
  AutomationDefinitionSummaryInfo,
  AutomationInvocationSummaryInfo,
  AutomationRunInfo,
  DomainAutomationInput,
  GetAutomationRunInput,
  ListAutomationInvocationsInput,
  ListAutomationInvocationsResponseInfo,
  ListAutomationsResponseInfo,
  UpdateAutomationInput,
  ValidateAutomationInfo,
} from "../../../types/automations";
import type { PrincipalSession } from "../../../types/auth";
import type {
  BlobAttachmentResponse,
  ClientQuerySessionInfo,
  CreateBlobAttachmentInput,
  QueryParameterInput,
  QueryResourceLimitsInput,
} from "../../../types/clientQuery";
import type {
  LookupSpaceRouteInput,
  LookupSpaceRouteResult,
} from "../../../types/cluster";
import type {
  DomainInfo,
  ListDomainsInput,
  ListDomainsResponse,
} from "../../../types/domains";
import type {
  DomainSchemaInfo,
  GetDomainSchemaInput,
} from "../../../types/schemas";
import type {
  ListManagedInferenceProfilesInput,
  ManagedInferenceProfileInfo,
} from "../../../types/inferenceProfiles";
import type { SpaceInfo } from "../../../types/spaces";
import type {
  ListPrincipalsInput,
  ListPrincipalsResponse,
  PrincipalInfo as UserPrincipalInfo,
} from "../../../types/users";
import { SpaceStateBadge } from "../components/SpaceStateBadge";
import { QueryResultView } from "../components/QueryResultView";
import { displayNodeLabel, shortenId, type QueryGraphNode } from "../components/graphResultMapping";
import {
  ContextualIntelligenceLink,
  DetailCard,
  DetailList,
  DetailRow,
  formatTargetLabel,
  formatTimestamp,
  Metric,
  RecentInvocations,
} from "../components/SpaceDetailPrimitives";

export type SpaceDetailPageProps = {
  getSpaceService?: (spaceId: string) => Promise<SpaceInfo>;
  listDomainsService?: (
    input: ListDomainsInput,
  ) => Promise<ListDomainsResponse>;
  getDomainSchemaService?: (
    input: GetDomainSchemaInput,
  ) => Promise<DomainSchemaInfo>;
  lookupSpaceRouteService?: (
    input: LookupSpaceRouteInput,
  ) => Promise<LookupSpaceRouteResult>;
  listAutomationsService?: (
    input: DomainAutomationInput,
  ) => Promise<ListAutomationsResponseInfo>;
  getAutomationService?: (
    input: AutomationActionInput,
  ) => Promise<AutomationDefinitionInfo>;
  enableAutomationService?: (
    input: AutomationActionInput,
  ) => Promise<AutomationDefinitionInfo>;
  disableAutomationService?: (
    input: AutomationActionInput,
  ) => Promise<AutomationDefinitionInfo>;
  validateAutomationService?: (
    input: AutomationDefinitionInput,
  ) => Promise<ValidateAutomationInfo>;
  createAutomationService?: (
    input: AutomationDefinitionInput,
  ) => Promise<AutomationDefinitionInfo>;
  updateAutomationService?: (
    input: UpdateAutomationInput,
  ) => Promise<AutomationDefinitionInfo>;
  deleteAutomationService?: (input: AutomationActionInput) => Promise<void>;
  listAutomationInvocationsService?: (
    input: ListAutomationInvocationsInput,
  ) => Promise<ListAutomationInvocationsResponseInfo>;
  getAutomationRunService?: (
    input: GetAutomationRunInput,
  ) => Promise<AutomationRunInfo>;
  listManagedInferenceProfilesService?: (
    input: ListManagedInferenceProfilesInput,
  ) => Promise<ManagedInferenceProfileInfo[]>;
  listPrincipalsService?: (
    input?: ListPrincipalsInput,
  ) => Promise<ListPrincipalsResponse>;
  createBlobAttachmentService?: (
    input: CreateBlobAttachmentInput,
  ) => Promise<BlobAttachmentResponse>;
  getClientQuerySessionService?: () => Promise<ClientQuerySessionInfo | null>;
  principalContext?: ConsolePrincipalContext | null;
};

export function SpaceDetailPage({
  getSpaceService = defaultGetSpace,
  listDomainsService = defaultListDomains,
  getDomainSchemaService = defaultGetDomainSchema,
  lookupSpaceRouteService = defaultLookupSpaceRoute,
  listAutomationsService = defaultListAutomations,
  getAutomationService = defaultGetAutomation,
  enableAutomationService = defaultEnableAutomation,
  disableAutomationService = defaultDisableAutomation,
  validateAutomationService = defaultValidateAutomation,
  createAutomationService = defaultCreateAutomation,
  updateAutomationService = defaultUpdateAutomation,
  deleteAutomationService = defaultDeleteAutomation,
  listAutomationInvocationsService = defaultListAutomationInvocations,
  getAutomationRunService = defaultGetAutomationRun,
  listManagedInferenceProfilesService = defaultListManagedInferenceProfiles,
  listPrincipalsService = defaultListPrincipals,
  createBlobAttachmentService = defaultCreateBlobAttachment,
  getClientQuerySessionService = defaultGetClientQuerySession,
  principalContext,
}: SpaceDetailPageProps) {
  const { spaceId = "" } = useParams();
  const [space, setSpace] = useState<SpaceInfo | null>(null);
  const [principals, setPrincipals] = useState<UserPrincipalInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [domains, setDomains] = useState<DomainInfo[]>([]);
  const [domainsLoading, setDomainsLoading] = useState(true);
  const [domainsLoadingMore, setDomainsLoadingMore] = useState(false);
  const [domainsError, setDomainsError] = useState("");
  const [domainsNextPageToken, setDomainsNextPageToken] = useState("");
  const [includeSystemDomains, setIncludeSystemDomains] = useState(false);
  const [activeTab, setActiveTab] = useState<
    | "general"
    | "domains"
    | "schemas"
    | "automations"
    | "attachments"
    | "query"
  >("general");
  const [spaceRoute, setSpaceRoute] = useState<LookupSpaceRouteResult | null>(
    null,
  );
  const [spaceRouteError, setSpaceRouteError] = useState("");
  const [domainSchemas, setDomainSchemas] = useState<
    Record<string, DomainSchemaInfo | null>
  >({});
  const [schemaLoading, setSchemaLoading] = useState(false);
  const [schemaError, setSchemaError] = useState("");
  const [automationRows, setAutomationRows] = useState<
    Array<{ domain: DomainInfo; automation: AutomationDefinitionSummaryInfo }>
  >([]);
  const [automationInvocations, setAutomationInvocations] = useState<
    Record<string, AutomationInvocationSummaryInfo[]>
  >({});
  const [automationDetail, setAutomationDetail] = useState("");
  const [automationRunDetail, setAutomationRunDetail] =
    useState<AutomationRunInfo | null>(null);
  const [automationEditor, setAutomationEditor] = useState<{
    mode: "create" | "edit";
    domainId: string;
    automationId?: string;
    definitionJson: string;
  } | null>(null);
  const [automationProfiles, setAutomationProfiles] = useState<
    ManagedInferenceProfileInfo[]
  >([]);
  const [automationProfileId, setAutomationProfileId] = useState("");
  const [automationSaving, setAutomationSaving] = useState(false);
  const [automationLoading, setAutomationLoading] = useState(false);
  const [automationError, setAutomationError] = useState("");
  const canReadSchema = canUseCapability(principalContext, "schema.read");
  const canManageSchema = canUseCapability(principalContext, "schema.manage");
  const canManageAutomations = canUseCapability(
    principalContext,
    "automation.manage",
  );
  const canReadPrincipals = canUseCapability(
    principalContext,
    "identity.principal.read",
  );
  const principalById = useMemo(
    () =>
      new Map(
        principals.map((principal) => [principal.principalId, principal]),
      ),
    [principals],
  );

  const loadDomains = useCallback(
    async ({
      append = false,
      pageToken = "",
    }: { append?: boolean; pageToken?: string } = {}) => {
      if (!spaceId) return;
      setDomainsError("");
      if (append) setDomainsLoadingMore(true);
      else setDomainsLoading(true);

      try {
        const response = await listDomainsService({
          spaceId,
          pageSize: 100,
          pageToken,
          includeSystem: includeSystemDomains,
        });
        setDomains((current) =>
          append ? [...current, ...response.domains] : response.domains,
        );
        setDomainsNextPageToken(response.nextPageToken);
      } catch (err) {
        setDomainsError(
          err instanceof Error ? err.message : "Failed to load domains",
        );
      } finally {
        if (append) setDomainsLoadingMore(false);
        else setDomainsLoading(false);
      }
    },
    [includeSystemDomains, listDomainsService, spaceId],
  );

  useEffect(() => {
    let cancelled = false;

    async function loadSpace() {
      if (!spaceId) {
        setError("Space ID is required");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");
      try {
        const response = await getSpaceService(spaceId);
        if (!cancelled) setSpace(response);
      } catch (err) {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "Failed to load space");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadSpace();

    return () => {
      cancelled = true;
    };
  }, [getSpaceService, spaceId]);

  useEffect(() => {
    void loadDomains();
  }, [loadDomains]);

  useEffect(() => {
    let cancelled = false;
    async function loadPrincipals() {
      if (!canReadPrincipals || !space?.owner?.id) {
        setPrincipals([]);
        return;
      }
      try {
        const response = await listPrincipalsService({
          pageSize: 100,
          includeDisabled: true,
          includeDeleted: true,
        });
        if (!cancelled) setPrincipals(response.principals);
      } catch {
        if (!cancelled) setPrincipals([]);
      }
    }
    void loadPrincipals();
    return () => {
      cancelled = true;
    };
  }, [canReadPrincipals, listPrincipalsService, space?.owner?.id]);

  useEffect(() => {
    let cancelled = false;
    async function loadRoute() {
      if (!spaceId) return;
      setSpaceRouteError("");
      try {
        const route = await lookupSpaceRouteService({ spaceId });
        if (!cancelled) setSpaceRoute(route);
      } catch (err) {
        if (!cancelled) {
          setSpaceRoute(null);
          setSpaceRouteError(
            err instanceof Error ? err.message : "Raft route unavailable",
          );
        }
      }
    }
    void loadRoute();
    return () => {
      cancelled = true;
    };
  }, [lookupSpaceRouteService, spaceId]);

  const loadSchemas = useCallback(async () => {
    setSchemaLoading(true);
    setSchemaError("");
    try {
      const pairs = await Promise.all(
        domains.map(async (domain) => {
          try {
            const schema = await getDomainSchemaService({
              domainId: domain.domainId,
            });
            return [domain.domainId, schema] as const;
          } catch {
            return [domain.domainId, null] as const;
          }
        }),
      );
      setDomainSchemas(Object.fromEntries(pairs));
    } catch (err) {
      setSchemaError(
        err instanceof Error ? err.message : "Failed to load schemas",
      );
    } finally {
      setSchemaLoading(false);
    }
  }, [domains, getDomainSchemaService]);

  useEffect(() => {
    if (activeTab === "schemas") void loadSchemas();
  }, [activeTab, loadSchemas]);

  const loadAutomations = useCallback(async () => {
    setAutomationLoading(true);
    setAutomationError("");
    try {
      const rows: Array<{
        domain: DomainInfo;
        automation: AutomationDefinitionSummaryInfo;
      }> = [];
      const invocations: Record<string, AutomationInvocationSummaryInfo[]> = {};
      await Promise.all(
        domains.map(async (domain) => {
          const response = await listAutomationsService({
            domainId: domain.domainId,
          });
          for (const automation of response.automations) {
            rows.push({ domain, automation });
            const history = await listAutomationInvocationsService({
              domainId: domain.domainId,
              automationId: automation.id,
              limit: 5,
            });
            invocations[`${domain.domainId}:${automation.id}`] =
              history.invocations;
          }
        }),
      );
      setAutomationRows(
        rows.sort((a, b) =>
          `${a.domain.name}:${a.automation.id}`.localeCompare(
            `${b.domain.name}:${b.automation.id}`,
          ),
        ),
      );
      setAutomationInvocations(invocations);
    } catch (err) {
      setAutomationError(errorMessage(err, "Failed to load automations"));
    } finally {
      setAutomationLoading(false);
    }
  }, [domains, listAutomationInvocationsService, listAutomationsService]);

  useEffect(() => {
    if (activeTab === "automations") void loadAutomations();
  }, [activeTab, loadAutomations]);

  const loadAutomationProfiles = useCallback(
    async (domainId = "") => {
      if (!spaceId) return;
      try {
        const profiles = await listManagedInferenceProfilesService({
          spaceId,
          domainId,
          includeDeleted: false,
        });
        setAutomationProfiles(profiles);
      } catch {
        setAutomationProfiles([]);
      }
    },
    [listManagedInferenceProfilesService, spaceId],
  );

  function openCreateAutomation(domainId = domains[0]?.domainId || "") {
    const definition = {
      id: "new-automation",
      name: "New automation",
      version: 1,
      enabled: true,
      labels: [],
      events: ["node.updated"],
      inference: { operation: "chat", profile: "" },
      actions: [],
    };
    setAutomationProfileId("");
    setAutomationEditor({
      mode: "create",
      domainId,
      definitionJson: JSON.stringify(definition, null, 2),
    });
    void loadAutomationProfiles(domainId);
  }

  async function openEditAutomation(domainId: string, automationId: string) {
    setAutomationError("");
    try {
      const detail = await getAutomationService({ domainId, automationId });
      setAutomationEditor({
        mode: "edit",
        domainId,
        automationId,
        definitionJson: detail.definitionJson,
      });
      try {
        const parsed = JSON.parse(detail.definitionJson) as {
          inference?: { profile?: string; profileId?: string };
        };
        setAutomationProfileId(
          parsed.inference?.profile || parsed.inference?.profileId || "",
        );
      } catch {
        setAutomationProfileId("");
      }
      await loadAutomationProfiles(domainId);
    } catch (err) {
      setAutomationError(errorMessage(err, "Failed to load automation"));
    }
  }

  function applyAutomationProfile(profileKeyOrId: string) {
    setAutomationProfileId(profileKeyOrId);
    setAutomationEditor((current) => {
      if (!current) return current;
      try {
        const parsed = JSON.parse(current.definitionJson) as Record<
          string,
          unknown
        >;
        const selected = automationProfiles.find(
          (profile) =>
            profile.key === profileKeyOrId ||
            profile.inferenceProfileId === profileKeyOrId,
        );
        parsed.inference = {
          ...(typeof parsed.inference === "object" && parsed.inference !== null
            ? parsed.inference
            : {}),
          operation: "chat",
          profile: selected?.key || profileKeyOrId,
          profileId: selected?.inferenceProfileId || "",
        };
        return { ...current, definitionJson: JSON.stringify(parsed, null, 2) };
      } catch {
        return current;
      }
    });
  }

  async function deleteAutomationRow(domainId: string, automationId: string) {
    if (!window.confirm(`Delete automation ${automationId}?`)) return;
    setAutomationSaving(true);
    setAutomationError("");
    try {
      await deleteAutomationService({ domainId, automationId });
      await loadAutomations();
    } catch (err) {
      setAutomationError(errorMessage(err, "Failed to delete automation"));
    } finally {
      setAutomationSaving(false);
    }
  }

  async function saveAutomationEditor() {
    if (!automationEditor) return;
    setAutomationSaving(true);
    setAutomationError("");
    try {
      const validation = await validateAutomationService({
        domainId: automationEditor.domainId,
        definitionJson: automationEditor.definitionJson,
      });
      if (!validation.valid)
        throw new Error(validation.error || "Automation definition is invalid");
      const definitionJson =
        validation.normalizedDefinitionJson || automationEditor.definitionJson;
      if (automationEditor.mode === "create")
        await createAutomationService({
          domainId: automationEditor.domainId,
          definitionJson,
        });
      else
        await updateAutomationService({
          domainId: automationEditor.domainId,
          automationId: automationEditor.automationId || "",
          definitionJson,
        });
      setAutomationEditor(null);
      await loadAutomations();
    } catch (err) {
      setAutomationError(errorMessage(err, "Failed to save automation"));
    } finally {
      setAutomationSaving(false);
    }
  }

  async function toggleAutomation(
    domainId: string,
    automationId: string,
    enabled: boolean,
  ) {
    setAutomationError("");
    try {
      if (enabled) await disableAutomationService({ domainId, automationId });
      else await enableAutomationService({ domainId, automationId });
      await loadAutomations();
    } catch (err) {
      setAutomationError(errorMessage(err, "Failed to update automation"));
    }
  }

  async function showAutomation(domainId: string, automationId: string) {
    setAutomationError("");
    try {
      const detail = await getAutomationService({ domainId, automationId });
      setAutomationDetail(detail.definitionJson);
    } catch (err) {
      setAutomationError(errorMessage(err, "Failed to load automation"));
    }
  }

  async function showAutomationRun(domainId: string, runId: string) {
    setAutomationError("");
    try {
      const detail = await getAutomationRunService({ domainId, runId });
      setAutomationRunDetail(detail);
    } catch (err) {
      setAutomationError(
        err instanceof Error ? err.message : "Failed to load run",
      );
    }
  }

  const title = space?.name || spaceId || "Space";
  const ownerPrincipal = space?.owner?.id
    ? principalById.get(space.owner.id)
    : undefined;
  const ownerDisplayName =
    ownerPrincipal?.displayName ||
    ownerPrincipal?.username ||
    (space?.owner?.displayName && space.owner.displayName !== space.owner.id
      ? space.owner.displayName
      : undefined);

  return (
    <section className="space-y-6">
      <PageHeader
        eyebrow="Data / Spaces"
        title={title}
        backLink={{ to: "/spaces", label: "← Back to spaces" }}
        badge={space?.state ? <SpaceStateBadge state={space.state} /> : null}
        description="Inspect this space's general properties, domains, attachments, schemas, automations, and query tools."
      />

      <Tabs
        ariaLabel="Space detail sections"
        tabs={[
          { id: "general", label: "General" },
          { id: "domains", label: "Domains" },
          { id: "schemas", label: "Schemas" },
          { id: "automations", label: "Automations" },
          { id: "attachments", label: "Attachments" },
          { id: "query", label: "Graph query" },
        ]}
        active={activeTab}
        onChange={setActiveTab}
      />

      {error && <Alert>{error}</Alert>}

      {loading ? (
        <div
          className={`rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} p-8 text-center`}
        >
          <Text intent="muted">Loading space…</Text>
        </div>
      ) : space && activeTab === "general" ? (
        <div
          className="grid gap-4 lg:grid-cols-2"
          role="tabpanel"
          aria-label="General"
        >
          <DetailCard title="Identity">
            <DetailRow label="Space">
              <SpaceLabel spaceId={space.spaceId} name={space.name} />
            </DetailRow>
          </DetailCard>

          <DetailCard title="Ownership">
            <DetailRow
              label="Owner type"
              value={formatEnumLabel(
                space.owner?.principalType,
                "Not reported",
              )}
            />
            <DetailRow label="Owner">
              <PrincipalLabel
                principalId={space.owner?.id}
                username={ownerPrincipal?.username}
                displayName={ownerDisplayName}
                link={Boolean(space.owner?.id)}
              />
            </DetailRow>
            <Text intent="muted" size="sm" className="mt-3">
              Ownership is the space owner field. Delegated access is managed
              separately with identity scoped roles and capabilities.
            </Text>
          </DetailCard>

          <DetailCard title="Raft placement">
            {spaceRoute ? (
              <>
                <DetailRow
                  label="Partition"
                  value={String(spaceRoute.partitionId)}
                />
                <DetailRow
                  label="Leader node"
                  value={
                    spaceRoute.leaderNodeId
                      ? String(spaceRoute.leaderNodeId)
                      : "No leader reported"
                  }
                />
                <DetailList
                  label="Replicas"
                  values={spaceRoute.replicaNodeIds.map(String)}
                />
              </>
            ) : (
              <DetailRow
                label="Status"
                value={spaceRouteError || "Route unavailable or static engine"}
              />
            )}
          </DetailCard>

          <DetailCard title="Timestamps">
            <DetailRow
              label="Created"
              value={formatTimestamp(space.createTime)}
            />
            <DetailRow
              label="Updated"
              value={formatTimestamp(space.updateTime)}
            />
          </DetailCard>

          <DetailCard title="Caller access">
            <Text intent="muted" size="sm" className="mb-3">
              Effective identity access for the signed-in principal; this is not
              ownership transfer.
            </Text>
            <DetailList label="Roles" values={space.callerAccess?.roles} />
            <DetailList
              label="Capabilities"
              values={space.callerAccess?.capabilities}
            />
          </DetailCard>
        </div>
      ) : null}

      {activeTab === "attachments" && (
        <div role="tabpanel" aria-label="Attachments">
          <BlobAttachmentPanel
            spaceId={spaceId}
            domains={domains}
            createBlobAttachmentService={createBlobAttachmentService}
          />
        </div>
      )}

      {activeTab === "query" && (
        <div role="tabpanel" aria-label="Graph query">
          <GraphQueryConsolePreview
            spaceId={spaceId}
            domains={domains}
            currentPrincipal={principalContext?.session}
            getClientQuerySessionService={getClientQuerySessionService}
          />
        </div>
      )}

      {activeTab === "domains" && (
        <div role="tabpanel" aria-label="Domains">
          <DomainSection
            domains={domains}
            loading={domainsLoading}
            loadingMore={domainsLoadingMore}
            error={domainsError}
            nextPageToken={domainsNextPageToken}
            includeSystem={includeSystemDomains}
            onIncludeSystemChange={setIncludeSystemDomains}
            onLoadMore={() =>
              void loadDomains({
                append: true,
                pageToken: domainsNextPageToken,
              })
            }
          />
        </div>
      )}
      {activeTab === "schemas" && (
        <div role="tabpanel" aria-label="Schemas">
          <SchemaSection
            domains={domains}
            schemas={domainSchemas}
            loading={schemaLoading || domainsLoading}
            error={schemaError || domainsError}
            canPlan={canReadSchema}
            canApply={canManageSchema}
            onRefresh={() => void loadSchemas()}
          />
        </div>
      )}

      {activeTab === "automations" && (
        <div className="space-y-6" role="tabpanel" aria-label="Automations">
          <ContextualIntelligenceLink
            title="Manage graph automations globally"
            description="Open Intelligence / Automations with this space preselected to compare automation status, run failures, and token usage across scopes."
            to={`/intelligence/automations?spaceId=${encodeURIComponent(spaceId)}`}
          />
          <AutomationSection
            rows={automationRows}
            domains={domains}
            invocations={automationInvocations}
            loading={automationLoading || domainsLoading}
            error={automationError || domainsError}
            detail={automationDetail}
            runDetail={automationRunDetail}
            spaceId={spaceId}
            principalById={principalById}
            principalContext={principalContext}
            canManage={canManageAutomations}
            onCreate={openCreateAutomation}
            onEdit={(domainId, automationId) =>
              void openEditAutomation(domainId, automationId)
            }
            onDelete={(domainId, automationId) =>
              void deleteAutomationRow(domainId, automationId)
            }
            onRefresh={() => void loadAutomations()}
            onToggle={(domainId, automationId, enabled) =>
              void toggleAutomation(domainId, automationId, enabled)
            }
            onShow={(domainId, automationId) =>
              void showAutomation(domainId, automationId)
            }
            onShowRun={(domainId, runId) =>
              void showAutomationRun(domainId, runId)
            }
          />
        </div>
      )}

      {automationEditor && (
        <AutomationEditorDialog
          editor={automationEditor}
          domains={domains}
          profiles={automationProfiles}
          selectedProfile={automationProfileId}
          loading={automationSaving}
          onProfileChange={applyAutomationProfile}
          onChange={(definitionJson) =>
            setAutomationEditor((current) =>
              current ? { ...current, definitionJson } : current,
            )
          }
          onDomainChange={(domainId) => {
            setAutomationEditor((current) =>
              current ? { ...current, domainId } : current,
            );
            void loadAutomationProfiles(domainId);
          }}
          onClose={() => setAutomationEditor(null)}
          onSave={() => void saveAutomationEditor()}
        />
      )}

    </section>
  );
}

function BlobAttachmentPanel({
  spaceId,
  domains,
  createBlobAttachmentService,
}: {
  spaceId: string;
  domains: DomainInfo[];
  createBlobAttachmentService: (
    input: CreateBlobAttachmentInput,
  ) => Promise<BlobAttachmentResponse>;
}) {
  const [domainId, setDomainId] = useState("");
  const [searchText, setSearchText] = useState("");
  const [nodeIdFallback, setNodeIdFallback] = useState("");
  const [nodes, setNodes] = useState<QueryGraphNode[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [labelsText, setLabelsText] = useState("attachment, blob");
  const [searching, setSearching] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<BlobAttachmentResponse | null>(null);

  useEffect(() => {
    if (domainId || domains.length === 0) return;
    setDomainId(selectDefaultDomain(domains)?.domainId ?? "");
  }, [domainId, domains]);

  const filteredNodes = useMemo(() => {
    const needle = searchText.trim().toLowerCase();
    if (!needle) return nodes;
    return nodes.filter((node) => searchableNodeText(node).includes(needle));
  }, [nodes, searchText]);

  const selectedNode = nodes.find((node) => node.nodeId === selectedNodeId);
  const effectiveParentNodeId = selectedNodeId || nodeIdFallback.trim();
  const canAttach = Boolean(domainId && effectiveParentNodeId && file && !uploading);

  async function loadNodes() {
    if (!domainId) return;
    setSearching(true);
    setError("");
    setResult(null);
    try {
      const response = await executeGql({
        spaceId,
        domainId,
        query: "MATCH (n) RETURN n FETCH FIRST 200 ROWS ONLY",
        pageSize: 200,
        readWrite: false,
      });
      const nextNodes = extractNodesFromGqlResponse(response);
      setNodes(nextNodes);
      if (selectedNodeId && !nextNodes.some((node) => node.nodeId === selectedNodeId)) {
        setSelectedNodeId("");
      }
    } catch (err) {
      setError(errorMessage(err, "Failed to search graph nodes"));
    } finally {
      setSearching(false);
    }
  }

  async function attachFile() {
    if (!file || !effectiveParentNodeId) return;
    setUploading(true);
    setError("");
    setResult(null);
    try {
      const buffer = await file.arrayBuffer();
      const response = await createBlobAttachmentService({
        spaceId,
        domainId,
        parentNodeId: effectiveParentNodeId,
        fileName: file.name,
        mimeType: file.type,
        content: Array.from(new Uint8Array(buffer)),
        labels: labelsText
          .split(",")
          .map((label) => label.trim())
          .filter(Boolean),
        properties: {
          name: file.name,
          title: file.name,
        },
        meta: {
          console_source: "space-detail-blob-attachment",
          attached_to_node_id: effectiveParentNodeId,
        },
      });
      setResult(response);
      setFile(null);
    } catch (err) {
      setError(errorMessage(err, "Failed to attach blob"));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div
      className={`rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} p-6`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Text
            as="h3"
            className={`font-medium ${themeClasses.text.parts.primaryLight} ${themeClasses.text.parts.darkPrimary}`}
          >
            Attach file to graph node
          </Text>
          <Text intent="muted" size="sm" className="mt-1 max-w-3xl">
            Search for an existing node, select it as the parent, and create a
            blob-backed child node connected by a contains attachment edge.
          </Text>
        </div>
        <Button variant="secondary" disabled={!domainId || searching} onClick={() => void loadNodes()}>
          {searching ? "Searching…" : "Search nodes"}
        </Button>
      </div>

      {error && <div className="mt-4"><Alert>{error}</Alert></div>}

      <div className="mt-4 grid gap-4 lg:grid-cols-[280px_1fr]">
        <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-800 dark:bg-slate-950/40">
          <label className="block font-medium">
            Domain
            <select
              className={`mt-1 w-full rounded-md border border-slate-300 ${themeClasses.surface.input} px-2 py-2 dark:border-slate-700`}
              value={domainId}
              onChange={(event) => {
                setDomainId(event.target.value);
                setNodes([]);
                setSelectedNodeId("");
              }}
            >
              <option value="">Select domain…</option>
              {domains.map((domain) => (
                <option key={domain.domainId} value={domain.domainId}>
                  {domain.name || domain.key || domain.domainId}
                </option>
              ))}
            </select>
          </label>
          <label className="block font-medium">
            Filter nodes
            <input
              className={`mt-1 w-full rounded-md border border-slate-300 ${themeClasses.surface.input} px-2 py-2 dark:border-slate-700`}
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search ID, label, name, title…"
            />
          </label>
          <label className="block font-medium">
            Exact node ID fallback
            <input
              className={`mt-1 w-full rounded-md border border-slate-300 ${themeClasses.surface.input} px-2 py-2 font-mono text-xs dark:border-slate-700`}
              value={nodeIdFallback}
              onChange={(event) => {
                setNodeIdFallback(event.target.value);
                if (event.target.value.trim()) setSelectedNodeId("");
              }}
              placeholder="Paste node ID"
            />
          </label>
        </div>

        <div className="space-y-4">
          <div className="max-h-72 overflow-auto rounded-lg border border-slate-200 dark:border-slate-800">
            {searching ? (
              <Text intent="muted" size="sm" className="p-4">Searching nodes…</Text>
            ) : filteredNodes.length === 0 ? (
              <Text intent="muted" size="sm" className="p-4">
                No nodes loaded. Click Search nodes, or paste an exact node ID.
              </Text>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredNodes.map((node) => (
                  <label
                    key={node.nodeId}
                    className={`flex cursor-pointer gap-3 p-3 text-sm transition hover:bg-slate-50 dark:hover:bg-slate-950/40 ${selectedNodeId === node.nodeId ? "bg-sky-50 dark:bg-sky-950/30" : ""}`}
                  >
                    <input
                      type="radio"
                      name="blob-attachment-node"
                      className="mt-1 h-4 w-4 border-slate-300 text-sky-600"
                      checked={selectedNodeId === node.nodeId}
                      onChange={() => {
                        setSelectedNodeId(node.nodeId ?? "");
                        setNodeIdFallback("");
                      }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className={`block font-medium ${themeClasses.text.parts.primaryLight} ${themeClasses.text.parts.darkPrimary}`}>
                        {displayNodeLabel(node)}
                      </span>
                      <span className={`block ${themeClasses.text.parts.mutedLight} ${themeClasses.text.parts.darkMuted}`}>
                        <ResourceIdText value={node.nodeId} />
                        {node.labels?.length ? ` · ${node.labels.join(", ")}` : ""}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <label className="block text-sm font-medium">
              File
              <input
                className={`mt-1 block w-full rounded-md border border-slate-300 ${themeClasses.surface.input} px-2 py-2 text-sm dark:border-slate-700`}
                type="file"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
            </label>
            <label className="block text-sm font-medium">
              Blob node labels
              <input
                className={`mt-1 w-full rounded-md border border-slate-300 ${themeClasses.surface.input} px-2 py-2 dark:border-slate-700`}
                value={labelsText}
                onChange={(event) => setLabelsText(event.target.value)}
                placeholder="attachment, blob"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button disabled={!canAttach} onClick={() => void attachFile()}>
              {uploading ? "Attaching…" : "Attach file"}
            </Button>
            <Text intent="muted" size="sm">
              Parent: {selectedNode ? displayNodeLabel(selectedNode) : shortenId(effectiveParentNodeId) || "Select or paste a node"}
            </Text>
          </div>

          {result && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-900/70 dark:bg-emerald-950/30 dark:text-emerald-100">
              Attached blob node <ResourceIdText value={(result.node as QueryGraphNode)?.nodeId} />.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function selectDefaultDomain(domains: DomainInfo[]): DomainInfo | undefined {
  const sorted = [...domains].sort((left, right) =>
    (left.name || left.key || left.domainId).localeCompare(
      right.name || right.key || right.domainId,
    ),
  );
  return sorted.find(
    (domain) => domain.key === "default" || domain.name?.toLowerCase() === "default",
  ) ?? sorted[0];
}

function extractNodesFromGqlResponse(response: unknown): QueryGraphNode[] {
  const seen = new Set<string>();
  const nodes: QueryGraphNode[] = [];
  collectNodes(response, nodes, seen);
  return nodes;
}

function collectNodes(value: unknown, nodes: QueryGraphNode[], seen: Set<string>) {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    value.forEach((item) => collectNodes(item, nodes, seen));
    return;
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record.nodeId === "string" &&
    (typeof record.domainId === "string" || Array.isArray(record.labels)) &&
    !seen.has(record.nodeId)
  ) {
    seen.add(record.nodeId);
    nodes.push(record as QueryGraphNode);
  }
  Object.values(record).forEach((item) => collectNodes(item, nodes, seen));
}

function searchableNodeText(node: QueryGraphNode): string {
  return [
    node.nodeId,
    displayNodeLabel(node),
    ...(node.labels ?? []),
    JSON.stringify(node.properties ?? {}),
    JSON.stringify(node.payload ?? {}),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function GraphQueryConsolePreview({
  spaceId,
  domains,
  currentPrincipal,
  getClientQuerySessionService,
}: {
  spaceId: string;
  domains: DomainInfo[];
  currentPrincipal?: PrincipalSession;
  getClientQuerySessionService: () => Promise<ClientQuerySessionInfo | null>;
}) {
  const [domainId, setDomainId] = useState("");
  const exampleQuery = "MATCH (n) RETURN n";
  const [queryText, setQueryText] = useState(exampleQuery);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<unknown>(null);
  const [resultView, setResultView] = useState<"result" | "raw">(
    "result",
  );
  const [parametersText, setParametersText] = useState("{}");
  const [resourceLimitsText, setResourceLimitsText] = useState("{}");
  const [readWrite, setReadWrite] = useState(false);
  const [operation, setOperation] = useState<"run" | "explain" | null>(null);
  const [confirmWrite, setConfirmWrite] = useState(false);
  const [alwaysConfirmWrite, setAlwaysConfirmWrite] = useState(
    () =>
      localStorage.getItem("mycelConsole.gql.alwaysConfirmWrite") !== "false",
  );
  const [stopOnError, setStopOnError] = useState(true);
  const [querySession, setQuerySession] = useState<ClientQuerySessionInfo | null>(null);
  const [querySessionError, setQuerySessionError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setQuerySessionError("");
    void getClientQuerySessionService()
      .then((session) => {
        if (!cancelled) setQuerySession(session);
      })
      .catch((err) => {
        if (!cancelled) {
          setQuerySession(null);
          setQuerySessionError(errorMessage(err, "Query principal unavailable"));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [getClientQuerySessionService]);

  useEffect(() => {
    if (domainId || domains.length === 0) return;
    const sorted = [...domains].sort((left, right) =>
      (left.name || left.key || left.domainId).localeCompare(
        right.name || right.key || right.domainId,
      ),
    );
    const defaultDomain = sorted.find(
      (domain) =>
        domain.key === "default" || domain.name?.toLowerCase() === "default",
    );
    setDomainId((defaultDomain ?? sorted[0]).domainId);
  }, [domainId, domains]);

  useEffect(() => {
    localStorage.setItem(
      "mycelConsole.gql.alwaysConfirmWrite",
      alwaysConfirmWrite ? "true" : "false",
    );
  }, [alwaysConfirmWrite]);

  function requestRunQuery() {
    if (readWrite && alwaysConfirmWrite) {
      setConfirmWrite(true);
      return;
    }
    void runQuery();
  }

  function parsedQueryOptions() {
    const parameters = JSON.parse(parametersText) as Record<string, QueryParameterInput>;
    const resourceLimits = JSON.parse(resourceLimitsText) as QueryResourceLimitsInput;
    if (!parameters || Array.isArray(parameters) || typeof parameters !== "object") {
      throw new Error("Parameters must be a JSON object");
    }
    if (!resourceLimits || Array.isArray(resourceLimits) || typeof resourceLimits !== "object") {
      throw new Error("Resource limits must be a JSON object");
    }
    return { parameters, resourceLimits };
  }

  async function runQuery() {
    setLoading(true);
    setOperation("run");
    setError("");
    setResult(null);
    try {
      const { parameters, resourceLimits } = parsedQueryOptions();
      const isScript = queryText.includes(";");
      const response = isScript
        ? await executeGqlScript({
            spaceId,
            domainId,
            script: queryText,
            pageSize: 100,
            readWrite,
            stopOnError,
            parameters,
            resourceLimits,
          })
        : await executeGql({
            spaceId,
            domainId,
            query: queryText,
            pageSize: 100,
            readWrite,
            parameters,
            resourceLimits,
          });
      setResult(response);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : typeof err === "string"
            ? err
            : "Query failed",
      );
    } finally {
      setLoading(false);
      setOperation(null);
    }
  }

  async function explainQuery() {
    setLoading(true);
    setOperation("explain");
    setError("");
    setResult(null);
    try {
      const { parameters, resourceLimits } = parsedQueryOptions();
      setResult(await explainGql({ spaceId, domainId, query: queryText, parameters, resourceLimits, readWrite }));
    } catch (err) {
      setError(errorMessage(err, "Explain failed"));
    } finally {
      setLoading(false);
      setOperation(null);
    }
  }

  const canRun = Boolean(domainId && queryText.trim() && !loading);
  const effectivePrincipal = querySession
    ? {
        username: querySession.username,
        addr: querySession.addr,
        source: "Dedicated Query Console session",
      }
    : currentPrincipal
      ? {
          username: currentPrincipal.username,
          addr: currentPrincipal.addr,
          source: "Signed-in admin data client",
        }
      : {
          username: "Current console principal",
          addr: "Not reported",
          source: "Signed-in admin data client",
        };

  return (
    <div
      className={`rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} p-6`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Text
            as="h3"
            className={`font-medium ${themeClasses.text.parts.primaryLight} ${themeClasses.text.parts.darkPrimary}`}
          >
            Graph query console
          </Text>
          <Text intent="muted" size="sm" className="mt-1 max-w-3xl">
            Execute GQL against this space. If a dedicated Query Console client
            session is active, queries run as that principal; otherwise they use
            the signed-in admin data client. Daemon authorization remains
            authoritative.
          </Text>
        </div>
      </div>
      {error && (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      )}
      <div className="mt-4 grid gap-4 lg:grid-cols-[280px_1fr]">
        <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-800 dark:bg-slate-950/40">
          <div>
            <span className="font-medium">Effective query principal:</span>{" "}
            {effectivePrincipal.username} @ {effectivePrincipal.addr}
          </div>
          <div>
            <span className="font-medium">Query identity source:</span>{" "}
            {effectivePrincipal.source}
          </div>
          {querySessionError && (
            <Text intent="danger" size="sm">
              {querySessionError}
            </Text>
          )}
          <div>
            <span className="font-medium">Space:</span>{" "}
            <ResourceIdText value={spaceId} />
          </div>
          <label className="block font-medium">
            Domain
            <select
              className={`mt-1 w-full rounded-md border border-slate-300 ${themeClasses.surface.input} px-2 py-2 dark:border-slate-700`}
              value={domainId}
              onChange={(event) => setDomainId(event.target.value)}
            >
              <option value="">Select domain…</option>
              {domains.map((domain) => (
                <option key={domain.domainId} value={domain.domainId}>
                  {domain.name || domain.key || domain.domainId}
                </option>
              ))}
            </select>
          </label>
          <label
            className={`flex items-start gap-2 text-sm ${themeClasses.text.parts.bodyLight} ${themeClasses.text.parts.darkSecondary}`}
          >
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600"
              checked={readWrite}
              onChange={(event) => setReadWrite(event.target.checked)}
            />
            Use a read-write transaction
          </label>
          <Text intent="muted" size="xs">
            Ranked SEARCH execution requires read-only. Read-write mode remains available for mutations and side-effect-free Explain.
          </Text>
          <label
            className={`flex items-start gap-2 text-sm ${themeClasses.text.parts.bodyLight} ${themeClasses.text.parts.darkSecondary}`}
          >
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600"
              checked={stopOnError}
              onChange={(event) => setStopOnError(event.target.checked)}
            />
            Stop script on first error
          </label>
          <label
            className={`flex items-start gap-2 text-sm ${themeClasses.text.parts.bodyLight} ${themeClasses.text.parts.darkSecondary}`}
          >
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600"
              checked={alwaysConfirmWrite}
              onChange={(event) => setAlwaysConfirmWrite(event.target.checked)}
            />
            Confirm before committing read-write queries
          </label>
        </div>
        <div>
          <Text
            as="p"
            size="sm"
            className={`font-medium ${themeClasses.text.parts.primaryLight} ${themeClasses.text.parts.darkPrimary}`}
          >
            GQL query
          </Text>
          <textarea
            className={`mt-2 h-52 w-full rounded-lg border border-slate-300 ${themeClasses.surface.input} p-3 font-mono text-xs ${themeClasses.text.parts.primaryLight} dark:border-slate-700 ${themeClasses.text.parts.darkPrimary}`}
            value={queryText}
            onChange={(event) => setQueryText(event.target.value)}
            onKeyDown={(event) => event.stopPropagation()}
            spellCheck={false}
          />
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            <label className="block text-sm font-medium">
              Typed parameters (JSON)
              <textarea
                aria-label="Typed query parameters"
                className={`mt-1 h-32 w-full rounded-lg border border-slate-300 ${themeClasses.surface.input} p-3 font-mono text-xs dark:border-slate-700`}
                value={parametersText}
                onChange={(event) => setParametersText(event.target.value)}
                spellCheck={false}
              />
            </label>
            <label className="block text-sm font-medium">
              Caller-lowered resource limits (JSON)
              <textarea
                aria-label="Query resource limits"
                className={`mt-1 h-32 w-full rounded-lg border border-slate-300 ${themeClasses.surface.input} p-3 font-mono text-xs dark:border-slate-700`}
                value={resourceLimitsText}
                onChange={(event) => setResourceLimitsText(event.target.value)}
                spellCheck={false}
              />
            </label>
          </div>
          <Text intent="muted" size="xs" className="mt-2">
            Scalar example: {`{"query":{"kind":"value","value":"raft recovery"},"top":{"kind":"value","value":25}}`}. Typed vectors use kind "vector", an embeddingTypeId, and canonical vectorFloat32Le byte values.
          </Text>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button disabled={!canRun} onClick={requestRunQuery}>
              {operation === "run" ? "Running…" : "Run query"}
            </Button>
            <Button variant="secondary" disabled={!canRun} onClick={() => void explainQuery()}>
              {operation === "explain" ? "Explaining…" : "Explain"}
            </Button>
            <Button
              variant="secondary"
              disabled={!result}
              onClick={() =>
                void navigator.clipboard?.writeText(
                  JSON.stringify(result ?? null, null, 2),
                )
              }
            >
              Copy result
            </Button>
          </div>
        </div>
      </div>
      {Boolean(result) && (
        <Tabs
          ariaLabel="Query result views"
          className="mt-4"
          tabs={[
            { id: "result", label: "Result" },
            { id: "raw", label: "Raw JSON" },
          ]}
          active={resultView}
          onChange={setResultView}
        />
      )}
      <QueryResultView result={result} view={resultView} />
      {confirmWrite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
          <div
            className={`w-full max-w-md rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} p-6`}
          >
            <Text as="h3" className="font-semibold">
              Run GQL?
            </Text>
            <Text intent="muted" size="sm" className="mt-2">
              This will execute in a read-write transaction and commit if the
              query succeeds. Daemon authorization remains authoritative.
              Target: {formatTargetLabel(spaceId, domainId)}.
            </Text>
            <pre
              className={`mt-4 max-h-40 overflow-auto rounded-md bg-slate-950 p-3 text-xs ${themeClasses.text.parts.inverseSoft}`}
            >
              {queryText}
            </pre>
            <div className="mt-6 flex justify-end gap-3">
              <Button
                variant="secondary"
                onClick={() => setConfirmWrite(false)}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  setConfirmWrite(false);
                  void runQuery();
                }}
                disabled={loading}
              >
                Run and commit
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DomainSection({
  domains,
  loading,
  loadingMore,
  error,
  nextPageToken,
  includeSystem,
  onIncludeSystemChange,
  onLoadMore,
}: {
  domains: DomainInfo[];
  loading: boolean;
  loadingMore: boolean;
  error: string;
  nextPageToken: string;
  includeSystem: boolean;
  onIncludeSystemChange: (value: boolean) => void;
  onLoadMore: () => void;
}) {
  return (
    <div
      className={`rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} p-6`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Text
            as="h3"
            className={`font-medium ${themeClasses.text.parts.primaryLight} ${themeClasses.text.parts.darkPrimary}`}
          >
            Domains
          </Text>
          <Text intent="muted" size="sm" className="mt-1">
            Space-scoped domains available to admin workflows.
          </Text>
        </div>
        <label
          className={`flex items-center gap-2 text-sm ${themeClasses.text.parts.bodyLight} ${themeClasses.text.parts.darkSecondary}`}
        >
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-slate-300 text-sky-600"
            checked={includeSystem}
            onChange={(event) => onIncludeSystemChange(event.target.checked)}
          />
          Include system domains
        </label>
      </div>
      {error && (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      )}
      {loading ? (
        <Text intent="muted" size="sm" className="mt-4">
          Loading domains…
        </Text>
      ) : domains.length === 0 ? (
        <Text intent="muted" size="sm" className="mt-4">
          No domains found for this space.
        </Text>
      ) : (
        <>
          <div className="mt-4 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
              <thead
                className={`bg-slate-100 text-left text-xs uppercase tracking-wide ${themeClasses.text.parts.subtleLight} dark:bg-slate-950/60 ${themeClasses.text.parts.darkMuted}`}
              >
                <tr>
                  <TableHead className="px-4 py-3">Name</TableHead>
                  <TableHead className="px-4 py-3">Key</TableHead>
                  <TableHead className="px-4 py-3">Domain ID</TableHead>
                  <TableHead className="px-4 py-3">Flags</TableHead>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {domains.map((domain) => (
                  <tr key={domain.domainId}>
                    <td
                      className={`px-4 py-3 font-medium ${themeClasses.text.parts.primaryLight} ${themeClasses.text.parts.darkPrimary}`}
                    >
                      {domain.name}
                    </td>
                    <td
                      className={`px-4 py-3 ${themeClasses.text.parts.bodyLight} ${themeClasses.text.parts.darkSecondary}`}
                    >
                      {domain.key || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <ResourceIdText value={domain.domainId} />
                    </td>
                    <td
                      className={`px-4 py-3 ${themeClasses.text.parts.bodyLight} ${themeClasses.text.parts.darkSecondary}`}
                    >
                      {domainFlags(domain)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {nextPageToken && (
            <div className="mt-4 flex justify-center">
              <Button
                variant="secondary"
                onClick={onLoadMore}
                disabled={loadingMore}
              >
                {loadingMore ? "Loading more…" : "Load more domains"}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function domainFlags(domain: DomainInfo) {
  const flags = [];
  if (domain.isDefault) flags.push("default");
  if (domain.system) flags.push("system");
  return flags.length ? flags.join(", ") : "—";
}

function AutomationSection({
  rows,
  domains,
  invocations,
  loading,
  error,
  detail,
  runDetail,
  spaceId,
  principalById,
  principalContext,
  canManage,
  onCreate,
  onEdit,
  onDelete,
  onRefresh,
  onToggle,
  onShow,
  onShowRun,
}: {
  rows: Array<{
    domain: DomainInfo;
    automation: AutomationDefinitionSummaryInfo;
  }>;
  domains: DomainInfo[];
  invocations: Record<string, AutomationInvocationSummaryInfo[]>;
  loading: boolean;
  error: string;
  detail: string;
  runDetail: AutomationRunInfo | null;
  spaceId: string;
  principalById: Map<string, UserPrincipalInfo>;
  principalContext?: ConsolePrincipalContext | null;
  canManage: boolean;
  onCreate: (domainId?: string) => void;
  onEdit: (domainId: string, automationId: string) => void;
  onDelete: (domainId: string, automationId: string) => void;
  onRefresh: () => void;
  onToggle: (domainId: string, automationId: string, enabled: boolean) => void;
  onShow: (domainId: string, automationId: string) => void;
  onShowRun: (domainId: string, runId: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <Text
            as="h3"
            className={`font-medium ${themeClasses.text.parts.primaryLight} ${themeClasses.text.parts.darkPrimary}`}
          >
            Graph automations
          </Text>
          <Text intent="muted" size="sm">
            Inspect definitions, toggle status, and review recent invocation
            history.
          </Text>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={onRefresh} disabled={loading}>
            {loading ? "Loading…" : "Refresh automations"}
          </Button>
          {canManage && (
            <Button onClick={() => onCreate(domains[0]?.domainId)}>
              Create automation
            </Button>
          )}
        </div>
      </div>
      {error && <Alert>{error}</Alert>}
      {rows.length === 0 ? (
        <Text intent="muted" size="sm">
          {loading
            ? "Loading automations…"
            : "No automations found for this space."}
        </Text>
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
          <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
            <thead
              className={`bg-slate-100 text-left text-xs uppercase tracking-wide ${themeClasses.text.parts.subtleLight} dark:bg-slate-950/60 ${themeClasses.text.parts.darkMuted}`}
            >
              <tr>
                <TableHead className="px-4 py-3">Domain</TableHead>
                <TableHead className="px-4 py-3">Automation</TableHead>
                <TableHead className="px-4 py-3">Status</TableHead>
                <TableHead className="px-4 py-3">Triggers</TableHead>
                <TableHead className="px-4 py-3">Actions</TableHead>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {rows.map(({ domain, automation }) => {
                const enabled = automation.status === "enabled";
                const key = `${domain.domainId}:${automation.id}`;
                return (
                  <tr key={key} className="align-top">
                    <td className="px-4 py-3">
                      <DomainLabel
                        domainId={domain.domainId}
                        name={domain.name}
                        domainKey={domain.key}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div
                        className={`font-medium ${themeClasses.text.parts.primaryLight} ${themeClasses.text.parts.darkPrimary}`}
                      >
                        {automation.name || automation.id}
                      </div>
                      <div
                        className={`mt-1 text-xs ${themeClasses.text.parts.mutedLight} ${themeClasses.text.parts.darkMuted}`}
                      >
                        <ResourceIdText value={automation.id} /> · v
                        {automation.version}
                      </div>
                      <RecentInvocations
                        domainId={domain.domainId}
                        items={invocations[key] || []}
                        onShowRun={onShowRun}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <EnumBadge value={automation.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div>{automation.events.join(", ") || "—"}</div>
                      <div
                        className={`text-xs ${themeClasses.text.parts.mutedLight}`}
                      >
                        {automation.labels.join(", ") || "No label filter"}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="secondary"
                          onClick={() => onShow(domain.domainId, automation.id)}
                        >
                          View JSON
                        </Button>
                        {canManage ? (
                          <>
                            <Button
                              variant="secondary"
                              onClick={() =>
                                onEdit(domain.domainId, automation.id)
                              }
                            >
                              Edit
                            </Button>
                            <Button
                              variant="secondary"
                              onClick={() =>
                                onToggle(
                                  domain.domainId,
                                  automation.id,
                                  enabled,
                                )
                              }
                            >
                              {enabled ? "Disable" : "Enable"}
                            </Button>
                            <Button
                              variant="secondary"
                              onClick={() =>
                                onDelete(domain.domainId, automation.id)
                              }
                            >
                              Delete
                            </Button>
                          </>
                        ) : (
                          <span
                            className={`self-center ${themeClasses.text.parts.mutedLight} ${themeClasses.text.parts.darkMuted}`}
                          >
                            Read-only
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {detail && (
        <pre
          className={`max-h-96 overflow-auto rounded-lg border border-dashed border-slate-300 p-4 text-xs ${themeClasses.text.parts.bodyLight} dark:border-slate-700 ${themeClasses.text.parts.darkSecondary}`}
        >
          {detail}
        </pre>
      )}
      {runDetail && (
        <div
          className={`rounded-lg border border-dashed border-slate-300 p-4 dark:border-slate-700`}
        >
          <AutomationRunDetails
            info={runDetail}
            spaceId={spaceId}
            principalById={principalById}
            principalContext={principalContext}
          />
        </div>
      )}
    </div>
  );
}

function AutomationEditorDialog({
  editor,
  domains,
  profiles,
  selectedProfile,
  loading,
  onProfileChange,
  onChange,
  onDomainChange,
  onClose,
  onSave,
}: {
  editor: {
    mode: "create" | "edit";
    domainId: string;
    automationId?: string;
    definitionJson: string;
  };
  domains: DomainInfo[];
  profiles: ManagedInferenceProfileInfo[];
  selectedProfile: string;
  loading: boolean;
  onProfileChange: (profile: string) => void;
  onChange: (definitionJson: string) => void;
  onDomainChange: (domainId: string) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  const domainOptions = domains.map((domain) => ({
    value: domain.domainId,
    label: domain.name || domain.key || domain.domainId,
    hint: domain.name || domain.key ? domain.domainId : undefined,
  }));
  const profileOptions = profiles.map((profile) => ({
    value: profile.key,
    label: profile.displayName || profile.key,
    hint: profile.activeVersionId
      ? `Active version ${profile.activeVersionId}`
      : "No active version",
  }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
      <div
        className={`w-full max-w-4xl rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.elevated} p-6 shadow-xl`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <Text
              as="h3"
              className={`font-semibold ${themeClasses.text.parts.primaryLight} ${themeClasses.text.parts.darkPrimary}`}
            >
              {editor.mode === "create"
                ? "Create automation"
                : "Edit automation"}
            </Text>
            <Text intent="muted" size="sm" className="mt-1">
              Definitions reference inference profiles/model refs/capabilities,
              never raw API keys. The daemon validates and authorizes the final
              JSON.
            </Text>
          </div>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Close
          </Button>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <Select
            label="Domain"
            value={editor.domainId}
            onChange={onDomainChange}
            options={domainOptions}
            disabled={loading}
          />
          <Select
            label="Inference profile"
            value={selectedProfile}
            onChange={onProfileChange}
            options={profileOptions}
            placeholder="No profile selected"
            disabled={loading}
          />
        </div>
        <textarea
          className={`mt-4 h-96 w-full rounded-lg border border-slate-300 ${themeClasses.surface.input} p-3 font-mono text-xs ${themeClasses.text.parts.primaryLight} ${themeClasses.focus.ring} dark:border-slate-700 ${themeClasses.text.parts.darkPrimary}`}
          value={editor.definitionJson}
          onChange={(event) => onChange(event.target.value)}
        />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={onSave} disabled={loading}>
            {loading ? "Saving…" : "Validate and save"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function SchemaSection({
  domains,
  schemas,
  loading,
  error,
  canPlan,
  canApply,
  onRefresh,
}: {
  domains: DomainInfo[];
  schemas: Record<string, DomainSchemaInfo | null>;
  loading: boolean;
  error: string;
  canPlan: boolean;
  canApply: boolean;
  onRefresh: () => void;
}) {
  return (
    <div
      className={`rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} p-6`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Text
            as="h3"
            className={`font-medium ${themeClasses.text.parts.primaryLight} ${themeClasses.text.parts.darkPrimary}`}
          >
            Domain schemas
          </Text>
          <Text intent="muted" size="sm" className="mt-1">
            Review active GWL and use the managed validate, plan, and apply lifecycle.
          </Text>
        </div>
        <Button variant="secondary" onClick={onRefresh} disabled={loading}>
          {loading ? "Loading…" : "Refresh schemas"}
        </Button>
      </div>
      {error && (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      )}
      {loading && domains.length === 0 ? (
        <Text intent="muted" size="sm" className="mt-4">
          Loading schemas…
        </Text>
      ) : domains.length === 0 ? (
        <Text intent="muted" size="sm" className="mt-4">
          No domains found for this space.
        </Text>
      ) : (
        <div className="mt-4 space-y-4">
          {domains.map((domain) => {
            const schema = schemas[domain.domainId];
            return (
              <div
                key={domain.domainId}
                className="rounded-lg border border-slate-200 p-4 dark:border-slate-800"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <DomainLabel
                    domainId={domain.domainId}
                    name={domain.name}
                    domainKey={domain.key}
                  />
                  <Text
                    size="xs"
                    className={`rounded-full bg-slate-100 px-2 py-1 ${themeClasses.text.parts.bodyLight} dark:bg-slate-800 ${themeClasses.text.parts.darkSecondary}`}
                  >
                    {domain.isDefault ? "Default" : domain.key || "Domain"}
                  </Text>
                </div>
                {schema?.gwl ? (
                  <pre
                    className={`mt-3 max-h-96 overflow-auto rounded-lg bg-slate-950 p-4 text-xs leading-relaxed ${themeClasses.text.parts.inverseSoft}`}
                  >
                    <code>{schema.gwl}</code>
                  </pre>
                ) : (
                  <Text intent="muted" size="sm" className="mt-3">
                    No active schema returned for this domain.
                  </Text>
                )}
              </div>
            );
          })}
        </div>
      )}
      {domains.length > 0 && (
        <SchemaPlanController
          domains={domains}
          schemas={schemas}
          canPlan={canPlan}
          canApply={canApply}
          onApplied={onRefresh}
        />
      )}
    </div>
  );
}
