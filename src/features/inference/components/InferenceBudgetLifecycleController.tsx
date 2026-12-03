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
  activateManagedInferenceBudgetVersion as defaultActivateVersion,
  createManagedInferenceBudget as defaultCreateBudget,
  createManagedInferenceBudgetVersion as defaultCreateVersion,
  getManagedInferenceBudgetUsage as defaultGetUsage,
  listManagedInferenceBudgetVersions as defaultListVersions,
  listManagedInferenceBudgets as defaultListBudgets,
} from "../../../services/adminService";
import type {
  ActivateManagedInferenceBudgetVersionInput,
  ActivateManagedInferenceBudgetVersionResponse,
  CreateManagedInferenceBudgetInput,
  CreateManagedInferenceBudgetVersionInput,
  GetManagedInferenceBudgetUsageInput,
  ListManagedInferenceBudgetsInput,
  ManagedInferenceBudgetInfo,
  ManagedInferenceBudgetUsageInfo,
  ManagedInferenceBudgetVersionInfo,
  ManagedInferenceBudgetVersionsInput,
} from "../../../types/inferenceBudgets";
import type {
  ManagedInferenceOperation,
  ManagedInferenceWorkloadMode,
} from "../../../types/inferenceProfiles";

type Scope = Readonly<{ spaceId: string; domainId: string }>;

type Props = {
  scope: Scope;
  canManage: boolean;
  listBudgetsService?: (
    input: ListManagedInferenceBudgetsInput,
  ) => Promise<ManagedInferenceBudgetInfo[]>;
  createBudgetService?: (
    input: CreateManagedInferenceBudgetInput,
  ) => Promise<ManagedInferenceBudgetInfo>;
  listVersionsService?: (
    input: ManagedInferenceBudgetVersionsInput,
  ) => Promise<ManagedInferenceBudgetVersionInfo[]>;
  createVersionService?: (
    input: CreateManagedInferenceBudgetVersionInput,
  ) => Promise<ManagedInferenceBudgetVersionInfo>;
  activateVersionService?: (
    input: ActivateManagedInferenceBudgetVersionInput,
  ) => Promise<ActivateManagedInferenceBudgetVersionResponse>;
  getUsageService?: (
    input: GetManagedInferenceBudgetUsageInput,
  ) => Promise<ManagedInferenceBudgetUsageInfo>;
};

const operations: ManagedInferenceOperation[] = [
  "embeddings",
  "chat",
  "rerank",
  "summarize",
  "classify",
  "image_analysis",
];
const workloadModes: ManagedInferenceWorkloadMode[] = [
  "interactive",
  "automation",
  "background",
  "retrieval",
  "managed_generation",
];
const emptyLimits = {
  maximumRequests: "0",
  maximumAttempts: "0",
  maximumRetryAttempts: "0",
  maximumConcurrentProviderCalls: "0",
  batchingMode: "single" as "single" | "batch",
  maximumBatchItems: "0",
  maximumInputTokensPerRequest: "0",
  maximumOutputTokensPerRequest: "0",
  maximumInputTokens: "0",
  maximumOutputTokens: "0",
  maximumProviderMillisPerRequest: "0",
  maximumProviderMillis: "0",
  currency: "",
  priceDefinitionVersionId: "",
  maximumEstimatedCostMicros: "0",
};
const emptyUsageFilter = {
  workloadSpaceId: "",
  workloadDomainId: "",
  principalId: "",
  definitionVersionId: "",
  procedureId: "",
  automationId: "",
  invocationId: "",
  runId: "",
};
const usageFilterFields: Array<[
  keyof typeof emptyUsageFilter,
  string,
]> = [
  ["workloadSpaceId", "Workload space ID"],
  ["workloadDomainId", "Workload domain ID"],
  ["principalId", "Principal ID"],
  ["definitionVersionId", "Definition version ID"],
  ["procedureId", "Procedure ID"],
  ["automationId", "Automation ID"],
  ["invocationId", "Invocation ID"],
  ["runId", "Run ID"],
];

