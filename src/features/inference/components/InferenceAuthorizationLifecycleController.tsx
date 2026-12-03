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
  createManagedInferenceAuthorizationPolicy as defaultCreatePolicy,
  createManagedInferenceCredentialGrant as defaultCreateGrant,
  expireManagedInferenceAuthorizationPolicy as defaultExpirePolicy,
  listManagedInferenceAuthorizationPolicies as defaultListPolicies,
  listManagedInferenceCredentialGrants as defaultListGrants,
  revokeManagedInferenceCredentialGrant as defaultRevokeGrant,
} from "../../../services/adminService";
import type {
  CreateManagedInferenceAuthorizationPolicyInput,
  CreateManagedInferenceCredentialGrantInput,
  ListManagedInferenceAuthorizationInput,
  ManagedInferenceAuthorizationActionInput,
  ManagedInferenceAuthorizationPolicyInfo,
  ManagedInferenceCredentialGrantInfo,
  ManagedInferencePolicyAction,
} from "../../../types/inferenceAuthorization";
import type {
  ManagedInferenceOperation,
  ManagedInferencePrivacyClass,
  ManagedInferenceWorkloadMode,
} from "../../../types/inferenceProfiles";

type Scope = Readonly<{ spaceId: string; domainId: string }>;

type Props = {
  scope: Scope;
  canManage: boolean;
  listGrantsService?: (
    input: ListManagedInferenceAuthorizationInput,
  ) => Promise<ManagedInferenceCredentialGrantInfo[]>;
  createGrantService?: (
    input: CreateManagedInferenceCredentialGrantInput,
  ) => Promise<ManagedInferenceCredentialGrantInfo>;
  revokeGrantService?: (
    input: ManagedInferenceAuthorizationActionInput,
  ) => Promise<ManagedInferenceCredentialGrantInfo>;
  listPoliciesService?: (
    input: ListManagedInferenceAuthorizationInput,
  ) => Promise<ManagedInferenceAuthorizationPolicyInfo[]>;
  createPolicyService?: (
    input: CreateManagedInferenceAuthorizationPolicyInput,
  ) => Promise<ManagedInferenceAuthorizationPolicyInfo>;
  expirePolicyService?: (
    input: ManagedInferenceAuthorizationActionInput,
  ) => Promise<ManagedInferenceAuthorizationPolicyInfo>;
};

