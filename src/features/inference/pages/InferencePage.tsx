import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PageHeader } from "../../../components/layout/PageHeader";
import {
  Alert,
  Button,
  Input,
  Tabs,
  Text,
  themeClasses,
} from "../../../components/typography";
import { canUseCapability, type ConsolePrincipalContext } from "../../console";
import {
  applyInferencePackage as defaultApplyInferencePackage,
  createManagedInferenceCatalogResource as defaultCreateManagedInferenceCatalogResource,
  createManagedInferenceCatalogVersion as defaultCreateManagedInferenceCatalogVersion,
  listInferencePackages as defaultListInferencePackages,
  listManagedInferenceCatalogResources as defaultListManagedInferenceCatalogResources,
  listManagedInferenceCatalogVersions as defaultListManagedInferenceCatalogVersions,
  listModelEndpointCapabilities as defaultListModelEndpointCapabilities,
  listModelEndpoints as defaultListModelEndpoints,
  listModels as defaultListModels,
  manageInferenceCatalogVersion as defaultManageInferenceCatalogVersion,
} from "../../../services/adminService";
import type {
  ApplyInferencePackageResponse,
  InferenceModelInfo,
  InferencePackageDocument,
  InferencePackageInfo,
  ListInferencePackagesInput,
  ListInferencePackagesResponse,
  ListModelEndpointCapabilitiesInput,
  ListModelEndpointCapabilitiesResponse,
  ListModelEndpointsInput,
  ListModelEndpointsResponse,
  ListModelsInput,
  ListModelsResponse,
  ModelEndpointCapabilityInfo,
  ModelEndpointInfo,
} from "../../../types/inference";
import type {
  CreateManagedInferenceCatalogResourceInput,
  CreateManagedInferenceCatalogVersionInput,
  ManageInferenceCatalogVersionInput,
  ManagedInferenceCatalogMutationResponse,
  ManagedInferenceCatalogResourceInfo,
  ManagedInferenceCatalogScopeInput,
  ManagedInferenceCatalogVersionInfo,
  ManagedInferenceCatalogVersionsInput,
} from "../../../types/inferenceCatalog";
import { CatalogDetailDrawer } from "../components/CatalogDetailDrawer";
import { ImportInferencePackageModal } from "../components/ImportInferencePackageModal";
import { ImportInferencePackageSummaryDialog } from "../components/ImportInferencePackageSummaryDialog";
import { InferenceCatalogLifecycleController } from "../components/InferenceCatalogLifecycleController";
import { InferenceModelTable } from "../components/InferenceModelTable";
import { InferencePackageTable } from "../components/InferencePackageTable";
import { ModelEndpointTable } from "../components/ModelEndpointTable";
import {
  isModelCatalogKind,
  modelCatalogKind,
  modelCatalogTab,
  type ModelCatalogKind,
  type ModelCatalogTab,
} from "../model/pageTypes";

const catalogTabs: Array<{ id: ModelCatalogTab; label: string }> = [
  { id: "generative", label: "Generative" },
  { id: "embedding", label: "Embedding" },
  { id: "other", label: "Other" },
  { id: "endpoints", label: "Endpoints" },
  { id: "packages", label: "Import history" },
];

