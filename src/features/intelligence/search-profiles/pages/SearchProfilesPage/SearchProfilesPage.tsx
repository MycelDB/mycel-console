import { FormEvent, useEffect, useState, type ComponentProps } from "react";
import { PageHeader } from "../../../../../components/layout/PageHeader";
import {
  Alert,
  Button,
  ConfirmationDialog,
  Input,
  ResourceIdText,
  Select,
  Text,
  themeClasses,
} from "../../../../../components/typography";
import {
  createSearchProfile as defaultCreate,
  createSearchProfileVersion as defaultCreateVersion,
  deleteSearchProfile as defaultDelete,
  listDomains as defaultListDomains,
  listSearchProfiles as defaultList,
  listSearchProfileVersions as defaultListVersions,
  listSpaces as defaultListSpaces,
  manageSearchProfileVersion as defaultManage,
  normalizeAppError,
  validateSearchProfileVersion as defaultValidate,
} from "../../../../../services/adminService";
import type { AppError } from "../../../../../types/auth";
import type {
  DomainInfo,
  ListDomainsInput,
  ListDomainsResponse,
} from "../../../../../types/domains";
import type {
  CreateSearchProfileInput,
  CreateSearchProfileVersionInput,
  DeleteSearchProfileInput,
  SearchProfileInfo,
  SearchProfileScopeInput,
  SearchProfileValidationInfo,
  SearchProfileVersionActionInput,
  SearchProfileVersionInfo,
} from "../../../../../types/searchProfiles";
import type {
  ListSpacesInput,
  ListSpacesResponse,
  SpaceInfo,
} from "../../../../../types/spaces";
import {
  canUseCapability,
  type ConsolePrincipalContext,
} from "../../../../console";

const defaultVersionDraft = JSON.stringify(
  {
    parameters: [
      {
        name: "query",
        displayName: "Query",
        valueType: "string",
        required: true,
        sensitive: true,
        allowedValues: [],
      },
    ],
    retrievalPaths: [
      {
        kind: "lexical",
        pathId: "lexical",
        displayName: "Lexical",
        stage: "discovery",
        inputPathIds: [],
        failurePolicy: "required",
        indexId: "",
        indexVersionId: "",
        queryTextParameter: "query",
        projectionIds: [],
        candidateLimit: 100,
      },
    ],
    graphTraversals: [],
    projectionTarget: "matchedEntity",
    fusionInputs: [{ pathId: "lexical", weight: 1 }],
    resultLimit: 20,
    freshness: "currentOnly",
    coverage: "snapshotComplete",
    accuracy: "exact",
    partialResults: "disallow",
  },
  null,
  2,
);

type Action = {
  kind: "activate" | "reactivate" | "deprecate" | "retire" | "delete";
  version?: SearchProfileVersionInfo;
};
export type SearchProfilesPageProps = {
  listSpacesService?: (input?: ListSpacesInput) => Promise<ListSpacesResponse>;
  listDomainsService?: (
    input: ListDomainsInput,
  ) => Promise<ListDomainsResponse>;
  listService?: (
    input: SearchProfileScopeInput,
  ) => Promise<SearchProfileInfo[]>;
  listVersionsService?: (
    input: SearchProfileScopeInput,
    id: string,
  ) => Promise<SearchProfileVersionInfo[]>;
  createService?: (
    input: CreateSearchProfileInput,
  ) => Promise<SearchProfileInfo>;
  createVersionService?: (
    input: CreateSearchProfileVersionInput,
  ) => Promise<SearchProfileVersionInfo>;
  validateService?: (
    input: SearchProfileScopeInput,
    id: string,
  ) => Promise<SearchProfileValidationInfo>;
  manageService?: (
    input: SearchProfileVersionActionInput,
  ) => Promise<SearchProfileVersionInfo>;
  deleteService?: (
    input: DeleteSearchProfileInput,
  ) => Promise<SearchProfileInfo>;
  principalContext?: ConsolePrincipalContext | null;
};

