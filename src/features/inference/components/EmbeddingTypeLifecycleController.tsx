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
  createManagedEmbeddingType as defaultCreateEmbeddingType,
  listManagedEmbeddingTypeClaims as defaultListClaims,
  listManagedEmbeddingTypes as defaultListEmbeddingTypes,
  manageEmbeddingTypeLifecycle as defaultManageLifecycle,
  reconcileManagedEmbeddingTypeClaims as defaultReconcileClaims,
  updateManagedEmbeddingType as defaultUpdateEmbeddingType,
} from "../../../services/adminService";
import type {
  CreateManagedEmbeddingTypeInput,
  ManagedEmbeddingTypeActionInput,
  ManagedEmbeddingTypeClaimInfo,
  ManagedEmbeddingTypeClaimsInput,
  ManagedEmbeddingTypeInfo,
  ManagedEmbeddingTypeMutationResponse,
  ReconcileManagedEmbeddingTypeClaimsInput,
  UpdateManagedEmbeddingTypeInput,
} from "../../../types/embeddingTypes";

type Props = {
  canManage: boolean;
  listService?: (input?: { includeDeleted?: boolean }) => Promise<ManagedEmbeddingTypeInfo[]>;
  createService?: (input: CreateManagedEmbeddingTypeInput) => Promise<ManagedEmbeddingTypeInfo>;
  updateService?: (input: UpdateManagedEmbeddingTypeInput) => Promise<ManagedEmbeddingTypeInfo>;
  lifecycleService?: (
    input: ManagedEmbeddingTypeActionInput,
  ) => Promise<ManagedEmbeddingTypeMutationResponse>;
  listClaimsService?: (
    input: ManagedEmbeddingTypeClaimsInput,
  ) => Promise<ManagedEmbeddingTypeClaimInfo[]>;
  reconcileClaimsService?: (
    input: ReconcileManagedEmbeddingTypeClaimsInput,
  ) => Promise<{ operationId: string; state: string }>;
};

type LifecycleAction = ManagedEmbeddingTypeActionInput["action"];

const emptyCreateForm = {
  key: "",
  displayName: "",
  description: "",
  spaceId: "",
  dimensions: "1536",
  metric: "cosine" as CreateManagedEmbeddingTypeInput["metric"],
  normalization: "unit_l2" as CreateManagedEmbeddingTypeInput["normalization"],
  unitL2Tolerance: "0.00001",
  labels: "",
  preserveFiniteSubnormals: true,
  preserveSignedZeroBytes: true,
};