export type InferencePageProps = {
  listInferencePackagesService?: (
    input?: ListInferencePackagesInput,
  ) => Promise<ListInferencePackagesResponse>;
  listModelEndpointsService?: (
    input?: ListModelEndpointsInput,
  ) => Promise<ListModelEndpointsResponse>;
  listModelsService?: (input?: ListModelsInput) => Promise<ListModelsResponse>;
  listModelEndpointCapabilitiesService?: (
    input?: ListModelEndpointCapabilitiesInput,
  ) => Promise<ListModelEndpointCapabilitiesResponse>;
  applyInferencePackageService?: (
    input: InferencePackageDocument,
  ) => Promise<ApplyInferencePackageResponse>;
  listManagedInferenceCatalogResourcesService?: (
    input: ManagedInferenceCatalogScopeInput,
  ) => Promise<ManagedInferenceCatalogResourceInfo[]>;
  createManagedInferenceCatalogResourceService?: (
    input: CreateManagedInferenceCatalogResourceInput,
  ) => Promise<ManagedInferenceCatalogMutationResponse>;
  listManagedInferenceCatalogVersionsService?: (
    input: ManagedInferenceCatalogVersionsInput,
  ) => Promise<ManagedInferenceCatalogVersionInfo[]>;
  createManagedInferenceCatalogVersionService?: (
    input: CreateManagedInferenceCatalogVersionInput,
  ) => Promise<ManagedInferenceCatalogVersionInfo>;
  manageInferenceCatalogVersionService?: (
    input: ManageInferenceCatalogVersionInput,
  ) => Promise<ManagedInferenceCatalogMutationResponse>;
  principalContext?: ConsolePrincipalContext | null;
};

