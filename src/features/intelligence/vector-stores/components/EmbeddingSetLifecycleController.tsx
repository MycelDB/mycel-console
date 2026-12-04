import { useCallback, useEffect, useState } from "react";
import {
  abortEmbeddingSet as defaultAbortSet,
  deleteEmbeddingSet as defaultDeleteSet,
  exportEmbeddingSet as defaultExportSet,
  finalizeEmbeddingSet as defaultFinalizeSet,
  listDerivedDataWork as defaultListWork,
  listEmbeddingSets as defaultListSets,
  publishEmbeddingSet as defaultPublishSet,
  startDerivedEmbeddingUpload as defaultStartUpload,
  uploadEmbeddingBatch as defaultUploadBatch,
} from "../../../../services/adminService";
import type {
  DerivedDataWorkInfo,
  EmbeddingExportInfo,
  EmbeddingScopeInput,
  EmbeddingSetActionInput,
  EmbeddingSetInfo,
  ExportEmbeddingSetInput,
  ListEmbeddingSetsInput,
  StartDerivedEmbeddingUploadInput,
  UploadEmbeddingBatchInput,
} from "../../../../types/embeddingSets";
import {
  Alert,
  Button,
  ConfirmationDialog,
  Input,
  Text,
  formatEnumLabel,
  themeClasses,
} from "../../../../components/typography";

type Action = "publish" | "abort" | "delete";

type Props = {
  canRead: boolean;
  canWrite: boolean;
  canDelete: boolean;
  canReadWork: boolean;
  canPublishWork: boolean;
  listSetsService?: (input: ListEmbeddingSetsInput) => Promise<EmbeddingSetInfo[]>;
  listWorkService?: (input: EmbeddingScopeInput) => Promise<DerivedDataWorkInfo[]>;
  startUploadService?: (input: StartDerivedEmbeddingUploadInput) => Promise<EmbeddingSetInfo>;
  uploadBatchService?: (input: UploadEmbeddingBatchInput) => Promise<EmbeddingSetInfo>;
  finalizeSetService?: (input: EmbeddingSetActionInput) => Promise<EmbeddingSetInfo>;
  publishSetService?: (input: EmbeddingSetActionInput) => Promise<EmbeddingSetInfo>;
  abortSetService?: (input: EmbeddingSetActionInput) => Promise<EmbeddingSetInfo>;
  deleteSetService?: (input: EmbeddingSetActionInput) => Promise<EmbeddingSetInfo>;
  exportSetService?: (input: ExportEmbeddingSetInput) => Promise<EmbeddingExportInfo>;
};

