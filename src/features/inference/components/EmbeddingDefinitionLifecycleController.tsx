import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Button,
  Input,
  Text,
  formatEnumLabel,
  themeClasses,
} from "../../../components/typography";
import {
  createManagedEmbeddingDefinition as defaultCreateDefinition,
  createManagedEmbeddingDefinitionVersion as defaultCreateVersion,
  deleteManagedEmbeddingDefinition as defaultDeleteDefinition,
  listManagedEmbeddingDefinitionUsage as defaultListUsage,
  listManagedEmbeddingDefinitionVersions as defaultListVersions,
  listManagedEmbeddingDefinitions as defaultListDefinitions,
  manageEmbeddingDefinitionVersionLifecycle as defaultManageVersion,
} from "../../../services/adminService";
import type {
  CreateManagedEmbeddingDefinitionInput,
  CreateManagedEmbeddingDefinitionVersionInput,
  DeleteManagedEmbeddingDefinitionInput,
  EmbeddingDefinitionOperationInfo,
  EmbeddingDefinitionUsageInfo,
  EmbeddingFieldBindingInput,
  EmbeddingGenerationMode,
  ListManagedEmbeddingDefinitionsInput,
  ManagedEmbeddingDefinitionInfo,
  ManagedEmbeddingDefinitionUsageInput,
  ManagedEmbeddingDefinitionVersionActionInput,
  ManagedEmbeddingDefinitionVersionInfo,
  ManagedEmbeddingDefinitionVersionMutationResponse,
  ManagedEmbeddingDefinitionVersionsInput,
} from "../../../types/embeddingDefinitions";

type Scope = Readonly<{ spaceId: string; domainId: string }>;
type VersionAction = ManagedEmbeddingDefinitionVersionActionInput["action"];

type Props = {
  scope: Scope;
  canManage: boolean;
  listDefinitionsService?: (
    input: ListManagedEmbeddingDefinitionsInput,
  ) => Promise<ManagedEmbeddingDefinitionInfo[]>;
  createDefinitionService?: (
    input: CreateManagedEmbeddingDefinitionInput,
  ) => Promise<ManagedEmbeddingDefinitionInfo>;
  listVersionsService?: (
    input: ManagedEmbeddingDefinitionVersionsInput,
  ) => Promise<ManagedEmbeddingDefinitionVersionInfo[]>;
  createVersionService?: (
    input: CreateManagedEmbeddingDefinitionVersionInput,
  ) => Promise<ManagedEmbeddingDefinitionVersionInfo>;
  manageVersionService?: (
    input: ManagedEmbeddingDefinitionVersionActionInput,
  ) => Promise<ManagedEmbeddingDefinitionVersionMutationResponse>;
  deleteDefinitionService?: (
    input: DeleteManagedEmbeddingDefinitionInput,
  ) => Promise<EmbeddingDefinitionOperationInfo>;
  listUsageService?: (
    input: ManagedEmbeddingDefinitionUsageInput,
  ) => Promise<EmbeddingDefinitionUsageInfo[]>;
};

const defaultBindings = JSON.stringify(
  [
    {
      outputName: "text",
      source: {
        valueKind: "dynamic_path",
        dynamicPath: "properties.text",
        cardinality: "single",
        required: true,
      },
      order: 0,
    },
  ],
  null,
  2,
);