export function InferencePage({
  listInferencePackagesService = defaultListInferencePackages,
  listModelEndpointsService = defaultListModelEndpoints,
  listModelsService = defaultListModels,
  listModelEndpointCapabilitiesService = defaultListModelEndpointCapabilities,
  applyInferencePackageService = defaultApplyInferencePackage,
  listManagedInferenceCatalogResourcesService = defaultListManagedInferenceCatalogResources,
  createManagedInferenceCatalogResourceService = defaultCreateManagedInferenceCatalogResource,
  listManagedInferenceCatalogVersionsService = defaultListManagedInferenceCatalogVersions,
  createManagedInferenceCatalogVersionService = defaultCreateManagedInferenceCatalogVersion,
  manageInferenceCatalogVersionService = defaultManageInferenceCatalogVersion,
  principalContext,
}: InferencePageProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = modelCatalogTab(searchParams.get("tab"));
  const [packages, setPackages] = useState<InferencePackageInfo[]>([]);
  const [nextPageToken, setNextPageToken] = useState("");
  const [packageLoading, setPackageLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [error, setError] = useState("");
  const [endpoints, setEndpoints] = useState<ModelEndpointInfo[]>([]);
  const [models, setModels] = useState<InferenceModelInfo[]>([]);
  const [capabilities, setCapabilities] = useState<
    ModelEndpointCapabilityInfo[]
  >([]);
  const [includeDisabled, setIncludeDisabled] = useState(false);
  const [operationFilter, setOperationFilter] = useState("");
  const [catalogRefreshKey, setCatalogRefreshKey] = useState(0);
  const catalogRequestId = useRef(0);
  const [managedCatalogScope, setManagedCatalogScope] = useState({
    spaceId: "",
    domainId: "",
  });
  const [detail, setDetail] = useState<{ title: string; data: unknown } | null>(
    null,
  );
  const [importOpen, setImportOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [summary, setSummary] = useState<ApplyInferencePackageResponse | null>(
    null,
  );
  const [postImportRefreshing, setPostImportRefreshing] = useState(false);
  const [postImportRefreshError, setPostImportRefreshError] = useState("");

  const canViewCatalog = canUseCapability(
    principalContext,
    "inference.catalog.read",
  );
  const canManageCatalog =
    canUseCapability(principalContext, "inference.catalog.manage") ||
    canUseCapability(principalContext, "inference.admin");

  const loadPackages = useCallback(
    async ({
      append = false,
      pageToken = "",
      reportError = true,
    }: {
      append?: boolean;
      pageToken?: string;
      reportError?: boolean;
    } = {}) => {
      if (append) setLoadingMore(true);
      else setPackageLoading(true);
      if (reportError) setError("");
      try {
        const response = await listInferencePackagesService({
          pageSize: 50,
          pageToken,
        });
        setPackages((current) =>
          append ? [...current, ...response.packages] : response.packages,
        );
        setNextPageToken(response.nextPageToken);
        return "";
      } catch (caught) {
        const message = errorText(caught, "Failed to load inference packages");
        if (reportError) setError(message);
        return message;
      } finally {
        if (append) setLoadingMore(false);
        else setPackageLoading(false);
      }
    },
    [listInferencePackagesService],
  );

  const loadCatalog = useCallback(
    async (tab: ModelCatalogTab, reportError = true) => {
      if (tab === "packages") return "";
      const requestId = ++catalogRequestId.current;
      setCatalogLoading(true);
      if (reportError) setError("");
      try {
        if (tab === "endpoints") {
          const [endpointResponse, modelResponse] = await Promise.all([
            listModelEndpointsService({
              pageSize: 100,
              includeDisabled,
            }),
            loadAllModels(listModelsService),
          ]);
          if (requestId === catalogRequestId.current) {
            setEndpoints(endpointResponse.modelEndpoints);
            setModels(modelResponse.models);
          }
        } else {
          const [modelResponse, capabilityResponse] = await Promise.all([
            loadAllModels(listModelsService),
            loadAllCapabilities(listModelEndpointCapabilitiesService, {
              operation: tab === "generative" ? operationFilter : "",
              includeDisabled,
            }),
          ]);
          if (requestId === catalogRequestId.current) {
            setModels(modelResponse.models);
            setCapabilities(capabilityResponse.modelEndpointCapabilities);
          }
        }
        return "";
      } catch (caught) {
        const message = errorText(caught, "Failed to load inference catalog");
        if (reportError && requestId === catalogRequestId.current) {
          setError(message);
        }
        return message;
      } finally {
        if (requestId === catalogRequestId.current) setCatalogLoading(false);
      }
    },
    [
      includeDisabled,
      listModelEndpointCapabilitiesService,
      listModelEndpointsService,
      listModelsService,
      operationFilter,
    ],
  );

  useEffect(() => {
    if (activeTab === "packages") void loadPackages();
    else void loadCatalog(activeTab);
    return () => {
      catalogRequestId.current += 1;
    };
  }, [activeTab, catalogRefreshKey, loadCatalog, loadPackages]);

  const visibleCapabilities = useMemo(
    () => capabilitiesForTab(activeTab, capabilities, operationFilter),
    [activeTab, capabilities, operationFilter],
  );
  const visibleModels = useMemo(
    () =>
      models.filter(
        (model) =>
          (includeDisabled || model.enabled) &&
          (!isModelCatalogKind(activeTab) ||
            modelCatalogKind(model.kind) === activeTab) &&
          (!operationFilter ||
            activeTab !== "generative" ||
            visibleCapabilities.some(
              (capability) => capability.modelId === model.modelId,
            )),
      ),
    [activeTab, includeDisabled, models, operationFilter, visibleCapabilities],
  );
  const tabs = countedTabs(models, includeDisabled, activeTab);

  function setActiveTab(tab: string) {
    const next = new URLSearchParams(searchParams);
    next.set("tab", modelCatalogTab(tab));
    setSearchParams(next);
  }

  async function refresh() {
    if (activeTab === "packages") await loadPackages();
    else await loadCatalog(activeTab);
  }

  async function refreshPostImportData() {
    setPostImportRefreshing(true);
    setPostImportRefreshError("");
    const errors = await Promise.all([
      loadPackages({ reportError: false }),
      loadCatalog(activeTab === "packages" ? "generative" : activeTab, false),
    ]);
    setPostImportRefreshError(errors.filter(Boolean).join("; "));
    setPostImportRefreshing(false);
  }

  async function handleImport(document: InferencePackageDocument) {
    setImporting(true);
    try {
      const result = await applyInferencePackageService(document);
      setImportOpen(false);
      setSummary(result);
      await refreshPostImportData();
    } finally {
      setImporting(false);
    }
  }

  return (
    <section className="space-y-6">
      <PageHeader
        eyebrow="Intelligence"
        title="Models"
        description="Inspect generic inference catalog resources and operate the authoritative replacement catalog lifecycle."
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => void refresh()}
              disabled={catalogLoading || packageLoading || loadingMore}
            >
              Refresh
            </Button>
            {canManageCatalog && (
              <Button
                variant="secondary"
                onClick={() => setImportOpen(true)}
                disabled={importing || postImportRefreshing}
              >
                Import package JSON
              </Button>
            )}
          </>
        }
      />

      {canViewCatalog && (
        <section
          aria-label="Replacement inference catalog scope"
          className={`space-y-4 rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} p-4`}
        >
          <div className="grid gap-3 md:grid-cols-2">
            <label className="space-y-1 text-sm">
              <span>Replacement catalog space scope</span>
              <Input
                value={managedCatalogScope.spaceId}
                onChange={(event) =>
                  setManagedCatalogScope((current) => ({
                    ...current,
                    spaceId: event.target.value,
                  }))
                }
              />
            </label>
            <label className="space-y-1 text-sm">
              <span>Replacement catalog domain scope</span>
              <Input
                value={managedCatalogScope.domainId}
                onChange={(event) =>
                  setManagedCatalogScope((current) => ({
                    ...current,
                    domainId: event.target.value,
                  }))
                }
              />
            </label>
          </div>
          <InferenceCatalogLifecycleController
            scope={managedCatalogScope}
            canManage={canManageCatalog}
            listResourcesService={listManagedInferenceCatalogResourcesService}
            createResourceService={createManagedInferenceCatalogResourceService}
            listVersionsService={listManagedInferenceCatalogVersionsService}
            createVersionService={createManagedInferenceCatalogVersionService}
            manageVersionService={manageInferenceCatalogVersionService}
          />
        </section>
      )}

      <Tabs
        ariaLabel="Model catalog sections"
        tabs={tabs}
        active={activeTab}
        onChange={setActiveTab}
      />

      {error && <Alert>{error}</Alert>}

      {activeTab !== "packages" && (
        <div
          className={`flex flex-wrap items-center gap-4 rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} p-4`}
        >
          {activeTab === "generative" && (
            <label className="space-y-1 text-sm">
              <span>Operation</span>
              <select
                value={operationFilter}
                onChange={(event) => setOperationFilter(event.target.value)}
                className={`rounded-md border px-3 py-2 ${themeClasses.border.input} ${themeClasses.form.input}`}
              >
                <option value="">All operations</option>
                {[
                  "chat",
                  "rerank",
                  "summarize",
                  "classify",
                  "image_analysis",
                ].map((operation) => (
                  <option key={operation} value={operation}>
                    {operation.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={includeDisabled}
              onChange={(event) => setIncludeDisabled(event.target.checked)}
            />
            Include disabled
          </label>
        </div>
      )}

      {activeTab === "packages" ? (
        packageLoading ? (
          <Loading message="Loading inference packages…" />
        ) : (
          <>
            <InferencePackageTable packages={packages} />
            {nextPageToken && (
              <div className="flex justify-center">
                <Button
                  variant="secondary"
                  onClick={() =>
                    void loadPackages({ append: true, pageToken: nextPageToken })
                  }
                  disabled={loadingMore}
                >
                  {loadingMore ? "Loading more…" : "Load more"}
                </Button>
              </div>
            )}
          </>
        )
      ) : catalogLoading ? (
        <Loading message="Loading inference catalog…" />
      ) : activeTab === "endpoints" ? (
        <ModelEndpointTable
          endpoints={endpoints.filter((endpoint) => includeDisabled || endpoint.enabled)}
          onViewDetails={(item) =>
            setDetail({ title: item.key || item.name || "Model endpoint", data: item })
          }
        />
      ) : isModelCatalogKind(activeTab) ? (
        <InferenceModelTable
          models={visibleModels}
          capabilities={visibleCapabilities}
          kind={activeTab}
          onViewDetails={(item) =>
            setDetail({ title: item.key || item.modelName || "Model", data: item })
          }
        />
      ) : null}

      <ImportInferencePackageModal
        open={importOpen && canManageCatalog}
        loading={importing}
        onClose={() => setImportOpen(false)}
        onImport={handleImport}
      />
      {detail && (
        <CatalogDetailDrawer
          title={detail.title}
          data={detail.data}
          onClose={() => setDetail(null)}
        />
      )}
      <ImportInferencePackageSummaryDialog
        result={summary}
        refreshing={postImportRefreshing}
        refreshError={postImportRefreshError}
        onRetryRefresh={() => void refreshPostImportData()}
        onClose={() => {
          setSummary(null);
          setPostImportRefreshError("");
        }}
        onViewCatalog={(target) => {
          setSummary(null);
          setPostImportRefreshError("");
          if (target === "vectorStores") {
            navigate("/intelligence/vector-stores");
            return;
          }
          setActiveTab(target === "models" ? "generative" : target);
          setCatalogRefreshKey((current) => current + 1);
        }}
      />
    </section>
  );
}

function Loading({ message }: { message: string }) {
  return (
    <div
      className={`rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} p-8 text-center`}
    >
      <Text intent="muted">{message}</Text>
    </div>
  );
}

type ListModelsService = NonNullable<InferencePageProps["listModelsService"]>;
type ListCapabilitiesService = NonNullable<
  InferencePageProps["listModelEndpointCapabilitiesService"]
>;

async function loadAllModels(
  service: ListModelsService,
): Promise<ListModelsResponse> {
  const models: InferenceModelInfo[] = [];
  const seen = new Set<string>();
  let pageToken = "";
  do {
    const response = await service({
      pageSize: 100,
      ...(pageToken ? { pageToken } : {}),
    });
    models.push(...response.models);
    pageToken = response.nextPageToken;
    if (pageToken && seen.has(pageToken)) {
      throw new Error("Model catalog pagination returned a repeated page token");
    }
    if (pageToken) seen.add(pageToken);
  } while (pageToken);
  return { models, nextPageToken: "" };
}

async function loadAllCapabilities(
  service: ListCapabilitiesService,
  input: Pick<
    ListModelEndpointCapabilitiesInput,
    "operation" | "includeDisabled"
  >,
): Promise<ListModelEndpointCapabilitiesResponse> {
  const modelEndpointCapabilities: ModelEndpointCapabilityInfo[] = [];
  const seen = new Set<string>();
  let pageToken = "";
  do {
    const response = await service({
      ...input,
      pageSize: 500,
      ...(pageToken ? { pageToken } : {}),
    });
    modelEndpointCapabilities.push(...response.modelEndpointCapabilities);
    pageToken = response.nextPageToken;
    if (pageToken && seen.has(pageToken)) {
      throw new Error("Model capability pagination returned a repeated page token");
    }
    if (pageToken) seen.add(pageToken);
  } while (pageToken);
  return { modelEndpointCapabilities, nextPageToken: "" };
}

function countedTabs(
  models: InferenceModelInfo[],
  includeDisabled: boolean,
  selected: ModelCatalogTab,
) {
  const counts: Record<ModelCatalogKind, number> = {
    generative: 0,
    embedding: 0,
    other: 0,
  };
  for (const model of models) {
    if (!includeDisabled && !model.enabled) continue;
    counts[modelCatalogKind(model.kind)] += 1;
  }
  return catalogTabs
    .filter(
      (tab) => tab.id !== "other" || counts.other > 0 || selected === "other",
    )
    .map((tab) =>
      isModelCatalogKind(tab.id)
        ? { ...tab, label: `${tab.label} (${counts[tab.id]})` }
        : tab,
    );
}

function capabilitiesForTab(
  tab: ModelCatalogTab,
  capabilities: ModelEndpointCapabilityInfo[],
  operationFilter: string,
) {
  if (tab === "embedding") {
    return capabilities.filter(
      (capability) => normalizedOperation(capability.operation) === "embeddings",
    );
  }
  if (tab !== "generative") return capabilities;
  return capabilities.filter((capability) => {
    const operation = normalizedOperation(capability.operation);
    return (
      operation !== "embeddings" &&
      (!operationFilter || operation === operationFilter)
    );
  });
}

function normalizedOperation(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/^inference_operation_/, "");
}

function errorText(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}