export function EmbeddingSetLifecycleController({
  canRead,
  canWrite,
  canDelete,
  canReadWork,
  canPublishWork,
  listSetsService = defaultListSets,
  listWorkService = defaultListWork,
  startUploadService = defaultStartUpload,
  uploadBatchService = defaultUploadBatch,
  finalizeSetService = defaultFinalizeSet,
  publishSetService = defaultPublishSet,
  abortSetService = defaultAbortSet,
  deleteSetService = defaultDeleteSet,
  exportSetService = defaultExportSet,
}: Props) {
  const [scope, setScope] = useState({ spaceId: "", domainId: "" });
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [sets, setSets] = useState<EmbeddingSetInfo[]>([]);
  const [work, setWork] = useState<DerivedDataWorkInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [uploadSet, setUploadSet] = useState<EmbeddingSetInfo | null>(null);
  const [uploadBatchIdentity, setUploadBatchIdentity] = useState("");
  const [uploadDraft, setUploadDraft] = useState(defaultVectorDraft());
  const [pending, setPending] = useState<{ action: Action; set: EmbeddingSetInfo } | null>(null);
  const [abortReason, setAbortReason] = useState("");
  const [exportPaths, setExportPaths] = useState<Record<string, string>>({});

  const scopeReady = Boolean(scope.spaceId.trim() && scope.domainId.trim());

  const load = useCallback(async () => {
    if (!scopeReady || !canRead) {
      setSets([]);
      setWork([]);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const [loadedSets, loadedWork] = await Promise.all([
        listSetsService({ ...scope, includeDeleted }),
        canReadWork ? listWorkService(scope) : Promise.resolve([]),
      ]);
      setSets(loadedSets);
      setWork(loadedWork);
    } catch (caught) {
      setError(errorText(caught, "Failed to load authoritative embedding data"));
    } finally {
      setLoading(false);
    }
  }, [canRead, canReadWork, includeDeleted, listSetsService, listWorkService, scope, scopeReady]);

  useEffect(() => {
    setSets([]);
    setWork([]);
    closeUpload();
  }, [scope.spaceId, scope.domainId]);

  async function startUpload(item: DerivedDataWorkInfo) {
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const created = await startUploadService({
        ...scope,
        workEpochId: item.workEpochId,
        embeddingSetId: newUuid(),
        idempotencyKey: newIdentity(),
      });
      setUploadSet(created);
      setUploadBatchIdentity(newIdentity());
      setUploadDraft(defaultVectorDraft());
      setMessage(`Embedding set ${created.embeddingSetId} is ready for bounded upload.`);
      await load();
    } catch (caught) {
      setError(errorText(caught, "Failed to start embedding upload"));
    } finally {
      setLoading(false);
    }
  }

  function openUpload(set: EmbeddingSetInfo) {
    setUploadSet(set);
    setUploadBatchIdentity(newIdentity());
    setUploadDraft(defaultVectorDraft());
    setPending(null);
  }

  function closeUpload() {
    setUploadSet(null);
    setUploadBatchIdentity("");
    setUploadDraft(defaultVectorDraft());
  }

  async function uploadBatch() {
    if (!uploadSet) return;
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const vectors = parseVectorDraft(uploadDraft);
      const updated = await uploadBatchService({
        ...scope,
        embeddingSetId: uploadSet.embeddingSetId,
        batchIdentity: uploadBatchIdentity,
        vectors,
      });
      setUploadSet(updated);
      setUploadBatchIdentity(newIdentity());
      setUploadDraft(defaultVectorDraft());
      setMessage(`Committed ${vectors.length} vector(s) through a replay-safe batch.`);
      await load();
    } catch (caught) {
      setError(errorText(caught, "Failed to upload embedding batch"));
    } finally {
      setLoading(false);
    }
  }

  async function finalizeSet(set: EmbeddingSetInfo) {
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const updated = await finalizeSetService({
        ...scope,
        embeddingSetId: set.embeddingSetId,
        idempotencyKey: newIdentity(),
      });
      closeUpload();
      setMessage(`Embedding set ${updated.embeddingSetId} finalized as READY.`);
      await load();
    } catch (caught) {
      setError(errorText(caught, "Failed to finalize embedding set"));
    } finally {
      setLoading(false);
    }
  }

  async function confirmAction() {
    if (!pending) return;
    if (pending.action === "abort" && !abortReason.trim()) {
      setError("An abort reason is required.");
      return;
    }
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const input: EmbeddingSetActionInput = {
        ...scope,
        embeddingSetId: pending.set.embeddingSetId,
        idempotencyKey: newIdentity(),
        ...(pending.action === "abort" ? { reason: abortReason.trim() } : {}),
      };
      const updated =
        pending.action === "publish"
          ? await publishSetService(input)
          : pending.action === "abort"
            ? await abortSetService(input)
            : await deleteSetService(input);
      closeUpload();
      setPending(null);
      setAbortReason("");
      setMessage(`Embedding set ${updated.embeddingSetId} is ${formatEnumLabel(updated.state)}.`);
      await load();
    } catch (caught) {
      setError(errorText(caught, `Failed to ${pending.action} embedding set`));
    } finally {
      setLoading(false);
    }
  }

  async function exportSet(set: EmbeddingSetInfo) {
    const destinationPath = (exportPaths[set.embeddingSetId] ?? "").trim();
    if (!destinationPath) {
      setError("A new export destination path is required.");
      return;
    }
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const result = await exportSetService({
        ...scope,
        embeddingSetId: set.embeddingSetId,
        destinationPath,
      });
      setMessage(
        `Exported ${result.vectorCount} vector(s) in ${result.chunkCount} chunk(s) to ${result.destinationPath}.`,
      );
      setExportPaths((current) => ({ ...current, [set.embeddingSetId]: "" }));
    } catch (caught) {
      setError(errorText(caught, "Failed to export embedding set"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section aria-label="Embedding set lifecycle" className="space-y-4">
      <div>
        <Text as="h2" className="text-lg font-semibold">Authoritative embedding sets</Text>
        <Text intent="muted" size="sm">
          Inspect exact logical set state and run source-fenced upload, finalization, publication, abort, export, and deletion workflows. Opaque publication evidence and raw Float32 bytes remain inside Tauri.
        </Text>
      </div>
      <div className={`grid gap-3 rounded-xl border ${themeClasses.border.default} p-4 md:grid-cols-2`}>
        <Input
          aria-label="Embedding set space ID"
          placeholder="Space ID"
          value={scope.spaceId}
          onChange={(event) => setScope((current) => ({ ...current, spaceId: event.target.value }))}
        />
        <Input
          aria-label="Embedding set domain ID"
          placeholder="Domain ID"
          value={scope.domainId}
          onChange={(event) => setScope((current) => ({ ...current, domainId: event.target.value }))}
        />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={includeDeleted} onChange={(event) => setIncludeDeleted(event.target.checked)} />
          Include deleted set tombstones
        </label>
        <Button variant="secondary" onClick={() => void load()} disabled={loading || !scopeReady || !canRead}>
          {loading ? "Refreshing…" : "Refresh embedding sets"}
        </Button>
      </div>
      {!canRead && <Alert>Embedding set read capability is required.</Alert>}
      {error && <Alert>{error}</Alert>}
      {message && <Alert>{message}</Alert>}

      {scopeReady && canReadWork && (
        <div className={`space-y-3 rounded-xl border ${themeClasses.border.default} p-4`}>
          <Text className="font-medium">Missing, stale, or invalid derived work</Text>
          {work.length === 0 ? (
            <Text intent="muted" size="sm">No current derived-data work.</Text>
          ) : work.map((item) => (
            <div key={item.workEpochId} className={`flex flex-wrap items-start justify-between gap-3 rounded-lg border ${themeClasses.border.default} p-3`}>
              <div className="text-sm">
                <div className="font-medium">{formatEnumLabel(item.freshness)} · generation {item.nextGeneration}</div>
                <div className="font-mono text-xs">{item.owner.entityKind}:{item.owner.entityId}</div>
                <div className="text-xs">{item.embeddingDefinitionVersionId} · {formatEnumLabel(item.generationMode)} · {item.sourceCount} source(s) · revision {item.workRevision}</div>
              </div>
              {canWrite && item.generationMode !== "mycel_managed" && (
                <Button variant="secondary" onClick={() => void startUpload(item)} disabled={loading}>Start external upload</Button>
              )}
            </div>
          ))}
        </div>
      )}

      {uploadSet && (
        <div className={`space-y-3 rounded-xl border ${themeClasses.border.default} p-4`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <Text className="font-medium">Upload vectors to {uploadSet.embeddingSetId}</Text>
              <Text intent="muted" size="sm">JSON values are converted once to exact little-endian Float32 bytes by Tauri and cleared after submission or cancellation.</Text>
            </div>
            <Button variant="secondary" onClick={closeUpload}>Cancel upload editor</Button>
          </div>
          <label className="block text-sm font-medium">
            Vector batch JSON
            <textarea
              aria-label="Vector batch JSON"
              className={`mt-1 min-h-40 w-full rounded-md border ${themeClasses.border.default} bg-transparent p-3 font-mono text-xs`}
              value={uploadDraft}
              onChange={(event) => setUploadDraft(event.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void uploadBatch()} disabled={loading || !uploadDraft.trim()}>Upload replay-safe batch</Button>
            <Button variant="secondary" onClick={() => void finalizeSet(uploadSet)} disabled={loading}>Finalize set</Button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {sets.length === 0 ? (
          <Text intent="muted">No embedding sets match this scope.</Text>
        ) : sets.map((set) => (
          <div key={set.embeddingSetId} className={`rounded-xl border ${themeClasses.border.default} p-4`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="font-medium">{formatEnumLabel(set.state)} · generation {set.generation}</div>
                <div className="font-mono text-xs">{set.embeddingSetId}</div>
                <div className="text-xs">{set.owner.entityKind}:{set.owner.entityId} · revision {set.revision}</div>
                <div className="text-xs">{set.embeddingCount} vector(s) · {set.vectorBytes} bytes · {set.committedBatchCount} batch(es)</div>
                <div className="text-xs">{set.embeddingDefinitionVersionId} · {formatEnumLabel(set.origin)}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                {canWrite && set.state === "building" && <Button variant="secondary" onClick={() => openUpload(set)}>Upload</Button>}
                {canWrite && set.state === "building" && <Button variant="secondary" onClick={() => void finalizeSet(set)}>Finalize</Button>}
                {canPublishWork && set.state === "ready" && <Button onClick={() => setPending({ action: "publish", set })}>Publish</Button>}
                {canWrite && ["building", "ready"].includes(set.state) && <Button variant="secondary" onClick={() => { setAbortReason(""); setPending({ action: "abort", set }); }}>Abort</Button>}
                {canDelete && ["superseded", "aborted"].includes(set.state) && <Button variant="secondary" onClick={() => setPending({ action: "delete", set })}>Delete</Button>}
              </div>
            </div>
            {set.state !== "deleted" && (
              <div className="mt-3 flex flex-wrap gap-2">
                <Input
                  aria-label={`Export path for ${set.embeddingSetId}`}
                  placeholder="New export JSONL path"
                  value={exportPaths[set.embeddingSetId] ?? ""}
                  onChange={(event) => setExportPaths((current) => ({ ...current, [set.embeddingSetId]: event.target.value }))}
                />
                <Button variant="secondary" onClick={() => void exportSet(set)} disabled={loading}>Export exact vectors</Button>
              </div>
            )}
          </div>
        ))}
      </div>

      {pending && (
        <ConfirmationDialog
          eyebrow="Embedding lifecycle review"
          title={`${formatEnumLabel(pending.action)} embedding set`}
          intent={pending.action === "publish" ? "default" : "danger"}
          loading={loading}
          confirmLabel={`Confirm ${pending.action}`}
          onCancel={() => { setPending(null); setAbortReason(""); }}
          onConfirm={() => void confirmAction()}
          details={pending.action === "abort" ? (
            <label className="block text-sm font-medium">
              Abort reason
              <Input aria-label="Abort reason" value={abortReason} onChange={(event) => setAbortReason(event.target.value)} />
            </label>
          ) : (
            <div className="font-mono text-xs">{pending.set.embeddingSetId} · generation {pending.set.generation} · revision {pending.set.revision}</div>
          )}
        >
          {pending.action === "publish"
            ? "Publication atomically replaces the current generation only if source and publication evidence remain current."
            : pending.action === "abort"
              ? "Abort makes this BUILDING or READY set permanently unavailable for publication."
              : "Deletion retains a revisioned tombstone and can be blocked while snapshots still reference the set."}
        </ConfirmationDialog>
      )}
    </section>
  );
}

function defaultVectorDraft(): string {
  return JSON.stringify([
    { embeddingId: newUuid(), instanceKey: "default", values: [0.1, 0.2, 0.3] },
  ], null, 2);
}

function parseVectorDraft(value: string): UploadEmbeddingBatchInput["vectors"] {
  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed) || parsed.length === 0) throw new Error("Vector batch must be a non-empty JSON array.");
  return parsed.map((item, index) => {
    if (!item || typeof item !== "object") throw new Error(`Vector ${index + 1} must be an object.`);
    const candidate = item as Record<string, unknown>;
    if (typeof candidate.embeddingId !== "string" || !candidate.embeddingId.trim()) throw new Error(`Vector ${index + 1} requires embeddingId.`);
    if (typeof candidate.instanceKey !== "string" || !candidate.instanceKey.trim()) throw new Error(`Vector ${index + 1} requires instanceKey.`);
    if (!Array.isArray(candidate.values) || candidate.values.length === 0 || candidate.values.some((component) => typeof component !== "number" || !Number.isFinite(component))) {
      throw new Error(`Vector ${index + 1} values must be a non-empty array of finite numbers.`);
    }
    return {
      embeddingId: candidate.embeddingId.trim(),
      instanceKey: candidate.instanceKey.trim(),
      values: candidate.values as number[],
    };
  });
}

function newUuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (character) => {
    const random = Math.floor(Math.random() * 16);
    const value = character === "x" ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

function newIdentity(): string {
  return newUuid();
}

function errorText(caught: unknown, fallback: string): string {
  return caught instanceof Error ? caught.message : typeof caught === "string" ? caught : fallback;
}