type WorkloadForm = {
  workloadSpaceId: string;
  workloadDomainId: string;
  principalId: string;
  definitionVersionId: string;
  procedureId: string;
  automationId: string;
  invocationId: string;
  runId: string;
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
const emptyWorkload = (): WorkloadForm => ({
  workloadSpaceId: "",
  workloadDomainId: "",
  principalId: "",
  definitionVersionId: "",
  procedureId: "",
  automationId: "",
  invocationId: "",
  runId: "",
});

export function InferenceAuthorizationLifecycleController({
  scope,
  canManage,
  listGrantsService = defaultListGrants,
  createGrantService = defaultCreateGrant,
  revokeGrantService = defaultRevokeGrant,
  listPoliciesService = defaultListPolicies,
  createPolicyService = defaultCreatePolicy,
  expirePolicyService = defaultExpirePolicy,
}: Props) {
  const [grants, setGrants] = useState<ManagedInferenceCredentialGrantInfo[]>(
    [],
  );
  const [policies, setPolicies] = useState<
    ManagedInferenceAuthorizationPolicyInfo[]
  >([]);
  const [includeInactive, setIncludeInactive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [grantOpen, setGrantOpen] = useState(false);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [grantForm, setGrantForm] = useState({
    inferenceCredentialId: "",
    operations: ["chat"] as ManagedInferenceOperation[],
    usageModes: ["interactive"] as ManagedInferenceWorkloadMode[],
    inferenceProfileVersionIds: "",
    capabilityVersionIds: "",
    actorPrincipalIds: "",
    onBehalfOfPrincipalIds: "",
    priority: "0",
    expireTimeSeconds: "",
    workload: emptyWorkload(),
  });
  const [policyForm, setPolicyForm] = useState({
    action: "allow" as ManagedInferencePolicyAction,
    noInference: false,
    operations: ["chat"] as ManagedInferenceOperation[],
    usageModes: ["interactive"] as ManagedInferenceWorkloadMode[],
    inferenceProfileVersionIds: "",
    endpointVersionIds: "",
    modelVersionIds: "",
    capabilityVersionIds: "",
    allowedPrivacyClasses: [...privacyClasses],
    requireLocalEndpoint: false,
    disallowThirdParty: false,
    maximumInputTokens: "0",
    maximumOutputTokens: "0",
    maximumRequestsPerRun: "0",
    dataClasses: "",
    priority: "0",
    expireTimeSeconds: "",
    workload: emptyWorkload(),
  });
  const [restrictiveConfirmed, setRestrictiveConfirmed] = useState(false);
  const [pendingAction, setPendingAction] = useState<
    | { kind: "grant"; id: string; label: string }
    | { kind: "policy"; id: string; label: string }
    | null
  >(null);
  const [actionReason, setActionReason] = useState("");
  const [actionConfirmed, setActionConfirmed] = useState(false);

  const scopeValid = !scope.domainId.trim() || Boolean(scope.spaceId.trim());
  const load = useCallback(async () => {
    if (!scopeValid) {
      setGrants([]);
      setPolicies([]);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const input = { ...scope, includeInactive };
      const [nextGrants, nextPolicies] = await Promise.all([
        listGrantsService(input),
        listPoliciesService(input),
      ]);
      setGrants(nextGrants);
      setPolicies(nextPolicies);
    } catch (caught) {
      setError(
        errorText(caught, "Failed to load managed inference authorization"),
      );
    } finally {
      setLoading(false);
    }
  }, [
    includeInactive,
    listGrantsService,
    listPoliciesService,
    scope,
    scopeValid,
  ]);

  useEffect(() => {
    setPendingAction(null);
    void load();
  }, [load]);

  async function createGrant() {
    setLoading(true);
    setError("");
    setMessage("");
    try {
      validateSignedDecimal(grantForm.priority, "Credential grant priority");
      validateOptionalPositiveDecimal(
        grantForm.expireTimeSeconds,
        "Grant expiration",
      );
      const actorPrincipalIds = parseList(grantForm.actorPrincipalIds);
      if (!grantForm.inferenceCredentialId.trim()) {
        throw new Error("Inference credential ID is required.");
      }
      if (
        grantForm.operations.length === 0 ||
        grantForm.usageModes.length === 0
      ) {
        throw new Error(
          "Credential grants require operations and workload modes.",
        );
      }
      if (actorPrincipalIds.length === 0) {
        throw new Error(
          "Credential grants require at least one actor principal ID.",
        );
      }
      const created = await createGrantService({
        ...scope,
        ...grantForm.workload,
        inferenceCredentialGrantId: newUuid(),
        inferenceCredentialId: grantForm.inferenceCredentialId.trim(),
        operations: grantForm.operations,
        usageModes: grantForm.usageModes,
        inferenceProfileVersionIds: parseList(
          grantForm.inferenceProfileVersionIds,
        ),
        capabilityVersionIds: parseList(grantForm.capabilityVersionIds),
        actorPrincipalIds,
        onBehalfOfPrincipalIds: parseList(grantForm.onBehalfOfPrincipalIds),
        priority: grantForm.priority,
        expireTimeSeconds: grantForm.expireTimeSeconds.trim(),
        idempotencyKey: newIdentity(),
      });
      setMessage(
        `Credential grant ${created.inferenceCredentialGrantId} created.`,
      );
      setGrantOpen(false);
      setGrantForm((current) => ({
        ...current,
        inferenceCredentialId: "",
        inferenceProfileVersionIds: "",
        capabilityVersionIds: "",
        actorPrincipalIds: "",
        onBehalfOfPrincipalIds: "",
        priority: "0",
        expireTimeSeconds: "",
        workload: emptyWorkload(),
      }));
      await load();
    } catch (caught) {
      setError(
        errorText(caught, "Failed to create inference credential grant"),
      );
    } finally {
      setLoading(false);
    }
  }

  async function createPolicy() {
    setLoading(true);
    setError("");
    setMessage("");
    try {
      validateSignedDecimal(
        policyForm.priority,
        "Authorization policy priority",
      );
      validateUnsignedDecimal(
        policyForm.maximumInputTokens,
        "Maximum input tokens",
      );
      validateUnsignedDecimal(
        policyForm.maximumOutputTokens,
        "Maximum output tokens",
      );
      validateUnsignedDecimal(
        policyForm.maximumRequestsPerRun,
        "Maximum requests per run",
      );
      validateOptionalPositiveDecimal(
        policyForm.expireTimeSeconds,
        "Policy expiration",
      );
      if (
        policyForm.action !== "deny" &&
        (policyForm.operations.length === 0 ||
          policyForm.usageModes.length === 0)
      ) {
        throw new Error(
          "Allow and restrict policies require operations and workload modes.",
        );
      }
      const restrictive = isRestrictivePolicy(policyForm);
      if (restrictive && !restrictiveConfirmed) {
        throw new Error(
          "Confirm review of this restrictive authorization policy.",
        );
      }
      const created = await createPolicyService({
        ...scope,
        ...policyForm.workload,
        inferenceAuthorizationPolicyId: newUuid(),
        operations: policyForm.operations,
        usageModes: policyForm.usageModes,
        inferenceProfileVersionIds: parseList(
          policyForm.inferenceProfileVersionIds,
        ),
        endpointVersionIds: parseList(policyForm.endpointVersionIds),
        modelVersionIds: parseList(policyForm.modelVersionIds),
        capabilityVersionIds: parseList(policyForm.capabilityVersionIds),
        action: policyForm.action,
        noInference: policyForm.noInference,
        allowedPrivacyClasses: policyForm.allowedPrivacyClasses,
        requireLocalEndpoint: policyForm.requireLocalEndpoint,
        disallowThirdParty: policyForm.disallowThirdParty,
        maximumInputTokens: policyForm.maximumInputTokens,
        maximumOutputTokens: policyForm.maximumOutputTokens,
        maximumRequestsPerRun: policyForm.maximumRequestsPerRun,
        dataClasses: parseList(policyForm.dataClasses),
        priority: policyForm.priority,
        expireTimeSeconds: policyForm.expireTimeSeconds.trim(),
        idempotencyKey: newIdentity(),
      });
      setMessage(
        `Authorization policy ${created.inferenceAuthorizationPolicyId} created.`,
      );
      setPolicyOpen(false);
      setRestrictiveConfirmed(false);
      await load();
    } catch (caught) {
      setError(
        errorText(caught, "Failed to create inference authorization policy"),
      );
    } finally {
      setLoading(false);
    }
  }

  function openAction(
    action:
      | { kind: "grant"; id: string; label: string }
      | { kind: "policy"; id: string; label: string },
  ) {
    setPendingAction(action);
    setActionReason("");
    setActionConfirmed(false);
    setError("");
  }

  async function submitAction() {
    if (!pendingAction) return;
    if (
      !actionReason.trim() ||
      actionReason.trim().length > 512 ||
      !actionConfirmed
    ) {
      setError(
        "A reason of at most 512 characters and explicit confirmation are required.",
      );
      return;
    }
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const input = {
        ...scope,
        resourceId: pendingAction.id,
        reason: actionReason.trim(),
        idempotencyKey: newIdentity(),
      };
      if (pendingAction.kind === "grant") {
        await revokeGrantService(input);
        setMessage(`Credential grant ${pendingAction.label} revoked.`);
      } else {
        await expirePolicyService(input);
        setMessage(`Authorization policy ${pendingAction.label} expired.`);
      }
      setPendingAction(null);
      setActionReason("");
      setActionConfirmed(false);
      await load();
    } catch (caught) {
      setError(
        errorText(
          caught,
          pendingAction.kind === "grant"
            ? "Failed to revoke inference credential grant"
            : "Failed to expire inference authorization policy",
        ),
      );
    } finally {
      setLoading(false);
    }
  }

  const restrictivePolicy = isRestrictivePolicy(policyForm);

  return (
    <section
      aria-label="Managed inference authorization lifecycle"
      className={`space-y-4 rounded-xl border ${themeClasses.border.default} p-4`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Text as="h3" className="font-medium">
            Managed inference authorization
          </Text>
          <Text intent="muted" size="sm">
            Exact credential grants and workload policies with current
            revocation and expiration.
          </Text>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => void load()}
            disabled={loading || !scopeValid}
          >
            {loading ? "Refreshing…" : "Refresh authorization"}
          </Button>
          {canManage && scopeValid && (
            <>
              <Button
                variant="secondary"
                onClick={() => setGrantOpen((value) => !value)}
              >
                {grantOpen ? "Cancel grant" : "Create credential grant"}
              </Button>
              <Button
                variant="secondary"
                onClick={() => setPolicyOpen((value) => !value)}
              >
                {policyOpen ? "Cancel policy" : "Create authorization policy"}
              </Button>
            </>
          )}
        </div>
      </div>

      {!scopeValid && <Alert>A domain scope requires a space scope.</Alert>}
      {error && <Alert>{error}</Alert>}
      {message && <Alert>{message}</Alert>}
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={includeInactive}
          onChange={(event) => setIncludeInactive(event.target.checked)}
        />
        Include expired and revoked authorization resources
      </label>

      {grantOpen && canManage && (
        <div
          className={`space-y-4 rounded-lg border ${themeClasses.border.default} p-4`}
        >
          <Text className="font-medium">Create exact credential grant</Text>
          <div className="grid gap-3 md:grid-cols-3">
            <LabeledInput
              label="Grant credential ID"
              value={grantForm.inferenceCredentialId}
              onChange={(inferenceCredentialId) =>
                setGrantForm((value) => ({ ...value, inferenceCredentialId }))
              }
            />
            <LabeledInput
              label="Grant profile version IDs"
              value={grantForm.inferenceProfileVersionIds}
              onChange={(inferenceProfileVersionIds) =>
                setGrantForm((value) => ({
                  ...value,
                  inferenceProfileVersionIds,
                }))
              }
            />
            <LabeledInput
              label="Grant capability version IDs"
              value={grantForm.capabilityVersionIds}
              onChange={(capabilityVersionIds) =>
                setGrantForm((value) => ({ ...value, capabilityVersionIds }))
              }
            />
            <LabeledInput
              label="Grant actor principal IDs"
              value={grantForm.actorPrincipalIds}
              onChange={(actorPrincipalIds) =>
                setGrantForm((value) => ({ ...value, actorPrincipalIds }))
              }
            />
            <LabeledInput
              label="Grant on-behalf-of principal IDs"
              value={grantForm.onBehalfOfPrincipalIds}
              onChange={(onBehalfOfPrincipalIds) =>
                setGrantForm((value) => ({ ...value, onBehalfOfPrincipalIds }))
              }
            />
            <LabeledInput
              label="Grant priority"
              value={grantForm.priority}
              onChange={(priority) =>
                setGrantForm((value) => ({ ...value, priority }))
              }
            />
            <LabeledInput
              label="Grant expiration Unix seconds"
              value={grantForm.expireTimeSeconds}
              onChange={(expireTimeSeconds) =>
                setGrantForm((value) => ({ ...value, expireTimeSeconds }))
              }
            />
          </div>
          <CheckboxGroup
            legend="Grant operations"
            values={operations}
            selected={grantForm.operations}
            onToggle={(operation) =>
              setGrantForm((value) => ({
                ...value,
                operations: toggle(value.operations, operation),
              }))
            }
          />
          <CheckboxGroup
            legend="Grant workload modes"
            values={workloadModes}
            selected={grantForm.usageModes}
            onToggle={(mode) =>
              setGrantForm((value) => ({
                ...value,
                usageModes: toggle(value.usageModes, mode),
              }))
            }
          />
          <WorkloadScopeFields
            prefix="Grant"
            value={grantForm.workload}
            onChange={(workload) =>
              setGrantForm((current) => ({ ...current, workload }))
            }
          />
          <Text intent="muted" size="sm">
            Comma-separated identity lists are sent as exact immutable version
            or principal IDs.
          </Text>
          <Button onClick={() => void createGrant()} disabled={loading}>
            Create credential grant
          </Button>
        </div>
      )}

      {policyOpen && canManage && (
        <div
          className={`space-y-4 rounded-lg border ${themeClasses.border.default} p-4`}
        >
          <Text className="font-medium">Create exact authorization policy</Text>
          <div className="grid gap-3 md:grid-cols-3">
            <SelectField
              label="Policy action"
              value={policyForm.action}
              options={["allow", "restrict", "deny"]}
              onChange={(action) => {
                setPolicyForm((value) => ({
                  ...value,
                  action: action as ManagedInferencePolicyAction,
                }));
                setRestrictiveConfirmed(false);
              }}
            />
            <LabeledInput
              label="Policy profile version IDs"
              value={policyForm.inferenceProfileVersionIds}
              onChange={(inferenceProfileVersionIds) =>
                setPolicyForm((value) => ({
                  ...value,
                  inferenceProfileVersionIds,
                }))
              }
            />
            <LabeledInput
              label="Policy endpoint version IDs"
              value={policyForm.endpointVersionIds}
              onChange={(endpointVersionIds) =>
                setPolicyForm((value) => ({ ...value, endpointVersionIds }))
              }
            />
            <LabeledInput
              label="Policy model version IDs"
              value={policyForm.modelVersionIds}
              onChange={(modelVersionIds) =>
                setPolicyForm((value) => ({ ...value, modelVersionIds }))
              }
            />
            <LabeledInput
              label="Policy capability version IDs"
              value={policyForm.capabilityVersionIds}
              onChange={(capabilityVersionIds) =>
                setPolicyForm((value) => ({ ...value, capabilityVersionIds }))
              }
            />
            <LabeledInput
              label="Policy data classes"
              value={policyForm.dataClasses}
              onChange={(dataClasses) => {
                setPolicyForm((value) => ({ ...value, dataClasses }));
                setRestrictiveConfirmed(false);
              }}
            />
            <LabeledInput
              label="Maximum input tokens"
              value={policyForm.maximumInputTokens}
              onChange={(maximumInputTokens) => {
                setPolicyForm((value) => ({ ...value, maximumInputTokens }));
                setRestrictiveConfirmed(false);
              }}
            />
            <LabeledInput
              label="Maximum output tokens"
              value={policyForm.maximumOutputTokens}
              onChange={(maximumOutputTokens) => {
                setPolicyForm((value) => ({ ...value, maximumOutputTokens }));
                setRestrictiveConfirmed(false);
              }}
            />
            <LabeledInput
              label="Maximum requests per run"
              value={policyForm.maximumRequestsPerRun}
              onChange={(maximumRequestsPerRun) => {
                setPolicyForm((value) => ({ ...value, maximumRequestsPerRun }));
                setRestrictiveConfirmed(false);
              }}
            />
            <LabeledInput
              label="Policy priority"
              value={policyForm.priority}
              onChange={(priority) =>
                setPolicyForm((value) => ({ ...value, priority }))
              }
            />
            <LabeledInput
              label="Policy expiration Unix seconds"
              value={policyForm.expireTimeSeconds}
              onChange={(expireTimeSeconds) =>
                setPolicyForm((value) => ({ ...value, expireTimeSeconds }))
              }
            />
          </div>
          <CheckboxGroup
            legend="Policy operations"
            values={operations}
            selected={policyForm.operations}
            onToggle={(operation) =>
              setPolicyForm((value) => ({
                ...value,
                operations: toggle(value.operations, operation),
              }))
            }
          />
          <CheckboxGroup
            legend="Policy workload modes"
            values={workloadModes}
            selected={policyForm.usageModes}
            onToggle={(mode) =>
              setPolicyForm((value) => ({
                ...value,
                usageModes: toggle(value.usageModes, mode),
              }))
            }
          />
          <CheckboxGroup
            legend="Allowed privacy classes"
            values={privacyClasses}
            selected={policyForm.allowedPrivacyClasses}
            onToggle={(privacyClass) => {
              setPolicyForm((value) => ({
                ...value,
                allowedPrivacyClasses: toggle(
                  value.allowedPrivacyClasses,
                  privacyClass,
                ),
              }));
              setRestrictiveConfirmed(false);
            }}
          />
          <div className="flex flex-wrap gap-4 text-sm">
            <Checkbox
              label="No inference"
              checked={policyForm.noInference}
              onChange={(noInference) => {
                setPolicyForm((value) => ({ ...value, noInference }));
                setRestrictiveConfirmed(false);
              }}
            />
            <Checkbox
              label="Require local endpoint"
              checked={policyForm.requireLocalEndpoint}
              onChange={(requireLocalEndpoint) => {
                setPolicyForm((value) => ({ ...value, requireLocalEndpoint }));
                setRestrictiveConfirmed(false);
              }}
            />
            <Checkbox
              label="Disallow third party"
              checked={policyForm.disallowThirdParty}
              onChange={(disallowThirdParty) => {
                setPolicyForm((value) => ({ ...value, disallowThirdParty }));
                setRestrictiveConfirmed(false);
              }}
            />
          </div>
          <WorkloadScopeFields
            prefix="Policy"
            value={policyForm.workload}
            onChange={(workload) =>
              setPolicyForm((current) => ({ ...current, workload }))
            }
          />
          {restrictivePolicy && (
            <label className="flex items-start gap-2 text-sm text-rose-700 dark:text-rose-300">
              <input
                type="checkbox"
                checked={restrictiveConfirmed}
                onChange={(event) =>
                  setRestrictiveConfirmed(event.target.checked)
                }
              />
              I reviewed this restrictive or deny policy and understand it can
              immediately block provider access.
            </label>
          )}
          <Button onClick={() => void createPolicy()} disabled={loading}>
            Create authorization policy
          </Button>
        </div>
      )}

      {pendingAction && canManage && (
        <div
          className={`space-y-3 rounded-lg border ${themeClasses.border.default} p-4`}
        >
          <Text className="font-medium">
            {pendingAction.kind === "grant" ? "Revoke grant" : "Expire policy"}{" "}
            {pendingAction.label}
          </Text>
          <LabeledInput
            label={
              pendingAction.kind === "grant"
                ? "Revocation reason"
                : "Expiration reason"
            }
            value={actionReason}
            onChange={setActionReason}
          />
          <label className="flex items-start gap-2 text-sm text-rose-700 dark:text-rose-300">
            <input
              type="checkbox"
              checked={actionConfirmed}
              onChange={(event) => setActionConfirmed(event.target.checked)}
            />
            I reviewed the exact workload scope and understand this action
            changes current authorization immediately.
          </label>
          <div className="flex gap-2">
            <Button onClick={() => void submitAction()} disabled={loading}>
              Confirm{" "}
              {pendingAction.kind === "grant" ? "revocation" : "expiration"}
            </Button>
            <Button variant="secondary" onClick={() => setPendingAction(null)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      <AuthorizationResources
        grants={grants}
        policies={policies}
        canManage={canManage}
        onGrantRevoke={(grant) =>
          openAction({
            kind: "grant",
            id: grant.inferenceCredentialGrantId,
            label: grant.inferenceCredentialGrantId,
          })
        }
        onPolicyExpire={(policy) =>
          openAction({
            kind: "policy",
            id: policy.inferenceAuthorizationPolicyId,
            label: policy.inferenceAuthorizationPolicyId,
          })
        }
      />
    </section>
  );
}

function AuthorizationResources({
  grants,
  policies,
  canManage,
  onGrantRevoke,
  onPolicyExpire,
}: {
  grants: ManagedInferenceCredentialGrantInfo[];
  policies: ManagedInferenceAuthorizationPolicyInfo[];
  canManage: boolean;
  onGrantRevoke: (grant: ManagedInferenceCredentialGrantInfo) => void;
  onPolicyExpire: (policy: ManagedInferenceAuthorizationPolicyInfo) => void;
}) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <div className="space-y-3">
        <Text className="font-medium">Credential grants</Text>
        {grants.length === 0 ? (
          <Text intent="muted" size="sm">
            No managed credential grants match this scope.
          </Text>
        ) : (
          grants.map((grant) => (
            <div
              key={grant.inferenceCredentialGrantId}
              className={`rounded-lg border ${themeClasses.border.default} p-3 text-sm`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="font-mono text-xs">
                    {grant.inferenceCredentialGrantId}
                  </div>
                  <div>
                    {formatEnumLabel(grant.state)} · revision {grant.revision} ·
                    priority {grant.priority}
                  </div>
                  <div className="font-mono text-xs">
                    credential {grant.inferenceCredentialId}
                  </div>
                </div>
                {canManage && grant.state === "active" && (
                  <Button
                    variant="secondary"
                    onClick={() => onGrantRevoke(grant)}
                  >
                    Revoke
                  </Button>
                )}
              </div>
              <ScopeSummary scope={grant.workloadScope} />
              <div>
                Operations {labels(grant.operations)} · modes{" "}
                {labels(grant.usageModes)}
              </div>
              <ExactReferences
                rows={[
                  ["Profiles", grant.inferenceProfileVersionIds],
                  ["Capabilities", grant.capabilityVersionIds],
                  ["Actors", grant.actorPrincipalIds],
                  ["On behalf of", grant.onBehalfOfPrincipalIds],
                ]}
              />
              {grant.expireTime && <div>Expires {grant.expireTime}</div>}
              {grant.revokeReason && <div>Reason {grant.revokeReason}</div>}
            </div>
          ))
        )}
      </div>
      <div className="space-y-3">
        <Text className="font-medium">Authorization policies</Text>
        {policies.length === 0 ? (
          <Text intent="muted" size="sm">
            No managed authorization policies match this scope.
          </Text>
        ) : (
          policies.map((policy) => (
            <div
              key={policy.inferenceAuthorizationPolicyId}
              className={`rounded-lg border ${themeClasses.border.default} p-3 text-sm`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="font-mono text-xs">
                    {policy.inferenceAuthorizationPolicyId}
                  </div>
                  <div>
                    {formatEnumLabel(policy.action)} ·{" "}
                    {formatEnumLabel(policy.state)} · revision {policy.revision}{" "}
                    · priority {policy.priority}
                  </div>
                </div>
                {canManage && policy.state === "active" && (
                  <Button
                    variant="secondary"
                    onClick={() => onPolicyExpire(policy)}
                  >
                    Expire
                  </Button>
                )}
              </div>
              <ScopeSummary scope={policy.workloadScope} />
              <div>
                Operations {labels(policy.operations)} · modes{" "}
                {labels(policy.usageModes)}
              </div>
              <div>
                Privacy {labels(policy.allowedPrivacyClasses)}
                {policy.requireLocalEndpoint ? " · local required" : ""}
                {policy.disallowThirdParty ? " · third party denied" : ""}
                {policy.noInference ? " · no inference" : ""}
              </div>
              <div>
                Token limits {policy.maximumInputTokens} input /{" "}
                {policy.maximumOutputTokens} output · requests/run{" "}
                {policy.maximumRequestsPerRun}
              </div>
              <ExactReferences
                rows={[
                  ["Profiles", policy.inferenceProfileVersionIds],
                  ["Endpoints", policy.endpointVersionIds],
                  ["Models", policy.modelVersionIds],
                  ["Capabilities", policy.capabilityVersionIds],
                  ["Data classes", policy.dataClasses],
                ]}
              />
              {policy.expireTime && <div>Expires {policy.expireTime}</div>}
              {policy.expireReason && <div>Reason {policy.expireReason}</div>}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function ScopeSummary({
  scope,
}: {
  scope: ManagedInferenceCredentialGrantInfo["workloadScope"];
}) {
  const selectors = [
    ["principal", scope.principalId],
    ["definition", scope.definitionVersionId],
    ["procedure", scope.procedureId],
    ["automation", scope.automationId],
    ["invocation", scope.invocationId],
    ["run", scope.runId],
  ].filter(([, value]) => value);
  return (
    <div className="mt-2 text-xs">
      Workload {scope.spaceId || "system"}
      {scope.domainId ? ` / ${scope.domainId}` : ""}
      {selectors.length > 0
        ? ` · ${selectors.map(([key, value]) => `${key}=${value}`).join(" · ")}`
        : ""}
    </div>
  );
}

function ExactReferences({ rows }: { rows: Array<[string, string[]]> }) {
  const visible = rows.filter(([, values]) => values.length > 0);
  if (visible.length === 0) return null;
  return (
    <ul className="mt-2 list-disc pl-5 text-xs">
      {visible.map(([label, values]) => (
        <li key={label}>
          {label}: {values.join(", ")}
        </li>
      ))}
    </ul>
  );
}

function WorkloadScopeFields({
  prefix,
  value,
  onChange,
}: {
  prefix: string;
  value: WorkloadForm;
  onChange: (value: WorkloadForm) => void;
}) {
  const fields: Array<[keyof WorkloadForm, string]> = [
    ["workloadSpaceId", `${prefix} workload space ID`],
    ["workloadDomainId", `${prefix} workload domain ID`],
    ["principalId", `${prefix} workload principal ID`],
    ["definitionVersionId", `${prefix} definition version ID`],
    ["procedureId", `${prefix} procedure ID`],
    ["automationId", `${prefix} automation ID`],
    ["invocationId", `${prefix} invocation ID`],
    ["runId", `${prefix} run ID`],
  ];
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">
        {prefix} exact workload scope
      </legend>
      <div className="grid gap-3 md:grid-cols-4">
        {fields.map(([field, label]) => (
          <LabeledInput
            key={field}
            label={label}
            value={value[field]}
            onChange={(next) => onChange({ ...value, [field]: next })}
          />
        ))}
      </div>
    </fieldset>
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

function Checkbox({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      {label}
    </label>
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

function isRestrictivePolicy(value: {
  action: ManagedInferencePolicyAction;
  noInference: boolean;
  allowedPrivacyClasses: ManagedInferencePrivacyClass[];
  requireLocalEndpoint: boolean;
  disallowThirdParty: boolean;
  maximumInputTokens: string;
  maximumOutputTokens: string;
  maximumRequestsPerRun: string;
  dataClasses: string;
}): boolean {
  return (
    value.action !== "allow" ||
    value.noInference ||
    value.allowedPrivacyClasses.length < privacyClasses.length ||
    value.requireLocalEndpoint ||
    value.disallowThirdParty ||
    hasPositiveDecimal(value.maximumInputTokens) ||
    hasPositiveDecimal(value.maximumOutputTokens) ||
    hasPositiveDecimal(value.maximumRequestsPerRun) ||
    parseList(value.dataClasses).length > 0
  );
}

function hasPositiveDecimal(value: string): boolean {
  return /^\d+$/.test(value.trim()) && !/^0+$/.test(value.trim());
}

function parseList(value: string): string[] {
  return Array.from(
    new Set(
      value
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean),
    ),
  ).sort();
}

function validateSignedDecimal(value: string, label: string) {
  if (!/^-?\d+$/.test(value.trim()))
    throw new Error(`${label} must be a signed decimal integer.`);
}

function validateUnsignedDecimal(value: string, label: string) {
  if (!/^\d+$/.test(value.trim()))
    throw new Error(`${label} must be a non-negative decimal integer.`);
}

function validateOptionalPositiveDecimal(value: string, label: string) {
  if (value.trim() && !/^[1-9]\d*$/.test(value.trim())) {
    throw new Error(`${label} must be positive Unix seconds.`);
  }
}

function toggle<T>(values: T[], value: T): T[] {
  return values.includes(value)
    ? values.filter((current) => current !== value)
    : [...values, value];
}

function labels(values: string[]): string {
  return values.length > 0
    ? values.map((value) => formatEnumLabel(value)).join(", ")
    : "all";
}

function newUuid(): string {
  const randomUUID = globalThis.crypto?.randomUUID;
  if (typeof randomUUID === "function")
    return randomUUID.call(globalThis.crypto);
  const bytes = new Uint8Array(16);
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1)
      bytes[index] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (value) => value.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10).join("")}`;
}

function newIdentity(): string {
  const randomUUID = globalThis.crypto?.randomUUID;
  if (typeof randomUUID === "function")
    return randomUUID.call(globalThis.crypto);
  return `console-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function errorText(value: unknown, fallback: string): string {
  return value instanceof Error && value.message ? value.message : fallback;
}
