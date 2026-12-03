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
  createManagedAnalyzer as defaultCreateAnalyzer,
  createManagedAnalyzerVersion as defaultCreateVersion,
  deleteManagedAnalyzer as defaultDeleteAnalyzer,
  listManagedAnalyzerUsage as defaultListUsage,
  listManagedAnalyzerVersions as defaultListVersions,
  listManagedAnalyzers as defaultListAnalyzers,
  manageAnalyzerVersionLifecycle as defaultManageVersion,
} from "../../../services/adminService";
import type {
  AnalyzerOperationInfo,
  AnalyzerPipelineInput,
  AnalyzerUsageInfo,
  CreateManagedAnalyzerInput,
  CreateManagedAnalyzerVersionInput,
  DeleteManagedAnalyzerInput,
  ListManagedAnalyzersInput,
  ManagedAnalyzerInfo,
  ManagedAnalyzerUsageInput,
  ManagedAnalyzerVersionActionInput,
  ManagedAnalyzerVersionInfo,
  ManagedAnalyzerVersionMutationResponse,
  ManagedAnalyzerVersionsInput,
} from "../../../types/analyzers";

type Scope = Readonly<{ spaceId: string; domainId: string }>;
type VersionAction = ManagedAnalyzerVersionActionInput["action"];

type Props = {
  scope: Scope;
  canManage: boolean;
  listAnalyzersService?: (input: ListManagedAnalyzersInput) => Promise<ManagedAnalyzerInfo[]>;
  createAnalyzerService?: (input: CreateManagedAnalyzerInput) => Promise<ManagedAnalyzerInfo>;
  listVersionsService?: (
    input: ManagedAnalyzerVersionsInput,
  ) => Promise<ManagedAnalyzerVersionInfo[]>;
  createVersionService?: (
    input: CreateManagedAnalyzerVersionInput,
  ) => Promise<ManagedAnalyzerVersionInfo>;
  manageVersionService?: (
    input: ManagedAnalyzerVersionActionInput,
  ) => Promise<ManagedAnalyzerVersionMutationResponse>;
  deleteAnalyzerService?: (
    input: DeleteManagedAnalyzerInput,
  ) => Promise<AnalyzerOperationInfo>;
  listUsageService?: (
    input: ManagedAnalyzerUsageInput,
  ) => Promise<AnalyzerUsageInfo[]>;
};

const defaultPipeline = JSON.stringify(
  {
    characterFilters: [],
    tokenizer: { implementation: "standard", parameters: {} },
    tokenFilters: [{ implementation: "lowercase", parameters: {} }],
    emitPositions: true,
    emitOffsets: true,
    offsetUnit: "UTF8_BYTES",
  },
  null,
  2,
);

