import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "../../../components/layout/PageHeader";
import {
  Alert,
  Button,
  Input,
  Text,
  themeClasses,
} from "../../../components/typography";
import {
  listManagedInferenceAttempts as defaultListManagedInferenceAttempts,
} from "../../../services/adminService";
import type {
  ListManagedInferenceAttemptsInput,
  ListManagedInferenceAttemptsResponse,
  ManagedInferenceAttemptInfo,
} from "../../../types/inference";
import {
  canUseCapability,
  type ConsolePrincipalContext,
} from "../../console";
import { InferenceAttemptTable } from "../../inference/components/InferenceAttemptTable";
import { ManagedInferenceControlPlane } from "../../inference/components/ManagedInferenceControlPlane";

export type AccessPageProps = {
  principalContext?: ConsolePrincipalContext | null;
  listManagedInferenceAttemptsService?: (
    input?: ListManagedInferenceAttemptsInput,
  ) => Promise<ListManagedInferenceAttemptsResponse>;
};

export function AccessPage({
  principalContext,
  listManagedInferenceAttemptsService = defaultListManagedInferenceAttempts,
}: AccessPageProps) {
  const [scope, setScope] = useState({ spaceId: "", domainId: "" });
  const [attempts, setAttempts] = useState<ManagedInferenceAttemptInfo[]>([]);
  const [attemptsLoading, setAttemptsLoading] = useState(false);
  const [attemptsError, setAttemptsError] = useState("");

  const canViewControlPlane = [
    "inference.profile.read",
    "inference.credential.read",
    "inference.budget.read",
    "inference.authorization.read",
    "analyzer.read",
    "embedding.type.read",
  ].every((capability) => canUseCapability(principalContext, capability));

  const loadAttempts = useCallback(async () => {
    setAttemptsLoading(true);
    setAttemptsError("");
    try {
      const response = await listManagedInferenceAttemptsService({
        spaceId: scope.spaceId.trim() || undefined,
        domainId: scope.domainId.trim() || undefined,
        pageSize: 100,
      });
      setAttempts(response.attempts);
    } catch (caught) {
      setAttemptsError(
        caught instanceof Error && caught.message
          ? caught.message
          : "Failed to load authoritative inference attempts",
      );
    } finally {
      setAttemptsLoading(false);
    }
  }, [listManagedInferenceAttemptsService, scope.domainId, scope.spaceId]);

  useEffect(() => {
    void loadAttempts();
  }, [loadAttempts]);

  return (
    <section className="space-y-6">
      <PageHeader
        eyebrow="Intelligence"
        title="Access"
        description="Operate authoritative managed inference profiles, credentials, budgets, authorization, analyzers, embedding dependencies, and durable attempts."
      />

      {canViewControlPlane ? (
        <ManagedInferenceControlPlane
          canManageCredentials={canUseCapability(
            principalContext,
            "inference.credential.manage",
          )}
          canManageProfiles={canUseCapability(
            principalContext,
            "inference.profile.manage",
          )}
          canManageBudgets={canUseCapability(
            principalContext,
            "inference.budget.manage",
          )}
          canManageAuthorization={canUseCapability(
            principalContext,
            "inference.authorization.manage",
          )}
          canManageEmbeddingTypes={canUseCapability(
            principalContext,
            "embedding.type.manage",
          )}
          canManageAnalyzers={canUseCapability(
            principalContext,
            "analyzer.manage",
          )}
          canManageEmbeddingDefinitions={canUseCapability(
            principalContext,
            "embedding.definition.manage",
          )}
          canManageRetrievalMaintenance={canUseCapability(
            principalContext,
            "retrieval.maintenance.manage",
          )}
        />
      ) : (
        <Alert>
          The replacement control plane requires profile, credential, budget,
          authorization, analyzer, and embedding-type read capabilities.
        </Alert>
      )}

      <section
        aria-label="Authoritative inference attempts"
        className={`space-y-4 rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} p-4`}
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Durable inference attempts</h2>
            <Text intent="muted">
              Read-only admitted, provider-start, budget, outcome, and retry evidence.
            </Text>
          </div>
          <Button
            variant="secondary"
            onClick={() => void loadAttempts()}
            disabled={attemptsLoading}
          >
            {attemptsLoading ? "Refreshing…" : "Refresh attempts"}
          </Button>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="space-y-1 text-sm">
            <span>Space scope</span>
            <Input
              value={scope.spaceId}
              onChange={(event) =>
                setScope((current) => ({
                  ...current,
                  spaceId: event.target.value,
                }))
              }
            />
          </label>
          <label className="space-y-1 text-sm">
            <span>Domain scope</span>
            <Input
              value={scope.domainId}
              onChange={(event) =>
                setScope((current) => ({
                  ...current,
                  domainId: event.target.value,
                }))
              }
            />
          </label>
        </div>
        {attemptsError ? (
          <Alert>{attemptsError}</Alert>
        ) : attemptsLoading ? (
          <Text intent="muted">Loading authoritative inference attempts…</Text>
        ) : (
          <InferenceAttemptTable attempts={attempts} />
        )}
      </section>
    </section>
  );
}