export function EmbeddingTypeLifecycleController({
  canManage,
  listService = defaultListEmbeddingTypes,
  createService = defaultCreateEmbeddingType,
  updateService = defaultUpdateEmbeddingType,
  lifecycleService = defaultManageLifecycle,
  listClaimsService = defaultListClaims,
  reconcileClaimsService = defaultReconcileClaims,
}: Props) {
  const [resources, setResources] = useState<ManagedEmbeddingTypeInfo[]>([]);
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(emptyCreateForm);
  const [editing, setEditing] = useState<ManagedEmbeddingTypeInfo | null>(null);
  const [editForm, setEditForm] = useState({ displayName: "", description: "", labels: "" });
  const [pendingAction, setPendingAction] = useState<{
    resource: ManagedEmbeddingTypeInfo;
    action: LifecycleAction;
  } | null>(null);
  const [actionReason, setActionReason] = useState("");
  const [actionConfirmed, setActionConfirmed] = useState(false);
  const [expandedClaims, setExpandedClaims] = useState("");
  const [claims, setClaims] = useState<Record<string, ManagedEmbeddingTypeClaimInfo[]>>({});
  const [claimsLoading, setClaimsLoading] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setResources(await listService({ includeDeleted }));
    } catch (caught) {
      setError(errorText(caught, "Failed to load embedding types"));
    } finally {
      setLoading(false);
    }
  }, [includeDeleted, listService]);

  useEffect(() => {
    void load();
  }, [load]);

  async function createResource() {
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const dimensions = Number.parseInt(createForm.dimensions, 10);
      const tolerance = Number.parseFloat(createForm.unitL2Tolerance);
      if (!Number.isSafeInteger(dimensions) || dimensions <= 0) {
        throw new Error("Dimensions must be a positive integer.");
      }
      if (!Number.isFinite(tolerance) || tolerance < 0) {
        throw new Error("Unit L2 tolerance must be zero or greater.");
      }
      const created = await createService({
        embeddingTypeId: newUuid(),
        key: createForm.key.trim(),
        displayName: createForm.displayName.trim(),
        description: createForm.description.trim(),
        spaceId: createForm.spaceId.trim(),
        dimensions,
        componentFormat: "float32",
        metric: createForm.metric,
        normalization: createForm.normalization,
        preserveFiniteSubnormals: createForm.preserveFiniteSubnormals,
        preserveSignedZeroBytes: createForm.preserveSignedZeroBytes,
        unitL2Tolerance: tolerance,
        labels: parseLabels(createForm.labels),
        idempotencyKey: newIdentity(),
      });
      setMessage(`Embedding type ${created.key} created.`);
      setCreateOpen(false);
      setCreateForm(emptyCreateForm);
      await load();
    } catch (caught) {
      setError(errorText(caught, "Failed to create embedding type"));
    } finally {
      setLoading(false);
    }
  }

  function openEdit(resource: ManagedEmbeddingTypeInfo) {
    setEditing(resource);
    setEditForm({
      displayName: resource.displayName,
      description: resource.description,
      labels: formatLabels(resource.labels),
    });
    setPendingAction(null);
    setError("");
  }

  async function updateResource() {
    if (!editing) return;
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const updated = await updateService({
        embeddingTypeId: editing.embeddingTypeId,
        displayName: editForm.displayName.trim(),
        description: editForm.description.trim(),
        labels: parseLabels(editForm.labels),
        idempotencyKey: newIdentity(),
      });
      setMessage(`Embedding type ${updated.key} metadata updated.`);
      setEditing(null);
      await load();
    } catch (caught) {
      setError(errorText(caught, "Failed to update embedding type"));
    } finally {
      setLoading(false);
    }
  }

  function openLifecycleAction(resource: ManagedEmbeddingTypeInfo, action: LifecycleAction) {
    setPendingAction({ resource, action });
    setEditing(null);
    setActionReason("");
    setActionConfirmed(false);
    setError("");
  }

  async function submitLifecycleAction() {
    if (!pendingAction) return;
    const { resource, action } = pendingAction;
    if (action === "deprecate" && !actionReason.trim()) {
      setError("A deprecation reason is required.");
      return;
    }
    if ((action === "retire" || action === "delete") && !actionConfirmed) {
      setError(`Confirm ${action} before continuing.`);
      return;
    }
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const result = await lifecycleService({
        embeddingTypeId: resource.embeddingTypeId,
        action,
        ...(actionReason.trim() ? { reason: actionReason.trim() } : {}),
        idempotencyKey: newIdentity(),
      });
      const operation = result.operation;
      setMessage(
        operation
          ? `${formatEnumLabel(action)} operation ${operation.operationId} is ${formatEnumLabel(operation.state)}.`
          : `Embedding type ${formatEnumLabel(action)} completed.`,
      );
      setPendingAction(null);
      await load();
    } catch (caught) {
      setError(errorText(caught, `Failed to ${action} embedding type`));
    } finally {
      setLoading(false);
    }
  }

  async function toggleClaims(resource: ManagedEmbeddingTypeInfo) {
    if (expandedClaims === resource.embeddingTypeId) {
      setExpandedClaims("");
      return;
    }
    setExpandedClaims(resource.embeddingTypeId);
    if (claims[resource.embeddingTypeId]) return;
    setClaimsLoading(resource.embeddingTypeId);
    setError("");
    try {
      const loaded = await listClaimsService({ embeddingTypeId: resource.embeddingTypeId });
      setClaims((current) => ({ ...current, [resource.embeddingTypeId]: loaded }));
    } catch (caught) {
      setError(errorText(caught, "Failed to load embedding usage claims"));
    } finally {
      setClaimsLoading("");
    }
  }

  async function reconcileClaims(resource: ManagedEmbeddingTypeInfo) {
    const ownerPartitionIds = Array.from(
      new Set(
        (claims[resource.embeddingTypeId] ?? [])
          .filter((claim) => claim.state === "unresolved")
          .map((claim) => claim.ownerPartitionId)
          .filter(Boolean),
      ),
    );
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const operation = await reconcileClaimsService({
        embeddingTypeId: resource.embeddingTypeId,
        ownerPartitionIds,
        idempotencyKey: newIdentity(),
      });
      setMessage(
        `Claim reconciliation operation ${operation.operationId} is ${formatEnumLabel(operation.state)}.`,
      );
      const loaded = await listClaimsService({ embeddingTypeId: resource.embeddingTypeId });
      setClaims((current) => ({ ...current, [resource.embeddingTypeId]: loaded }));
    } catch (caught) {
      setError(errorText(caught, "Failed to reconcile embedding usage claims"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-label="Embedding type lifecycle"
      className={`space-y-4 rounded-xl border ${themeClasses.border.default} p-4`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Text as="h3" className="font-medium">Embedding types</Text>
          <Text intent="muted" size="sm">
            Immutable numerical contracts with server-derived optimistic concurrency and usage-claim retirement fences.
          </Text>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => void load()} disabled={loading}>
            {loading ? "Refreshing…" : "Refresh types"}
          </Button>
          {canManage && (
            <Button variant="secondary" onClick={() => setCreateOpen((value) => !value)}>
              {createOpen ? "Cancel create" : "Create embedding type"}
            </Button>
          )}
        </div>
      </div>

      {error && <Alert>{error}</Alert>}
      {message && <Alert>{message}</Alert>}

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={includeDeleted}
          onChange={(event) => setIncludeDeleted(event.target.checked)}
        />
        Include deleted embedding types
      </label>

      {createOpen && canManage && (
        <div className={`grid gap-3 rounded-lg border ${themeClasses.border.default} p-4 md:grid-cols-3`}>
          <LabeledInput label="Embedding type key" value={createForm.key} onChange={(key) => setCreateForm((value) => ({ ...value, key }))} />
          <LabeledInput label="Display name" value={createForm.displayName} onChange={(displayName) => setCreateForm((value) => ({ ...value, displayName }))} />
          <LabeledInput label="Optional space ID" value={createForm.spaceId} onChange={(spaceId) => setCreateForm((value) => ({ ...value, spaceId }))} />
          <LabeledInput label="Dimensions" value={createForm.dimensions} onChange={(dimensions) => setCreateForm((value) => ({ ...value, dimensions }))} inputMode="numeric" />
          <SelectField label="Metric" value={createForm.metric} options={["cosine", "inner_product", "squared_l2"]} onChange={(metric) => setCreateForm((value) => ({ ...value, metric: metric as CreateManagedEmbeddingTypeInput["metric"] }))} />
          <SelectField label="Normalization" value={createForm.normalization} options={["unit_l2", "none"]} onChange={(normalization) => setCreateForm((value) => ({ ...value, normalization: normalization as CreateManagedEmbeddingTypeInput["normalization"] }))} />
          <LabeledInput label="Unit L2 tolerance" value={createForm.unitL2Tolerance} onChange={(unitL2Tolerance) => setCreateForm((value) => ({ ...value, unitL2Tolerance }))} />
          <LabeledInput label="Labels (key=value, comma separated)" value={createForm.labels} onChange={(labels) => setCreateForm((value) => ({ ...value, labels }))} />
          <LabeledInput label="Description" value={createForm.description} onChange={(description) => setCreateForm((value) => ({ ...value, description }))} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={createForm.preserveFiniteSubnormals} onChange={(event) => setCreateForm((value) => ({ ...value, preserveFiniteSubnormals: event.target.checked }))} />
            Preserve finite subnormals
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={createForm.preserveSignedZeroBytes} onChange={(event) => setCreateForm((value) => ({ ...value, preserveSignedZeroBytes: event.target.checked }))} />
            Preserve signed zero bytes
          </label>
          <div className="flex items-end">
            <Button onClick={() => void createResource()} disabled={loading || !createForm.key.trim() || !createForm.displayName.trim()}>
              Create immutable contract
            </Button>
          </div>
        </div>
      )}

      {editing && canManage && (
        <div className={`grid gap-3 rounded-lg border ${themeClasses.border.default} p-4 md:grid-cols-3`}>
          <LabeledInput label={`Display name for ${editing.key}`} value={editForm.displayName} onChange={(displayName) => setEditForm((value) => ({ ...value, displayName }))} />
          <LabeledInput label="Description" value={editForm.description} onChange={(description) => setEditForm((value) => ({ ...value, description }))} />
          <LabeledInput label="Labels (key=value, comma separated)" value={editForm.labels} onChange={(labels) => setEditForm((value) => ({ ...value, labels }))} />
          <div className="flex gap-2 md:col-span-3">
            <Button onClick={() => void updateResource()} disabled={loading}>Save metadata</Button>
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
          </div>
        </div>
      )}

      {pendingAction && canManage && (
        <div className={`space-y-3 rounded-lg border ${themeClasses.border.default} p-4`}>
          <Text className="font-medium">
            {formatEnumLabel(pendingAction.action)} {pendingAction.resource.key}
          </Text>
          {pendingAction.action === "deprecate" && (
            <LabeledInput label="Deprecation reason" value={actionReason} onChange={setActionReason} />
          )}
          {(pendingAction.action === "retire" || pendingAction.action === "delete") && (
            <label className="flex items-start gap-2 text-sm text-rose-700 dark:text-rose-300">
              <input type="checkbox" checked={actionConfirmed} onChange={(event) => setActionConfirmed(event.target.checked)} />
              I reviewed active usage claims and understand this action may wait or fail closed.
            </label>
          )}
          <div className="flex gap-2">
            <Button onClick={() => void submitLifecycleAction()} disabled={loading}>Confirm {pendingAction.action}</Button>
            <Button variant="secondary" onClick={() => setPendingAction(null)}>Cancel</Button>
          </div>
        </div>
      )}

      {resources.length === 0 ? (
        <Text intent="muted" size="sm">No embedding types match this view.</Text>
      ) : (
        <div className="space-y-3">
          {resources.map((resource) => {
            const resourceClaims = claims[resource.embeddingTypeId] ?? [];
            const unresolved = resourceClaims.filter((claim) => claim.state === "unresolved").length;
            return (
              <div key={resource.embeddingTypeId} className={`rounded-lg border ${themeClasses.border.default} p-4`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-medium">{resource.displayName || resource.key}</div>
                    <div className="font-mono text-xs">{resource.embeddingTypeId}</div>
                    <div className="mt-1 text-sm">
                      {resource.dimensions} × {formatEnumLabel(resource.componentFormat)} · {formatEnumLabel(resource.metric)} · {formatEnumLabel(resource.normalization)}
                    </div>
                    <div className="mt-1 text-xs">
                      {formatEnumLabel(resource.lifecycle)} · {formatEnumLabel(resource.readiness)}
                      {resource.spaceId ? ` · space ${resource.spaceId}` : " · system scope"}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" onClick={() => void toggleClaims(resource)}>
                      {expandedClaims === resource.embeddingTypeId ? "Hide claims" : "Usage claims"}
                    </Button>
                    {canManage && resource.lifecycle !== "deleted" && (
                      <Button variant="secondary" onClick={() => openEdit(resource)}>Edit metadata</Button>
                    )}
                    {canManage && resource.lifecycle === "active" && (
                      <Button variant="secondary" onClick={() => openLifecycleAction(resource, "deprecate")}>Deprecate</Button>
                    )}
                    {canManage && resource.lifecycle === "deprecated" && (
                      <Button variant="secondary" onClick={() => openLifecycleAction(resource, "reactivate")}>Reactivate</Button>
                    )}
                    {canManage && (resource.lifecycle === "active" || resource.lifecycle === "deprecated") && (
                      <Button variant="secondary" onClick={() => openLifecycleAction(resource, "retire")}>Retire</Button>
                    )}
                    {canManage && resource.lifecycle === "retired" && (
                      <Button variant="secondary" onClick={() => openLifecycleAction(resource, "delete")}>Delete</Button>
                    )}
                  </div>
                </div>

                {resource.diagnostics.length > 0 && (
                  <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
                    {resource.diagnostics.map((diagnostic, index) => (
                      <li key={`${diagnostic.code}-${index}`}>
                        {formatEnumLabel(diagnostic.severity)} · {diagnostic.code}: {diagnostic.message}
                      </li>
                    ))}
                  </ul>
                )}

                {expandedClaims === resource.embeddingTypeId && (
                  <div className={`mt-4 border-t ${themeClasses.border.default} pt-3`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Text size="sm" className="font-medium">
                        Usage claims {unresolved > 0 ? `· ${unresolved} unresolved` : ""}
                      </Text>
                      {canManage && resourceClaims.length > 0 && (
                        <Button variant="secondary" onClick={() => void reconcileClaims(resource)} disabled={loading}>
                          Reconcile claims
                        </Button>
                      )}
                    </div>
                    {claimsLoading === resource.embeddingTypeId ? (
                      <Text intent="muted" size="sm" className="mt-2">Loading claims…</Text>
                    ) : resourceClaims.length === 0 ? (
                      <Text intent="muted" size="sm" className="mt-2">No usage claims.</Text>
                    ) : (
                      <ul className="mt-2 space-y-2 text-sm">
                        {resourceClaims.map((claim) => (
                          <li key={claim.usageClaimId} className={`rounded-md border ${themeClasses.border.default} p-3`}>
                            <div>{formatEnumLabel(claim.state)} · {formatEnumLabel(claim.rootClass)}</div>
                            <div className="font-mono text-xs">{claim.rootResourceType}:{claim.rootResourceId}:{claim.rootVersionId}</div>
                            <div className="text-xs">Partition {claim.ownerPartitionId} · fence {claim.partitionFence}</div>
                          </li>
                        ))}
                      </ul>
                    )}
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

function LabeledInput({
  label,
  value,
  onChange,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  inputMode?: "numeric" | "decimal";
}) {
  return (
    <label className="space-y-1 text-sm">
      <span>{label}</span>
      <Input
        aria-label={label}
        value={value}
        inputMode={inputMode}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="space-y-1 text-sm">
      <span>{label}</span>
      <select
        aria-label={label}
        className={`w-full rounded-md border px-3 py-2 ${themeClasses.border.input} ${themeClasses.form.input}`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option} value={option}>{formatEnumLabel(option)}</option>
        ))}
      </select>
    </label>
  );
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

function formatLabels(labels: Record<string, string>): string {
  return Object.entries(labels)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join(", ");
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
  const hex = Array.from(bytes, (value) => value.toString(16).padStart(2, "0"));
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
