import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "../../../../components/layout/PageHeader";
import {
  Alert,
  Button,
  ConfirmationDialog,
  ResourceIdText,
  Select,
  Text,
  themeClasses,
} from "../../../../components/typography";
import {
  cancelRetrievalMaintenanceOperation as defaultCancelOperation,
  deleteIndex as defaultDeleteIndex,
  getRetrievalMaintenanceOperation as defaultGetOperation,
  inspectRetrievalMaintenance as defaultInspectMaintenance,
  listDomains as defaultListDomains,
  listIndexGenerations as defaultListGenerations,
  listIndexes as defaultListIndexes,
  listIndexVersions as defaultListVersions,
  listSpaces as defaultListSpaces,
  manageIndexVersion as defaultManageVersion,
  normalizeAppError,
  startRetrievalCompaction as defaultStartCompaction,
  startRetrievalRebuild as defaultStartRebuild,
  startRetrievalReconciliation as defaultStartReconciliation,
  validateRetrievalMaintenance as defaultValidateMaintenance,
} from "../../../../services/adminService";
import type { AppError } from "../../../../types/auth";
import type {
  DomainInfo,
  ListDomainsInput,
  ListDomainsResponse,
} from "../../../../types/domains";
import type {
  DeleteIndexInput,
  IndexGenerationInfo,
  IndexInfo,
  IndexVersionInfo,
  ListIndexGenerationsInput,
  ListIndexesInput,
  ListIndexVersionsInput,
  ManageIndexVersionInput,
  RetrievalMaintenanceInput,
  RetrievalMaintenanceOperationInfo,
  RetrievalMaintenanceStatusInfo,
  RetrievalMaintenanceValidationInfo,
} from "../../../../types/indexes";
import type {
  ListSpacesInput,
  ListSpacesResponse,
  SpaceInfo,
} from "../../../../types/spaces";
import {
  canUseCapability,
  type ConsolePrincipalContext,
} from "../../../console";

type PendingAction =
  | {
      kind: "version";
      action: ManageIndexVersionInput["action"];
      version: IndexVersionInfo;
    }
  | { kind: "delete"; index: IndexInfo }
  | { kind: "rebuild" | "compact" | "reconcile"; version: IndexVersionInfo }
  | { kind: "cancelOperation"; operation: RetrievalMaintenanceOperationInfo };

export type IndexesPageProps = {
  principalContext?: ConsolePrincipalContext | null;
  listSpacesService?: (input?: ListSpacesInput) => Promise<ListSpacesResponse>;
  listDomainsService?: (
    input: ListDomainsInput,
  ) => Promise<ListDomainsResponse>;
  listIndexesService?: (input: ListIndexesInput) => Promise<IndexInfo[]>;
  listVersionsService?: (
    input: ListIndexVersionsInput,
  ) => Promise<IndexVersionInfo[]>;
  listGenerationsService?: (
    input: ListIndexGenerationsInput,
  ) => Promise<IndexGenerationInfo[]>;
  manageVersionService?: (
    input: ManageIndexVersionInput,
  ) => Promise<IndexVersionInfo>;
  deleteIndexService?: (
    input: DeleteIndexInput,
  ) => Promise<RetrievalMaintenanceOperationInfo>;
  inspectMaintenanceService?: (
    input: RetrievalMaintenanceInput,
  ) => Promise<RetrievalMaintenanceStatusInfo>;
  validateMaintenanceService?: (
    input: RetrievalMaintenanceInput,
  ) => Promise<RetrievalMaintenanceValidationInfo>;
  startRebuildService?: (
    input: RetrievalMaintenanceInput,
  ) => Promise<RetrievalMaintenanceOperationInfo>;
  startCompactionService?: (
    input: RetrievalMaintenanceInput,
  ) => Promise<RetrievalMaintenanceOperationInfo>;
  startReconciliationService?: (
    input: RetrievalMaintenanceInput,
  ) => Promise<RetrievalMaintenanceOperationInfo>;
  getOperationService?: (input: {
    spaceId: string;
    domainId: string;
    operationId: string;
  }) => Promise<RetrievalMaintenanceOperationInfo>;
  cancelOperationService?: (input: {
    spaceId: string;
    domainId: string;
    operationId: string;
  }) => Promise<RetrievalMaintenanceOperationInfo>;
};

