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
  createManagedInferenceProfile as defaultCreateProfile,
  createManagedInferenceProfileVersion as defaultCreateVersion,
  deleteManagedInferenceProfile as defaultDeleteProfile,
  listManagedInferenceProfileUsage as defaultListUsage,
  listManagedInferenceProfileVersions as defaultListVersions,
  listManagedInferenceProfiles as defaultListProfiles,
  manageInferenceProfileVersionLifecycle as defaultManageVersion,
} from "../../../services/adminService";
import type {
  CreateManagedInferenceProfileInput,
  CreateManagedInferenceProfileVersionInput,
  DeleteManagedInferenceProfileInput,
  InferenceProfileOperationInfo,
  InferenceProfileUsageInfo,
  InferenceRouteTargetInput,
  ListManagedInferenceProfilesInput,
  ManagedInferenceOperation,
  ManagedInferencePrivacyClass,
  ManagedInferenceProfileInfo,
  ManagedInferenceProfileUsageInput,
  ManagedInferenceProfileVersionActionInput,
  ManagedInferenceProfileVersionInfo,
  ManagedInferenceProfileVersionMutationResponse,
  ManagedInferenceProfileVersionsInput,
  ManagedInferenceWorkloadMode,
} from "../../../types/inferenceProfiles";

type Scope = Readonly<{ spaceId: string; domainId: string }>;
type VersionAction = ManagedInferenceProfileVersionActionInput["action"];

