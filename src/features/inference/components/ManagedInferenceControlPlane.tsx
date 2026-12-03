import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Input,
  Text,
  formatEnumLabel,
  themeClasses,
} from "../../../components/typography";
import {
  createPhase3Credential as defaultCreateCredential,
  deletePhase3Credential as defaultDeleteCredential,
  getPhase3ControlPlane as defaultGetControlPlane,
  rotatePhase3Credential as defaultRotateCredential,
  setPhase3CredentialStatus as defaultSetCredentialStatus,
} from "../../../services/adminService";
import { AnalyzerLifecycleController } from "./AnalyzerLifecycleController";
import { EmbeddingDefinitionLifecycleController } from "./EmbeddingDefinitionLifecycleController";
import { EmbeddingTypeLifecycleController } from "./EmbeddingTypeLifecycleController";
import { InferenceAuthorizationLifecycleController } from "./InferenceAuthorizationLifecycleController";
import { InferenceBudgetLifecycleController } from "./InferenceBudgetLifecycleController";
import { InferenceProfileLifecycleController } from "./InferenceProfileLifecycleController";
import type {
  CreatePhase3CredentialInput,
  DeletePhase3CredentialInput,
  DeletePhase3CredentialResponse,
  Phase3ControlPlaneInput,
  Phase3ControlPlaneResponse,
  Phase3CredentialSummary,
  RotatePhase3CredentialInput,
  SetPhase3CredentialStatusInput,
} from "../../../types/inference";

const emptyResponse: Phase3ControlPlaneResponse = {
  profiles: [],
  credentials: [],
  budgets: [],
  analyzers: [],
  grants: [],
  policies: [],
  unresolvedEmbeddingClaims: 0,
};

type Props = {
  canManageCredentials: boolean;
  canManageEmbeddingTypes?: boolean;
  canManageAnalyzers?: boolean;
  canManageEmbeddingDefinitions?: boolean;
  canManageProfiles?: boolean;
  canManageBudgets?: boolean;
  canManageAuthorization?: boolean;
  getControlPlaneService?: (
    input?: Phase3ControlPlaneInput,
  ) => Promise<Phase3ControlPlaneResponse>;
  createCredentialService?: (
    input: CreatePhase3CredentialInput,
  ) => Promise<Phase3CredentialSummary>;
  rotateCredentialService?: (
    input: RotatePhase3CredentialInput,
  ) => Promise<Phase3CredentialSummary>;
  setCredentialStatusService?: (
    input: SetPhase3CredentialStatusInput,
  ) => Promise<Phase3CredentialSummary>;
  deleteCredentialService?: (
    input: DeletePhase3CredentialInput,
  ) => Promise<DeletePhase3CredentialResponse>;
};