export function IndexesPage({
  principalContext,
  listSpacesService = defaultListSpaces,
  listDomainsService = defaultListDomains,
  listIndexesService = defaultListIndexes,
  listVersionsService = defaultListVersions,
  listGenerationsService = defaultListGenerations,
  manageVersionService = defaultManageVersion,
  deleteIndexService = defaultDeleteIndex,
  inspectMaintenanceService = defaultInspectMaintenance,
  validateMaintenanceService = defaultValidateMaintenance,
  startRebuildService = defaultStartRebuild,
  startCompactionService = defaultStartCompaction,
  startReconciliationService = defaultStartReconciliation,
  getOperationService = defaultGetOperation,
  cancelOperationService = defaultCancelOperation,
}: IndexesPageProps) {
  const [spaces, setSpaces] = useState<SpaceInfo[]>([]);
  const [domains, setDomains] = useState<DomainInfo[]>([]);
  const [spaceId, setSpaceId] = useState("");
  const [domainId, setDomainId] = useState("");
  const [indexes, setIndexes] = useState<IndexInfo[]>([]);
  const [versions, setVersions] = useState<IndexVersionInfo[]>([]);
  const [generations, setGenerations] = useState<IndexGenerationInfo[]>([]);
  const [selectedIndexId, setSelectedIndexId] = useState("");
  const [selectedVersionId, setSelectedVersionId] = useState("");
  const [operation, setOperation] =
    useState<RetrievalMaintenanceOperationInfo | null>(null);
  const [maintenanceStatus, setMaintenanceStatus] =
    useState<RetrievalMaintenanceStatusInfo | null>(null);
  const [maintenanceValidation, setMaintenanceValidation] =
    useState<RetrievalMaintenanceValidationInfo | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [error, setError] = useState<AppError | null>(null);
  const [loading, setLoading] = useState(false);

  const canManage = canUseCapability(principalContext, "index.manage");
  const canMaintain = canUseCapability(
    principalContext,
    "retrieval.maintenance.manage",
  );
  const canReadMaintenance = canUseCapability(
    principalContext,
    "retrieval.maintenance.read",
  );
  const selectedIndex = useMemo(
    () => indexes.find((value) => value.indexId === selectedIndexId),
    [indexes, selectedIndexId],
  );
  const selectedVersion = useMemo(
    () => versions.find((value) => value.indexVersionId === selectedVersionId),
    [selectedVersionId, versions],
  );

  useEffect(() => {
    let cancelled = false;
    listSpacesService({ pageSize: 100 })
      .then((value) => {
        if (cancelled) return;
        setSpaces(value.spaces);
        setSpaceId(value.spaces[0]?.spaceId || "");
      })
      .catch(
        (reason) =>
          !cancelled &&
          setError(normalizeAppError(reason, "Unable to load spaces")),
      );
    return () => {
      cancelled = true;
    };
  }, [listSpacesService]);

  useEffect(() => {
    let cancelled = false;
    setDomains([]);
    setDomainId("");
    setIndexes([]);
    if (!spaceId)
      return () => {
        cancelled = true;
      };
    listDomainsService({ spaceId, pageSize: 100, includeSystem: false })
      .then((value) => {
        if (cancelled) return;
        setDomains(value.domains);
        setDomainId(
          value.domains.find((domain) => domain.isDefault)?.domainId ||
            value.domains[0]?.domainId ||
            "",
        );
      })
      .catch(
        (reason) =>
          !cancelled &&
          setError(normalizeAppError(reason, "Unable to load domains")),
      );
    return () => {
      cancelled = true;
    };
  }, [listDomainsService, spaceId]);

  useEffect(() => {
    if (!spaceId || !domainId) return;
    void refreshIndexes();
  }, [domainId, spaceId]);

  useEffect(() => {
    setVersions([]);
    setGenerations([]);
    setSelectedVersionId("");
    if (!selectedIndexId || !spaceId || !domainId) return;
    setLoading(true);
    listVersionsService({ spaceId, domainId, indexId: selectedIndexId })
      .then((value) => {
        setVersions(value);
        setSelectedVersionId(
          value.find((version) => version.lifecycle === "Active")
            ?.indexVersionId ||
            value[0]?.indexVersionId ||
            "",
        );
      })
      .catch((reason) =>
        setError(normalizeAppError(reason, "Unable to load index versions")),
      )
      .finally(() => setLoading(false));
  }, [domainId, listVersionsService, selectedIndexId, spaceId]);

  useEffect(() => {
    setGenerations([]);
    if (!selectedVersionId || !spaceId || !domainId) return;
    listGenerationsService({
      spaceId,
      domainId,
      indexId: selectedIndexId,
      indexVersionId: selectedVersionId,
    })
      .then(setGenerations)
      .catch((reason) =>
        setError(normalizeAppError(reason, "Unable to load local generations")),
      );
  }, [
    domainId,
    listGenerationsService,
    selectedIndexId,
    selectedVersionId,
    spaceId,
  ]);

  useEffect(() => {
    setMaintenanceStatus(null);
    setMaintenanceValidation(null);
  }, [domainId, selectedVersionId, spaceId]);

  useEffect(() => {
    setOperation(null);
    setPending(null);
  }, [domainId, spaceId]);

  async function refreshIndexes() {
    setLoading(true);
    setError(null);
    try {
      const value = await listIndexesService({
        spaceId,
        domainId,
        includeDeleted: false,
      });
      setIndexes(value);
      setSelectedIndexId((current) =>
        value.some((index) => index.indexId === current)
          ? current
          : value[0]?.indexId || "",
      );
    } catch (reason) {
      setError(normalizeAppError(reason, "Unable to load indexes"));
    } finally {
      setLoading(false);
    }
  }

  function maintenanceInput(
    version: IndexVersionInfo,
  ): RetrievalMaintenanceInput {
    return {
      spaceId,
      domainId,
      target: {
        indexId: version.indexId,
        indexVersionId: version.indexVersionId,
      },
      idempotencyKey: crypto.randomUUID(),
    };
  }

  async function inspectMaintenance(version: IndexVersionInfo) {
    setError(null);
    try {
      setMaintenanceStatus(
        await inspectMaintenanceService(maintenanceInput(version)),
      );
    } catch (reason) {
      setError(
        normalizeAppError(reason, "Unable to inspect retrieval maintenance"),
      );
    }
  }

  async function validateMaintenance(version: IndexVersionInfo) {
    setError(null);
    try {
      setMaintenanceValidation(
        await validateMaintenanceService(maintenanceInput(version)),
      );
    } catch (reason) {
      setError(
        normalizeAppError(reason, "Unable to validate retrieval maintenance"),
      );
    }
  }

  async function confirmAction() {
    if (!pending) return;
    setLoading(true);
    setError(null);
    try {
      if (pending.kind === "cancelOperation") {
        setOperation(
          await cancelOperationService({
            spaceId,
            domainId,
            operationId: pending.operation.operationId,
          }),
        );
      } else if (pending.kind === "version") {
        const result = await manageVersionService({
          spaceId,
          domainId,
          indexVersionId: pending.version.indexVersionId,
          action: pending.action,
          reason:
            pending.action === "deprecate"
              ? "operator requested from Mycel Console"
              : undefined,
          idempotencyKey: crypto.randomUUID(),
        });
        if (result.operation) setOperation(result.operation);
      } else if (pending.kind === "delete") {
        setOperation(
          await deleteIndexService({
            spaceId,
            domainId,
            indexId: pending.index.indexId,
            idempotencyKey: crypto.randomUUID(),
          }),
        );
      } else {
        const input = maintenanceInput(pending.version);
        setOperation(
          pending.kind === "rebuild"
            ? await startRebuildService(input)
            : pending.kind === "compact"
              ? await startCompactionService(input)
              : await startReconciliationService(input),
        );
      }
      setPending(null);
      await refreshIndexes();
      if (selectedIndexId)
        setVersions(
          await listVersionsService({
            spaceId,
            domainId,
            indexId: selectedIndexId,
          }),
        );
    } catch (reason) {
      setError(normalizeAppError(reason, "Index action failed"));
    } finally {
      setLoading(false);
    }
  }

  async function refreshOperation() {
    if (!operation) return;
    try {
      setOperation(
        await getOperationService({
          spaceId,
          domainId,
          operationId: operation.operationId,
        }),
      );
    } catch (reason) {
      setError(normalizeAppError(reason, "Unable to refresh operation"));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Intelligence"
        title="Indexes"
        description="Inspect replicated logical index state, node-local physical generations, and bounded retrieval maintenance."
      />
      <Alert variant="info">
        Logical versions are authoritative. Generations are local and
        rebuildable; displayed revisions and identifiers are opaque evidence.
      </Alert>
      {error ? (
        <Alert variant="error">
          <strong>{error.reason || "Index request failed"}</strong>
          <div>{error.message}</div>
          {error.retryDisposition ? (
            <div>Retry disposition: {error.retryDisposition}</div>
          ) : null}
        </Alert>
      ) : null}
      <div
        className={`rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} grid gap-4 p-5 md:grid-cols-2`}
      >
        <Select
          label="Space"
          value={spaceId}
          onChange={setSpaceId}
          options={spaces.map((space) => ({
            value: space.spaceId,
            label: space.name,
          }))}
        />
        <Select
          label="Domain"
          value={domainId}
          onChange={setDomainId}
          options={domains.map((domain) => ({
            value: domain.domainId,
            label: domain.name,
          }))}
        />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <section
          className={`rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} p-5`}
        >
          <div className="mb-3 flex items-center justify-between">
            <h2
              className={`text-lg font-semibold ${themeClasses.text.heading}`}
            >
              Indexes
            </h2>
            <Button
              variant="secondary"
              disabled={loading}
              onClick={refreshIndexes}
            >
              Refresh
            </Button>
          </div>
          <div className="space-y-2">
            {indexes.map((index) => (
              <button
                type="button"
                key={index.indexId}
                className={`w-full rounded-lg border p-3 text-left ${index.indexId === selectedIndexId ? "border-sky-500" : themeClasses.border.default}`}
                onClick={() => setSelectedIndexId(index.indexId)}
              >
                <div className="font-medium">
                  {index.displayName || index.key}
                </div>
                <ResourceIdText value={index.indexId} />
                <Text intent="muted">
                  {index.kind} · active {index.activeVersionId || "none"}
                </Text>
              </button>
            ))}
          </div>
          {selectedIndex && canManage ? (
            <Button
              className="mt-4"
              variant="danger"
              onClick={() =>
                setPending({ kind: "delete", index: selectedIndex })
              }
            >
              Delete index
            </Button>
          ) : null}
        </section>
        <section
          className={`rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} p-5 lg:col-span-2`}
        >
          <h2
            className={`mb-3 text-lg font-semibold ${themeClasses.text.heading}`}
          >
            Versions
          </h2>
          <div className="space-y-3">
            {versions.map((version) => (
              <article
                key={version.indexVersionId}
                className={`rounded-lg border p-4 ${version.indexVersionId === selectedVersionId ? "border-sky-500" : themeClasses.border.default}`}
              >
                <button
                  type="button"
                  className="w-full text-left"
                  onClick={() => setSelectedVersionId(version.indexVersionId)}
                >
                  <div className="font-medium">
                    Version {version.version} · {version.lifecycle} ·{" "}
                    {version.readiness}
                  </div>
                  <ResourceIdText value={version.indexVersionId} />
                  {version.kind === "Lexical" ? (
                    <>
                      <Text intent="muted">
                        Lexical{" "}
                        {version.lexicalDefaultRanking?.algorithm || "default"} ·{" "}
                        {version.lexicalProjections.length} projections ·{" "}
                        {version.lexicalProjections.reduce(
                          (count, projection) => count + projection.fields.length,
                          0,
                        )}{" "}
                        fields · activation revision{" "}
                        {version.activationRevision || "not active"}
                      </Text>
                      {version.lexicalProjections.map((projection) => (
                        <Text
                          key={projection.projectionId}
                          className="break-all"
                          intent="muted"
                        >
                          {projection.entityKind} projection{" "}
                          {projection.projectionId}: {" "}
                          {projection.fields
                            .map(
                              (field) =>
                                `${field.lexicalFieldId} (${field.indexAnalyzerVersionId} / ${field.searchAnalyzerVersionId})`,
                            )
                            .join(", ") || "no fields"}
                        </Text>
                      ))}
                    </>
                  ) : (
                    <>
                      <Text intent="muted">
                        {version.metric} · {version.partitionMode} · algorithms{" "}
                        {version.permittedAlgorithms.join(", ") || "none"} ·
                        activation revision{" "}
                        {version.activationRevision || "not active"}
                      </Text>
                      {version.hnswMaximumConnections !== undefined ||
                      version.hnswConstructionEffort !== undefined ? (
                        <Text intent="muted">
                          HNSW M {version.hnswMaximumConnections ?? "default"} ·
                          efConstruction{" "}
                          {version.hnswConstructionEffort ?? "default"}
                        </Text>
                      ) : null}
                    </>
                  )}
                </button>
                {version.diagnostics.map((diagnostic) => (
                  <Alert
                    key={diagnostic.code}
                    variant={
                      diagnostic.severity === "Error" ? "error" : "warning"
                    }
                  >
                    {diagnostic.code}: {diagnostic.message}
                  </Alert>
                ))}
                {canManage ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      onClick={() =>
                        setPending({
                          kind: "version",
                          action: "activate",
                          version,
                        })
                      }
                    >
                      Activate
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() =>
                        setPending({
                          kind: "version",
                          action: "deprecate",
                          version,
                        })
                      }
                    >
                      Deprecate
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() =>
                        setPending({
                          kind: "version",
                          action: "reactivate",
                          version,
                        })
                      }
                    >
                      Reactivate
                    </Button>
                    <Button
                      variant="danger"
                      onClick={() =>
                        setPending({
                          kind: "version",
                          action: "retire",
                          version,
                        })
                      }
                    >
                      Retire
                    </Button>
                  </div>
                ) : null}
                {canReadMaintenance ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => inspectMaintenance(version)}
                    >
                      Inspect maintenance
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => validateMaintenance(version)}
                    >
                      Validate maintenance
                    </Button>
                  </div>
                ) : null}
                {canMaintain ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => setPending({ kind: "rebuild", version })}
                    >
                      Rebuild
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => setPending({ kind: "compact", version })}
                    >
                      Compact
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => setPending({ kind: "reconcile", version })}
                    >
                      Reconcile
                    </Button>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      </div>
      {maintenanceStatus ? (
        <section
          className={`rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} space-y-2 p-5`}
        >
          <h2 className={`text-lg font-semibold ${themeClasses.text.heading}`}>
            Maintenance status
          </h2>
          <Text>
            Visible revision {maintenanceStatus.visibleRevision || "—"}; desired
            revision {maintenanceStatus.desiredRevision || "—"}; outstanding
            work {maintenanceStatus.outstandingWork}.
          </Text>
          {maintenanceStatus.diagnostics.map((diagnostic) => (
            <Alert
              key={diagnostic.code}
              variant={diagnostic.severity === "Error" ? "error" : "warning"}
            >
              {diagnostic.code}: {diagnostic.message}
            </Alert>
          ))}
        </section>
      ) : null}
      {maintenanceValidation ? (
        <Alert variant={maintenanceValidation.valid ? "success" : "warning"}>
          Maintenance validation{" "}
          {maintenanceValidation.valid ? "passed" : "failed"} at revision{" "}
          {maintenanceValidation.validatedRevision || "—"}.
          {maintenanceValidation.diagnostics.map((diagnostic) => (
            <div key={diagnostic.code}>
              {diagnostic.code}: {diagnostic.message}
            </div>
          ))}
        </Alert>
      ) : null}
      <section
        className={`rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} p-5`}
      >
        <h2 className={`text-lg font-semibold ${themeClasses.text.heading}`}>
          Local generations
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left">
                <th className="p-2">Generation</th>
                <th className="p-2">Node</th>
                <th className="p-2">State</th>
                <th className="p-2">Applied / durable</th>
                <th className="p-2">Entries / bytes</th>
              </tr>
            </thead>
            <tbody>
              {generations.map((generation) => (
                <tr
                  key={generation.indexGenerationId}
                  className="border-t border-slate-800"
                >
                  <td className="p-2">
                    <ResourceIdText value={generation.indexGenerationId} />
                  </td>
                  <td className="p-2">{generation.nodeId}</td>
                  <td className="p-2">{generation.state}</td>
                  <td className="p-2">
                    {generation.appliedRevision || "—"} /{" "}
                    {generation.durableRevision || "—"}
                  </td>
                  <td className="p-2">
                    {generation.entryCount} / {generation.storageBytes}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {operation ? (
        <section
          className={`rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} space-y-3 p-5`}
        >
          <h2 className={`text-lg font-semibold ${themeClasses.text.heading}`}>
            Operation
          </h2>
          <ResourceIdText value={operation.operationId} />
          <Text>
            {operation.operationType} · {operation.state} ·{" "}
            {operation.resourceType}:{operation.resourceId}
          </Text>
          {operation.terminalReason ? (
            <Alert variant="warning">
              {operation.terminalReason}; retry {operation.retryDisposition}
            </Alert>
          ) : null}
          <div className="flex gap-2">
            {canReadMaintenance ? (
              <Button variant="secondary" onClick={refreshOperation}>
                Refresh status
              </Button>
            ) : null}
            {canMaintain && operation.cancellable ? (
              <Button
                variant="danger"
                onClick={() =>
                  setPending({ kind: "cancelOperation", operation })
                }
              >
                Cancel
              </Button>
            ) : null}
          </div>
        </section>
      ) : null}
      {pending ? (
        <ConfirmationDialog
          title="Review index operation"
          eyebrow="Explicit operator action"
          intent={
            pending.kind === "delete" ||
            pending.kind === "cancelOperation" ||
            (pending.kind === "version" && pending.action === "retire")
              ? "danger"
              : "default"
          }
          loading={loading}
          onCancel={() => setPending(null)}
          onConfirm={confirmAction}
          details={
            <ResourceIdText
              value={
                pending.kind === "delete"
                  ? pending.index.indexId
                  : pending.kind === "cancelOperation"
                    ? pending.operation.operationId
                    : pending.version.indexVersionId
              }
            />
          }
        >
          This action is scoped to the selected domain. Physical maintenance
          runs outside authoritative apply and may consume bounded maintenance
          admission.
        </ConfirmationDialog>
      ) : null}
    </div>
  );
}
