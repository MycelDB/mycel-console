import { useCallback, useEffect, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import {
  Alert,
  Button,
  Input,
  Text,
  formatEnumLabel,
  themeClasses,
} from "../../../components/typography";
import {
  createManagedInferenceCatalogResource as defaultCreateResource,
  createManagedInferenceCatalogVersion as defaultCreateVersion,
  listManagedInferenceCatalogResources as defaultListResources,
  listManagedInferenceCatalogVersions as defaultListVersions,
  manageInferenceCatalogVersion as defaultManageVersion,
} from "../../../services/adminService";
import type {
  CatalogParameterDefinitionInput,
  CatalogParameterValue,
  CreateManagedInferenceCatalogResourceInput,
  CreateManagedInferenceCatalogVersionInput,
  ManageInferenceCatalogVersionInput,
  ManagedInferenceCatalogContractInput,
  ManagedInferenceCatalogMutationResponse,
  ManagedInferenceCatalogResourceInfo,
  ManagedInferenceCatalogResourceKind,
  ManagedInferenceCatalogScopeInput,
  ManagedInferenceCatalogVersionInfo,
  ManagedInferenceCatalogVersionsInput,
} from "../../../types/inferenceCatalog";

type Scope = Readonly<{ spaceId: string; domainId: string }>;

type Props = {
  scope: Scope;
  canManage: boolean;
  listResourcesService?: (
    input: ManagedInferenceCatalogScopeInput,
  ) => Promise<ManagedInferenceCatalogResourceInfo[]>;
  createResourceService?: (
    input: CreateManagedInferenceCatalogResourceInput,
  ) => Promise<ManagedInferenceCatalogMutationResponse>;
  listVersionsService?: (
    input: ManagedInferenceCatalogVersionsInput,
  ) => Promise<ManagedInferenceCatalogVersionInfo[]>;
  createVersionService?: (
    input: CreateManagedInferenceCatalogVersionInput,
  ) => Promise<ManagedInferenceCatalogVersionInfo>;
  manageVersionService?: (
    input: ManageInferenceCatalogVersionInput,
  ) => Promise<ManagedInferenceCatalogMutationResponse>;
};

type Draft = ReturnType<typeof emptyDraft>;

const resourceKinds: ManagedInferenceCatalogResourceKind[] = [
  "endpoint",
  "model",
  "capability",
  "price_definition",
];
const operations = [
  "embeddings",
  "chat",
  "rerank",
  "summarize",
  "classify",
  "image_analysis",
] as const;

export function InferenceCatalogLifecycleController({
  scope,
  canManage,
  listResourcesService = defaultListResources,
  createResourceService = defaultCreateResource,
  listVersionsService = defaultListVersions,
  createVersionService = defaultCreateVersion,
  manageVersionService = defaultManageVersion,
}: Props) {
  const [kind, setKind] =
    useState<ManagedInferenceCatalogResourceKind>("endpoint");
  const [resources, setResources] = useState<
    ManagedInferenceCatalogResourceInfo[]
  >([]);
  const [versions, setVersions] = useState<
    Record<string, ManagedInferenceCatalogVersionInfo[]>
  >({});
  const [expandedResource, setExpandedResource] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [versionEditor, setVersionEditor] =
    useState<ManagedInferenceCatalogResourceInfo | null>(null);
  const [draft, setDraft] = useState(emptyDraft());
  const [pendingAction, setPendingAction] = useState<{
    resource: ManagedInferenceCatalogResourceInfo;
    version: ManagedInferenceCatalogVersionInfo;
    action: "activate" | "retire";
  } | null>(null);
  const [actionConfirmed, setActionConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const scopeValid = !scope.domainId.trim() || Boolean(scope.spaceId.trim());
  const load = useCallback(async () => {
    if (!scopeValid) {
      setResources([]);
      return;
    }
    setLoading(true);
    setError("");
    try {
      setResources(await listResourcesService({ ...scope, resourceKind: kind }));
    } catch (caught) {
      setError(errorText(caught, "Failed to load replacement inference catalog"));
    } finally {
      setLoading(false);
    }
  }, [kind, listResourcesService, scope, scopeValid]);

  useEffect(() => {
    setVersions({});
    setExpandedResource("");
    setCreateOpen(false);
    setVersionEditor(null);
    setPendingAction(null);
    setDraft(emptyDraft());
    void load();
  }, [load]);

  async function createResource() {
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const result = await createResourceService({
        ...scope,
        resourceKind: kind,
        resourceId: newUuid(),
        key: required(draft.key, "Catalog key"),
        displayName: required(draft.displayName, "Display name"),
        description: draft.description.trim(),
        labels: parseLabels(draft.labels),
        contract: buildContract(kind, draft),
        idempotencyKey: newIdentity(),
      });
      setMessage(
        `${formatEnumLabel(kind)} ${result.resource?.key ?? draft.key.trim()} created.`,
      );
      setCreateOpen(false);
      setDraft(emptyDraft());
      await load();
    } catch (caught) {
      setError(errorText(caught, "Failed to create inference catalog resource"));
    } finally {
      setLoading(false);
    }
  }

  async function toggleVersions(resource: ManagedInferenceCatalogResourceInfo) {
    if (expandedResource === resource.resourceId) {
      setExpandedResource("");
      return;
    }
    setExpandedResource(resource.resourceId);
    if (versions[resource.resourceId]) return;
    await reloadVersions(resource);
  }

  async function reloadVersions(resource: ManagedInferenceCatalogResourceInfo) {
    setLoading(true);
    setError("");
    try {
      const loaded = await listVersionsService({
        ...scope,
        resourceKind: resource.resourceKind,
        resourceId: resource.resourceId,
      });
      setVersions((current) => ({
        ...current,
        [resource.resourceId]: loaded,
      }));
    } catch (caught) {
      setError(errorText(caught, "Failed to load inference catalog versions"));
    } finally {
      setLoading(false);
    }
  }

  function openVersionEditor(resource: ManagedInferenceCatalogResourceInfo) {
    const next = emptyDraft();
    if (resource.resourceKind === "model") {
      next.contractSourceVersionId = resource.activeVersionId;
    }
    setDraft(next);
    setVersionEditor(resource);
    setCreateOpen(false);
    setPendingAction(null);
    setError("");
  }

  async function createVersion() {
    if (!versionEditor) return;
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const created = await createVersionService({
        ...scope,
        resourceKind: versionEditor.resourceKind,
        resourceId: versionEditor.resourceId,
        inferenceCatalogVersionId: newUuid(),
        contract: buildContract(versionEditor.resourceKind, draft),
        idempotencyKey: newIdentity(),
      });
      setMessage(`Inference catalog version ${created.version} created.`);
      setVersionEditor(null);
      setDraft(emptyDraft());
      await reloadVersions(versionEditor);
    } catch (caught) {
      setError(errorText(caught, "Failed to create inference catalog version"));
    } finally {
      setLoading(false);
    }
  }

  async function submitAction() {
    if (!pendingAction || !actionConfirmed) {
      setError("Explicit catalog lifecycle confirmation is required.");
      return;
    }
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const result = await manageVersionService({
        ...scope,
        inferenceCatalogVersionId:
          pendingAction.version.inferenceCatalogVersionId,
        action: pendingAction.action,
        idempotencyKey: newIdentity(),
      });
      setMessage(
        result.operation
          ? `Catalog operation ${result.operation.operationId} is ${formatEnumLabel(result.operation.state)}.`
          : `Catalog version ${pendingAction.action} completed.`,
      );
      const resource = pendingAction.resource;
      setPendingAction(null);
      setActionConfirmed(false);
      await reloadVersions(resource);
      await load();
    } catch (caught) {
      setError(errorText(caught, "Failed to update inference catalog lifecycle"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-label="Managed inference catalog lifecycle"
      className={`space-y-4 rounded-xl border ${themeClasses.border.default} p-4`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Text as="h3" className="font-medium">
            Replacement inference catalog
          </Text>
          <Text intent="muted" size="sm">
            Immutable endpoint, model, capability, pricing, and version contracts.
          </Text>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => void load()}
            disabled={loading || !scopeValid}
          >
            {loading ? "Refreshing…" : "Refresh catalog"}
          </Button>
          {canManage && scopeValid && (
            <Button
              variant="secondary"
              onClick={() => {
                setCreateOpen((value) => !value);
                setVersionEditor(null);
                setPendingAction(null);
                setDraft(emptyDraft());
              }}
            >
              {createOpen ? "Cancel create" : "Create catalog resource"}
            </Button>
          )}
        </div>
      </div>

      {!scopeValid && <Alert>A domain scope requires a space scope.</Alert>}
      {error && <Alert>{error}</Alert>}
      {message && <Alert>{message}</Alert>}

      <SelectField
        label="Catalog resource kind"
        value={kind}
        options={resourceKinds}
        onChange={(value) =>
          setKind(value as ManagedInferenceCatalogResourceKind)
        }
      />

      {createOpen && canManage && (
        <div
          className={`space-y-3 rounded-lg border ${themeClasses.border.default} p-4`}
        >
          <Text className="font-medium">
            Create {formatEnumLabel(kind)} with initial version
          </Text>
          <div className="grid gap-3 md:grid-cols-2">
            <LabeledInput
              label="Catalog key"
              value={draft.key}
              onChange={(key) => setDraft((value) => ({ ...value, key }))}
            />
            <LabeledInput
              label="Catalog display name"
              value={draft.displayName}
              onChange={(displayName) =>
                setDraft((value) => ({ ...value, displayName }))
              }
            />
            <LabeledInput
              label="Catalog description"
              value={draft.description}
              onChange={(description) =>
                setDraft((value) => ({ ...value, description }))
              }
            />
            <LabeledInput
              label="Catalog labels (key=value, comma separated)"
              value={draft.labels}
              onChange={(labels) =>
                setDraft((value) => ({ ...value, labels }))
              }
            />
          </div>
          <ContractEditor kind={kind} draft={draft} setDraft={setDraft} />
          <Button
            onClick={() => void createResource()}
            disabled={loading || !draft.key.trim() || !draft.displayName.trim()}
          >
            Create catalog resource
          </Button>
        </div>
      )}

      {versionEditor && canManage && (
        <div
          className={`space-y-3 rounded-lg border ${themeClasses.border.default} p-4`}
        >
          <Text className="font-medium">
            Create version for {versionEditor.key}
          </Text>
          <ContractEditor
            kind={versionEditor.resourceKind}
            draft={draft}
            setDraft={setDraft}
          />
          <div className="flex gap-2">
            <Button onClick={() => void createVersion()} disabled={loading}>
              Create catalog version
            </Button>
            <Button variant="secondary" onClick={() => setVersionEditor(null)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {pendingAction && canManage && (
        <div
          className={`space-y-3 rounded-lg border ${themeClasses.border.default} p-4`}
        >
          <Text className="font-medium">
            {formatEnumLabel(pendingAction.action)} catalog version {pendingAction.version.version}
          </Text>
          <label className="flex items-start gap-2 text-sm text-rose-700 dark:text-rose-300">
            <input
              type="checkbox"
              checked={actionConfirmed}
              onChange={(event) => setActionConfirmed(event.target.checked)}
            />
            {pendingAction.action === "retire"
              ? "I reviewed profile, capability, price, credential, and budget dependencies and understand retirement is usage fenced."
              : "I reviewed the immutable contract and understand activation changes the current catalog version immediately."}
          </label>
          <div className="flex gap-2">
            <Button onClick={() => void submitAction()} disabled={loading}>
              Confirm {pendingAction.action}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setPendingAction(null);
                setActionConfirmed(false);
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {scopeValid && resources.length === 0 ? (
        <Text intent="muted" size="sm">
          No replacement {formatEnumLabel(kind)} resources match this scope.
        </Text>
      ) : (
        <div className="space-y-3">
          {resources.map((resource) => (
            <div
              key={resource.resourceId}
              className={`rounded-lg border ${themeClasses.border.default} p-4`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="font-medium">
                    {resource.displayName || resource.key}
                  </div>
                  <div className="font-mono text-xs">{resource.resourceId}</div>
                  <div className="mt-1 text-xs">
                    Active version {resource.activeVersionId || "none"}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => void toggleVersions(resource)}
                  >
                    {expandedResource === resource.resourceId
                      ? "Hide versions"
                      : "Versions"}
                  </Button>
                  {canManage && (
                    <Button
                      variant="secondary"
                      onClick={() => openVersionEditor(resource)}
                    >
                      New version
                    </Button>
                  )}
                </div>
              </div>

              {expandedResource === resource.resourceId && (
                <div
                  className={`mt-4 space-y-3 border-t ${themeClasses.border.default} pt-3`}
                >
                  {(versions[resource.resourceId] ?? []).map((version) => (
                    <div
                      key={version.inferenceCatalogVersionId}
                      className={`rounded-md border ${themeClasses.border.default} p-3`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="font-medium">
                            Version {version.version} · {formatEnumLabel(version.lifecycle)} · {formatEnumLabel(version.readiness)}
                          </div>
                          <div className="font-mono text-xs">
                            {version.inferenceCatalogVersionId}
                          </div>
                          <VersionSummary version={version} />
                        </div>
                        {canManage && (
                          <div className="flex flex-wrap gap-2">
                            {version.lifecycle === "active" &&
                              resource.activeVersionId !==
                                version.inferenceCatalogVersionId && (
                                <Button
                                  variant="secondary"
                                  onClick={() => {
                                    setPendingAction({
                                      resource,
                                      version,
                                      action: "activate",
                                    });
                                    setActionConfirmed(false);
                                    setVersionEditor(null);
                                  }}
                                >
                                  Activate
                                </Button>
                              )}
                            {version.lifecycle === "active" &&
                              resource.activeVersionId !==
                                version.inferenceCatalogVersionId && (
                                <Button
                                  variant="secondary"
                                  onClick={() => {
                                    setPendingAction({
                                      resource,
                                      version,
                                      action: "retire",
                                    });
                                    setActionConfirmed(false);
                                    setVersionEditor(null);
                                  }}
                                >
                                  Retire
                                </Button>
                              )}
                          </div>
                        )}
                      </div>
                      {version.resolvedDependencies.length > 0 && (
                        <div className="mt-2 text-xs">
                          Dependencies: {version.resolvedDependencies.map((item) => `${item.dependencyKind}:${item.versionId || item.resourceId}`).join(", ")}
                        </div>
                      )}
                      {version.diagnostics.map((diagnostic) => (
                        <Alert key={`${diagnostic.code}:${diagnostic.path}`}>
                          {formatEnumLabel(diagnostic.severity)} {diagnostic.code}: {diagnostic.message}
                        </Alert>
                      ))}
                    </div>
                  ))}
                  {(versions[resource.resourceId] ?? []).length === 0 && (
                    <Text intent="muted" size="sm">
                      No catalog versions.
                    </Text>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function ContractEditor({
  kind,
  draft,
  setDraft,
}: {
  kind: ManagedInferenceCatalogResourceKind;
  draft: Draft;
  setDraft: Dispatch<SetStateAction<Draft>>;
}) {
  const update = (key: keyof Draft, value: string | boolean) =>
    setDraft((current) => ({ ...current, [key]: value }));
  if (kind === "endpoint") {
    return (
      <div className="grid gap-3 md:grid-cols-2">
        <LabeledInput label="Endpoint connector type" value={draft.connectorType} onChange={(value) => update("connectorType", value)} />
        <LabeledInput label="Endpoint URL" value={draft.endpointUrl} onChange={(value) => update("endpointUrl", value)} />
        <SelectField label="Endpoint network class" value={draft.networkClass} options={["local", "private_network", "public_internet"]} onChange={(value) => update("networkClass", value)} />
        <SelectField label="Endpoint privacy class" value={draft.privacyClass} options={["local_only", "private", "third_party"]} onChange={(value) => update("privacyClass", value)} />
        <LabeledInput label="Endpoint credential auth types (comma separated)" value={draft.credentialAuthTypes} onChange={(value) => update("credentialAuthTypes", value)} />
        <JsonField label="Endpoint parameter definitions JSON" value={draft.parameterDefinitions} onChange={(value) => update("parameterDefinitions", value)} />
        <JsonField label="Endpoint resolved parameters JSON" value={draft.parameters} onChange={(value) => update("parameters", value)} />
      </div>
    );
  }
  if (kind === "model") {
    return (
      <div className="grid gap-3 md:grid-cols-2">
        <LabeledInput label="Model contract source version ID" value={draft.contractSourceVersionId} onChange={(value) => update("contractSourceVersionId", value)} />
        <LabeledInput label="Provider model name" value={draft.providerModelName} onChange={(value) => update("providerModelName", value)} />
        <LabeledInput label="Model input modalities (comma separated)" value={draft.inputModalities} onChange={(value) => update("inputModalities", value)} />
        <LabeledInput label="Model output modalities (comma separated)" value={draft.outputModalities} onChange={(value) => update("outputModalities", value)} />
        <LabeledInput label="Model context tokens" value={draft.contextTokens} onChange={(value) => update("contextTokens", value)} />
        <LabeledInput label="Model maximum output tokens" value={draft.maximumOutputTokens} onChange={(value) => update("maximumOutputTokens", value)} />
        <Text intent="muted" size="sm">
          Kind, embedding-type evidence, preprocessing, output contracts, and fingerprints are copied from the exact server model version inside Rust.
        </Text>
      </div>
    );
  }
  if (kind === "capability") {
    return (
      <div className="grid gap-3 md:grid-cols-2">
        <LabeledInput label="Capability endpoint version ID" value={draft.endpointVersionId} onChange={(value) => update("endpointVersionId", value)} />
        <LabeledInput label="Capability model version ID" value={draft.modelVersionId} onChange={(value) => update("modelVersionId", value)} />
        <SelectField label="Capability operation" value={draft.operation} options={[...operations]} onChange={(value) => update("operation", value)} />
        <SelectField label="Capability batching mode" value={draft.batchingMode} options={["single", "batch"]} onChange={(value) => update("batchingMode", value)} />
        <LabeledInput label="Capability maximum batch items" value={draft.maximumBatchItems} onChange={(value) => update("maximumBatchItems", value)} />
        <LabeledInput label="Capability maximum input tokens" value={draft.maximumInputTokens} onChange={(value) => update("maximumInputTokens", value)} />
        <LabeledInput label="Capability maximum output tokens" value={draft.maximumOutputTokens} onChange={(value) => update("maximumOutputTokens", value)} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.supportsJsonMode} onChange={(event) => update("supportsJsonMode", event.target.checked)} />Supports JSON mode</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.supportsToolCalls} onChange={(event) => update("supportsToolCalls", event.target.checked)} />Supports tool calls</label>
        <JsonField label="Capability parameter definitions JSON" value={draft.parameterDefinitions} onChange={(value) => update("parameterDefinitions", value)} />
        <JsonField label="Capability default parameters JSON" value={draft.parameters} onChange={(value) => update("parameters", value)} />
      </div>
    );
  }
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <LabeledInput label="Price currency" value={draft.currency} onChange={(value) => update("currency", value)} />
      <LabeledInput label="Priced capability version IDs (comma separated)" value={draft.capabilityVersionIds} onChange={(value) => update("capabilityVersionIds", value)} />
      <LabeledInput label="Fixed request micros" value={draft.fixedRequestMicros} onChange={(value) => update("fixedRequestMicros", value)} />
      <LabeledInput label="Batch item micros" value={draft.batchItemMicros} onChange={(value) => update("batchItemMicros", value)} />
      <LabeledInput label="Input micros per million tokens" value={draft.inputMicrosPerMillionTokens} onChange={(value) => update("inputMicrosPerMillionTokens", value)} />
      <LabeledInput label="Output micros per million tokens" value={draft.outputMicrosPerMillionTokens} onChange={(value) => update("outputMicrosPerMillionTokens", value)} />
    </div>
  );
}

function VersionSummary({ version }: { version: ManagedInferenceCatalogVersionInfo }) {
  if (version.endpoint) {
    return <div className="mt-1 text-xs">{version.endpoint.connectorType} · {version.endpoint.endpointUrl} · {formatEnumLabel(version.endpoint.networkClass)} · {formatEnumLabel(version.endpoint.privacyClass)}</div>;
  }
  if (version.model) {
    return <div className="mt-1 text-xs">{formatEnumLabel(version.model.kind)} · {version.model.providerModelName} · context {version.model.contextTokens} · output {version.model.maximumOutputTokens} · preprocessing {version.model.preprocessingContractId} v{version.model.preprocessingContractVersion}</div>;
  }
  if (version.capability) {
    return <div className="mt-1 text-xs">{formatEnumLabel(version.capability.operation)} · endpoint {version.capability.endpointVersionId} · model {version.capability.modelVersionId} · {formatEnumLabel(version.capability.batchingMode)}</div>;
  }
  if (version.priceDefinition) {
    return <div className="mt-1 text-xs">{version.priceDefinition.currency} · request {version.priceDefinition.fixedRequestMicros} µ · input {version.priceDefinition.inputMicrosPerMillionTokens} µ/M · output {version.priceDefinition.outputMicrosPerMillionTokens} µ/M</div>;
  }
  return null;
}

function buildContract(
  kind: ManagedInferenceCatalogResourceKind,
  draft: Draft,
): ManagedInferenceCatalogContractInput {
  if (kind === "endpoint") {
    return {
      endpoint: {
        connectorType: required(draft.connectorType, "Endpoint connector type"),
        endpointUrl: required(draft.endpointUrl, "Endpoint URL"),
        networkClass: draft.networkClass as "local" | "private_network" | "public_internet",
        privacyClass: draft.privacyClass as "local_only" | "private" | "third_party",
        credentialAuthTypes: parseCsv(draft.credentialAuthTypes) as ("none" | "api_key" | "bearer" | "basic")[],
        parameterDefinitions: parseJson<CatalogParameterDefinitionInput[]>(draft.parameterDefinitions, "Endpoint parameter definitions"),
        resolvedParameters: parseJson<Record<string, CatalogParameterValue>>(draft.parameters, "Endpoint resolved parameters"),
      },
    };
  }
  if (kind === "model") {
    return {
      model: {
        contractSourceVersionId: required(draft.contractSourceVersionId, "Model contract source version ID"),
        providerModelName: required(draft.providerModelName, "Provider model name"),
        inputModalities: parseCsv(draft.inputModalities),
        outputModalities: parseCsv(draft.outputModalities),
        contextTokens: decimal(draft.contextTokens, "Model context tokens"),
        maximumOutputTokens: decimal(draft.maximumOutputTokens, "Model maximum output tokens"),
      },
    };
  }
  if (kind === "capability") {
    return {
      capability: {
        endpointVersionId: required(draft.endpointVersionId, "Endpoint version ID"),
        modelVersionId: required(draft.modelVersionId, "Model version ID"),
        operation: draft.operation as typeof operations[number],
        supportsJsonMode: draft.supportsJsonMode,
        supportsToolCalls: draft.supportsToolCalls,
        batchingMode: draft.batchingMode as "single" | "batch",
        maximumBatchItems: decimal(draft.maximumBatchItems, "Maximum batch items"),
        maximumInputTokens: decimal(draft.maximumInputTokens, "Maximum input tokens"),
        maximumOutputTokens: decimal(draft.maximumOutputTokens, "Maximum output tokens"),
        parameterDefinitions: parseJson<CatalogParameterDefinitionInput[]>(draft.parameterDefinitions, "Capability parameter definitions"),
        defaultParameters: parseJson<Record<string, CatalogParameterValue>>(draft.parameters, "Capability default parameters"),
      },
    };
  }
  const rates = [draft.fixedRequestMicros, draft.batchItemMicros, draft.inputMicrosPerMillionTokens, draft.outputMicrosPerMillionTokens].map((value) => decimal(value, "Price rate"));
  if (rates.every((value) => value === "0")) {
    throw new Error("Price definitions require at least one non-zero rate.");
  }
  return {
    priceDefinition: {
      currency: required(draft.currency, "Price currency").toUpperCase(),
      capabilityVersionIds: parseCsv(draft.capabilityVersionIds),
      fixedRequestMicros: rates[0],
      batchItemMicros: rates[1],
      inputMicrosPerMillionTokens: rates[2],
      outputMicrosPerMillionTokens: rates[3],
    },
  };
}

function emptyDraft() {
  return {
    key: "",
    displayName: "",
    description: "",
    labels: "",
    connectorType: "openai-compatible",
    endpointUrl: "",
    networkClass: "public_internet",
    privacyClass: "third_party",
    credentialAuthTypes: "bearer",
    parameterDefinitions: "[]",
    parameters: "{}",
    contractSourceVersionId: "",
    providerModelName: "",
    inputModalities: "text",
    outputModalities: "text",
    contextTokens: "0",
    maximumOutputTokens: "0",
    endpointVersionId: "",
    modelVersionId: "",
    operation: "chat",
    supportsJsonMode: false,
    supportsToolCalls: false,
    batchingMode: "single",
    maximumBatchItems: "1",
    maximumInputTokens: "0",
    currency: "USD",
    capabilityVersionIds: "",
    fixedRequestMicros: "0",
    batchItemMicros: "0",
    inputMicrosPerMillionTokens: "0",
    outputMicrosPerMillionTokens: "0",
  };
}

function LabeledInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="space-y-1 text-sm"><span>{label}</span><Input value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}

function SelectField({ label, value, options, onChange }: { label: string; value: string; options: readonly string[]; onChange: (value: string) => void }) {
  return <label className="space-y-1 text-sm"><span>{label}</span><select className={`w-full rounded-md border px-3 py-2 ${themeClasses.border.input} ${themeClasses.form.input}`} value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option} value={option}>{formatEnumLabel(option)}</option>)}</select></label>;
}

function JsonField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="space-y-1 text-sm"><span>{label}</span><textarea className={`min-h-28 w-full rounded-md border px-3 py-2 font-mono text-xs ${themeClasses.border.input} ${themeClasses.form.input}`} value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}

function parseJson<T>(value: string, label: string): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    throw new Error(`${label} must be valid JSON.`);
  }
}

function parseCsv(value: string): string[] {
  return [...new Set(value.split(",").map((item) => item.trim()).filter(Boolean))];
}

function parseLabels(value: string): Record<string, string> {
  return Object.fromEntries(parseCsv(value).map((entry) => {
    const separator = entry.indexOf("=");
    if (separator <= 0) throw new Error("Catalog labels must use key=value syntax.");
    return [entry.slice(0, separator).trim(), entry.slice(separator + 1).trim()];
  }));
}

function decimal(value: string, label: string): string {
  const normalized = value.trim() || "0";
  if (!/^\d+$/.test(normalized)) throw new Error(`${label} must be an unsigned decimal integer.`);
  return normalized.replace(/^0+(?=\d)/, "");
}

function required(value: string, label: string): string {
  const normalized = value.trim();
  if (!normalized) throw new Error(`${label} is required.`);
  return normalized;
}

function newUuid(): string {
  const randomUUID = globalThis.crypto?.randomUUID;
  if (typeof randomUUID === "function") return randomUUID.call(globalThis.crypto);
  const bytes = new Uint8Array(16);
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10).join("")}`;
}

function newIdentity(): string {
  return `console-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function errorText(value: unknown, fallback: string): string {
  return value instanceof Error && value.message ? value.message : fallback;
}