export function AnalyzerLifecycleController({
  scope,
  canManage,
  listAnalyzersService = defaultListAnalyzers,
  createAnalyzerService = defaultCreateAnalyzer,
  listVersionsService = defaultListVersions,
  createVersionService = defaultCreateVersion,
  manageVersionService = defaultManageVersion,
  deleteAnalyzerService = defaultDeleteAnalyzer,
  listUsageService = defaultListUsage,
}: Props) {
  const [resources, setResources] = useState<ManagedAnalyzerInfo[]>([]);
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    key: "",
    displayName: "",
    description: "",
    labels: "",
  });
  const [versionEditor, setVersionEditor] = useState<ManagedAnalyzerInfo | null>(null);
  const [indexPipeline, setIndexPipeline] = useState(defaultPipeline);
  const [searchPipeline, setSearchPipeline] = useState(defaultPipeline);
  const [expandedAnalyzer, setExpandedAnalyzer] = useState("");
  const [versions, setVersions] = useState<Record<string, ManagedAnalyzerVersionInfo[]>>({});
  const [pendingAction, setPendingAction] = useState<{
    version: ManagedAnalyzerVersionInfo;
    action: VersionAction;
  } | null>(null);
  const [actionReason, setActionReason] = useState("");
  const [actionConfirmed, setActionConfirmed] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ManagedAnalyzerInfo | null>(null);
  const [deleteConfirmed, setDeleteConfirmed] = useState(false);
  const [usageKey, setUsageKey] = useState("");
  const [usage, setUsage] = useState<Record<string, AnalyzerUsageInfo[]>>({});

  const scopeReady = Boolean(scope.spaceId.trim() && scope.domainId.trim());
  const load = useCallback(async () => {
    if (!scopeReady) {
      setResources([]);
      return;
    }
    setLoading(true);
    setError("");
    try {
      setResources(await listAnalyzersService({ ...scope, includeDeleted }));
    } catch (caught) {
      setError(errorText(caught, "Failed to load analyzers"));
    } finally {
      setLoading(false);
    }
  }, [includeDeleted, listAnalyzersService, scope, scopeReady]);

  useEffect(() => {
    setVersions({});
    setExpandedAnalyzer("");
    setUsage({});
    setUsageKey("");
    void load();
  }, [load]);

  async function createAnalyzer() {
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const created = await createAnalyzerService({
        ...scope,
        analyzerId: newUuid(),
        key: createForm.key.trim(),
        displayName: createForm.displayName.trim(),
        description: createForm.description.trim(),
        labels: parseLabels(createForm.labels),
        idempotencyKey: newIdentity(),
      });
      setMessage(`Analyzer ${created.key} created.`);
      setCreateOpen(false);
      setCreateForm({ key: "", displayName: "", description: "", labels: "" });
      await load();
    } catch (caught) {
      setError(errorText(caught, "Failed to create analyzer"));
    } finally {
      setLoading(false);
    }
  }

  async function toggleVersions(resource: ManagedAnalyzerInfo) {
    if (expandedAnalyzer === resource.analyzerId) {
      setExpandedAnalyzer("");
      return;
    }
    setExpandedAnalyzer(resource.analyzerId);
    if (versions[resource.analyzerId]) return;
    await reloadVersions(resource);
  }

  async function reloadVersions(resource: ManagedAnalyzerInfo) {
    setLoading(true);
    setError("");
    try {
      const loaded = await listVersionsService({ ...scope, analyzerId: resource.analyzerId });
      setVersions((current) => ({ ...current, [resource.analyzerId]: loaded }));
    } catch (caught) {
      setError(errorText(caught, "Failed to load analyzer versions"));
    } finally {
      setLoading(false);
    }
  }

  function openVersionEditor(resource: ManagedAnalyzerInfo) {
    setVersionEditor(resource);
    setIndexPipeline(defaultPipeline);
    setSearchPipeline(defaultPipeline);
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
      const created = await createVersionService({
        ...scope,
        analyzerId: versionEditor.analyzerId,
        analyzerVersionId: newUuid(),
        indexPipeline: parsePipeline(indexPipeline, "Index pipeline"),
        searchPipeline: parsePipeline(searchPipeline, "Search pipeline"),
        idempotencyKey: newIdentity(),
      });
      setMessage(`Analyzer version ${created.version} created.`);
      setVersionEditor(null);
      await reloadVersions(versionEditor);
    } catch (caught) {
      setError(errorText(caught, "Failed to create analyzer version"));
    } finally {
      setLoading(false);
    }
  }

  function openVersionAction(version: ManagedAnalyzerVersionInfo, action: VersionAction) {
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
        analyzerVersionId: pendingAction.version.analyzerVersionId,
        action: pendingAction.action,
        ...(actionReason.trim() ? { reason: actionReason.trim() } : {}),
        idempotencyKey: newIdentity(),
      });
      setMessage(
        result.operation
          ? `Analyzer operation ${result.operation.operationId} is ${formatEnumLabel(result.operation.state)}.`
          : `Analyzer version ${formatEnumLabel(pendingAction.action)} completed.`,
      );
      const parent = resources.find(
        (resource) => resource.analyzerId === pendingAction.version.analyzerId,
      );
      setPendingAction(null);
      if (parent) await reloadVersions(parent);
      await load();
    } catch (caught) {
      setError(errorText(caught, "Failed to update analyzer version lifecycle"));
    } finally {
      setLoading(false);
    }
  }

  async function deleteAnalyzer() {
    if (!deleteTarget || !deleteConfirmed) {
      setError("Confirm analyzer deletion before continuing.");
      return;
    }
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const operation = await deleteAnalyzerService({
        ...scope,
        analyzerId: deleteTarget.analyzerId,
        idempotencyKey: newIdentity(),
      });
      setMessage(
        `Analyzer deletion operation ${operation.operationId} is ${formatEnumLabel(operation.state)}.`,
      );
      setDeleteTarget(null);
      setDeleteConfirmed(false);
      await load();
    } catch (caught) {
      setError(errorText(caught, "Failed to delete analyzer"));
    } finally {
      setLoading(false);
    }
  }

  async function toggleUsage(resource: ManagedAnalyzerInfo, version?: ManagedAnalyzerVersionInfo) {
    const key = `${resource.analyzerId}:${version?.analyzerVersionId ?? "all"}`;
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
        analyzerId: resource.analyzerId,
        ...(version ? { analyzerVersionId: version.analyzerVersionId } : {}),
      });
      setUsage((current) => ({ ...current, [key]: loaded }));
    } catch (caught) {
      setError(errorText(caught, "Failed to load analyzer usage"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-label="Analyzer lifecycle"
      className={`space-y-4 rounded-xl border ${themeClasses.border.default} p-4`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Text as="h3" className="font-medium">Analyzers</Text>
          <Text intent="muted" size="sm">
            Domain-scoped immutable analyzer pipelines, active-version selection, dependency usage, and retirement.
          </Text>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => void load()} disabled={loading || !scopeReady}>
            {loading ? "Refreshing…" : "Refresh analyzers"}
          </Button>
          {canManage && scopeReady && (
            <Button variant="secondary" onClick={() => setCreateOpen((value) => !value)}>
              {createOpen ? "Cancel create" : "Create analyzer"}
            </Button>
          )}
        </div>
      </div>

      {!scopeReady && (
        <Text intent="muted" size="sm">
          Enter both space and domain scope above to manage analyzers.
        </Text>
      )}
      {error && <Alert>{error}</Alert>}
      {message && <Alert>{message}</Alert>}

      {scopeReady && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={includeDeleted} onChange={(event) => setIncludeDeleted(event.target.checked)} />
          Include deleted analyzers
        </label>
      )}

      {createOpen && canManage && scopeReady && (
        <div className={`grid gap-3 rounded-lg border ${themeClasses.border.default} p-4 md:grid-cols-2`}>
          <LabeledInput label="Analyzer key" value={createForm.key} onChange={(key) => setCreateForm((value) => ({ ...value, key }))} />
          <LabeledInput label="Analyzer display name" value={createForm.displayName} onChange={(displayName) => setCreateForm((value) => ({ ...value, displayName }))} />
          <LabeledInput label="Analyzer description" value={createForm.description} onChange={(description) => setCreateForm((value) => ({ ...value, description }))} />
          <LabeledInput label="Analyzer labels (key=value, comma separated)" value={createForm.labels} onChange={(labels) => setCreateForm((value) => ({ ...value, labels }))} />
          <Button onClick={() => void createAnalyzer()} disabled={loading || !createForm.key.trim() || !createForm.displayName.trim()}>
            Create analyzer
          </Button>
        </div>
      )}

      {versionEditor && canManage && (
        <div className={`space-y-3 rounded-lg border ${themeClasses.border.default} p-4`}>
          <Text className="font-medium">Create version for {versionEditor.key}</Text>
          <Text intent="muted" size="sm">
            Supported implementations: character filters html_strip/mapping; tokenizers standard/keyword/technical; token filters lowercase/stop/stemmer/asciifolding.
          </Text>
          <PipelineEditor label="Index pipeline JSON" value={indexPipeline} onChange={setIndexPipeline} />
          <PipelineEditor label="Search pipeline JSON" value={searchPipeline} onChange={setSearchPipeline} />
          <div className="flex gap-2">
            <Button onClick={() => void createVersion()} disabled={loading}>Create version</Button>
            <Button variant="secondary" onClick={() => setVersionEditor(null)}>Cancel</Button>
          </div>
        </div>
      )}

      {pendingAction && canManage && (
        <div className={`space-y-3 rounded-lg border ${themeClasses.border.default} p-4`}>
          <Text className="font-medium">
            {formatEnumLabel(pendingAction.action)} analyzer version {pendingAction.version.version}
          </Text>
          {pendingAction.action === "deprecate" && (
            <LabeledInput label="Analyzer deprecation reason" value={actionReason} onChange={setActionReason} />
          )}
          {pendingAction.action === "retire" && (
            <label className="flex items-start gap-2 text-sm text-rose-700 dark:text-rose-300">
              <input type="checkbox" checked={actionConfirmed} onChange={(event) => setActionConfirmed(event.target.checked)} />
              I reviewed analyzer usage and understand retirement fails closed while dependencies remain.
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
          <Text className="font-medium">Delete analyzer {deleteTarget.key}</Text>
          <label className="flex items-start gap-2 text-sm text-rose-700 dark:text-rose-300">
            <input type="checkbox" checked={deleteConfirmed} onChange={(event) => setDeleteConfirmed(event.target.checked)} />
            I reviewed all versions and usage references and understand deletion retains an identity tombstone.
          </label>
          <div className="flex gap-2">
            <Button onClick={() => void deleteAnalyzer()} disabled={loading}>Confirm delete</Button>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          </div>
        </div>
      )}

      {scopeReady && resources.length === 0 ? (
        <Text intent="muted" size="sm">No analyzers match this scope.</Text>
      ) : (
        <div className="space-y-3">
          {resources.map((resource) => {
            const resourceVersions = versions[resource.analyzerId] ?? [];
            const allUsageKey = `${resource.analyzerId}:all`;
            return (
              <div key={resource.analyzerId} className={`rounded-lg border ${themeClasses.border.default} p-4`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-medium">{resource.displayName || resource.key}</div>
                    <div className="font-mono text-xs">{resource.analyzerId}</div>
                    <div className="mt-1 text-xs">
                      {resource.builtIn ? "Built in" : "Managed"} · active {resource.activeVersionId || "none"}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" onClick={() => void toggleVersions(resource)}>
                      {expandedAnalyzer === resource.analyzerId ? "Hide versions" : "Versions"}
                    </Button>
                    <Button variant="secondary" onClick={() => void toggleUsage(resource)}>Usage</Button>
                    {canManage && !resource.builtIn && !resource.deleteTime && (
                      <Button variant="secondary" onClick={() => openVersionEditor(resource)}>New version</Button>
                    )}
                    {canManage && !resource.builtIn && !resource.deleteTime && (
                      <Button variant="secondary" onClick={() => { setDeleteTarget(resource); setDeleteConfirmed(false); setPendingAction(null); setVersionEditor(null); }}>Delete</Button>
                    )}
                  </div>
                </div>

                {usageKey === allUsageKey && <UsageList usage={usage[allUsageKey] ?? []} />}

                {expandedAnalyzer === resource.analyzerId && (
                  <div className={`mt-4 space-y-3 border-t ${themeClasses.border.default} pt-3`}>
                    {resourceVersions.length === 0 ? (
                      <Text intent="muted" size="sm">No analyzer versions.</Text>
                    ) : resourceVersions.map((version) => {
                      const versionUsageKey = `${resource.analyzerId}:${version.analyzerVersionId}`;
                      return (
                        <div key={version.analyzerVersionId} className={`rounded-md border ${themeClasses.border.default} p-3`}>
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="font-medium">Version {version.version}</div>
                              <div className="font-mono text-xs">{version.analyzerVersionId}</div>
                              <div className="text-xs">
                                {formatEnumLabel(version.lifecycle)} · {formatEnumLabel(version.readiness)} · revision {version.createRevision}
                              </div>
                              <div className="mt-1 text-xs">
                                Index {pipelineSummary(version.indexPipeline)} · Search {pipelineSummary(version.searchPipeline)}
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <Button variant="secondary" onClick={() => void toggleUsage(resource, version)}>Usage</Button>
                              {canManage && !resource.builtIn && version.lifecycle === "active" && resource.activeVersionId !== version.analyzerVersionId && (
                                <Button variant="secondary" onClick={() => openVersionAction(version, "activate")}>Activate</Button>
                              )}
                              {canManage && !resource.builtIn && version.lifecycle === "active" && (
                                <Button variant="secondary" onClick={() => openVersionAction(version, "deprecate")}>Deprecate</Button>
                              )}
                              {canManage && !resource.builtIn && version.lifecycle === "deprecated" && (
                                <Button variant="secondary" onClick={() => openVersionAction(version, "reactivate")}>Reactivate</Button>
                              )}
                              {canManage && !resource.builtIn && version.lifecycle === "deprecated" && (
                                <Button variant="secondary" onClick={() => openVersionAction(version, "retire")}>Retire</Button>
                              )}
                            </div>
                          </div>
                          {version.diagnostics.length > 0 && (
                            <ul className="mt-2 list-disc pl-5 text-sm">
                              {version.diagnostics.map((diagnostic, index) => (
                                <li key={`${diagnostic.code}-${index}`}>{diagnostic.code}: {diagnostic.message}</li>
                              ))}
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

function UsageList({ usage }: { usage: AnalyzerUsageInfo[] }) {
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
  return (
    <label className="space-y-1 text-sm">
      <span>{label}</span>
      <Input aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function PipelineEditor({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block space-y-1 text-sm">
      <span>{label}</span>
      <textarea
        aria-label={label}
        className={`h-64 w-full rounded-lg border ${themeClasses.border.input} ${themeClasses.surface.input} p-3 font-mono text-xs ${themeClasses.focus.ring}`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function parsePipeline(value: string, label: string): AnalyzerPipelineInput {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error(`${label} must be valid JSON.`);
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`${label} must be a JSON object.`);
  }
  const pipeline = parsed as Record<string, unknown>;
  if (!pipeline.tokenizer || typeof pipeline.tokenizer !== "object" || Array.isArray(pipeline.tokenizer)) {
    throw new Error(`${label} must include a tokenizer object.`);
  }
  const tokenizer = pipeline.tokenizer as Record<string, unknown>;
  if (typeof tokenizer.implementation !== "string" || !tokenizer.implementation.trim()) {
    throw new Error(`${label} tokenizer implementation is required.`);
  }
  return parsed as AnalyzerPipelineInput;
}

function pipelineSummary(pipeline: ManagedAnalyzerVersionInfo["indexPipeline"]): string {
  return `${pipeline.characterFilters.length} character filter(s), ${pipeline.tokenizer?.implementation || "no tokenizer"}, ${pipeline.tokenFilters.length} token filter(s)`;
}

function parseLabels(value: string): Record<string, string> {
  const labels: Record<string, string> = {};
  for (const entry of value.split(",")) {
    const trimmed = entry.trim();
    if (!trimmed) continue;
    const separator = trimmed.indexOf("=");
    if (separator <= 0 || separator === trimmed.length - 1) {
      throw new Error(`Invalid label ${trimmed}; expected key=value.`);
    }
    labels[trimmed.slice(0, separator).trim()] = trimmed.slice(separator + 1).trim();
  }
  return labels;
}

function newUuid(): string {
  const randomUUID = globalThis.crypto?.randomUUID;
  if (typeof randomUUID === "function") return randomUUID.call(globalThis.crypto);
  const bytes = new Uint8Array(16);
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
  }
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