export function SearchProfilesPage({
  listSpacesService = defaultListSpaces,
  listDomainsService = defaultListDomains,
  listService = defaultList,
  listVersionsService = defaultListVersions,
  createService = defaultCreate,
  createVersionService = defaultCreateVersion,
  validateService = defaultValidate,
  manageService = defaultManage,
  deleteService = defaultDelete,
  principalContext,
}: SearchProfilesPageProps) {
  const [spaces, setSpaces] = useState<SpaceInfo[]>([]),
    [domains, setDomains] = useState<DomainInfo[]>([]),
    [spaceId, setSpaceId] = useState(""),
    [domainId, setDomainId] = useState("");
  const [profiles, setProfiles] = useState<SearchProfileInfo[]>([]),
    [selectedId, setSelectedId] = useState(""),
    [versions, setVersions] = useState<SearchProfileVersionInfo[]>([]),
    [validation, setValidation] = useState<SearchProfileValidationInfo | null>(
      null,
    );
  const [key, setKey] = useState(""),
    [displayName, setDisplayName] = useState(""),
    [description, setDescription] = useState(""),
    [versionDraft, setVersionDraft] = useState(defaultVersionDraft),
    [error, setError] = useState<AppError | null>(null),
    [loading, setLoading] = useState(false),
    [action, setAction] = useState<Action | null>(null);
  const scope = { spaceId, domainId };
  const canManage = canUseCapability(principalContext, "search.profile.manage");
  useEffect(() => {
    let cancelled = false;
    listSpacesService({ pageSize: 100 })
      .then((value) => {
        if (!cancelled) {
          setSpaces(value.spaces);
          setSpaceId(value.spaces[0]?.spaceId || "");
        }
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
    if (!spaceId)
      return () => {
        cancelled = true;
      };
    listDomainsService({ spaceId, pageSize: 100, includeSystem: false })
      .then((value) => {
        if (!cancelled) {
          setDomains(value.domains);
          setDomainId(
            value.domains.find((item) => item.isDefault)?.domainId ||
              value.domains[0]?.domainId ||
              "",
          );
        }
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
    if (!spaceId || !domainId) {
      setProfiles([]);
      return;
    }
    let cancelled = false;
    listService(scope)
      .then((value) => {
        if (!cancelled) {
          setProfiles(value);
          setSelectedId((current) =>
            value.some((item) => item.searchProfileId === current)
              ? current
              : value[0]?.searchProfileId || "",
          );
        }
      })
      .catch(
        (reason) =>
          !cancelled &&
          setError(normalizeAppError(reason, "Unable to load Search Profiles")),
      );
    return () => {
      cancelled = true;
    };
  }, [domainId, listService, spaceId]);
  useEffect(() => {
    if (!selectedId) {
      setVersions([]);
      return;
    }
    let cancelled = false;
    listVersionsService(scope, selectedId)
      .then((value) => !cancelled && setVersions(value))
      .catch(
        (reason) =>
          !cancelled &&
          setError(
            normalizeAppError(reason, "Unable to load Search Profile versions"),
          ),
      );
    return () => {
      cancelled = true;
    };
  }, [domainId, listVersionsService, selectedId, spaceId]);
  async function refresh() {
    const next = await listService(scope);
    setProfiles(next);
    if (selectedId) setVersions(await listVersionsService(scope, selectedId));
  }
  async function create(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const value = await createService({
        ...scope,
        key: key.trim(),
        displayName: displayName.trim(),
        description: description.trim() || undefined,
        labels: {},
        idempotencyKey: crypto.randomUUID(),
      });
      setKey("");
      setDisplayName("");
      setDescription("");
      setSelectedId(value.searchProfileId);
      await refresh();
    } catch (reason) {
      setError(normalizeAppError(reason, "Unable to create Search Profile"));
    } finally {
      setLoading(false);
    }
  }
  async function createVersion() {
    setLoading(true);
    setError(null);
    try {
      const draft = JSON.parse(versionDraft) as Omit<
        CreateSearchProfileVersionInput,
        "spaceId" | "domainId" | "searchProfileId" | "idempotencyKey"
      >;
      await createVersionService({
        ...scope,
        searchProfileId: selectedId,
        ...draft,
        idempotencyKey: crypto.randomUUID(),
      });
      await refresh();
    } catch (reason) {
      setError(
        normalizeAppError(reason, "Unable to create Search Profile version"),
      );
    } finally {
      setLoading(false);
    }
  }
  async function validate(version: SearchProfileVersionInfo) {
    setLoading(true);
    setError(null);
    try {
      setValidation(
        await validateService(scope, version.searchProfileVersionId),
      );
      setAction({
        kind: version.lifecycle === "Deprecated" ? "reactivate" : "activate",
        version,
      });
    } catch (reason) {
      setError(
        normalizeAppError(reason, "Unable to validate Search Profile version"),
      );
    } finally {
      setLoading(false);
    }
  }
  async function confirm() {
    if (!action) return;
    setLoading(true);
    setError(null);
    try {
      if (action.kind === "delete") {
        await deleteService({
          ...scope,
          searchProfileId: selectedId,
          idempotencyKey: crypto.randomUUID(),
        });
        setSelectedId("");
      } else if (action.version) {
        await manageService({
          ...scope,
          searchProfileVersionId: action.version.searchProfileVersionId,
          action: action.kind,
          reason:
            action.kind === "deprecate"
              ? "Operator lifecycle action"
              : undefined,
          validationPlanId: validation?.validationPlanId,
          validationDigestHex: validation?.validationDigestHex,
          idempotencyKey: crypto.randomUUID(),
        });
      }
      setAction(null);
      setValidation(null);
      await refresh();
    } catch (reason) {
      setError(
        normalizeAppError(reason, "Search Profile lifecycle action failed"),
      );
    } finally {
      setLoading(false);
    }
  }
  const selected = profiles.find(
    (value) => value.searchProfileId === selectedId,
  );
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Intelligence"
        title="Search Profiles"
        description="Create immutable profile versions, review validation evidence, and explicitly activate lifecycle changes."
      />
      <Alert variant="info" title="Authoritative lifecycle">
        Validation is side-effect free. Activation rechecks the version ETag,
        profile fingerprint, dependency fingerprints, catalog revision, and
        validation plan atomically.
      </Alert>
      {error ? (
        <Alert
          variant="error"
          title={error.reason || "Search Profile operation failed"}
        >
          {error.message}
        </Alert>
      ) : null}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <section
          className={`rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} space-y-4 p-5`}
        >
          <h2 className={`text-lg font-semibold ${themeClasses.text.heading}`}>
            Catalog
          </h2>
          <Select
            label="Space"
            value={spaceId}
            onChange={setSpaceId}
            options={spaces.map((value) => ({
              value: value.spaceId,
              label: value.name,
            }))}
          />
          <Select
            label="Domain"
            value={domainId}
            onChange={setDomainId}
            options={domains.map((value) => ({
              value: value.domainId,
              label: value.name,
            }))}
          />
          <Select
            label="Search Profile"
            value={selectedId}
            onChange={setSelectedId}
            placeholder="Select a profile"
            options={profiles.map((value) => ({
              value: value.searchProfileId,
              label: value.displayName,
              hint: value.key,
            }))}
          />
          {selected ? (
            <div className="space-y-2">
              <ResourceIdText value={selected.searchProfileId} />
              <Text intent="muted">
                Active version {selected.activeVersionId || "none"}
              </Text>
              {canManage ? (
                <Button
                  variant="danger"
                  onClick={() => setAction({ kind: "delete" })}
                >
                  Delete profile
                </Button>
              ) : null}
            </div>
          ) : null}
        </section>
        <section
          className={`rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} space-y-4 p-5`}
        >
          <h2 className={`text-lg font-semibold ${themeClasses.text.heading}`}>
            Immutable versions
          </h2>
          {versions.map((version) => (
            <div
              key={version.searchProfileVersionId}
              className={`rounded-lg border ${themeClasses.border.default} space-y-2 p-3`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <ResourceIdText value={version.searchProfileVersionId} />
                <Text>
                  {version.lifecycle} · {version.readiness}
                </Text>
              </div>
              <Text intent="muted">
                Paths {version.pathIds.join(", ") || "none"}; graph{" "}
                {version.graphTraversalIds.join(", ") || "none"}; result limit{" "}
                {version.resultLimit}
              </Text>
              <Text intent="muted">
                Fingerprint {version.structuralFingerprintHex || "unavailable"}
              </Text>
              {version.dependencies.map((dependency) => (
                <Text
                  key={`${dependency.kind}:${dependency.resourceId}:${dependency.versionId}`}
                  intent="muted"
                >
                  {dependency.kind}: {dependency.resourceId} /{" "}
                  {dependency.versionId} · {dependency.fingerprintHex}
                </Text>
              ))}
              {canManage ? (
                <div className="flex flex-wrap gap-2">
                  {version.lifecycle === "Preparing" ||
                  version.lifecycle === "Deprecated" ? (
                    <Button onClick={() => validate(version)}>
                      Validate for{" "}
                      {version.lifecycle === "Deprecated"
                        ? "reactivation"
                        : "activation"}
                    </Button>
                  ) : null}
                  {version.lifecycle === "Active" ? (
                    <Button
                      variant="secondary"
                      onClick={() => setAction({ kind: "deprecate", version })}
                    >
                      Deprecate
                    </Button>
                  ) : null}
                  {version.lifecycle === "Deprecated" ? (
                    <Button
                      variant="danger"
                      onClick={() => setAction({ kind: "retire", version })}
                    >
                      Retire
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
          ))}
        </section>
      </div>
      {canManage ? (
        <div className="grid gap-6 xl:grid-cols-2">
          <form
            onSubmit={create}
            className={`rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} space-y-3 p-5`}
          >
            <h2
              className={`text-lg font-semibold ${themeClasses.text.heading}`}
            >
              Create profile root
            </h2>
            <LabeledInput
              label="Key"
              value={key}
              onChange={(event) => setKey(event.target.value)}
              required
            />
            <LabeledInput
              label="Display name"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              required
            />
            <LabeledInput
              label="Description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
            <Button type="submit" disabled={loading || !spaceId || !domainId}>
              Create profile
            </Button>
          </form>
          <section
            className={`rounded-xl border ${themeClasses.border.default} ${themeClasses.surface.panel} space-y-3 p-5`}
          >
            <h2
              className={`text-lg font-semibold ${themeClasses.text.heading}`}
            >
              Create immutable version
            </h2>
            <Text intent="muted">
              Edit the generic typed draft. Index, embedding, inference, budget,
              and graph identities are resolved and fingerprint-pinned by the
              daemon.
            </Text>
            <LabeledInput
              label="Version draft (JSON)"
              value={versionDraft}
              onChange={(event) => setVersionDraft(event.target.value)}
            />
            <Button disabled={loading || !selectedId} onClick={createVersion}>
              Create version
            </Button>
          </section>
        </div>
      ) : null}
      {action ? (
        <ConfirmationDialog
          eyebrow="Search Profile lifecycle"
          title={`${action.kind} ${action.version?.searchProfileVersionId || selectedId}`}
          intent={
            action.kind === "delete" || action.kind === "retire"
              ? "danger"
              : "default"
          }
          loading={loading}
          confirmLabel={
            action.kind === "activate" || action.kind === "reactivate"
              ? "Apply validated plan"
              : "Confirm lifecycle action"
          }
          onCancel={() => {
            setAction(null);
            setValidation(null);
          }}
          onConfirm={confirm}
        >
          {validation ? (
            <span>
              Validation plan {validation.validationPlanId} is{" "}
              {validation.valid ? "valid" : "invalid"}, expires{" "}
              {validation.expireTime}, and pins {validation.dependencies.length}{" "}
              dependencies. {validation.diagnostics.join("; ")}
            </span>
          ) : (
            <span>
              This explicit operator action uses the current server ETag and
              fails closed if the resource changed.
            </span>
          )}
        </ConfirmationDialog>
      ) : null}
    </div>
  );
}
type LabeledInputProps = ComponentProps<typeof Input> & { label: string };
function LabeledInput({ label, ...props }: LabeledInputProps) {
  return (
    <label className={`space-y-1 text-sm ${themeClasses.text.body}`}>
      <span>{label}</span>
      <Input {...props} />
    </label>
  );
}
