import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  ConfirmationDialog,
  H2,
  Input,
  Select,
  Text,
  themeClasses,
} from "../../../../components/typography";
import {
  evaluateRequirements,
  navigationCapabilityState,
  requirement,
  type ConsolePrincipalContext,
} from "../../../console";
import { normalizeAppError } from "../../../../services/adminService";
import { newIdentity } from "../../../../shared/lib/secureIdentity";
import {
  applyRetrievalStorageAction,
  cancelRetrievalStorageOperation,
  getRetrievalStorageOperation,
  inspectRetrievalStorage,
  listRetrievalStorageOperations,
  planRetrievalStorageAction,
} from "../../api/retrievalStorageApi";
import {
  canApplyStoragePlan,
  humanizeStorageValue,
  isTerminalStorageOperation,
  retrievalStorageActions,
} from "../../model/retrievalStorage";
import type {
  RetrievalStorageAction,
  RetrievalStorageInspection,
  RetrievalStorageOperation,
  RetrievalStoragePlan,
  RetrievalStorageScopeInput,
} from "../../types/retrievalStorage";

export type RetrievalStoragePageProps = {
  principalContext?: ConsolePrincipalContext | null;
};

export function RetrievalStoragePage({
  principalContext,
}: RetrievalStoragePageProps) {
  const [spaceId, setSpaceId] = useState("");
  const [domainId, setDomainId] = useState("");
  const [inspection, setInspection] =
    useState<RetrievalStorageInspection | null>(null);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [action, setAction] =
    useState<RetrievalStorageAction>("validate");
  const [plan, setPlan] = useState<RetrievalStoragePlan | null>(null);
  const [operations, setOperations] = useState<RetrievalStorageOperation[]>([]);
  const [loading, setLoading] = useState(false);
  const [planning, setPlanning] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState("");
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [backupSetId, setBackupSetId] = useState("");
  const [externalAcknowledged, setExternalAcknowledged] = useState(false);

  const capabilityState = navigationCapabilityState(principalContext);
  const canApply = evaluateRequirements(capabilityState, [
    requirement("retrieval.storage.apply"),
  ]).available;
  const scope = useMemo<RetrievalStorageScopeInput | null>(() => {
    const normalizedSpaceId = spaceId.trim();
    const normalizedDomainId = domainId.trim();
    return normalizedSpaceId && normalizedDomainId
      ? { spaceId: normalizedSpaceId, domainId: normalizedDomainId }
      : null;
  }, [domainId, spaceId]);

  const refreshOperations = useCallback(async () => {
    if (!scope) return;
    try {
      const next = await listRetrievalStorageOperations(scope);
      setOperations(next);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }, [scope]);

  useEffect(() => {
    if (!operations.some((operation) => !isTerminalStorageOperation(operation)))
      return;
    const timer = window.setInterval(() => {
      void refreshOperations();
    }, 1500);
    return () => window.clearInterval(timer);
  }, [operations, refreshOperations]);

  async function handleInspect() {
    if (!scope) {
      setError("Space ID and domain ID are required.");
      return;
    }
    setLoading(true);
    setError("");
    setPlan(null);
    setSelectedItemIds([]);
    try {
      const next = await inspectRetrievalStorage(scope);
      setInspection(next);
      await refreshOperations();
    } catch (caught) {
      setInspection(null);
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }

  async function handlePlan() {
    if (!inspection) return;
    setPlanning(true);
    setError("");
    try {
      setPlan(
        await planRetrievalStorageAction({
          inspectionHandle: inspection.inspectionHandle,
          action,
          selectedItemIds,
        }),
      );
    } catch (caught) {
      setPlan(null);
      setError(errorMessage(caught));
    } finally {
      setPlanning(false);
    }
  }

  function beginApply() {
    if (!canApplyStoragePlan(plan, canApply)) return;
    setConfirmation("");
    setBackupSetId("");
    setExternalAcknowledged(false);
    setError("");
    setShowConfirmation(true);
  }

  async function handleApply() {
    if (!plan) return;
    if (confirmation.trim() !== plan.requiredConfirmation) {
      setError(`Type ${plan.requiredConfirmation} exactly to continue.`);
      return;
    }
    setApplying(true);
    setError("");
    try {
      const operation = await applyRetrievalStorageAction({
        planHandle: plan.planHandle,
        confirmation,
        idempotencyKey: newIdentity(),
        verifiedBackupSetId: backupSetId.trim() || undefined,
        acknowledgeExternalDataCannotBeRegenerated: externalAcknowledged,
      });
      setOperations((current) => [
        operation,
        ...current.filter(
          (candidate) => candidate.operationId !== operation.operationId,
        ),
      ]);
      setPlan(null);
      setShowConfirmation(false);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setApplying(false);
    }
  }

  async function handleRefreshOperation(operationId: string) {
    if (!scope) return;
    setError("");
    try {
      const operation = await getRetrievalStorageOperation({
        ...scope,
        operationId,
      });
      replaceOperation(operation);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  async function handleCancelOperation(operationId: string) {
    if (!scope) return;
    setError("");
    try {
      const operation = await cancelRetrievalStorageOperation({
        ...scope,
        operationId,
      });
      replaceOperation(operation);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  function replaceOperation(operation: RetrievalStorageOperation) {
    setOperations((current) => [
      operation,
      ...current.filter(
        (candidate) => candidate.operationId !== operation.operationId,
      ),
    ]);
  }

  function toggleSelected(itemId: string) {
    setSelectedItemIds((current) =>
      current.includes(itemId)
        ? current.filter((candidate) => candidate !== itemId)
        : [...current, itemId],
    );
    setPlan(null);
  }

  const destructive = action !== "validate";

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header>
        <Text
          as="p"
          size="sm"
          className="font-medium uppercase tracking-[0.2em] text-sky-600 dark:text-sky-300"
        >
          Operations
        </Text>
        <h1 className="mt-2 text-3xl font-semibold">Retrieval storage</h1>
        <Text intent="muted" className="mt-2 max-w-3xl">
          Inspect redacted retrieval storage, review a digest-bound daemon plan,
          and apply only with explicit confirmation and required safeguards.
        </Text>
      </header>

      {error && <Alert variant="error">{error}</Alert>}
      {!canApply && (
        <Alert variant="info">
          You can inspect and plan, but applying or cancelling requires the
          retrieval.storage.apply capability.
        </Alert>
      )}

      <section className={panelClass} aria-labelledby="storage-scope-heading">
        <H2 id="storage-scope-heading">Inspection scope</H2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="space-y-1 text-sm">
            <span>Space ID</span>
            <Input
              value={spaceId}
              onChange={(event) => setSpaceId(event.target.value)}
              autoComplete="off"
            />
          </label>
          <label className="space-y-1 text-sm">
            <span>Domain ID</span>
            <Input
              value={domainId}
              onChange={(event) => setDomainId(event.target.value)}
              autoComplete="off"
            />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={() => void handleInspect()} disabled={loading}>
            {loading ? "Inspecting…" : "Inspect storage"}
          </Button>
          <Button
            variant="secondary"
            onClick={() => void refreshOperations()}
            disabled={!scope}
          >
            Load operations
          </Button>
        </div>
      </section>

      {inspection && (
        <section className={panelClass} aria-labelledby="inventory-heading">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <H2 id="inventory-heading">Redacted inventory</H2>
              <Text intent="muted" size="sm" className="mt-1">
                Revision {inspection.inspectedRevision || "unknown"} · {" "}
                {inspection.items.length} items · inspected {inspection.inspectTime || "now"}
              </Text>
            </div>
            {inspection.readinessBlocked && (
              <Alert variant="warning" className="max-w-md">
                Retrieval readiness is blocked by the inspected storage state.
              </Alert>
            )}
          </div>

          {inspection.diagnostics.length > 0 && (
            <div className="mt-4 space-y-2">
              {inspection.diagnostics.map((diagnostic) => (
                <Alert key={`${diagnostic.code}-${diagnostic.message}`} variant="warning">
                  <strong>{diagnostic.code}</strong>: {diagnostic.message}
                </Alert>
              ))}
            </div>
          )}

          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className={themeClasses.surface.tableHeader}>
                <tr>
                  <th className="px-3 py-2">Select</th>
                  <th className="px-3 py-2">Kind</th>
                  <th className="px-3 py-2">Classification</th>
                  <th className="px-3 py-2">State</th>
                  <th className="px-3 py-2">Resource</th>
                  <th className="px-3 py-2">Format</th>
                  <th className="px-3 py-2">Properties</th>
                </tr>
              </thead>
              <tbody>
                {inspection.items.map((item) => (
                  <tr
                    key={item.itemId}
                    className={`border-t ${themeClasses.border.default}`}
                  >
                    <td className="px-3 py-2">
                      <input
                        type="checkbox"
                        aria-label={`Select ${humanizeStorageValue(item.kind)}`}
                        checked={selectedItemIds.includes(item.itemId)}
                        onChange={() => toggleSelected(item.itemId)}
                      />
                    </td>
                    <td className="px-3 py-2">{humanizeStorageValue(item.kind)}</td>
                    <td className="px-3 py-2">
                      {humanizeStorageValue(item.classification)}
                    </td>
                    <td className="px-3 py-2">{humanizeStorageValue(item.state)}</td>
                    <td className="px-3 py-2 font-mono text-xs">
                      {item.resourceId || item.itemId}
                      {item.versionId ? ` / ${item.versionId}` : ""}
                    </td>
                    <td className="px-3 py-2">{item.formatId || "—"}</td>
                    <td className="px-3 py-2">
                      {item.regenerable ? "regenerable" : "not regenerable"}
                      {item.externallyGenerated ? ", external" : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
            <Select
              label="Action"
              value={action}
              onChange={(value) => {
                setAction(value as RetrievalStorageAction);
                setPlan(null);
              }}
              options={retrievalStorageActions.map((option) => ({
                value: option.value,
                label: option.label,
              }))}
            />
            <Button
              variant={destructive ? "danger" : "primary"}
              onClick={() => void handlePlan()}
              disabled={planning}
            >
              {planning ? "Planning…" : "Review plan"}
            </Button>
          </div>
        </section>
      )}

      {plan && (
        <section className={panelClass} aria-labelledby="plan-heading">
          <H2 id="plan-heading">Plan review</H2>
          <Text intent="muted" size="sm" className="mt-1">
            Plan {plan.planId} · base revision {plan.baseRevision || "unknown"} · expires {plan.expireTime || "soon"}
          </Text>
          <dl className="mt-4 grid gap-3 md:grid-cols-2">
            <PlanField label="Action" value={humanizeStorageValue(plan.action)} />
            <PlanField label="Applicable" value={plan.applicable ? "Yes" : "No"} />
            <PlanField
              label="Selected items"
              value={plan.selectedItemIds.length.toString()}
            />
            <PlanField
              label="Consequences"
              value={
                plan.consequences.map(humanizeStorageValue).join(", ") || "None"
              }
            />
            <PlanField
              label="Quiescence"
              value={plan.requirements.requiresDomainQuiescence ? "Required" : "Not required"}
            />
            <PlanField
              label="Verified backup"
              value={plan.requirements.requiresVerifiedBackup ? "Required" : "Not required"}
            />
            <PlanField
              label="External-data acknowledgement"
              value={
                plan.requirements.requiresExternalDataAcknowledgement
                  ? "Required"
                  : "Not required"
              }
            />
            <PlanField
              label="Environment"
              value={plan.requirements.developmentOnly ? "Development only" : "Qualified environments"}
            />
          </dl>
          {plan.diagnostics.length > 0 && (
            <div className="mt-4 space-y-2">
              {plan.diagnostics.map((diagnostic) => (
                <Alert key={`${diagnostic.code}-${diagnostic.message}`} variant="warning">
                  <strong>{diagnostic.code}</strong>: {diagnostic.message}
                </Alert>
              ))}
            </div>
          )}
          <div className="mt-5">
            <Button
              variant={plan.action === "validate" ? "primary" : "danger"}
              disabled={!canApplyStoragePlan(plan, canApply)}
              onClick={beginApply}
            >
              Confirm and apply
            </Button>
          </div>
        </section>
      )}

      <section className={panelClass} aria-labelledby="operations-heading">
        <div className="flex items-center justify-between gap-3">
          <H2 id="operations-heading">Operations</H2>
          <Button
            variant="secondary"
            onClick={() => void refreshOperations()}
            disabled={!scope}
          >
            Refresh
          </Button>
        </div>
        {operations.length === 0 ? (
          <Text intent="muted" className="mt-4">
            No retrieval-storage operations loaded for this scope.
          </Text>
        ) : (
          <div className="mt-4 space-y-3">
            {operations.map((operation) => (
              <article
                key={operation.operationId}
                className={`rounded-lg border ${themeClasses.border.default} p-4`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Text className="font-medium">{operation.operationType}</Text>
                    <Text intent="muted" size="sm" className="font-mono">
                      {operation.operationId}
                    </Text>
                  </div>
                  <Text size="sm">{humanizeStorageValue(operation.state)}</Text>
                </div>
                <Text intent="muted" size="sm" className="mt-2">
                  {operation.stage || "pending"} · {operation.completedUnits}/{operation.totalUnits} {operation.unit}
                </Text>
                {operation.terminalReason && (
                  <Alert variant="warning" className="mt-3">
                    {operation.terminalReason} ({operation.retryDisposition})
                  </Alert>
                )}
                <div className="mt-3 flex gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => void handleRefreshOperation(operation.operationId)}
                  >
                    Refresh
                  </Button>
                  {operation.cancellable && canApply && (
                    <Button
                      variant="danger"
                      onClick={() => void handleCancelOperation(operation.operationId)}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {showConfirmation && plan && (
        <ConfirmationDialog
          eyebrow="Retrieval storage safeguard"
          title={`Apply ${humanizeStorageValue(plan.action)}?`}
          intent={plan.action === "validate" ? "default" : "danger"}
          loading={applying}
          error={error || undefined}
          onCancel={() => {
            if (!applying) setShowConfirmation(false);
          }}
          onConfirm={() => void handleApply()}
          details={
            <div className="space-y-3">
              <label className="block space-y-1">
                <span>Type {plan.requiredConfirmation}</span>
                <Input
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  autoComplete="off"
                />
              </label>
              {plan.requirements.requiresVerifiedBackup && (
                <label className="block space-y-1">
                  <span>Verified backup set ID</span>
                  <Input
                    value={backupSetId}
                    onChange={(event) => setBackupSetId(event.target.value)}
                    autoComplete="off"
                  />
                </label>
              )}
              {plan.requirements.requiresExternalDataAcknowledgement && (
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    checked={externalAcknowledged}
                    onChange={(event) =>
                      setExternalAcknowledged(event.target.checked)
                    }
                  />
                  <span>
                    I acknowledge that externally generated data may not be
                    regenerable.
                  </span>
                </label>
              )}
            </div>
          }
        >
          The daemon will re-inspect the scope and reject stale plan evidence.
          Opaque confirmation evidence remains inside the trusted Tauri process.
        </ConfirmationDialog>
      )}
    </div>
  );
}

function PlanField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt
        className={`text-xs uppercase tracking-wide ${themeClasses.text.muted}`}
      >
        {label}
      </dt>
      <dd className="mt-1 text-sm">{value}</dd>
    </div>
  );
}

function errorMessage(caught: unknown): string {
  const error = normalizeAppError(caught, "Retrieval storage request failed");
  const evidence = error.storageCompatibility;
  if (!evidence) return error.message;
  return [
    error.message,
    evidence.classification && `Classification: ${evidence.classification}.`,
    evidence.action && `Action: ${evidence.action}.`,
  ]
    .filter(Boolean)
    .join(" ");
}

const panelClass = `rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.elevated} p-5`;
