import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Input,
  Text,
  formatEnumLabel,
  themeClasses,
} from "../../../components/typography";
import {
  applyDomainSchemaPlan as defaultApplySchemaPlan,
  planDomainSchema as defaultPlanSchema,
  validateDomainSchema as defaultValidateSchema,
} from "../../../services/adminService";
import type { DomainInfo } from "../../../types/domains";
import type {
  ApplyDomainSchemaPlanInput,
  ApplyDomainSchemaPlanResponse,
  DomainSchemaInfo,
  PlanDomainSchemaResponse,
  SchemaDiagnosticInfo,
  SchemaDraftInput,
  ValidateDomainSchemaResponse,
} from "../../../types/schemas";

type Props = {
  domains: DomainInfo[];
  schemas: Record<string, DomainSchemaInfo | null>;
  canPlan: boolean;
  canApply: boolean;
  validateSchemaService?: (
    input: SchemaDraftInput,
  ) => Promise<ValidateDomainSchemaResponse>;
  planSchemaService?: (
    input: SchemaDraftInput,
  ) => Promise<PlanDomainSchemaResponse>;
  applySchemaPlanService?: (
    input: ApplyDomainSchemaPlanInput,
  ) => Promise<ApplyDomainSchemaPlanResponse>;
  onApplied?: () => void;
};