export function EmbeddingDefinitionLifecycleController({
  scope,
  canManage,
  listDefinitionsService = defaultListDefinitions,
  createDefinitionService = defaultCreateDefinition,
  listVersionsService = defaultListVersions,
  createVersionService = defaultCreateVersion,
  manageVersionService = defaultManageVersion,
  deleteDefinitionService = defaultDeleteDefinition,
  listUsageService = defaultListUsage,
}: Props) {
  const [resources, setResources] = useState<ManagedEmbeddingDefinitionInfo[]>([]);
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ key: "", displayName: "", description: "", labels: "" });
  const [versionEditor, setVersionEditor] = useState<ManagedEmbeddingDefinitionInfo | null>(null);
  const [versionForm, setVersionForm] = useState({
    embeddingTypeId: "",
    generationMode: "external" as EmbeddingGenerationMode,
    managedGenerationProfileVersionId: "",
    queryInferenceProfileVersionId: "",
    budgetPolicyVersionId: "",
    fieldBindings: defaultBindings,
    parameters: "{}",
  });
  const [expandedDefinition, setExpandedDefinition] = useState("");
  const [versions, setVersions] = useState<Record<string, ManagedEmbeddingDefinitionVersionInfo[]>>({});
  const [pendingAction, setPendingAction] = useState<{
    version: ManagedEmbeddingDefinitionVersionInfo;
    action: VersionAction;
  } | null>(null);
  const [actionReason, setActionReason] = useState("");
  const [actionConfirmed, setActionConfirmed] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ManagedEmbeddingDefinitionInfo | null>(null);
  const [deleteConfirmed, setDeleteConfirmed] = useState(false);
  const [usageKey, setUsageKey] = useState("");
  const [usage, setUsage] = useState<Record<string, EmbeddingDefinitionUsageInfo[]>>({});

  const scopeReady = Boolean(scope.spaceId.trim() && scope.domainId.trim());
  const load = useCallback(async () => {
    if (!scopeReady) {
      setResources([]);
      return;
    }
    setLoading(true);
    setError("");
    try {
      setResources(await listDefinitionsService({ ...scope, includeDeleted }));
    } catch (caught) {
      setError(errorText(caught, "Failed to load embedding definitions"));
    } finally {
      setLoading(false);
    }
  }, [includeDeleted, listDefinitionsService, scope, scopeReady]);

  useEffect(() => {
    setVersions({});
    setExpandedDefinition("");
    setUsage({});
    setUsageKey("");
    void load();
  }, [load]);

  async function createDefinition() {
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const created = await createDefinitionService({
        ...scope,
        embeddingDefinitionId: newUuid(),
        key: createForm.key.trim(),
        displayName: createForm.displayName.trim(),
        description: createForm.description.trim(),
        labels: parseLabels(createForm.labels),
        idempotencyKey: newIdentity(),
      });
      setMessage(`Embedding definition ${created.key} created.`);
      setCreateOpen(false);
      setCreateForm({ key: "", displayName: "", description: "", labels: "" });
      await load();
    } catch (caught) {
      setError(errorText(caught, "Failed to create embedding definition"));
    } finally {
      setLoading(false);
    }
  }

  async function toggleVersions(resource: ManagedEmbeddingDefinitionInfo) {
    if (expandedDefinition === resource.embeddingDefinitionId) {
      setExpandedDefinition("");
      return;
    }
    setExpandedDefinition(resource.embeddingDefinitionId);
    if (versions[resource.embeddingDefinitionId]) return;
    await reloadVersions(resource);
  }

  async function reloadVersions(resource: ManagedEmbeddingDefinitionInfo) {
    setLoading(true);
    setError("");
    try {
      const loaded = await listVersionsService({
        ...scope,
        embeddingDefinitionId: resource.embeddingDefinitionId,
      });
      setVersions((current) => ({ ...current, [resource.embeddingDefinitionId]: loaded }));
    } catch (caught) {
      setError(errorText(caught, "Failed to load embedding definition versions"));
    } finally {
      setLoading(false);
    }
  }

  function openVersionEditor(resource: ManagedEmbeddingDefinitionInfo) {
    setVersionEditor(resource);
    setVersionForm({
      embeddingTypeId: "",
      generationMode: "external",
      managedGenerationProfileVersionId: "",
      queryInferenceProfileVersionId: "",
      budgetPolicyVersionId: "",
      fieldBindings: defaultBindings,
      parameters: "{}",
    });
    setPendingAction(null);
    setDeleteTarget(null);
    setError("");
  }

  async function createVersion() {
    if (!versionEditor) return;
    setLoading(true);
    setError("");
    setMessage("");
    try {
      if (
        versionForm.generationMode === "mycel_managed" &&
        !versionForm.managedGenerationProfileVersionId.trim()
      ) {
        throw new Error(
          "Mycel-managed generation requires a managed generation profile version ID.",
        );
      }
      const created = await createVersionService({
        ...scope,
        embeddingDefinitionId: versionEditor.embeddingDefinitionId,
        embeddingDefinitionVersionId: newUuid(),
        embeddingTypeId: versionForm.embeddingTypeId.trim(),
        generationMode: versionForm.generationMode,
        fieldBindings: parseBindings(versionForm.fieldBindings),
        managedGenerationProfileVersionId: versionForm.managedGenerationProfileVersionId.trim(),
        queryInferenceProfileVersionId: versionForm.queryInferenceProfileVersionId.trim(),
        budgetPolicyVersionId: versionForm.budgetPolicyVersionId.trim(),
        parameters: parseParameters(versionForm.parameters),
        idempotencyKey: newIdentity(),
      });
      setMessage(`Embedding definition version ${created.version} created.`);
      setVersionEditor(null);
      await reloadVersions(versionEditor);
    } catch (caught) {
      setError(errorText(caught, "Failed to create embedding definition version"));
    } finally {
      setLoading(false);
    }
  }

  function openVersionAction(version: ManagedEmbeddingDefinitionVersionInfo, action: VersionAction) {
    setPendingAction({ version, action });
    setActionReason("");
    setActionConfirmed(false);
    setVersionEditor(null);
    setDeleteTarget(null);
    setError("");
  }

  async function submitVersionAction() {
    if (!pendingAction) return;
    if (pendingAction.action === "deprecate" && !actionReason.trim()) {
      setError("A deprecation reason is required.");
      return;
    }
    if (pendingAction.action === "retire" && !actionConfirmed) {
      setError("Confirm retirement before continuing.");
      return;
    }
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const result = await manageVersionService({
        ...scope,
        embeddingDefinitionVersionId: pendingAction.version.embeddingDefinitionVersionId,
        action: pendingAction.action,
        ...(actionReason.trim() ? { reason: actionReason.trim() } : {}),
        idempotencyKey: newIdentity(),
      });
      setMessage(
        result.operation
          ? `Definition operation ${result.operation.operationId} is ${formatEnumLabel(result.operation.state)}.`
          : `Definition version ${formatEnumLabel(pendingAction.action)} completed.`,
      );
      const parent = resources.find(
        (resource) => resource.embeddingDefinitionId === pendingAction.version.embeddingDefinitionId,
      );
      setPendingAction(null);
      if (parent) await reloadVersions(parent);
      await load();
    } catch (caught) {
      setError(errorText(caught, "Failed to update embedding definition lifecycle"));
    } finally {
      setLoading(false);
    }
  }

  async function deleteDefinition() {
    if (!deleteTarget || !deleteConfirmed) {
      setError("Confirm embedding definition deletion before continuing.");
      return;
    }
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const operation = await deleteDefinitionService({
        ...scope,
        embeddingDefinitionId: deleteTarget.embeddingDefinitionId,
        idempotencyKey: newIdentity(),
      });
      setMessage(`Definition deletion operation ${operation.operationId} is ${formatEnumLabel(operation.state)}.`);
      setDeleteTarget(null);
      setDeleteConfirmed(false);
      await load();
    } catch (caught) {
      setError(errorText(caught, "Failed to delete embedding definition"));
    } finally {
      setLoading(false);
    }
  }

  async function toggleUsage(
    resource: ManagedEmbeddingDefinitionInfo,
    version?: ManagedEmbeddingDefinitionVersionInfo,
  ) {
    const key = `${resource.embeddingDefinitionId}:${version?.embeddingDefinitionVersionId ?? "all"}`;
    if (usageKey === key) {
      setUsageKey("");
      return;
    }
    setUsageKey(key);
    if (usage[key]) return;
    setLoading(true);
    setError("");
    try {
      const loaded = await listUsageService({
        ...scope,
        embeddingDefinitionId: resource.embeddingDefinitionId,
        ...(version
          ? { embeddingDefinitionVersionId: version.embeddingDefinitionVersionId }
          : {}),
      });
      setUsage((current) => ({ ...current, [key]: loaded }));
    } catch (caught) {
      setError(errorText(caught, "Failed to load embedding definition usage"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-label="Embedding definition lifecycle"
      className={`space-y-4 rounded-xl border ${themeClasses.border.default} p-4`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Text as="h3" className="font-medium">Embedding definitions</Text>
          <Text intent="muted" size="sm">
            Domain-scoped source bindings, exact embedding-type claims, managed profile dependencies, and immutable versions.
          </Text>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => void load()} disabled={loading || !scopeReady}>
            {loading ? "Refreshing…" : "Refresh definitions"}
          </Button>
          {canManage && scopeReady && (
            <Button variant="secondary" onClick={() => setCreateOpen((value) => !value)}>
              {createOpen ? "Cancel create" : "Create embedding definition"}
            </Button>
          )}
        </div>
      </div>

      {!scopeReady && (
        <Text intent="muted" size="sm">Enter both space and domain scope above to manage embedding definitions.</Text>
      )}
      {error && <Alert>{error}</Alert>}
      {message && <Alert>{message}</Alert>}

      {scopeReady && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={includeDeleted} onChange={(event) => setIncludeDeleted(event.target.checked)} />
          Include deleted embedding definitions
        </label>
      )}

      {createOpen && canManage && scopeReady && (
        <div className={`grid gap-3 rounded-lg border ${themeClasses.border.default} p-4 md:grid-cols-2`}>
          <LabeledInput label="Embedding definition key" value={createForm.key} onChange={(key) => setCreateForm((value) => ({ ...value, key }))} />
          <LabeledInput label="Embedding definition display name" value={createForm.displayName} onChange={(displayName) => setCreateForm((value) => ({ ...value, displayName }))} />
          <LabeledInput label="Embedding definition description" value={createForm.description} onChange={(description) => setCreateForm((value) => ({ ...value, description }))} />
          <LabeledInput label="Embedding definition labels (key=value, comma separated)" value={createForm.labels} onChange={(labels) => setCreateForm((value) => ({ ...value, labels }))} />
          <Button onClick={() => void createDefinition()} disabled={loading || !createForm.key.trim() || !createForm.displayName.trim()}>
            Create embedding definition
          </Button>
        </div>
      )}

      {versionEditor && canManage && (
        <div className={`space-y-3 rounded-lg border ${themeClasses.border.default} p-4`}>
          <Text className="font-medium">Create version for {versionEditor.key}</Text>
          <div className="grid gap-3 md:grid-cols-2">
            <LabeledInput label="Embedding type ID" value={versionForm.embeddingTypeId} onChange={(embeddingTypeId) => setVersionForm((value) => ({ ...value, embeddingTypeId }))} />
            <SelectField label="Generation mode" value={versionForm.generationMode} options={["external", "either", "mycel_managed"]} onChange={(generationMode) => setVersionForm((value) => ({ ...value, generationMode: generationMode as EmbeddingGenerationMode }))} />
            <LabeledInput label="Managed generation profile version ID" value={versionForm.managedGenerationProfileVersionId} onChange={(managedGenerationProfileVersionId) => setVersionForm((value) => ({ ...value, managedGenerationProfileVersionId }))} />
            <LabeledInput label="Query inference profile version ID" value={versionForm.queryInferenceProfileVersionId} onChange={(queryInferenceProfileVersionId) => setVersionForm((value) => ({ ...value, queryInferenceProfileVersionId }))} />
            <LabeledInput label="Budget policy version ID" value={versionForm.budgetPolicyVersionId} onChange={(budgetPolicyVersionId) => setVersionForm((value) => ({ ...value, budgetPolicyVersionId }))} />
          </div>
          <JsonEditor label="Embedding field bindings JSON" value={versionForm.fieldBindings} onChange={(fieldBindings) => setVersionForm((value) => ({ ...value, fieldBindings }))} />
          <JsonEditor label="Embedding parameters JSON" value={versionForm.parameters} onChange={(parameters) => setVersionForm((value) => ({ ...value, parameters }))} compact />
          <div className="flex gap-2">
            <Button onClick={() => void createVersion()} disabled={loading || !versionForm.embeddingTypeId.trim()}>Create definition version</Button>
            <Button variant="secondary" onClick={() => setVersionEditor(null)}>Cancel</Button>
          </div>
        </div>
      )}

      {pendingAction && canManage && (
        <div className={`space-y-3 rounded-lg border ${themeClasses.border.default} p-4`}>
          <Text className="font-medium">{formatEnumLabel(pendingAction.action)} definition version {pendingAction.version.version}</Text>
          {pendingAction.action === "deprecate" && (
            <LabeledInput label="Definition deprecation reason" value={actionReason} onChange={setActionReason} />
          )}
          {pendingAction.action === "retire" && (
            <label className="flex items-start gap-2 text-sm text-rose-700 dark:text-rose-300">
              <input type="checkbox" checked={actionConfirmed} onChange={(event) => setActionConfirmed(event.target.checked)} />
              I reviewed definition usage and the embedding-type usage claim retirement fence.
            </label>
          )}
          <div className="flex gap-2">
            <Button onClick={() => void submitVersionAction()} disabled={loading}>Confirm {pendingAction.action}</Button>
            <Button variant="secondary" onClick={() => setPendingAction(null)}>Cancel</Button>
          </div>
        </div>
      )}

      {deleteTarget && canManage && (
        <div className={`space-y-3 rounded-lg border ${themeClasses.border.default} p-4`}>
          <Text className="font-medium">Delete embedding definition {deleteTarget.key}</Text>
          <label className="flex items-start gap-2 text-sm text-rose-700 dark:text-rose-300">
            <input type="checkbox" checked={deleteConfirmed} onChange={(event) => setDeleteConfirmed(event.target.checked)} />
            I reviewed all versions and usage references and understand deletion retains a tombstone.
          </label>
          <div className="flex gap-2">
            <Button onClick={() => void deleteDefinition()} disabled={loading}>Confirm delete</Button>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          </div>
        </div>
      )}

      {scopeReady && resources.length === 0 ? (
        <Text intent="muted" size="sm">No embedding definitions match this scope.</Text>
      ) : (
        <div className="space-y-3">
          {resources.map((resource) => {
            const resourceVersions = versions[resource.embeddingDefinitionId] ?? [];
            const allUsageKey = `${resource.embeddingDefinitionId}:all`;
            return (
              <div key={resource.embeddingDefinitionId} className={`rounded-lg border ${themeClasses.border.default} p-4`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-medium">{resource.displayName || resource.key}</div>
                    <div className="font-mono text-xs">{resource.embeddingDefinitionId}</div>
                    <div className="mt-1 text-xs">Active version {resource.activeVersionId || "none"}</div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" onClick={() => void toggleVersions(resource)}>{expandedDefinition === resource.embeddingDefinitionId ? "Hide versions" : "Versions"}</Button>
                    <Button variant="secondary" onClick={() => void toggleUsage(resource)}>Usage</Button>
                    {canManage && !resource.deleteTime && <Button variant="secondary" onClick={() => openVersionEditor(resource)}>New version</Button>}
                    {canManage && !resource.deleteTime && <Button variant="secondary" onClick={() => { setDeleteTarget(resource); setDeleteConfirmed(false); setPendingAction(null); setVersionEditor(null); }}>Delete</Button>}
                  </div>
                </div>
                {usageKey === allUsageKey && <UsageList usage={usage[allUsageKey] ?? []} />}

                {expandedDefinition === resource.embeddingDefinitionId && (
                  <div className={`mt-4 space-y-3 border-t ${themeClasses.border.default} pt-3`}>
                    {resourceVersions.length === 0 ? (
                      <Text intent="muted" size="sm">No definition versions.</Text>
                    ) : resourceVersions.map((version) => {
                      const versionUsageKey = `${resource.embeddingDefinitionId}:${version.embeddingDefinitionVersionId}`;
                      return (
                        <div key={version.embeddingDefinitionVersionId} className={`rounded-md border ${themeClasses.border.default} p-3`}>
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="font-medium">Version {version.version}</div>
                              <div className="font-mono text-xs">{version.embeddingDefinitionVersionId}</div>
                              <div className="text-xs">{formatEnumLabel(version.lifecycle)} · {formatEnumLabel(version.readiness)} · revision {version.createRevision}</div>
                              <div className="mt-1 text-xs">Type {version.embeddingTypeId} · {formatEnumLabel(version.generationMode)} · {version.fieldBindings.length} binding(s)</div>
                              <div className="font-mono text-xs">Claim {version.embeddingTypeUsageClaimId}</div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <Button variant="secondary" onClick={() => void toggleUsage(resource, version)}>Usage</Button>
                              {canManage && version.lifecycle === "active" && resource.activeVersionId !== version.embeddingDefinitionVersionId && <Button variant="secondary" onClick={() => openVersionAction(version, "activate")}>Activate</Button>}
                              {canManage && version.lifecycle === "active" && <Button variant="secondary" onClick={() => openVersionAction(version, "deprecate")}>Deprecate</Button>}
                              {canManage && version.lifecycle === "deprecated" && <Button variant="secondary" onClick={() => openVersionAction(version, "reactivate")}>Reactivate</Button>}
                              {canManage && version.lifecycle === "deprecated" && <Button variant="secondary" onClick={() => openVersionAction(version, "retire")}>Retire</Button>}
                            </div>
                          </div>
                          {version.diagnostics.length > 0 && (
                            <ul className="mt-2 list-disc pl-5 text-sm">
                              {version.diagnostics.map((diagnostic, index) => <li key={`${diagnostic.code}-${index}`}>{diagnostic.code}: {diagnostic.message}</li>)}
                            </ul>
                          )}
                          {usageKey === versionUsageKey && <UsageList usage={usage[versionUsageKey] ?? []} />}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function UsageList({ usage }: { usage: EmbeddingDefinitionUsageInfo[] }) {
  return usage.length === 0 ? (
    <Text intent="muted" size="sm" className="mt-3">No usage references.</Text>
  ) : (
    <ul className="mt-3 space-y-1 text-sm">
      {usage.map((item, index) => (
        <li key={`${item.resourceType}-${item.resourceId}-${item.versionId}-${index}`}>
          {formatEnumLabel(item.usageKind)} · {item.resourceType}:{item.resourceId}:{item.versionId} · revision {item.ownerRevision}
        </li>
      ))}
    </ul>
  );
}

function LabeledInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="space-y-1 text-sm"><span>{label}</span><Input aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}

function SelectField({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <label className="space-y-1 text-sm">
      <span>{label}</span>
      <select aria-label={label} className={`w-full rounded-md border px-3 py-2 ${themeClasses.border.input} ${themeClasses.form.input}`} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => <option key={option} value={option}>{formatEnumLabel(option)}</option>)}
      </select>
    </label>
  );
}

function JsonEditor({ label, value, onChange, compact = false }: { label: string; value: string; onChange: (value: string) => void; compact?: boolean }) {
  return (
    <label className="block space-y-1 text-sm">
      <span>{label}</span>
      <textarea aria-label={label} className={`${compact ? "h-32" : "h-64"} w-full rounded-lg border ${themeClasses.border.input} ${themeClasses.surface.input} p-3 font-mono text-xs ${themeClasses.focus.ring}`} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function parseBindings(value: string): EmbeddingFieldBindingInput[] {
  const parsed = parseJson(value, "Embedding field bindings");
  if (!Array.isArray(parsed) || parsed.length === 0) throw new Error("Embedding field bindings must be a non-empty JSON array.");
  for (const binding of parsed) {
    if (!binding || typeof binding !== "object" || Array.isArray(binding)) throw new Error("Every embedding field binding must be an object.");
    const item = binding as Record<string, unknown>;
    if (typeof item.outputName !== "string" || !item.outputName.trim()) throw new Error("Every embedding field binding needs outputName.");
    if (!item.source || typeof item.source !== "object" || Array.isArray(item.source)) throw new Error("Every embedding field binding needs a source object.");
  }
  return parsed as EmbeddingFieldBindingInput[];
}

function parseParameters(value: string): Record<string, string | number | boolean | string[]> {
  const parsed = parseJson(value, "Embedding parameters");
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Embedding parameters must be a JSON object.");
  return parsed as Record<string, string | number | boolean | string[]>;
}

function parseJson(value: string, label: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    throw new Error(`${label} must be valid JSON.`);
  }
}

function parseLabels(value: string): Record<string, string> {
  const labels: Record<string, string> = {};
  for (const entry of value.split(",")) {
    const trimmed = entry.trim();
    if (!trimmed) continue;
    const separator = trimmed.indexOf("=");
    if (separator <= 0 || separator === trimmed.length - 1) throw new Error(`Invalid label ${trimmed}; expected key=value.`);
    labels[trimmed.slice(0, separator).trim()] = trimmed.slice(separator + 1).trim();
  }
  return labels;
}

function newUuid(): string {
  const randomUUID = globalThis.crypto?.randomUUID;
  if (typeof randomUUID === "function") return randomUUID.call(globalThis.crypto);
  const bytes = new Uint8Array(16);
  if (typeof globalThis.crypto?.getRandomValues === "function") globalThis.crypto.getRandomValues(bytes);
  else for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10).join("")}`;
}

function newIdentity(): string {
  const randomUUID = globalThis.crypto?.randomUUID;
  if (typeof randomUUID === "function") return randomUUID.call(globalThis.crypto);
  return `console-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function errorText(value: unknown, fallback: string): string {
  return value instanceof Error && value.message ? value.message : fallback;
}