export function InferenceBudgetLifecycleController({
  scope,
  canManage,
  listBudgetsService = defaultListBudgets,
  createBudgetService = defaultCreateBudget,
  listVersionsService = defaultListVersions,
  createVersionService = defaultCreateVersion,
  activateVersionService = defaultActivateVersion,
  getUsageService = defaultGetUsage,
}: Props) {
  const [resources, setResources] = useState<ManagedInferenceBudgetInfo[]>([]);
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
  const [versionEditor, setVersionEditor] =
    useState<ManagedInferenceBudgetInfo | null>(null);
  const [versionForm, setVersionForm] = useState({
    operations: ["chat"] as ManagedInferenceOperation[],
    usageModes: ["interactive"] as ManagedInferenceWorkloadMode[],
    limits: { ...emptyLimits },
  });
  const [expandedBudget, setExpandedBudget] = useState("");
  const [versions, setVersions] = useState<
    Record<string, ManagedInferenceBudgetVersionInfo[]>
  >({});
  const [usageTarget, setUsageTarget] =
    useState<ManagedInferenceBudgetVersionInfo | null>(null);
  const [usageFilter, setUsageFilter] = useState({ ...emptyUsageFilter });
  const [usage, setUsage] = useState<
    Record<string, ManagedInferenceBudgetUsageInfo>
  >({});

  const scopeValid = !scope.domainId.trim() || Boolean(scope.spaceId.trim());
  const load = useCallback(async () => {
    if (!scopeValid) {
      setResources([]);
      return;
    }
    setLoading(true);
    setError("");
    try {
      setResources(await listBudgetsService(scope));
    } catch (caught) {
      setError(errorText(caught, "Failed to load managed inference budgets"));
    } finally {
      setLoading(false);
    }
  }, [listBudgetsService, scope, scopeValid]);

  useEffect(() => {
    setVersions({});
    setExpandedBudget("");
    setUsageTarget(null);
    setUsage({});
    void load();
  }, [load]);

  async function createBudget() {
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const created = await createBudgetService({
        ...scope,
        inferenceBudgetPolicyId: newUuid(),
        key: createForm.key.trim(),
        displayName: createForm.displayName.trim(),
        description: createForm.description.trim(),
        labels: parseLabels(createForm.labels),
        idempotencyKey: newIdentity(),
      });
      setMessage(`Inference budget ${created.key} created.`);
      setCreateOpen(false);
      setCreateForm({ key: "", displayName: "", description: "", labels: "" });
      await load();
    } catch (caught) {
      setError(errorText(caught, "Failed to create managed inference budget"));
    } finally {
      setLoading(false);
    }
  }

  async function toggleVersions(resource: ManagedInferenceBudgetInfo) {
    if (expandedBudget === resource.inferenceBudgetPolicyId) {
      setExpandedBudget("");
      return;
    }
    setExpandedBudget(resource.inferenceBudgetPolicyId);
    if (versions[resource.inferenceBudgetPolicyId]) return;
    await reloadVersions(resource);
  }

  async function reloadVersions(resource: ManagedInferenceBudgetInfo) {
    setLoading(true);
    setError("");
    try {
      const loaded = await listVersionsService({
        ...scope,
        inferenceBudgetPolicyId: resource.inferenceBudgetPolicyId,
      });
      setVersions((current) => ({
        ...current,
        [resource.inferenceBudgetPolicyId]: loaded,
      }));
    } catch (caught) {
      setError(errorText(caught, "Failed to load inference budget versions"));
    } finally {
      setLoading(false);
    }
  }

  function openVersionEditor(resource: ManagedInferenceBudgetInfo) {
    setVersionEditor(resource);
    setVersionForm({
      operations: ["chat"],
      usageModes: ["interactive"],
      limits: { ...emptyLimits },
    });
    setUsageTarget(null);
    setError("");
  }

  async function createVersion() {
    if (!versionEditor) return;
    setLoading(true);
    setError("");
    setMessage("");
    try {
      if (versionForm.operations.length === 0) {
        throw new Error("Select at least one inference operation.");
      }
      if (versionForm.usageModes.length === 0) {
        throw new Error("Select at least one inference usage mode.");
      }
      for (const [label, value] of Object.entries(versionForm.limits)) {
        if (
          label !== "batchingMode" &&
          label !== "currency" &&
          label !== "priceDefinitionVersionId" &&
          value &&
          !/^\d+$/.test(value)
        ) {
          throw new Error(`${formatEnumLabel(label)} must be a non-negative decimal integer.`);
        }
      }
      if (
        versionForm.limits.batchingMode === "batch" &&
        /^0+$/.test(versionForm.limits.maximumBatchItems)
      ) {
        throw new Error("Batch budgets require maximum batch items.");
      }
      if (
        versionForm.limits.maximumEstimatedCostMicros &&
        !/^0+$/.test(versionForm.limits.maximumEstimatedCostMicros) &&
        !versionForm.limits.priceDefinitionVersionId.trim()
      ) {
        throw new Error(
          "Cost budgets require an exact price definition version ID.",
        );
      }
      if (
        versionForm.limits.priceDefinitionVersionId.trim() &&
        versionForm.limits.currency.trim().length !== 3
      ) {
        throw new Error("Price-bound budgets require a three-letter currency.");
      }
      const created = await createVersionService({
        ...scope,
        inferenceBudgetPolicyId: versionEditor.inferenceBudgetPolicyId,
        inferenceBudgetPolicyVersionId: newUuid(),
        operations: versionForm.operations,
        usageModes: versionForm.usageModes,
        limits: {
          ...versionForm.limits,
          currency: versionForm.limits.currency.trim().toUpperCase(),
          priceDefinitionVersionId:
            versionForm.limits.priceDefinitionVersionId.trim(),
        },
        idempotencyKey: newIdentity(),
      });
      setMessage(`Inference budget version ${created.version} created.`);
      setVersionEditor(null);
      await reloadVersions(versionEditor);
    } catch (caught) {
      setError(errorText(caught, "Failed to create inference budget version"));
    } finally {
      setLoading(false);
    }
  }

  async function activateVersion(
    resource: ManagedInferenceBudgetInfo,
    version: ManagedInferenceBudgetVersionInfo,
  ) {
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const result = await activateVersionService({
        ...scope,
        inferenceBudgetPolicyVersionId:
          version.inferenceBudgetPolicyVersionId,
        idempotencyKey: newIdentity(),
      });
      setMessage(`Inference budget version ${result.budgetVersion.version} activated.`);
      await reloadVersions(resource);
      await load();
    } catch (caught) {
      setError(errorText(caught, "Failed to activate inference budget version"));
    } finally {
      setLoading(false);
    }
  }

  function openUsage(version: ManagedInferenceBudgetVersionInfo) {
    setUsageTarget(version);
    setUsageFilter({
      ...emptyUsageFilter,
      workloadSpaceId: scope.spaceId,
      workloadDomainId: scope.domainId,
    });
    setError("");
  }

  async function loadUsage() {
    if (!usageTarget) return;
    setLoading(true);
    setError("");
    try {
      const result = await getUsageService({
        ...scope,
        inferenceBudgetPolicyVersionId:
          usageTarget.inferenceBudgetPolicyVersionId,
        ...usageFilter,
      });
      setUsage((current) => ({
        ...current,
        [usageTarget.inferenceBudgetPolicyVersionId]: result,
      }));
      setMessage(
        `Budget usage observed at revision ${result.observedRevision || "unknown"}.`,
      );
    } catch (caught) {
      setError(errorText(caught, "Failed to load inference budget usage"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-label="Managed inference budget lifecycle"
      className={`space-y-4 rounded-xl border ${themeClasses.border.default} p-4`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Text as="h3" className="font-medium">
            Managed inference budgets
          </Text>
          <Text intent="muted" size="sm">
            Immutable request, attempt, concurrency, token, duration, batching, and exact price limits.
          </Text>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => void load()}
            disabled={loading || !scopeValid}
          >
            {loading ? "Refreshing…" : "Refresh budgets"}
          </Button>
          {canManage && scopeValid && (
            <Button
              variant="secondary"
              onClick={() => setCreateOpen((value) => !value)}
            >
              {createOpen ? "Cancel create" : "Create managed budget"}
            </Button>
          )}
        </div>
      </div>

      {!scopeValid && <Alert>A domain scope requires a space scope.</Alert>}
      {error && <Alert>{error}</Alert>}
      {message && <Alert>{message}</Alert>}

      {createOpen && canManage && scopeValid && (
        <div
          className={`grid gap-3 rounded-lg border ${themeClasses.border.default} p-4 md:grid-cols-2`}
        >
          <LabeledInput
            label="Managed budget key"
            value={createForm.key}
            onChange={(key) => setCreateForm((value) => ({ ...value, key }))}
          />
          <LabeledInput
            label="Managed budget display name"
            value={createForm.displayName}
            onChange={(displayName) =>
              setCreateForm((value) => ({ ...value, displayName }))
            }
          />
          <LabeledInput
            label="Managed budget description"
            value={createForm.description}
            onChange={(description) =>
              setCreateForm((value) => ({ ...value, description }))
            }
          />
          <LabeledInput
            label="Managed budget labels (key=value, comma separated)"
            value={createForm.labels}
            onChange={(labels) =>
              setCreateForm((value) => ({ ...value, labels }))
            }
          />
          <Button
            onClick={() => void createBudget()}
            disabled={
              loading || !createForm.key.trim() || !createForm.displayName.trim()
            }
          >
            Create managed budget
          </Button>
        </div>
      )}

      {versionEditor && canManage && (
        <div
          className={`space-y-4 rounded-lg border ${themeClasses.border.default} p-4`}
        >
          <Text className="font-medium">
            Create version for {versionEditor.key}
          </Text>
          <CheckboxGroup
            legend="Budget operations"
            values={operations}
            selected={versionForm.operations}
            onToggle={(operation) =>
              setVersionForm((value) => ({
                ...value,
                operations: toggle(value.operations, operation),
              }))
            }
          />
          <CheckboxGroup
            legend="Budget usage modes"
            values={workloadModes}
            selected={versionForm.usageModes}
            onToggle={(mode) =>
              setVersionForm((value) => ({
                ...value,
                usageModes: toggle(value.usageModes, mode),
              }))
            }
          />
          <div className="grid gap-3 md:grid-cols-3">
            <SelectField
              label="Budget batching mode"
              value={versionForm.limits.batchingMode}
              options={["single", "batch"]}
              onChange={(batchingMode) =>
                updateLimit("batchingMode", batchingMode as "single" | "batch")
              }
            />
            <LimitInput label="Maximum requests" field="maximumRequests" />
            <LimitInput label="Maximum attempts" field="maximumAttempts" />
            <LimitInput
              label="Maximum retry attempts"
              field="maximumRetryAttempts"
            />
            <LimitInput
              label="Maximum concurrent provider calls"
              field="maximumConcurrentProviderCalls"
            />
            <LimitInput label="Maximum batch items" field="maximumBatchItems" />
            <LimitInput
              label="Maximum input tokens per request"
              field="maximumInputTokensPerRequest"
            />
            <LimitInput
              label="Maximum output tokens per request"
              field="maximumOutputTokensPerRequest"
            />
            <LimitInput
              label="Maximum aggregate input tokens"
              field="maximumInputTokens"
            />
            <LimitInput
              label="Maximum aggregate output tokens"
              field="maximumOutputTokens"
            />
            <LimitInput
              label="Maximum provider milliseconds per request"
              field="maximumProviderMillisPerRequest"
            />
            <LimitInput
              label="Maximum aggregate provider milliseconds"
              field="maximumProviderMillis"
            />
            <LimitInput
              label="Maximum estimated cost micros"
              field="maximumEstimatedCostMicros"
            />
            <LabeledInput
              label="Budget currency"
              value={versionForm.limits.currency}
              onChange={(currency) => updateLimit("currency", currency)}
            />
            <LabeledInput
              label="Price definition version ID"
              value={versionForm.limits.priceDefinitionVersionId}
              onChange={(priceDefinitionVersionId) =>
                updateLimit("priceDefinitionVersionId", priceDefinitionVersionId)
              }
            />
          </div>
          <Text intent="muted" size="sm">
            All 64-bit limits are entered and rendered as exact decimal strings. Zero means no limit for that dimension.
          </Text>
          <div className="flex gap-2">
            <Button onClick={() => void createVersion()} disabled={loading}>
              Create budget version
            </Button>
            <Button variant="secondary" onClick={() => setVersionEditor(null)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {usageTarget && (
        <div
          className={`space-y-3 rounded-lg border ${themeClasses.border.default} p-4`}
        >
          <Text className="font-medium">
            Inspect usage for budget version {usageTarget.version}
          </Text>
          <div className="grid gap-3 md:grid-cols-3">
            {usageFilterFields.map(([field, label]) => (
              <LabeledInput
                key={field}
                label={label}
                value={usageFilter[field]}
                onChange={(next) =>
                  setUsageFilter((current) => ({ ...current, [field]: next }))
                }
              />
            ))}
          </div>
          <div className="flex gap-2">
            <Button onClick={() => void loadUsage()} disabled={loading}>
              Load authoritative usage
            </Button>
            <Button variant="secondary" onClick={() => setUsageTarget(null)}>
              Close
            </Button>
          </div>
          {usage[usageTarget.inferenceBudgetPolicyVersionId] && (
            <UsageSummary
              value={usage[usageTarget.inferenceBudgetPolicyVersionId]}
            />
          )}
        </div>
      )}

      {scopeValid && resources.length === 0 ? (
        <Text intent="muted" size="sm">
          No managed inference budgets match this scope.
        </Text>
      ) : (
        <div className="space-y-3">
          {resources.map((resource) => {
            const resourceVersions =
              versions[resource.inferenceBudgetPolicyId] ?? [];
            return (
              <div
                key={resource.inferenceBudgetPolicyId}
                className={`rounded-lg border ${themeClasses.border.default} p-4`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-medium">
                      {resource.displayName || resource.key}
                    </div>
                    <div className="font-mono text-xs">
                      {resource.inferenceBudgetPolicyId}
                    </div>
                    <div className="mt-1 text-xs">
                      Active version {resource.activeVersionId || "none"}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => void toggleVersions(resource)}
                    >
                      {expandedBudget === resource.inferenceBudgetPolicyId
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

                {expandedBudget === resource.inferenceBudgetPolicyId && (
                  <div
                    className={`mt-4 space-y-3 border-t ${themeClasses.border.default} pt-3`}
                  >
                    {resourceVersions.length === 0 ? (
                      <Text intent="muted" size="sm">
                        No managed budget versions.
                      </Text>
                    ) : (
                      resourceVersions.map((version) => (
                        <div
                          key={version.inferenceBudgetPolicyVersionId}
                          className={`rounded-md border ${themeClasses.border.default} p-3`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="font-medium">
                                Version {version.version}
                              </div>
                              <div className="font-mono text-xs">
                                {version.inferenceBudgetPolicyVersionId}
                              </div>
                              <div className="text-xs">
                                {formatEnumLabel(version.lifecycle)} · {formatEnumLabel(version.readiness)} · revision {version.createRevision}
                              </div>
                              <div className="text-xs">
                                Operations {version.operations.map((operation) => formatEnumLabel(operation)).join(", ")}
                              </div>
                              <div className="text-xs">
                                Modes {version.usageModes.map((mode) => formatEnumLabel(mode)).join(", ")}
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <Button
                                variant="secondary"
                                onClick={() => openUsage(version)}
                              >
                                Inspect usage
                              </Button>
                              {canManage &&
                                version.lifecycle === "active" &&
                                version.readiness === "ready" &&
                                resource.activeVersionId !==
                                  version.inferenceBudgetPolicyVersionId && (
                                  <Button
                                    variant="secondary"
                                    onClick={() =>
                                      void activateVersion(resource, version)
                                    }
                                  >
                                    Activate
                                  </Button>
                                )}
                            </div>
                          </div>
                          <LimitsSummary limits={version.limits} />
                          {version.resolvedDependencies.length > 0 && (
                            <ul className="mt-2 list-disc pl-5 text-xs">
                              {version.resolvedDependencies.map(
                                (dependency, index) => (
                                  <li
                                    key={`${dependency.dependencyKind}-${dependency.resourceId}-${dependency.versionId}-${index}`}
                                  >
                                    {formatEnumLabel(dependency.dependencyKind)} · {dependency.resourceType}:{dependency.resourceId}:{dependency.versionId}
                                  </li>
                                ),
                              )}
                            </ul>
                          )}
                          {version.diagnostics.length > 0 && (
                            <ul className="mt-2 list-disc pl-5 text-sm">
                              {version.diagnostics.map((diagnostic, index) => (
                                <li key={`${diagnostic.code}-${index}`}>
                                  {diagnostic.code}: {diagnostic.message}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))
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

  function updateLimit(
    field: keyof typeof versionForm.limits,
    value: string,
  ) {
    setVersionForm((current) => ({
      ...current,
      limits: { ...current.limits, [field]: value },
    }));
  }

  function LimitInput({
    label,
    field,
  }: {
    label: string;
    field: keyof typeof versionForm.limits;
  }) {
    return (
      <LabeledInput
        label={label}
        value={versionForm.limits[field]}
        onChange={(value) => updateLimit(field, value)}
      />
    );
  }
}

function LimitsSummary({
  limits,
}: {
  limits: ManagedInferenceBudgetVersionInfo["limits"];
}) {
  const entries = [
    ["Requests", limits.maximumRequests],
    ["Attempts", limits.maximumAttempts],
    ["Retries", limits.maximumRetryAttempts],
    ["Concurrent calls", limits.maximumConcurrentProviderCalls],
    ["Batch items", limits.maximumBatchItems],
    ["Input/request", limits.maximumInputTokensPerRequest],
    ["Output/request", limits.maximumOutputTokensPerRequest],
    ["Input total", limits.maximumInputTokens],
    ["Output total", limits.maximumOutputTokens],
    ["Provider ms/request", limits.maximumProviderMillisPerRequest],
    ["Provider ms total", limits.maximumProviderMillis],
    ["Cost micros", limits.maximumEstimatedCostMicros],
  ];
  return (
    <div className="mt-3 grid gap-2 text-xs sm:grid-cols-3 lg:grid-cols-4">
      <div>
        <span className="font-medium">Batching:</span>{" "}
        {formatEnumLabel(limits.batchingMode)}
      </div>
      {entries.map(([label, value]) => (
        <div key={label}>
          <span className="font-medium">{label}:</span> {value === "0" ? "unlimited" : value}
        </div>
      ))}
      {limits.priceDefinitionVersionId && (
        <div className="sm:col-span-2">
          <span className="font-medium">Price:</span>{" "}
          {limits.priceDefinitionVersionId} · {limits.currency}
        </div>
      )}
    </div>
  );
}

function UsageSummary({ value }: { value: ManagedInferenceBudgetUsageInfo }) {
  const usage = value.usage;
  return (
    <div className={`space-y-2 rounded-md border ${themeClasses.border.default} p-3 text-sm`}>
      {usage.accountingOverflow && (
        <Alert>Authoritative budget accounting reports overflow.</Alert>
      )}
      <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
        <Metric label="Requests" value={usage.requests} />
        <Metric label="Attempts" value={usage.attempts} />
        <Metric label="Retries" value={usage.retryAttempts} />
        <Metric label="Active calls" value={usage.activeProviderCalls} />
        <Metric label="Batch items" value={usage.batchItems} />
        <Metric label="Input tokens" value={usage.inputTokens} />
        <Metric label="Output tokens" value={usage.outputTokens} />
        <Metric label="Provider ms" value={usage.providerMillis} />
        <Metric label="Cost micros" value={usage.estimatedCostMicros} />
        <Metric label="Ambiguous" value={usage.ambiguousAttempts} />
      </div>
      <div className="text-xs">
        Revision {value.observedRevision} · window {value.windowStartTime || "unbounded"} to {value.windowEndTime || "unbounded"}
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide">{label}</div>
      <div className="font-mono">{value}</div>
    </div>
  );
}

function CheckboxGroup<T extends string>({
  legend,
  values,
  selected,
  onToggle,
}: {
  legend: string;
  values: T[];
  selected: T[];
  onToggle: (value: T) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-3">
        {values.map((value) => (
          <label key={value} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={selected.includes(value)}
              onChange={() => onToggle(value)}
            />
            {formatEnumLabel(value)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function LabeledInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="space-y-1 text-sm">
      <span>{label}</span>
      <Input
        aria-label={label}
        value={value}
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
          <option key={option} value={option}>
            {formatEnumLabel(option)}
          </option>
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
    labels[trimmed.slice(0, separator).trim()] = trimmed
      .slice(separator + 1)
      .trim();
  }
  return labels;
}

function toggle<T>(values: T[], value: T): T[] {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}

function newUuid(): string {
  const randomUUID = globalThis.crypto?.randomUUID;
  if (typeof randomUUID === "function") {
    return randomUUID.call(globalThis.crypto);
  }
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
  const randomUUID = globalThis.crypto?.randomUUID;
  if (typeof randomUUID === "function") {
    return randomUUID.call(globalThis.crypto);
  }
  return `console-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function errorText(value: unknown, fallback: string): string {
  return value instanceof Error && value.message ? value.message : fallback;
}