type Props = {
  scope: Scope;
  canManage: boolean;
  listProfilesService?: (
    input: ListManagedInferenceProfilesInput,
  ) => Promise<ManagedInferenceProfileInfo[]>;
  createProfileService?: (
    input: CreateManagedInferenceProfileInput,
  ) => Promise<ManagedInferenceProfileInfo>;
  listVersionsService?: (
    input: ManagedInferenceProfileVersionsInput,
  ) => Promise<ManagedInferenceProfileVersionInfo[]>;
  createVersionService?: (
    input: CreateManagedInferenceProfileVersionInput,
  ) => Promise<ManagedInferenceProfileVersionInfo>;
  manageVersionService?: (
    input: ManagedInferenceProfileVersionActionInput,
  ) => Promise<ManagedInferenceProfileVersionMutationResponse>;
  deleteProfileService?: (
    input: DeleteManagedInferenceProfileInput,
  ) => Promise<InferenceProfileOperationInfo>;
  listUsageService?: (
    input: ManagedInferenceProfileUsageInput,
  ) => Promise<InferenceProfileUsageInfo[]>;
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
const privacyClasses: ManagedInferencePrivacyClass[] = [
  "local_only",
  "private",
  "third_party",
];
const defaultRoutes = JSON.stringify(
  [
    {
      endpointVersionId: "",
      modelVersionId: "",
      capabilityVersionId: "",
      credentialId: "",
      priority: 1,
      failoverEligible: false,
    },
  ],
  null,
  2,
);

export function InferenceProfileLifecycleController({
  scope,
  canManage,
  listProfilesService = defaultListProfiles,
  createProfileService = defaultCreateProfile,
  listVersionsService = defaultListVersions,
  createVersionService = defaultCreateVersion,
  manageVersionService = defaultManageVersion,
  deleteProfileService = defaultDeleteProfile,
  listUsageService = defaultListUsage,
}: Props) {
  const [resources, setResources] = useState<ManagedInferenceProfileInfo[]>([]);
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
  const [versionEditor, setVersionEditor] =
    useState<ManagedInferenceProfileInfo | null>(null);
  const [versionForm, setVersionForm] = useState({
    operation: "chat" as ManagedInferenceOperation,
    usageModes: ["interactive"] as ManagedInferenceWorkloadMode[],
    embeddingTypeId: "",
    modelVersionId: "",
    allowedPrivacyClasses: [] as ManagedInferencePrivacyClass[],
    requireLocalEndpoint: false,
    disallowThirdParty: false,
    routeTargets: defaultRoutes,
    retryAmbiguousOutcomes: false,
    maximumAttempts: "1",
    budgetPolicyVersionId: "",
    defaultParameters: "{}",
  });
  const [expandedProfile, setExpandedProfile] = useState("");
  const [versions, setVersions] = useState<
    Record<string, ManagedInferenceProfileVersionInfo[]>
  >({});
  const [pendingAction, setPendingAction] = useState<{
    version: ManagedInferenceProfileVersionInfo;
    action: VersionAction;
  } | null>(null);
  const [actionReason, setActionReason] = useState("");
  const [actionConfirmed, setActionConfirmed] = useState(false);
  const [deleteTarget, setDeleteTarget] =
    useState<ManagedInferenceProfileInfo | null>(null);
  const [deleteConfirmed, setDeleteConfirmed] = useState(false);
  const [usageKey, setUsageKey] = useState("");
  const [usage, setUsage] = useState<
    Record<string, InferenceProfileUsageInfo[]>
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
      setResources(await listProfilesService({ ...scope, includeDeleted }));
    } catch (caught) {
      setError(errorText(caught, "Failed to load managed inference profiles"));
    } finally {
      setLoading(false);
    }
  }, [includeDeleted, listProfilesService, scope, scopeValid]);

  useEffect(() => {
    setVersions({});
    setExpandedProfile("");
    setUsage({});
    setUsageKey("");
    void load();
  }, [load]);

  async function createProfile() {
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const created = await createProfileService({
        ...scope,
        inferenceProfileId: newUuid(),
        key: createForm.key.trim(),
        displayName: createForm.displayName.trim(),
        description: createForm.description.trim(),
        labels: parseLabels(createForm.labels),
        idempotencyKey: newIdentity(),
      });
      setMessage(`Managed inference profile ${created.key} created.`);
      setCreateOpen(false);
      setCreateForm({ key: "", displayName: "", description: "", labels: "" });
      await load();
    } catch (caught) {
      setError(errorText(caught, "Failed to create managed inference profile"));
    } finally {
      setLoading(false);
    }
  }

  async function toggleVersions(resource: ManagedInferenceProfileInfo) {
    if (expandedProfile === resource.inferenceProfileId) {
      setExpandedProfile("");
      return;
    }
    setExpandedProfile(resource.inferenceProfileId);
    if (versions[resource.inferenceProfileId]) return;
    await reloadVersions(resource);
  }

  async function reloadVersions(resource: ManagedInferenceProfileInfo) {
    setLoading(true);
    setError("");
    try {
      const loaded = await listVersionsService({
        ...scope,
        inferenceProfileId: resource.inferenceProfileId,
      });
      setVersions((current) => ({
        ...current,
        [resource.inferenceProfileId]: loaded,
      }));
    } catch (caught) {
      setError(errorText(caught, "Failed to load inference profile versions"));
    } finally {
      setLoading(false);
    }
  }

  function openVersionEditor(resource: ManagedInferenceProfileInfo) {
    setVersionEditor(resource);
    setVersionForm({
      operation: "chat",
      usageModes: ["interactive"],
      embeddingTypeId: "",
      modelVersionId: "",
      allowedPrivacyClasses: [],
      requireLocalEndpoint: false,
      disallowThirdParty: false,
      routeTargets: defaultRoutes,
      retryAmbiguousOutcomes: false,
      maximumAttempts: "1",
      budgetPolicyVersionId: "",
      defaultParameters: "{}",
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
      if (versionForm.usageModes.length === 0) {
        throw new Error("Select at least one inference usage mode.");
      }
      if (
        versionForm.operation === "embeddings" &&
        !versionForm.embeddingTypeId.trim()
      ) {
        throw new Error("Embedding profiles require an embedding type ID.");
      }
      if (
        versionForm.operation !== "embeddings" &&
        versionForm.embeddingTypeId.trim()
      ) {
        throw new Error(
          "Only embedding profiles may declare an embedding type ID.",
        );
      }
      const maximumAttempts = Number(versionForm.maximumAttempts);
      if (!Number.isInteger(maximumAttempts) || maximumAttempts <= 0) {
        throw new Error("Maximum attempts must be a positive integer.");
      }
      const routeTargets = parseRoutes(versionForm.routeTargets);
      for (const target of routeTargets) {
        if (target.modelVersionId.trim() !== versionForm.modelVersionId.trim()) {
          throw new Error(
            "Every route target model version must match the pinned model version.",
          );
        }
      }
      const created = await createVersionService({
        ...scope,
        inferenceProfileId: versionEditor.inferenceProfileId,
        inferenceProfileVersionId: newUuid(),
        operation: versionForm.operation,
        usageModes: versionForm.usageModes,
        embeddingTypeId: versionForm.embeddingTypeId.trim(),
        modelVersionId: versionForm.modelVersionId.trim(),
        allowedPrivacyClasses: versionForm.allowedPrivacyClasses,
        requireLocalEndpoint: versionForm.requireLocalEndpoint,
        disallowThirdParty: versionForm.disallowThirdParty,
        routeTargets,
        retryAmbiguousOutcomes: versionForm.retryAmbiguousOutcomes,
        maximumAttempts,
        budgetPolicyVersionId: versionForm.budgetPolicyVersionId.trim(),
        defaultParameters: parseParameters(versionForm.defaultParameters),
        idempotencyKey: newIdentity(),
      });
      setMessage(`Inference profile version ${created.version} created.`);
      setVersionEditor(null);
      await reloadVersions(versionEditor);
    } catch (caught) {
      setError(errorText(caught, "Failed to create inference profile version"));
    } finally {
      setLoading(false);
    }
  }

  function openVersionAction(
    version: ManagedInferenceProfileVersionInfo,
    action: VersionAction,
  ) {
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
      setError("Confirm profile retirement before continuing.");
      return;
    }
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const result = await manageVersionService({
        ...scope,
        inferenceProfileVersionId:
          pendingAction.version.inferenceProfileVersionId,
        action: pendingAction.action,
        ...(actionReason.trim() ? { reason: actionReason.trim() } : {}),
        idempotencyKey: newIdentity(),
      });
      setMessage(
        result.operation
          ? `Profile operation ${result.operation.operationId} is ${formatEnumLabel(result.operation.state)}.`
          : `Profile version ${formatEnumLabel(pendingAction.action)} completed.`,
      );
      const parent = resources.find(
        (resource) =>
          resource.inferenceProfileId ===
          pendingAction.version.inferenceProfileId,
      );
      setPendingAction(null);
      if (parent) await reloadVersions(parent);
      await load();
    } catch (caught) {
      setError(errorText(caught, "Failed to update inference profile lifecycle"));
    } finally {
      setLoading(false);
    }
  }

  async function deleteProfile() {
    if (!deleteTarget || !deleteConfirmed) {
      setError("Confirm inference profile deletion before continuing.");
      return;
    }
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const operation = await deleteProfileService({
        ...scope,
        inferenceProfileId: deleteTarget.inferenceProfileId,
        idempotencyKey: newIdentity(),
      });
      setMessage(
        `Profile deletion operation ${operation.operationId} is ${formatEnumLabel(operation.state)}.`,
      );
      setDeleteTarget(null);
      setDeleteConfirmed(false);
      await load();
    } catch (caught) {
      setError(errorText(caught, "Failed to delete inference profile"));
    } finally {
      setLoading(false);
    }
  }

  async function toggleUsage(
    resource: ManagedInferenceProfileInfo,
    version?: ManagedInferenceProfileVersionInfo,
  ) {
    const key = `${resource.inferenceProfileId}:${version?.inferenceProfileVersionId ?? "all"}`;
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
        inferenceProfileId: resource.inferenceProfileId,
        ...(version
          ? { inferenceProfileVersionId: version.inferenceProfileVersionId }
          : {}),
      });
      setUsage((current) => ({ ...current, [key]: loaded }));
    } catch (caught) {
      setError(errorText(caught, "Failed to load inference profile usage"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-label="Managed inference profile lifecycle"
      className={`space-y-4 rounded-xl border ${themeClasses.border.default} p-4`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Text as="h3" className="font-medium">
            Managed inference profiles
          </Text>
          <Text intent="muted" size="sm">
            Immutable model, route, privacy, parameter, embedding-type, and budget contracts.
          </Text>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => void load()}
            disabled={loading || !scopeValid}
          >
            {loading ? "Refreshing…" : "Refresh profiles"}
          </Button>
          {canManage && scopeValid && (
            <Button
              variant="secondary"
              onClick={() => setCreateOpen((value) => !value)}
            >
              {createOpen ? "Cancel create" : "Create managed profile"}
            </Button>
          )}
        </div>
      </div>

      {!scopeValid && (
        <Alert>A domain scope requires a space scope.</Alert>
      )}
      {error && <Alert>{error}</Alert>}
      {message && <Alert>{message}</Alert>}

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={includeDeleted}
          onChange={(event) => setIncludeDeleted(event.target.checked)}
        />
        Include deleted managed profiles
      </label>

      {createOpen && canManage && scopeValid && (
        <div
          className={`grid gap-3 rounded-lg border ${themeClasses.border.default} p-4 md:grid-cols-2`}
        >
          <LabeledInput
            label="Managed profile key"
            value={createForm.key}
            onChange={(key) => setCreateForm((value) => ({ ...value, key }))}
          />
          <LabeledInput
            label="Managed profile display name"
            value={createForm.displayName}
            onChange={(displayName) =>
              setCreateForm((value) => ({ ...value, displayName }))
            }
          />
          <LabeledInput
            label="Managed profile description"
            value={createForm.description}
            onChange={(description) =>
              setCreateForm((value) => ({ ...value, description }))
            }
          />
          <LabeledInput
            label="Managed profile labels (key=value, comma separated)"
            value={createForm.labels}
            onChange={(labels) =>
              setCreateForm((value) => ({ ...value, labels }))
            }
          />
          <Button
            onClick={() => void createProfile()}
            disabled={
              loading || !createForm.key.trim() || !createForm.displayName.trim()
            }
          >
            Create managed profile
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
          <div className="grid gap-3 md:grid-cols-2">
            <SelectField
              label="Managed profile operation"
              value={versionForm.operation}
              options={operations}
              onChange={(operation) =>
                setVersionForm((value) => ({
                  ...value,
                  operation: operation as ManagedInferenceOperation,
                  ...(operation !== "embeddings" ? { embeddingTypeId: "" } : {}),
                }))
              }
            />
            <LabeledInput
              label="Pinned model version ID"
              value={versionForm.modelVersionId}
              onChange={(modelVersionId) =>
                setVersionForm((value) => ({ ...value, modelVersionId }))
              }
            />
            {versionForm.operation === "embeddings" && (
              <LabeledInput
                label="Profile embedding type ID"
                value={versionForm.embeddingTypeId}
                onChange={(embeddingTypeId) =>
                  setVersionForm((value) => ({ ...value, embeddingTypeId }))
                }
              />
            )}
            <LabeledInput
              label="Profile budget policy version ID"
              value={versionForm.budgetPolicyVersionId}
              onChange={(budgetPolicyVersionId) =>
                setVersionForm((value) => ({
                  ...value,
                  budgetPolicyVersionId,
                }))
              }
            />
            <LabeledInput
              label="Maximum route attempts"
              value={versionForm.maximumAttempts}
              onChange={(maximumAttempts) =>
                setVersionForm((value) => ({ ...value, maximumAttempts }))
              }
            />
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Usage modes</legend>
            <div className="flex flex-wrap gap-3">
              {workloadModes.map((mode) => (
                <label key={mode} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={versionForm.usageModes.includes(mode)}
                    onChange={() =>
                      setVersionForm((value) => ({
                        ...value,
                        usageModes: toggle(value.usageModes, mode),
                      }))
                    }
                  />
                  {formatEnumLabel(mode)}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">
              Allowed privacy classes
            </legend>
            <div className="flex flex-wrap gap-3">
              {privacyClasses.map((privacyClass) => (
                <label
                  key={privacyClass}
                  className="flex items-center gap-2 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={versionForm.allowedPrivacyClasses.includes(
                      privacyClass,
                    )}
                    onChange={() =>
                      setVersionForm((value) => ({
                        ...value,
                        allowedPrivacyClasses: toggle(
                          value.allowedPrivacyClasses,
                          privacyClass,
                        ),
                      }))
                    }
                  />
                  {formatEnumLabel(privacyClass)}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={versionForm.requireLocalEndpoint}
                onChange={(event) =>
                  setVersionForm((value) => ({
                    ...value,
                    requireLocalEndpoint: event.target.checked,
                  }))
                }
              />
              Require local endpoint
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={versionForm.disallowThirdParty}
                onChange={(event) =>
                  setVersionForm((value) => ({
                    ...value,
                    disallowThirdParty: event.target.checked,
                  }))
                }
              />
              Disallow third-party endpoints
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={versionForm.retryAmbiguousOutcomes}
                onChange={(event) =>
                  setVersionForm((value) => ({
                    ...value,
                    retryAmbiguousOutcomes: event.target.checked,
                  }))
                }
              />
              Retry ambiguous outcomes
            </label>
          </div>

          <JsonEditor
            label="Ordered route targets JSON"
            value={versionForm.routeTargets}
            onChange={(routeTargets) =>
              setVersionForm((value) => ({ ...value, routeTargets }))
            }
          />
          <JsonEditor
            label="Default profile parameters JSON"
            value={versionForm.defaultParameters}
            onChange={(defaultParameters) =>
              setVersionForm((value) => ({ ...value, defaultParameters }))
            }
            compact
          />
          <Text intent="muted" size="sm">
            Preprocessing and output contracts are copied from the selected immutable model version inside Rust; fingerprints never cross into TypeScript.
          </Text>
          <div className="flex gap-2">
            <Button
              onClick={() => void createVersion()}
              disabled={loading || !versionForm.modelVersionId.trim()}
            >
              Create profile version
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
            {formatEnumLabel(pendingAction.action)} profile version {pendingAction.version.version}
          </Text>
          {pendingAction.action === "deprecate" && (
            <LabeledInput
              label="Profile deprecation reason"
              value={actionReason}
              onChange={setActionReason}
            />
          )}
          {pendingAction.action === "retire" && (
            <label className="flex items-start gap-2 text-sm text-rose-700 dark:text-rose-300">
              <input
                type="checkbox"
                checked={actionConfirmed}
                onChange={(event) => setActionConfirmed(event.target.checked)}
              />
              I reviewed profile usage, route dependencies, budget dependencies, and embedding-type claim retirement fences.
            </label>
          )}
          <div className="flex gap-2">
            <Button
              onClick={() => void submitVersionAction()}
              disabled={loading}
            >
              Confirm {pendingAction.action}
            </Button>
            <Button variant="secondary" onClick={() => setPendingAction(null)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {deleteTarget && canManage && (
        <div
          className={`space-y-3 rounded-lg border ${themeClasses.border.default} p-4`}
        >
          <Text className="font-medium">
            Delete managed profile {deleteTarget.key}
          </Text>
          <label className="flex items-start gap-2 text-sm text-rose-700 dark:text-rose-300">
            <input
              type="checkbox"
              checked={deleteConfirmed}
              onChange={(event) => setDeleteConfirmed(event.target.checked)}
            />
            I reviewed all profile versions and usage references and understand deletion retains a tombstone.
          </label>
          <div className="flex gap-2">
            <Button onClick={() => void deleteProfile()} disabled={loading}>
              Confirm delete
            </Button>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {scopeValid && resources.length === 0 ? (
        <Text intent="muted" size="sm">
          No managed inference profiles match this scope.
        </Text>
      ) : (
        <div className="space-y-3">
          {resources.map((resource) => {
            const resourceVersions = versions[resource.inferenceProfileId] ?? [];
            const allUsageKey = `${resource.inferenceProfileId}:all`;
            return (
              <div
                key={resource.inferenceProfileId}
                className={`rounded-lg border ${themeClasses.border.default} p-4`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-medium">
                      {resource.displayName || resource.key}
                    </div>
                    <div className="font-mono text-xs">
                      {resource.inferenceProfileId}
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
                      {expandedProfile === resource.inferenceProfileId
                        ? "Hide versions"
                        : "Versions"}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => void toggleUsage(resource)}
                    >
                      Usage
                    </Button>
                    {canManage && !resource.deleteTime && (
                      <Button
                        variant="secondary"
                        onClick={() => openVersionEditor(resource)}
                      >
                        New version
                      </Button>
                    )}
                    {canManage && !resource.deleteTime && (
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setDeleteTarget(resource);
                          setDeleteConfirmed(false);
                          setPendingAction(null);
                          setVersionEditor(null);
                        }}
                      >
                        Delete
                      </Button>
                    )}
                  </div>
                </div>
                {usageKey === allUsageKey && (
                  <UsageList usage={usage[allUsageKey] ?? []} />
                )}

                {expandedProfile === resource.inferenceProfileId && (
                  <div
                    className={`mt-4 space-y-3 border-t ${themeClasses.border.default} pt-3`}
                  >
                    {resourceVersions.length === 0 ? (
                      <Text intent="muted" size="sm">
                        No managed profile versions.
                      </Text>
                    ) : (
                      resourceVersions.map((version) => {
                        const versionUsageKey = `${resource.inferenceProfileId}:${version.inferenceProfileVersionId}`;
                        return (
                          <div
                            key={version.inferenceProfileVersionId}
                            className={`rounded-md border ${themeClasses.border.default} p-3`}
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <div className="font-medium">
                                  Version {version.version} · {formatEnumLabel(version.operation)}
                                </div>
                                <div className="font-mono text-xs">
                                  {version.inferenceProfileVersionId}
                                </div>
                                <div className="text-xs">
                                  {formatEnumLabel(version.lifecycle)} · {formatEnumLabel(version.readiness)} · revision {version.createRevision}
                                </div>
                                <div className="mt-1 text-xs">
                                  Model {version.modelVersionId} · {version.routePolicy.orderedTargets.length} route(s) · {version.routePolicy.maximumAttempts} maximum attempt(s)
                                </div>
                                <div className="text-xs">
                                  Modes {version.usageModes.map((mode) => formatEnumLabel(mode)).join(", ")}
                                </div>
                                {version.budgetPolicyVersionId && (
                                  <div className="font-mono text-xs">
                                    Budget {version.budgetPolicyVersionId}
                                  </div>
                                )}
                                {version.embeddingTypeUsageClaimId && (
                                  <div className="font-mono text-xs">
                                    Embedding claim {version.embeddingTypeUsageClaimId}
                                  </div>
                                )}
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <Button
                                  variant="secondary"
                                  onClick={() => void toggleUsage(resource, version)}
                                >
                                  Usage
                                </Button>
                                {canManage &&
                                  version.lifecycle === "active" &&
                                  resource.activeVersionId !==
                                    version.inferenceProfileVersionId && (
                                    <Button
                                      variant="secondary"
                                      onClick={() =>
                                        openVersionAction(version, "activate")
                                      }
                                    >
                                      Activate
                                    </Button>
                                  )}
                                {canManage && version.lifecycle === "active" && (
                                  <Button
                                    variant="secondary"
                                    onClick={() =>
                                      openVersionAction(version, "deprecate")
                                    }
                                  >
                                    Deprecate
                                  </Button>
                                )}
                                {canManage &&
                                  version.lifecycle === "deprecated" && (
                                    <Button
                                      variant="secondary"
                                      onClick={() =>
                                        openVersionAction(version, "reactivate")
                                      }
                                    >
                                      Reactivate
                                    </Button>
                                  )}
                                {canManage &&
                                  version.lifecycle === "deprecated" && (
                                    <Button
                                      variant="secondary"
                                      onClick={() =>
                                        openVersionAction(version, "retire")
                                      }
                                    >
                                      Retire
                                    </Button>
                                  )}
                              </div>
                            </div>

                            <div className="mt-3 grid gap-2 text-xs md:grid-cols-2">
                              <div>
                                <span className="font-medium">Preprocessing:</span>{" "}
                                {version.preprocessing.contractId || "none"} v{version.preprocessing.contractVersion}
                                {version.preprocessing.orderedSteps.length > 0 &&
                                  ` · ${version.preprocessing.orderedSteps.join(" → ")}`}
                              </div>
                              <div>
                                <span className="font-medium">Output:</span>{" "}
                                {version.output.embeddingTypeId || version.output.outputSchemaId || "unspecified"}
                              </div>
                              <div>
                                <span className="font-medium">Privacy:</span>{" "}
                                {version.privacy.allowedPrivacyClasses.map((privacyClass) => formatEnumLabel(privacyClass)).join(", ") || "unrestricted"}
                              </div>
                              <div>
                                <span className="font-medium">Dependencies:</span>{" "}
                                {version.resolvedDependencies.length}
                              </div>
                            </div>

                            {version.routePolicy.orderedTargets.length > 0 && (
                              <ul className="mt-2 list-disc pl-5 text-xs">
                                {version.routePolicy.orderedTargets.map((target, index) => (
                                  <li key={`${target.endpointVersionId}-${target.capabilityVersionId}-${index}`}>
                                    Route {target.priority}: endpoint {target.endpointVersionId} · model {target.modelVersionId} · capability {target.capabilityVersionId} · credential {target.credentialId || "none"}{target.failoverEligible ? " · failover eligible" : ""}
                                  </li>
                                ))}
                              </ul>
                            )}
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
                            {version.parameterDefinitions.length > 0 && (
                              <div className="mt-2 text-xs">
                                Parameters: {version.parameterDefinitions.map((definition) => `${definition.name} (${formatEnumLabel(definition.valueType)}${definition.sensitive ? ", sensitive" : ""})`).join(", ")}
                              </div>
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
                            {usageKey === versionUsageKey && (
                              <UsageList usage={usage[versionUsageKey] ?? []} />
                            )}
                          </div>
                        );
                      })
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

function UsageList({ usage }: { usage: InferenceProfileUsageInfo[] }) {
  return usage.length === 0 ? (
    <Text intent="muted" size="sm" className="mt-3">
      No profile usage references.
    </Text>
  ) : (
    <ul className="mt-3 space-y-1 text-sm">
      {usage.map((item, index) => (
        <li
          key={`${item.resourceType}-${item.resourceId}-${item.versionId}-${index}`}
        >
          {formatEnumLabel(item.usageKind)} · {item.resourceType}:{item.resourceId}:{item.versionId} · revision {item.ownerRevision}
        </li>
      ))}
    </ul>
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

function JsonEditor({
  label,
  value,
  onChange,
  compact = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  compact?: boolean;
}) {
  return (
    <label className="block space-y-1 text-sm">
      <span>{label}</span>
      <textarea
        aria-label={label}
        className={`${compact ? "h-32" : "h-64"} w-full rounded-lg border ${themeClasses.border.input} ${themeClasses.surface.input} p-3 font-mono text-xs ${themeClasses.focus.ring}`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function parseRoutes(value: string): InferenceRouteTargetInput[] {
  const parsed = parseJson(value, "Ordered route targets");
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error("Ordered route targets must be a non-empty JSON array.");
  }
  const priorities = new Set<number>();
  let previousPriority = 0;
  for (const target of parsed) {
    if (!target || typeof target !== "object" || Array.isArray(target)) {
      throw new Error("Every route target must be an object.");
    }
    const item = target as Record<string, unknown>;
    for (const field of [
      "endpointVersionId",
      "modelVersionId",
      "capabilityVersionId",
    ]) {
      if (typeof item[field] !== "string" || !item[field].trim()) {
        throw new Error(`Every route target requires ${field}.`);
      }
    }
    if (
      typeof item.priority !== "number" ||
      !Number.isInteger(item.priority) ||
      item.priority <= 0
    ) {
      throw new Error("Every route target priority must be a positive integer.");
    }
    if (priorities.has(item.priority) || item.priority <= previousPriority) {
      throw new Error(
        "Route target priorities must be unique and strictly increasing.",
      );
    }
    priorities.add(item.priority);
    previousPriority = item.priority;
  }
  return parsed as InferenceRouteTargetInput[];
}

function parseParameters(
  value: string,
): Record<string, string | number | boolean | string[]> {
  const parsed = parseJson(value, "Default profile parameters");
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Default profile parameters must be a JSON object.");
  }
  for (const [name, item] of Object.entries(parsed)) {
    if (
      typeof item !== "string" &&
      typeof item !== "number" &&
      typeof item !== "boolean" &&
      !(
        Array.isArray(item) &&
        item.every((entry) => typeof entry === "string")
      )
    ) {
      throw new Error(
        `Default profile parameter ${name} must be a scalar or string list.`,
      );
    }
  }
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