export function SchemaPlanController({
  domains,
  schemas,
  canPlan,
  canApply,
  validateSchemaService = defaultValidateSchema,
  planSchemaService = defaultPlanSchema,
  applySchemaPlanService = defaultApplySchemaPlan,
  onApplied,
}: Props) {
  const [domainId, setDomainId] = useState("");
  const [gwl, setGwl] = useState("");
  const [baseRevision, setBaseRevision] = useState("");
  const [validation, setValidation] =
    useState<ValidateDomainSchemaResponse | null>(null);
  const [plan, setPlan] = useState<PlanDomainSchemaResponse | null>(null);
  const [destructiveConfirmed, setDestructiveConfirmed] = useState(false);
  const [loading, setLoading] = useState<"validate" | "plan" | "apply" | "">(
    "",
  );
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (domainId && domains.some((domain) => domain.domainId === domainId)) {
      return;
    }
    const next = domains[0]?.domainId ?? "";
    setDomainId(next);
    setGwl(next ? (schemas[next]?.gwl ?? "") : "");
    setBaseRevision("");
    setValidation(null);
    setPlan(null);
  }, [domainId, domains, schemas]);

  const destructiveActions = useMemo(
    () => plan?.actions.filter((action) => action.destructive) ?? [],
    [plan],
  );
  const allDiagnostics = useMemo(
    () =>
      plan
        ? [
            ...plan.dependencyDiagnostics,
            ...plan.ambiguityDiagnostics,
            ...plan.destructiveChangeDiagnostics,
          ]
        : (validation?.diagnostics ?? []),
    [plan, validation],
  );

  function changeDraft(next: {
    domainId?: string;
    gwl?: string;
    baseRevision?: string;
  }) {
    if (next.domainId !== undefined) {
      setDomainId(next.domainId);
      setGwl(schemas[next.domainId]?.gwl ?? "");
      setBaseRevision("");
    }
    if (next.gwl !== undefined) setGwl(next.gwl);
    if (next.baseRevision !== undefined) setBaseRevision(next.baseRevision);
    setValidation(null);
    setPlan(null);
    setDestructiveConfirmed(false);
    setMessage("");
  }

  function draft(): SchemaDraftInput {
    return {
      domainId,
      gwl,
      ...(baseRevision.trim() ? { baseRevision: baseRevision.trim() } : {}),
    };
  }

  async function validate() {
    setLoading("validate");
    setError("");
    setMessage("");
    try {
      const result = await validateSchemaService(draft());
      setValidation(result);
      setPlan(null);
      setMessage(
        result.valid
          ? "Schema validation succeeded."
          : "Schema validation returned issues.",
      );
    } catch (caught) {
      setError(errorText(caught, "Failed to validate schema"));
    } finally {
      setLoading("");
    }
  }

  async function createPlan() {
    setLoading("plan");
    setError("");
    setMessage("");
    try {
      const result = await planSchemaService(draft());
      setPlan(result);
      setValidation(null);
      setDestructiveConfirmed(false);
      setMessage(
        result.applicable
          ? "Schema plan is ready for review."
          : "Schema plan is blocked by diagnostics.",
      );
    } catch (caught) {
      setError(errorText(caught, "Failed to plan schema changes"));
    } finally {
      setLoading("");
    }
  }

  async function applyPlan() {
    if (!plan) return;
    setLoading("apply");
    setError("");
    setMessage("");
    try {
      const result = await applySchemaPlanService({
        planToken: plan.planToken,
        idempotencyKey: newIdentity(),
      });
      setMessage(
        `Schema plan applied at domain revision ${result.schemaRevision}.`,
      );
      setPlan(null);
      setValidation(null);
      setDestructiveConfirmed(false);
      onApplied?.();
    } catch (caught) {
      setError(errorText(caught, "Failed to apply schema plan"));
    } finally {
      setLoading("");
    }
  }

  if (!canPlan) {
    return (
      <Text intent="muted" size="sm" className="mt-4">
        Schema planning is hidden because the current principal lacks
        schema.read.
      </Text>
    );
  }

  return (
    <div
      className={`mt-6 space-y-4 rounded-lg border ${themeClasses.border.default} p-4`}
    >
      <div>
        <Text as="h4" className="font-medium">
          Validate, plan, and apply schema
        </Text>
        <Text intent="muted" size="sm">
          Planning is side-effect free. Applying uses the opaque server plan
          retained by the Console and fails if its domain revision is stale.
        </Text>
      </div>

      {error && <Alert>{error}</Alert>}
      {message && <Alert>{message}</Alert>}

      <div className="grid gap-3 md:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span>Domain</span>
          <select
            aria-label="Schema plan domain"
            className={`w-full rounded-md border px-3 py-2 ${themeClasses.border.input} ${themeClasses.form.input}`}
            value={domainId}
            onChange={(event) => changeDraft({ domainId: event.target.value })}
            disabled={loading !== ""}
          >
            {domains.map((domain) => (
              <option key={domain.domainId} value={domain.domainId}>
                {domain.name || domain.key || domain.domainId}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span>Optional base revision</span>
          <Input
            aria-label="Schema base revision"
            inputMode="numeric"
            value={baseRevision}
            onChange={(event) =>
              changeDraft({ baseRevision: event.target.value })
            }
            disabled={loading !== ""}
            placeholder="Latest domain revision"
          />
        </label>
      </div>

      <label className="block space-y-1 text-sm">
        <span>GWL schema</span>
        <textarea
          aria-label="GWL schema draft"
          className={`h-80 w-full rounded-lg border ${themeClasses.border.input} ${themeClasses.surface.input} p-3 font-mono text-xs ${themeClasses.focus.ring}`}
          value={gwl}
          onChange={(event) => changeDraft({ gwl: event.target.value })}
          disabled={loading !== ""}
        />
      </label>

      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          onClick={() => void validate()}
          disabled={loading !== "" || !domainId || !gwl.trim()}
        >
          {loading === "validate" ? "Validating…" : "Validate"}
        </Button>
        <Button
          variant="secondary"
          onClick={() => void createPlan()}
          disabled={loading !== "" || !domainId || !gwl.trim()}
        >
          {loading === "plan" ? "Planning…" : "Create plan"}
        </Button>
        {plan && canApply && (
          <Button
            onClick={() => void applyPlan()}
            disabled={
              loading !== "" ||
              !plan.applicable ||
              (destructiveActions.length > 0 && !destructiveConfirmed)
            }
          >
            {loading === "apply" ? "Applying…" : "Apply reviewed plan"}
          </Button>
        )}
      </div>

      {validation && (
        <div>
          <Text size="sm" className="font-medium">
            Validation {validation.valid ? "passed" : "failed"} at revision{" "}
            {validation.validatedRevision || "unknown"}
          </Text>
          {validation.issues.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {validation.issues.map((issue, index) => (
                <li key={`${issue.path}-${index}`}>
                  {formatEnumLabel(issue.severity)} · {issue.path || "schema"}:{" "}
                  {issue.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {plan && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-4 text-sm">
            <span>
              Plan <code>{plan.schemaPlanId}</code>
            </span>
            <span>Base revision {plan.baseRevision}</span>
            <span>{plan.applicable ? "Applicable" : "Blocked"}</span>
            {plan.expireTime && <span>Expires {plan.expireTime}</span>}
          </div>
          {plan.actions.length === 0 ? (
            <Text intent="muted" size="sm">
              No schema changes are required.
            </Text>
          ) : (
            <ul className="space-y-2 text-sm">
              {plan.actions.map((action, index) => (
                <li
                  key={`${action.kind}-${action.path}-${index}`}
                  className={`rounded-md border ${themeClasses.border.default} p-3`}
                >
                  <div className="font-medium">
                    {formatEnumLabel(action.kind)} ·{" "}
                    {action.path || action.resourceId}
                    {action.destructive && (
                      <span className="ml-2 text-rose-600 dark:text-rose-300">
                        Destructive
                      </span>
                    )}
                  </div>
                  {(action.previousName || action.nextName) && (
                    <div className="mt-1 text-xs">
                      {action.previousName || "—"} → {action.nextName || "—"}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          {destructiveActions.length > 0 && canApply && (
            <label className="flex items-start gap-2 text-sm text-rose-700 dark:text-rose-300">
              <input
                type="checkbox"
                checked={destructiveConfirmed}
                onChange={(event) =>
                  setDestructiveConfirmed(event.target.checked)
                }
              />
              I reviewed the {destructiveActions.length} destructive action(s)
              in this exact plan.
            </label>
          )}
          {!canApply && (
            <Text intent="muted" size="sm">
              Applying is disabled because the current principal lacks
              schema.manage.
            </Text>
          )}
        </div>
      )}

      {allDiagnostics.length > 0 && (
        <DiagnosticList diagnostics={allDiagnostics} />
      )}
    </div>
  );
}

function DiagnosticList({
  diagnostics,
}: {
  diagnostics: SchemaDiagnosticInfo[];
}) {
  return (
    <div>
      <Text size="sm" className="font-medium">
        Diagnostics
      </Text>
      <ul className="mt-2 space-y-2 text-sm">
        {diagnostics.map((diagnostic, index) => (
          <li
            key={`${diagnostic.code}-${diagnostic.path}-${index}`}
            className={`rounded-md border ${themeClasses.border.default} p-3`}
          >
            <div>
              {formatEnumLabel(diagnostic.severity)} ·{" "}
              {diagnostic.code || "SCHEMA_DIAGNOSTIC"}
            </div>
            <div className="mt-1">
              {diagnostic.path || "schema"}: {diagnostic.message}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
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