export function ManagedInferenceControlPlane({
  canManageCredentials,
  canManageEmbeddingTypes,
  canManageAnalyzers,
  canManageEmbeddingDefinitions,
  canManageProfiles,
  canManageBudgets,
  canManageAuthorization,
  getControlPlaneService = defaultGetControlPlane,
  createCredentialService = defaultCreateCredential,
  rotateCredentialService = defaultRotateCredential,
  setCredentialStatusService = defaultSetCredentialStatus,
  deleteCredentialService = defaultDeleteCredential,
}: Props) {
  const [scope, setScope] = useState({ spaceId: "", domainId: "" });
  const [includeInactive, setIncludeInactive] = useState(false);
  const [data, setData] = useState<Phase3ControlPlaneResponse>(emptyResponse);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [rotating, setRotating] = useState<Phase3CredentialSummary | null>(null);
  const [pendingCredentialAction, setPendingCredentialAction] = useState<{
    credential: Phase3CredentialSummary;
    action: "enable" | "disable" | "revoke" | "delete";
  } | null>(null);
  const [credentialActionReason, setCredentialActionReason] = useState("");
  const [credentialActionConfirmed, setCredentialActionConfirmed] = useState(false);
  const [secretValue, setSecretValue] = useState("");
  const [credential, setCredential] = useState({
    inferenceCredentialId: "",
    key: "",
    displayName: "",
    endpointId: "",
    authType: "bearer" as CreatePhase3CredentialInput["authType"],
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(
        await getControlPlaneService({
          ...scope,
          includeInactive,
        }),
      );
    } catch (caught) {
      setError(errorText(caught, "Failed to load the managed control plane"));
    } finally {
      setLoading(false);
    }
  }, [getControlPlaneService, includeInactive, scope]);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = useMemo(
    () => [
      ["Profiles", data.profiles.length],
      ["Credentials", data.credentials.length],
      ["Budgets", data.budgets.length],
      ["Analyzers", data.analyzers.length],
      ["Grants", data.grants.length],
      ["Policies", data.policies.length],
    ] as const,
    [data],
  );

  async function submitCredential() {
    const secretRequired = credential.authType !== "none";
    if (
      !scope.spaceId.trim() ||
      !credential.key.trim() ||
      !credential.endpointId.trim() ||
      (secretRequired && !secretValue)
    ) {
      setError(
        secretRequired
          ? "Space, key, endpoint, and secret are required."
          : "Space, key, and endpoint are required.",
      );
      return;
    }
    setLoading(true);
    setError("");
    setMessage("");
    const secretBytes = encodeSecret(secretValue);
    setSecretValue("");
    try {
      await createCredentialService({
        ...scope,
        ...credential,
        inferenceCredentialId:
          credential.inferenceCredentialId.trim() || newIdentity(),
        secretValue: secretBytes,
        idempotencyKey: newIdentity(),
      });
      setMessage(
        secretRequired
          ? "Credential created. Secret material was cleared from the form."
          : "Credential-free inference credential created.",
      );
      setCreateOpen(false);
      setCredential({
        inferenceCredentialId: "",
        key: "",
        displayName: "",
        endpointId: "",
        authType: "bearer",
      });
      await load();
    } catch (caught) {
      setError(errorText(caught, "Failed to create credential"));
    } finally {
      secretBytes.fill(0);
      setSecretValue("");
      setLoading(false);
    }
  }

  async function submitRotation() {
    if (!rotating || !secretValue) return;
    setLoading(true);
    setError("");
    setMessage("");
    const secretBytes = encodeSecret(secretValue);
    setSecretValue("");
    try {
      await rotateCredentialService({
        spaceId: rotating.spaceId,
        domainId: rotating.domainId,
        inferenceCredentialId: rotating.inferenceCredentialId,
        secretValue: secretBytes,
        idempotencyKey: newIdentity(),
      });
      setMessage("Credential rotated. Secret material was cleared from the form.");
      setRotating(null);
      await load();
    } catch (caught) {
      setError(errorText(caught, "Failed to rotate credential"));
    } finally {
      secretBytes.fill(0);
      setSecretValue("");
      setLoading(false);
    }
  }

  function toggleCreateCredential() {
    setSecretValue("");
    setRotating(null);
    setPendingCredentialAction(null);
    setCredentialActionReason("");
    setCredentialActionConfirmed(false);
    setCredential({
      inferenceCredentialId: "",
      key: "",
      displayName: "",
      endpointId: "",
      authType: "bearer",
    });
    setCreateOpen((value) => !value);
  }

  function openCredentialAction(
    target: Phase3CredentialSummary,
    action: "enable" | "disable" | "revoke" | "delete",
  ) {
    setCreateOpen(false);
    setRotating(null);
    setSecretValue("");
    setPendingCredentialAction({ credential: target, action });
    setCredentialActionReason("");
    setCredentialActionConfirmed(false);
    setError("");
  }

  async function submitCredentialAction() {
    if (!pendingCredentialAction) return;
    const { credential: target, action } = pendingCredentialAction;
    const reason = credentialActionReason.trim();
    if (!credentialActionConfirmed) {
      setError("Explicit credential lifecycle confirmation is required.");
      return;
    }
    if (reason.length > 512) {
      setError("Credential lifecycle reasons must not exceed 512 characters.");
      return;
    }
    if (action === "revoke" && !reason) {
      setError("Credential revocation requires a reason.");
      return;
    }
    setLoading(true);
    setError("");
    setMessage("");
    try {
      if (action === "delete") {
        await deleteCredentialService({
          spaceId: target.spaceId,
          domainId: target.domainId,
          inferenceCredentialId: target.inferenceCredentialId,
          idempotencyKey: newIdentity(),
        });
        setMessage(
          `Credential ${target.key} deleted and its secret versions erased.`,
        );
      } else {
        const status =
          action === "enable"
            ? "active"
            : action === "disable"
              ? "disabled"
              : "revoked";
        await setCredentialStatusService({
          spaceId: target.spaceId,
          domainId: target.domainId,
          inferenceCredentialId: target.inferenceCredentialId,
          status,
          reason,
          idempotencyKey: newIdentity(),
        });
        const pastTense =
          action === "enable"
            ? "enabled"
            : action === "disable"
              ? "disabled"
              : "revoked";
        setMessage(`Credential ${target.key} ${pastTense}.`);
      }
      setPendingCredentialAction(null);
      setCredentialActionReason("");
      setCredentialActionConfirmed(false);
      await load();
    } catch (caught) {
      setError(errorText(caught, `Failed to ${action} credential`));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-label="Managed inference control plane"
      className={`space-y-4 rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} p-4`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold">Authoritative managed control plane</h2>
          <Text intent="muted">
            Replacement profile, budget, credential, authorization, analyzer, and claim state.
          </Text>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => void load()} disabled={loading}>
            {loading ? "Refreshing…" : "Refresh"}
          </Button>
          {canManageCredentials && (
            <Button variant="secondary" onClick={toggleCreateCredential}>
              {createOpen ? "Cancel managed credential" : "Create managed credential"}
            </Button>
          )}
        </div>
      </div>

      {error && <Alert>{error}</Alert>}
      {message && <Alert>{message}</Alert>}
      {data.unresolvedEmbeddingClaims > 0 && (
        <Alert>
          {data.unresolvedEmbeddingClaims} unresolved embedding usage claim(s) block retirement until reconciliation succeeds.
        </Alert>
      )}

      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {counts.map(([label, count]) => (
          <div key={label} className={`rounded-lg border ${themeClasses.border.default} p-3`}>
            <div className="text-xs uppercase tracking-wide">{label}</div>
            <div className="mt-1 text-xl font-semibold">{count}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <LabeledInput label="Space scope" value={scope.spaceId} onChange={(spaceId) => setScope((value) => ({ ...value, spaceId }))} />
        <LabeledInput label="Domain scope" value={scope.domainId} onChange={(domainId) => setScope((value) => ({ ...value, domainId }))} />
        <label className="flex items-end gap-2 pb-2 text-sm">
          <input type="checkbox" checked={includeInactive} onChange={(event) => setIncludeInactive(event.target.checked)} />
          Include inactive or deleted resources
        </label>
      </div>

      {createOpen && canManageCredentials && (
        <div className={`grid gap-3 rounded-lg border ${themeClasses.border.default} p-4 md:grid-cols-3`}>
          <LabeledInput label="Credential key" value={credential.key} onChange={(key) => setCredential((value) => ({ ...value, key }))} />
          <LabeledInput label="Display name" value={credential.displayName} onChange={(displayName) => setCredential((value) => ({ ...value, displayName }))} />
          <LabeledInput label="Endpoint ID" value={credential.endpointId} onChange={(endpointId) => setCredential((value) => ({ ...value, endpointId }))} />
          <label className="space-y-1 text-sm">
            <span>Authentication type</span>
            <select className={`w-full rounded-md border px-3 py-2 ${themeClasses.border.input} ${themeClasses.form.input}`} value={credential.authType} onChange={(event) => {
              const authType = event.target.value as CreatePhase3CredentialInput["authType"];
              setCredential((value) => ({ ...value, authType }));
              if (authType === "none") setSecretValue("");
            }}>
              <option value="bearer">Bearer</option>
              <option value="api_key">API key</option>
              <option value="basic">Basic</option>
              <option value="none">None</option>
            </select>
          </label>
          {credential.authType === "none" ? (
            <Text intent="muted" size="sm">
              Credential-free authentication stores no secret material.
            </Text>
          ) : (
            <LabeledInput label="Secret (write-only)" type="password" value={secretValue} onChange={setSecretValue} autoComplete="new-password" />
          )}
          <div className="flex items-end">
            <Button onClick={() => void submitCredential()} disabled={loading}>Create and clear secret</Button>
          </div>
        </div>
      )}

      {rotating && (
        <div className={`flex flex-wrap items-end gap-3 rounded-lg border ${themeClasses.border.default} p-4`}>
          <div className="min-w-72 flex-1">
            <LabeledInput label={`New secret for ${rotating.key} (write-only)`} type="password" value={secretValue} onChange={setSecretValue} autoComplete="new-password" />
          </div>
          <Button onClick={() => void submitRotation()} disabled={loading || !secretValue}>Rotate and clear secret</Button>
          <Button variant="secondary" onClick={() => { setRotating(null); setSecretValue(""); }}>Cancel</Button>
        </div>
      )}

      {pendingCredentialAction && (
        <div className={`space-y-3 rounded-lg border ${themeClasses.border.default} p-4`}>
          <Text className="font-medium">
            {formatEnumLabel(pendingCredentialAction.action)} credential {pendingCredentialAction.credential.key}
          </Text>
          {pendingCredentialAction.action !== "delete" && (
            <LabeledInput
              label="Credential lifecycle reason"
              value={credentialActionReason}
              onChange={setCredentialActionReason}
              maxLength={512}
            />
          )}
          <label className="flex items-start gap-2 text-sm text-rose-700 dark:text-rose-300">
            <input
              type="checkbox"
              checked={credentialActionConfirmed}
              onChange={(event) => setCredentialActionConfirmed(event.target.checked)}
            />
            {pendingCredentialAction.action === "delete"
              ? "I reviewed credential grants, profile routes, and active attempts and understand deletion erases all retained secret versions."
              : "I reviewed the credential scope and understand this changes current provider authorization immediately."}
          </label>
          <div className="flex gap-2">
            <Button onClick={() => void submitCredentialAction()} disabled={loading}>
              Confirm {pendingCredentialAction.action}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setPendingCredentialAction(null);
                setCredentialActionReason("");
                setCredentialActionConfirmed(false);
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      <CredentialTable
        credentials={data.credentials}
        canManage={canManageCredentials}
        onRotate={(target) => {
          setCreateOpen(false);
          setRotating(target);
          setPendingCredentialAction(null);
          setCredentialActionReason("");
          setCredentialActionConfirmed(false);
          setSecretValue("");
        }}
        onAction={openCredentialAction}
      />

      {canManageAuthorization !== undefined && (
        <InferenceAuthorizationLifecycleController
          scope={scope}
          canManage={canManageAuthorization}
        />
      )}
      {canManageBudgets !== undefined && (
        <InferenceBudgetLifecycleController
          scope={scope}
          canManage={canManageBudgets}
        />
      )}
      {canManageProfiles !== undefined && (
        <InferenceProfileLifecycleController
          scope={scope}
          canManage={canManageProfiles}
        />
      )}
      {canManageEmbeddingTypes !== undefined && (
        <EmbeddingTypeLifecycleController canManage={canManageEmbeddingTypes} />
      )}
      {canManageEmbeddingDefinitions !== undefined && (
        <EmbeddingDefinitionLifecycleController
          scope={scope}
          canManage={canManageEmbeddingDefinitions}
        />
      )}
      {canManageAnalyzers !== undefined && (
        <AnalyzerLifecycleController scope={scope} canManage={canManageAnalyzers} />
      )}
    </section>
  );
}

function CredentialTable({
  credentials,
  canManage,
  onRotate,
  onAction,
}: {
  credentials: Phase3CredentialSummary[];
  canManage: boolean;
  onRotate: (credential: Phase3CredentialSummary) => void;
  onAction: (
    credential: Phase3CredentialSummary,
    action: "enable" | "disable" | "revoke" | "delete",
  ) => void;
}) {
  if (credentials.length === 0) {
    return <Text intent="muted">No managed credentials match this scope.</Text>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm" aria-label="Managed inference credentials">
        <thead>
          <tr className="text-left">
            <th className="p-2">Credential</th>
            <th className="p-2">Status</th>
            <th className="p-2">Authentication</th>
            <th className="p-2">Secret version</th>
            <th className="p-2">Scope</th>
            {canManage && <th className="p-2">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {credentials.map((credential) => (
            <tr
              key={credential.inferenceCredentialId}
              className={`border-t ${themeClasses.border.default}`}
            >
              <td className="p-2">
                <div>{credential.displayName || credential.key}</div>
                <div className="font-mono text-xs">
                  {credential.inferenceCredentialId}
                </div>
                <div className="font-mono text-xs">
                  endpoint {credential.endpointId}
                </div>
              </td>
              <td className="p-2">{formatEnumLabel(credential.status)}</td>
              <td className="p-2">{formatEnumLabel(credential.authType)}</td>
              <td className="p-2">
                {credential.currentSecretVersion === "0"
                  ? "—"
                  : credential.currentSecretVersion}
                {credential.secretSuffix ? ` · …${credential.secretSuffix}` : ""}
              </td>
              <td className="p-2 font-mono text-xs">
                {credential.spaceId || "system"}
                {credential.domainId ? ` / ${credential.domainId}` : ""}
              </td>
              {canManage && (
                <td className="p-2">
                  <div className="flex flex-wrap gap-2">
                    {credential.authType !== "none" && credential.status !== "revoked" && (
                      <Button variant="secondary" onClick={() => onRotate(credential)}>
                        Rotate
                      </Button>
                    )}
                    {credential.status === "active" && (
                      <Button variant="secondary" onClick={() => onAction(credential, "disable")}>
                        Disable
                      </Button>
                    )}
                    {credential.status === "disabled" && (
                      <Button variant="secondary" onClick={() => onAction(credential, "enable")}>
                        Enable
                      </Button>
                    )}
                    {credential.status !== "revoked" && (
                      <Button variant="secondary" onClick={() => onAction(credential, "revoke")}>
                        Revoke
                      </Button>
                    )}
                    {credential.status === "revoked" && (
                      <Button variant="secondary" onClick={() => onAction(credential, "delete")}>
                        Delete
                      </Button>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LabeledInput({ label, value, onChange, type = "text", autoComplete, maxLength }: { label: string; value: string; onChange: (value: string) => void; type?: string; autoComplete?: string; maxLength?: number }) {
  return (
    <label className="space-y-1 text-sm">
      <span>{label}</span>
      <Input type={type} value={value} autoComplete={autoComplete} maxLength={maxLength} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function encodeSecret(value: string): number[] {
  const encoded = encodeURIComponent(value);
  const bytes: number[] = [];
  for (let index = 0; index < encoded.length; index += 1) {
    if (encoded[index] === "%") {
      bytes.push(Number.parseInt(encoded.slice(index + 1, index + 3), 16));
      index += 2;
    } else {
      bytes.push(encoded.charCodeAt(index));
    }
  }
  return bytes;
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
