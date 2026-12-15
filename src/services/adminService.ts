import { invoke as tauriInvoke } from "@tauri-apps/api/core";
import type {
  ActivityEventInfo,
  GetActivityEventInput,
  ListActivityEventsInput,
  ListActivityEventsResponseInfo,
} from "../types/activity";
import type {
  AutomationActionInput,
  AutomationDefinitionInfo,
  AutomationDefinitionInput,
  DomainAutomationInput,
  GetAutomationRunInput,
  ListAutomationInvocationsInput,
  ListAutomationInvocationsResponseInfo,
  ListAutomationsResponseInfo,
  AutomationRunInfo,
  UpdateAutomationInput,
  ValidateAutomationInfo,
  GraphProcedureActionInput,
  GraphProcedureControlInput,
  GraphProcedureControlResponseInfo,
  GraphProcedureInfo,
  ListGraphProceduresResponseInfo,
  GraphAutomationBindingActionInput,
  GraphAutomationBindingInfo,
  ListGraphAutomationBindingsResponseInfo,
} from "../types/automations";
import type {
  GetProcedureInferenceAttemptInput,
  ListProcedureInferenceAttemptChangesInput,
  ListProcedureInferenceAttemptChangesResponseInfo,
  ListProcedureInferenceAttemptsInput,
  ListProcedureInferenceAttemptsResponseInfo,
  ProcedureInferenceAttemptInfo,
} from "../types/procedureInference";
import type {
  ApplyRepositoryRetentionInput,
  BackupPolicyInfo,
  BackupRepositoryInfo,
  BackupRepositoryInput,
  CancelBackupOperationInput,
  CancelBackupOperationResponse,
  DeleteBackupRepositoryResponse,
  DeleteBackupSetInput,
  DeleteBackupSetResponse,
  GetBackupObservabilityInput,
  GetBackupObservabilityResponse,
  GetBackupOperationInput,
  GetBackupOperationResponse,
  ListBackupOperationsInput,
  ListBackupOperationsResponse,
  ListBackupRepositoriesInput,
  ListBackupRepositoriesResponse,
  ListBackupSetsInput,
  ListBackupSetsResponse,
  PlanRepositoryRetentionInput,
  PlanRestoreInput,
  PlanRestoreResponse,
  RepositoryRetentionResponse,
  StartBackupInput,
  StartBackupResponse,
  ValidateBackupRepositoryInput,
  ValidateBackupRepositoryResponse,
  ValidateBackupSetInput,
  ValidateBackupSetResponse,
} from "../types/backups";
import type {
  GetMyAccessInput,
  GrantPrincipalCapabilityInput,
  GrantPrincipalCapabilityResponse,
  GrantPrincipalRoleInput,
  GrantPrincipalRoleResponse,
  ListPrincipalCapabilitiesResponse,
  ListPrincipalRolesResponse,
  MyAccessInfo,
  RevokePrincipalCapabilityInput,
  RevokePrincipalCapabilityResponse,
  RevokePrincipalRoleInput,
  RevokePrincipalRoleResponse,
  SetPrincipalCapabilitiesForScopeInput,
  SetPrincipalCapabilitiesForScopeResponse,
  SetPrincipalRolesForScopeInput,
  SetPrincipalRolesForScopeResponse,
} from "../types/access";
import type {
  AppError,
  AppErrorKind,
  AppErrorSeverity,
  ConnectionDiagnosticsResponse,
  LoginInput,
  PrincipalSession,
} from "../types/auth";
import type {
  CancelRetrievalMaintenanceInput,
  DeleteIndexInput,
  IndexGenerationInfo,
  IndexInfo,
  IndexVersionInfo,
  ListIndexGenerationsInput,
  ListIndexesInput,
  ListIndexVersionsInput,
  ListRetrievalMaintenanceOperationsInput,
  ManageIndexVersionInput,
  RetrievalGenerationInput,
  RetrievalMaintenanceInput,
  RetrievalMaintenanceOperationInfo,
  RetrievalMaintenanceStatusInfo,
  RetrievalMaintenanceValidationInfo,
} from "../types/indexes";
import type {
  ContinueExactRetrievalInput,
  ContinueSearchProfileInput,
  ExecuteExactRetrievalInput,
  ExecuteSearchProfileInput,
  ExplainRetrievalInfo,
  RetrievalPageInfo,
} from "../types/retrieval";
import type {
  CreateSearchProfileInput,
  CreateSearchProfileVersionInput,
  DeleteSearchProfileInput,
  SearchProfileInfo,
  SearchProfileScopeInput,
  SearchProfileValidationInfo,
  SearchProfileVersionActionInput,
  SearchProfileVersionInfo,
} from "../types/searchProfiles";
import type {
  BlobAttachmentResponse,
  ClientQueryLoginInput,
  ClientQuerySessionInfo,
  CreateBlobAttachmentInput,
  ExecuteGqlInput,
  ExecuteGqlResponse,
  ExecuteGqlScriptInput,
  ExecuteGqlScriptResponse,
  ExplainGqlInput,
  ExplainGqlResponse,
  ExecuteGraphQueryInput,
  ExecuteGraphQueryResponse,
} from "../types/clientQuery";
import type {
  ClusterHealthInfo,
  ClusterRuntimeStatusInfo,
  ClusterSpaceDistributionInfo,
  ClusterStatusInfo,
  GraphConsistencyInput,
  GraphConsistencyReport,
  GraphForensicExportInput,
  GraphForensicExportResponse,
  ListClusterMembersResponse,
  ListRaftGroupsResponse,
  LocalGraphConsistencyResponse,
  LookupSpaceRouteInput,
  LookupSpaceRouteResult,
} from "../types/cluster";
import type { ListDomainsInput, ListDomainsResponse } from "../types/domains";
import type {
  ApplyInferencePackageResponse,
  CreateCredentialGrantInput,
  CreateCredentialInput,
  CreateInferencePolicyInput,
  CreateInferenceProfileInput,
  CreatePhase3CredentialInput,
  CredentialGrantActionInput,
  CredentialGrantResponse,
  CredentialResponse,
  CredentialStatusInput,
  DeleteCredentialGrantResponse,
  DeleteCredentialInput,
  DeletePhase3CredentialInput,
  DeletePhase3CredentialResponse,
  DeleteCredentialResponse,
  DeleteInferencePolicyResponse,
  InferencePackageDocument,
  InferencePolicyActionInput,
  InferencePolicyResponse,
  InferenceProfileActionInput,
  InferenceProfileResponse,
  ListCredentialGrantsInput,
  ListCredentialGrantsResponse,
  ListCredentialsInput,
  ListCredentialsResponse,
  ListInferencePackagesInput,
  ListInferencePackagesResponse,
  ListManagedInferenceAttemptsInput,
  ListManagedInferenceAttemptsResponse,
  Phase3ControlPlaneInput,
  Phase3ControlPlaneResponse,
  Phase3CredentialSummary,
  ListInferencePoliciesInput,
  ListInferencePoliciesResponse,
  ListInferenceProfilesInput,
  ListInferenceProfilesResponse,
  ListModelEndpointCapabilitiesInput,
  ListModelEndpointCapabilitiesResponse,
  ListModelEndpointsInput,
  ListModelEndpointsResponse,
  ListModelsInput,
  ListModelsResponse,
  ListUsageEventsInput,
  ListUsageEventsResponse,
  ListVectorStoresInput,
  ListVectorStoresResponse,
  RotateCredentialInput,
  RotatePhase3CredentialInput,
  SetPhase3CredentialStatusInput,
  SummarizeUsageInput,
  SummarizeUsageResponse,
} from "../types/inference";
import type {
  CreateManagedInferenceAuthorizationPolicyInput,
  CreateManagedInferenceCredentialGrantInput,
  ListManagedInferenceAuthorizationInput,
  ManagedInferenceAuthorizationActionInput,
  ManagedInferenceAuthorizationPolicyInfo,
  ManagedInferenceCredentialGrantInfo,
} from "../types/inferenceAuthorization";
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
} from "../types/inferenceBudgets";
import type {
  CreateManagedInferenceCatalogResourceInput,
  CreateManagedInferenceCatalogVersionInput,
  ManageInferenceCatalogVersionInput,
  ManagedInferenceCatalogMutationResponse,
  ManagedInferenceCatalogResourceInfo,
  ManagedInferenceCatalogScopeInput,
  ManagedInferenceCatalogVersionInfo,
  ManagedInferenceCatalogVersionsInput,
} from "../types/inferenceCatalog";
import type {
  CreateManagedInferenceProfileInput,
  CreateManagedInferenceProfileVersionInput,
  DeleteManagedInferenceProfileInput,
  InferenceProfileOperationInfo,
  InferenceProfileUsageInfo,
  ListManagedInferenceProfilesInput,
  ManagedInferenceProfileInfo,
  ManagedInferenceProfileUsageInput,
  ManagedInferenceProfileVersionActionInput,
  ManagedInferenceProfileVersionInfo,
  ManagedInferenceProfileVersionMutationResponse,
  ManagedInferenceProfileVersionsInput,
} from "../types/inferenceProfiles";
import type {
  AnalyzerOperationInfo,
  AnalyzerUsageInfo,
  CreateManagedAnalyzerInput,
  CreateManagedAnalyzerVersionInput,
  DeleteManagedAnalyzerInput,
  ListManagedAnalyzersInput,
  ManagedAnalyzerInfo,
  ManagedAnalyzerVersionActionInput,
  ManagedAnalyzerVersionInfo,
  ManagedAnalyzerVersionMutationResponse,
  ManagedAnalyzerVersionsInput,
  ManagedAnalyzerUsageInput,
} from "../types/analyzers";
import type {
  CreateManagedEmbeddingDefinitionInput,
  CreateManagedEmbeddingDefinitionVersionInput,
  DeleteManagedEmbeddingDefinitionInput,
  EmbeddingDefinitionOperationInfo,
  EmbeddingDefinitionUsageInfo,
  ListManagedEmbeddingDefinitionsInput,
  ManagedEmbeddingDefinitionInfo,
  ManagedEmbeddingDefinitionUsageInput,
  ManagedEmbeddingDefinitionVersionActionInput,
  ManagedEmbeddingDefinitionVersionInfo,
  ManagedEmbeddingDefinitionVersionMutationResponse,
  ManagedEmbeddingDefinitionVersionsInput,
} from "../types/embeddingDefinitions";
import type {
  EmbeddingExportInfo,
  EmbeddingScopeInput,
  EmbeddingSetActionInput,
  EmbeddingSetInfo,
  ExportEmbeddingSetInput,
  DerivedDataWorkInfo,
  ListEmbeddingSetsInput,
  StartDerivedEmbeddingUploadInput,
  UploadEmbeddingBatchInput,
} from "../types/embeddingSets";
import type {
  CreateManagedEmbeddingTypeInput,
  EmbeddingTypeOperationInfo,
  ListManagedEmbeddingTypesInput,
  ManagedEmbeddingTypeActionInput,
  ManagedEmbeddingTypeClaimInfo,
  ManagedEmbeddingTypeClaimsInput,
  ManagedEmbeddingTypeInfo,
  ManagedEmbeddingTypeMutationResponse,
  ReconcileManagedEmbeddingTypeClaimsInput,
  UpdateManagedEmbeddingTypeInput,
} from "../types/embeddingTypes";
import type {
  ApplyDomainSchemaPlanInput,
  ApplyDomainSchemaPlanResponse,
  DeleteDomainSchemaInput,
  GetDomainSchemaInput,
  DomainSchemaInfo,
  PlanDomainSchemaResponse,
  SchemaDraftInput,
  ValidateDomainSchemaResponse,
} from "../types/schemas";
import type {
  LexicalIndexScopeInput,
  LexicalIndexStatus,
  LexicalSearchInput,
  LexicalSearchResponse,
  RebuildLexicalIndexInput,
  RebuildLexicalIndexResponse,
} from "../types/lexical";
import type {
  CreateSemanticRuleInput,
  CreateSemanticRuleResponse,
  DeleteSemanticRuleInput,
  DeleteSemanticRuleResponse,
  GetSemanticRuleInput,
  GetSemanticRuleResponse,
  ListSemanticRulesInput,
  ListSemanticRulesResponse,
  SemanticSearchInput,
  SemanticSearchResponse,
  SetSemanticRuleEnabledInput,
  SetSemanticRuleEnabledResponse,
  UpdateSemanticRuleInput,
  UpdateSemanticRuleResponse,
  ValidateSemanticRuleInput,
  ValidateSemanticRuleResponse,
} from "../types/semantic";
import type {
  AnalyzeSemanticDirtyWorkInput,
  AnalyzeSemanticDirtyWorkResponse,
  BackfillSemanticRuleInput,
  BackfillSemanticRuleResponse,
  GetSemanticMaintenanceStatusInput,
  GetSemanticReliabilityStatusInput,
  GetSemanticReliabilityStatusResponse,
  ListSemanticMaintenanceWorkInput,
  ListSemanticMaintenanceWorkResponse,
  ProcessSemanticDirtyWorkInput,
  ProcessSemanticDirtyWorkResponse,
  RebuildSemanticRuleInput,
  RebuildSemanticRuleResponse,
  SemanticMaintenanceStatusInfo,
  SemanticMaintenanceWorkActionInput,
  SemanticMaintenanceWorkItemInfo,
} from "../types/semanticMaintenance";
import type {
  CreateSpaceInput,
  CreateSpaceResponse,
  DeleteSpaceResponse,
  ListSpacesInput,
  ListSpacesResponse,
  SpaceInfo,
} from "../types/spaces";
import type {
  CreatePrincipalInput,
  DeletePrincipalInput,
  DisablePrincipalInput,
  ListPrincipalSessionsInput,
  ListPrincipalSessionsResponse,
  ListPrincipalsInput,
  ListPrincipalsResponse,
  PrincipalInfo,
  RevokePrincipalSessionInput,
  RevokePrincipalSessionsResponse,
  SetPrincipalPasswordInput,
} from "../types/users";
import type {
  BatchGetUsageInput,
  BatchGetUsageResponseInfo,
  GetUsageAccountingHealthInput,
  GetUsageInput,
  ListUsageInput,
  ListUsageResponseInfo,
  UsageAccountingHealthInfo,
  UsageSnapshotInfo,
} from "../types/usage";

export const AUTH_EXPIRED_EVENT = "mycel-console:auth-expired";

type InvokeArgs = Record<string, unknown>;

export async function invokeAdminCommand<T>(
  command: string,
  args?: InvokeArgs,
): Promise<T> {
  try {
    return args === undefined
      ? await tauriInvoke<T>(command)
      : await tauriInvoke<T>(command, args);
  } catch (err) {
    if (shouldEmitAuthExpired(command, err) && typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent(AUTH_EXPIRED_EVENT, {
          detail: { message: adminServiceErrorMessage(err) },
        }),
      );
    }
    throw err;
  }
}

const invoke = invokeAdminCommand;

function shouldEmitAuthExpired(command: string, err: unknown): boolean {
  if (
    [
      "admin_login",
      "admin_connection_diagnostics",
      "admin_whoami",
      "admin_logout",
    ].includes(command)
  )
    return false;
  return isAuthExpiredError(err);
}

export function isAuthExpiredError(err: unknown): boolean {
  const appError = normalizeAppError(err);
  const lower = `${appError.message} ${appError.detail || ""}`.toLowerCase();
  return (
    appError.kind === "authentication" ||
    lower.includes("unauthenticated") ||
    lower.includes("authorization token is expired") ||
    lower.includes("access token is expired") ||
    lower.includes("token is expired") ||
    lower.includes("refresh token")
  );
}

const appErrorKinds = new Set<AppErrorKind>([
  "validation",
  "connectivity",
  "authentication",
  "authorization",
  "not_found",
  "conflict",
  "rate_limited",
  "unavailable",
  "timeout",
  "internal",
  "unknown",
]);
const appErrorSeverities = new Set<AppErrorSeverity>([
  "info",
  "warning",
  "error",
]);

export function normalizeAppError(
  err: unknown,
  fallback = "Request failed",
): AppError {
  if (isAppErrorLike(err)) {
    const kind = appErrorKinds.has(err.kind as AppErrorKind)
      ? (err.kind as AppErrorKind)
      : "unknown";
    const severity = appErrorSeverities.has(err.severity as AppErrorSeverity)
      ? (err.severity as AppErrorSeverity)
      : defaultSeverity(kind);
    const structured = err as Partial<AppError>;
    return {
      kind,
      severity,
      message: nonEmptyString(err.message, fallback),
      detail: optionalString(err.detail),
      reason: optionalString(structured.reason),
      domain: optionalString(structured.domain),
      retryDisposition: optionalString(structured.retryDisposition),
      metadata: structured.metadata,
      resourceType: optionalString(structured.resourceType),
      resourceId: optionalString(structured.resourceId),
      revision: optionalString(structured.revision),
      retrieval: structured.retrieval,
      limit: structured.limit,
      inference: structured.inference,
      storageCompatibility: structured.storageCompatibility,
    };
  }
  return {
    kind: "unknown",
    severity: "error",
    message: nonEmptyString(adminServiceErrorMessage(err), fallback),
  };
}

function isAppErrorLike(err: unknown): err is {
  kind: unknown;
  severity: unknown;
  message: unknown;
  detail?: unknown;
} {
  return (
    typeof err === "object" &&
    err !== null &&
    "kind" in err &&
    "severity" in err &&
    "message" in err
  );
}

function defaultSeverity(kind: AppErrorKind): AppErrorSeverity {
  if (
    [
      "validation",
      "authentication",
      "authorization",
      "not_found",
      "conflict",
      "rate_limited",
    ].includes(kind)
  )
    return "warning";
  return "error";
}

function nonEmptyString(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

function adminServiceErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "string") return err;
  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
}

export async function login(input: LoginInput): Promise<PrincipalSession> {
  try {
    return await invoke<PrincipalSession>("admin_login", { input });
  } catch (err) {
    throw normalizeAppError(err, "Login failed");
  }
}

export async function connectionDiagnostics(
  input: LoginInput,
): Promise<ConnectionDiagnosticsResponse> {
  return invoke<ConnectionDiagnosticsResponse>("admin_connection_diagnostics", {
    input,
  });
}

export async function logout(): Promise<void> {
  await invoke<void>("admin_logout");
}

export async function clientQueryLogin(
  input: ClientQueryLoginInput,
): Promise<ClientQuerySessionInfo> {
  return invoke<ClientQuerySessionInfo>("admin_console_client_query_login", {
    input,
  });
}

export async function clientQueryLogout(): Promise<void> {
  return invoke<void>("admin_console_client_query_logout");
}

export async function getClientQuerySession(): Promise<ClientQuerySessionInfo | null> {
  return invoke<ClientQuerySessionInfo | null>(
    "admin_console_client_query_session",
  );
}

export async function executeGql(
  input: ExecuteGqlInput,
): Promise<ExecuteGqlResponse> {
  return invoke<ExecuteGqlResponse>("admin_console_execute_gql", { input });
}

export async function explainGql(
  input: ExplainGqlInput,
): Promise<ExplainGqlResponse> {
  return invoke<ExplainGqlResponse>("admin_console_explain_gql", { input });
}

export async function executeGqlScript(
  input: ExecuteGqlScriptInput,
): Promise<ExecuteGqlScriptResponse> {
  return invoke<ExecuteGqlScriptResponse>("admin_console_execute_gql_script", {
    input,
  });
}

export async function executeGraphQuery(
  input: ExecuteGraphQueryInput,
): Promise<ExecuteGraphQueryResponse> {
  return invoke<ExecuteGraphQueryResponse>(
    "admin_console_execute_graph_query",
    { input },
  );
}

export async function createBlobAttachment(
  input: CreateBlobAttachmentInput,
): Promise<BlobAttachmentResponse> {
  return invoke<BlobAttachmentResponse>(
    "admin_console_create_blob_attachment",
    {
      input,
    },
  );
}

export async function whoAmI(): Promise<PrincipalSession | null> {
  return invoke<PrincipalSession | null>("admin_whoami");
}

export async function getMyAccess(
  input: GetMyAccessInput = {},
): Promise<MyAccessInfo> {
  return invoke<MyAccessInfo>("admin_get_my_access", { input });
}

export async function getClusterStatus(): Promise<ClusterStatusInfo> {
  return invoke<ClusterStatusInfo>("admin_get_cluster_status");
}

export async function getClusterRuntimeStatus(): Promise<ClusterRuntimeStatusInfo> {
  return invoke<ClusterRuntimeStatusInfo>("admin_get_cluster_runtime_status");
}

export async function listRaftGroups(): Promise<ListRaftGroupsResponse> {
  return invoke<ListRaftGroupsResponse>("admin_list_raft_groups");
}

export async function lookupSpaceRoute(
  input: LookupSpaceRouteInput,
): Promise<LookupSpaceRouteResult> {
  return invoke<LookupSpaceRouteResult>("admin_lookup_space_route", { input });
}

export async function getClusterSpaceDistribution(
  runtime: ClusterRuntimeStatusInfo,
): Promise<ClusterSpaceDistributionInfo> {
  const partitionCount = Math.max(0, runtime.raftPartitionCount || 0);
  const partitions = Array.from(
    { length: partitionCount },
    (_, partitionId) => ({ partitionId, spaceCount: 0 }),
  );
  const nodeMap = new Map<
    number,
    {
      nodeId: number;
      label: string;
      leaderSpaceCount: number;
      replicaSpaceCount: number;
    }
  >();
  const ensureNode = (nodeId: number) => {
    const existing = nodeMap.get(nodeId);
    if (existing) return existing;
    const addr = runtime.raftNodeAddrs[nodeId - 1];
    const node = {
      nodeId,
      label: addr ? `${nodeId} (${addr})` : String(nodeId),
      leaderSpaceCount: 0,
      replicaSpaceCount: 0,
    };
    nodeMap.set(nodeId, node);
    return node;
  };
  for (
    let nodeId = 1;
    nodeId <= (runtime.raftNodeCount || runtime.raftNodeAddrs.length || 0);
    nodeId += 1
  ) {
    ensureNode(nodeId);
  }

  let pageToken = "";
  let totalSpaces = 0;
  let routedSpaces = 0;
  let unavailableRoutes = 0;
  do {
    const page = await listSpaces({
      pageSize: 500,
      pageToken,
      includeArchived: false,
    });
    for (const space of page.spaces) {
      totalSpaces += 1;
      try {
        const route = await lookupSpaceRoute({ spaceId: space.spaceId });
        routedSpaces += 1;
        if (route.partitionId >= partitions.length) {
          for (
            let partitionId = partitions.length;
            partitionId <= route.partitionId;
            partitionId += 1
          ) {
            partitions.push({ partitionId, spaceCount: 0 });
          }
        }
        partitions[route.partitionId].spaceCount += 1;
        if (route.leaderNodeId)
          ensureNode(route.leaderNodeId).leaderSpaceCount += 1;
        route.replicaNodeIds.forEach((nodeId) => {
          ensureNode(nodeId).replicaSpaceCount += 1;
        });
      } catch {
        unavailableRoutes += 1;
      }
    }
    pageToken = page.nextPageToken || "";
  } while (pageToken);

  const counts = partitions.map((partition) => partition.spaceCount);
  const maxPartitionSpaces = counts.length ? Math.max(...counts) : 0;
  const minPartitionSpaces = counts.length ? Math.min(...counts) : 0;
  const partitionsUsed = partitions.filter(
    (partition) => partition.spaceCount > 0,
  ).length;
  const skewRatio =
    minPartitionSpaces > 0
      ? maxPartitionSpaces / minPartitionSpaces
      : maxPartitionSpaces > 0
        ? maxPartitionSpaces
        : 0;

  return {
    totalSpaces,
    routedSpaces,
    unavailableRoutes,
    partitionsUsed,
    partitionCount: partitions.length,
    maxPartitionSpaces,
    minPartitionSpaces,
    skewRatio,
    partitions,
    nodes: Array.from(nodeMap.values()).sort((a, b) => a.nodeId - b.nodeId),
  };
}

export async function getLocalGraphConsistency(
  input: GraphConsistencyInput,
): Promise<LocalGraphConsistencyResponse> {
  return invoke<LocalGraphConsistencyResponse>(
    "admin_get_local_graph_consistency",
    { input },
  );
}

export async function getGraphConsistencyReport(
  input: GraphConsistencyInput,
): Promise<GraphConsistencyReport> {
  return invoke<GraphConsistencyReport>("admin_get_graph_consistency_report", {
    input,
  });
}

export async function getLocalGraphForensicExport(
  input: GraphForensicExportInput,
): Promise<GraphForensicExportResponse> {
  return invoke<GraphForensicExportResponse>(
    "admin_get_local_graph_forensic_export",
    { input },
  );
}

export async function listClusterMembers(): Promise<ListClusterMembersResponse> {
  return invoke<ListClusterMembersResponse>("admin_list_cluster_members");
}

export async function getClusterHealth(): Promise<ClusterHealthInfo> {
  return invoke<ClusterHealthInfo>("admin_get_cluster_health");
}

export async function listActivityEvents(
  input: ListActivityEventsInput = {},
): Promise<ListActivityEventsResponseInfo> {
  return invoke<ListActivityEventsResponseInfo>("admin_list_activity_events", {
    input,
  });
}

export async function getActivityEvent(
  input: GetActivityEventInput,
): Promise<ActivityEventInfo> {
  return invoke<ActivityEventInfo>("admin_get_activity_event", { input });
}

export async function listPrincipals(
  input: ListPrincipalsInput = {},
): Promise<ListPrincipalsResponse> {
  return invoke<ListPrincipalsResponse>("admin_list_principals", { input });
}

export async function getPrincipal(
  principalId: string,
): Promise<PrincipalInfo> {
  return invoke<PrincipalInfo>("admin_get_principal", { principalId });
}

export async function listPrincipalRoles(
  principalId: string,
): Promise<ListPrincipalRolesResponse> {
  return invoke<ListPrincipalRolesResponse>("admin_list_principal_roles", {
    principalId,
  });
}

export async function listPrincipalCapabilities(
  principalId: string,
): Promise<ListPrincipalCapabilitiesResponse> {
  return invoke<ListPrincipalCapabilitiesResponse>(
    "admin_list_principal_capabilities",
    { principalId },
  );
}

export async function grantPrincipalRole(
  input: GrantPrincipalRoleInput,
): Promise<GrantPrincipalRoleResponse> {
  return invoke<GrantPrincipalRoleResponse>("admin_grant_principal_role", {
    input,
  });
}

export async function revokePrincipalRole(
  input: RevokePrincipalRoleInput,
): Promise<RevokePrincipalRoleResponse> {
  return invoke<RevokePrincipalRoleResponse>("admin_revoke_principal_role", {
    input,
  });
}

export async function setPrincipalRolesForScope(
  input: SetPrincipalRolesForScopeInput,
): Promise<SetPrincipalRolesForScopeResponse> {
  return invoke<SetPrincipalRolesForScopeResponse>(
    "admin_set_principal_roles_for_scope",
    { input },
  );
}

export async function grantPrincipalCapability(
  input: GrantPrincipalCapabilityInput,
): Promise<GrantPrincipalCapabilityResponse> {
  return invoke<GrantPrincipalCapabilityResponse>(
    "admin_grant_principal_capability",
    { input },
  );
}

export async function revokePrincipalCapability(
  input: RevokePrincipalCapabilityInput,
): Promise<RevokePrincipalCapabilityResponse> {
  return invoke<RevokePrincipalCapabilityResponse>(
    "admin_revoke_principal_capability",
    { input },
  );
}

export async function setPrincipalCapabilitiesForScope(
  input: SetPrincipalCapabilitiesForScopeInput,
): Promise<SetPrincipalCapabilitiesForScopeResponse> {
  return invoke<SetPrincipalCapabilitiesForScopeResponse>(
    "admin_set_principal_capabilities_for_scope",
    { input },
  );
}

export async function listPrincipalSessions(
  input: ListPrincipalSessionsInput,
): Promise<ListPrincipalSessionsResponse> {
  return invoke<ListPrincipalSessionsResponse>(
    "admin_list_principal_sessions",
    { input },
  );
}

export async function listSpaces(
  input: ListSpacesInput = {},
): Promise<ListSpacesResponse> {
  return invoke<ListSpacesResponse>("admin_list_spaces", { input });
}

export async function getSpace(spaceId: string): Promise<SpaceInfo> {
  return invoke<SpaceInfo>("admin_get_space", { spaceId });
}

export async function createSpace(
  input: CreateSpaceInput,
): Promise<CreateSpaceResponse> {
  return invoke<CreateSpaceResponse>("admin_create_space", { input });
}

export async function deleteSpace(
  spaceId: string,
): Promise<DeleteSpaceResponse> {
  return invoke<DeleteSpaceResponse>("admin_delete_space", { spaceId });
}

export async function getUsage(
  input: GetUsageInput,
): Promise<UsageSnapshotInfo> {
  return invoke<UsageSnapshotInfo>("admin_get_usage", { input });
}

export async function batchGetUsage(
  input: BatchGetUsageInput,
): Promise<BatchGetUsageResponseInfo> {
  return invoke<BatchGetUsageResponseInfo>("admin_batch_get_usage", { input });
}

export async function listUsage(
  input: ListUsageInput = {},
): Promise<ListUsageResponseInfo> {
  return invoke<ListUsageResponseInfo>("admin_list_usage", { input });
}

export async function getUsageAccountingHealth(
  input: GetUsageAccountingHealthInput = {},
): Promise<UsageAccountingHealthInfo> {
  return invoke<UsageAccountingHealthInfo>(
    "admin_get_usage_accounting_health",
    { input },
  );
}

export async function listDomains(
  input: ListDomainsInput,
): Promise<ListDomainsResponse> {
  return invoke<ListDomainsResponse>("admin_list_domains", { input });
}

export async function getDomainSchema(
  input: GetDomainSchemaInput,
): Promise<DomainSchemaInfo> {
  return invoke<DomainSchemaInfo>("admin_get_domain_schema", { input });
}

export async function validateDomainSchema(
  input: SchemaDraftInput,
): Promise<ValidateDomainSchemaResponse> {
  return invoke<ValidateDomainSchemaResponse>("admin_validate_domain_schema", {
    input,
  });
}

export async function planDomainSchema(
  input: SchemaDraftInput,
): Promise<PlanDomainSchemaResponse> {
  return invoke<PlanDomainSchemaResponse>("admin_plan_domain_schema", {
    input,
  });
}

export async function applyDomainSchemaPlan(
  input: ApplyDomainSchemaPlanInput,
): Promise<ApplyDomainSchemaPlanResponse> {
  return invoke<ApplyDomainSchemaPlanResponse>(
    "admin_apply_domain_schema_plan",
    { input },
  );
}

export async function deleteDomainSchema(
  input: DeleteDomainSchemaInput,
): Promise<void> {
  return invoke<void>("admin_delete_domain_schema", { input });
}

export async function listAutomations(
  input: DomainAutomationInput,
): Promise<ListAutomationsResponseInfo> {
  return invoke<ListAutomationsResponseInfo>("admin_list_automations", {
    input,
  });
}

export async function getAutomation(
  input: AutomationActionInput,
): Promise<AutomationDefinitionInfo> {
  return invoke<AutomationDefinitionInfo>("admin_get_automation", { input });
}

export async function validateAutomation(
  input: AutomationDefinitionInput,
): Promise<ValidateAutomationInfo> {
  return invoke<ValidateAutomationInfo>("admin_validate_automation", { input });
}

export async function createAutomation(
  input: AutomationDefinitionInput,
): Promise<AutomationDefinitionInfo> {
  return invoke<AutomationDefinitionInfo>("admin_create_automation", { input });
}

export async function updateAutomation(
  input: UpdateAutomationInput,
): Promise<AutomationDefinitionInfo> {
  return invoke<AutomationDefinitionInfo>("admin_update_automation", { input });
}

export async function deleteAutomation(
  input: AutomationActionInput,
): Promise<void> {
  return invoke<void>("admin_delete_automation", { input });
}

export async function enableAutomation(
  input: AutomationActionInput,
): Promise<AutomationDefinitionInfo> {
  return invoke<AutomationDefinitionInfo>("admin_enable_automation", { input });
}

export async function disableAutomation(
  input: AutomationActionInput,
): Promise<AutomationDefinitionInfo> {
  return invoke<AutomationDefinitionInfo>("admin_disable_automation", {
    input,
  });
}

export async function listAutomationInvocations(
  input: ListAutomationInvocationsInput,
): Promise<ListAutomationInvocationsResponseInfo> {
  return invoke<ListAutomationInvocationsResponseInfo>(
    "admin_list_automation_invocations",
    { input },
  );
}

export async function getAutomationRun(
  input: GetAutomationRunInput,
): Promise<AutomationRunInfo> {
  return invoke<AutomationRunInfo>("admin_get_automation_run", { input });
}

export async function getProcedureInferenceAttempt(
  input: GetProcedureInferenceAttemptInput,
): Promise<ProcedureInferenceAttemptInfo> {
  return invoke<ProcedureInferenceAttemptInfo>(
    "admin_get_procedure_inference_attempt",
    { input },
  );
}

export async function listProcedureInferenceAttempts(
  input: ListProcedureInferenceAttemptsInput,
): Promise<ListProcedureInferenceAttemptsResponseInfo> {
  return invoke<ListProcedureInferenceAttemptsResponseInfo>(
    "admin_list_procedure_inference_attempts",
    { input },
  );
}

export async function listProcedureInferenceAttemptChanges(
  input: ListProcedureInferenceAttemptChangesInput,
): Promise<ListProcedureInferenceAttemptChangesResponseInfo> {
  return invoke<ListProcedureInferenceAttemptChangesResponseInfo>(
    "admin_list_procedure_inference_attempt_changes",
    { input },
  );
}

export async function listGraphProcedures(
  input: DomainAutomationInput,
): Promise<ListGraphProceduresResponseInfo> {
  return invoke<ListGraphProceduresResponseInfo>(
    "admin_list_graph_procedures",
    { input },
  );
}

export async function getGraphProcedure(
  input: GraphProcedureActionInput,
): Promise<GraphProcedureInfo> {
  return invoke<GraphProcedureInfo>("admin_get_graph_procedure", { input });
}

export async function enableGraphProcedure(
  input: GraphProcedureControlInput,
): Promise<GraphProcedureControlResponseInfo> {
  return invoke<GraphProcedureControlResponseInfo>(
    "admin_enable_graph_procedure",
    { input },
  );
}

export async function disableGraphProcedure(
  input: GraphProcedureControlInput,
): Promise<GraphProcedureControlResponseInfo> {
  return invoke<GraphProcedureControlResponseInfo>(
    "admin_disable_graph_procedure",
    { input },
  );
}

export async function listGraphAutomationBindings(
  input: DomainAutomationInput,
): Promise<ListGraphAutomationBindingsResponseInfo> {
  return invoke<ListGraphAutomationBindingsResponseInfo>(
    "admin_list_graph_automation_bindings",
    { input },
  );
}

export async function getGraphAutomationBinding(
  input: GraphAutomationBindingActionInput,
): Promise<GraphAutomationBindingInfo> {
  return invoke<GraphAutomationBindingInfo>(
    "admin_get_graph_automation_binding",
    { input },
  );
}

export async function enableGraphAutomationBinding(
  input: GraphAutomationBindingActionInput,
): Promise<GraphAutomationBindingInfo> {
  return invoke<GraphAutomationBindingInfo>(
    "admin_enable_graph_automation_binding",
    { input },
  );
}

export async function disableGraphAutomationBinding(
  input: GraphAutomationBindingActionInput,
): Promise<GraphAutomationBindingInfo> {
  return invoke<GraphAutomationBindingInfo>(
    "admin_disable_graph_automation_binding",
    { input },
  );
}

export async function listSemanticRules(
  input: ListSemanticRulesInput,
): Promise<ListSemanticRulesResponse> {
  return invoke<ListSemanticRulesResponse>("admin_list_semantic_rules", {
    input,
  });
}

export async function getSemanticRule(
  input: GetSemanticRuleInput,
): Promise<GetSemanticRuleResponse> {
  return invoke<GetSemanticRuleResponse>("admin_get_semantic_rule", { input });
}

export async function validateSemanticRule(
  input: ValidateSemanticRuleInput,
): Promise<ValidateSemanticRuleResponse> {
  return invoke<ValidateSemanticRuleResponse>("admin_validate_semantic_rule", {
    input,
  });
}

export async function createSemanticRule(
  input: CreateSemanticRuleInput,
): Promise<CreateSemanticRuleResponse> {
  return invoke<CreateSemanticRuleResponse>("admin_create_semantic_rule", {
    input,
  });
}

export async function updateSemanticRule(
  input: UpdateSemanticRuleInput,
): Promise<UpdateSemanticRuleResponse> {
  return invoke<UpdateSemanticRuleResponse>("admin_update_semantic_rule", {
    input,
  });
}

export async function setSemanticRuleEnabled(
  input: SetSemanticRuleEnabledInput,
): Promise<SetSemanticRuleEnabledResponse> {
  return invoke<SetSemanticRuleEnabledResponse>(
    "admin_set_semantic_rule_enabled",
    { input },
  );
}

export async function deleteSemanticRule(
  input: DeleteSemanticRuleInput,
): Promise<DeleteSemanticRuleResponse> {
  return invoke<DeleteSemanticRuleResponse>("admin_delete_semantic_rule", {
    input,
  });
}

export async function semanticSearch(
  input: SemanticSearchInput,
): Promise<SemanticSearchResponse> {
  return invoke<SemanticSearchResponse>("client_semantic_search", { input });
}

export async function lexicalSearch(
  input: LexicalSearchInput,
): Promise<LexicalSearchResponse> {
  return invoke<LexicalSearchResponse>("client_lexical_search", { input });
}

export async function getLexicalIndexStatus(
  input: LexicalIndexScopeInput,
): Promise<LexicalIndexStatus> {
  return invoke<LexicalIndexStatus>("client_get_lexical_index_status", {
    input,
  });
}

export async function rebuildLexicalIndex(
  input: RebuildLexicalIndexInput,
): Promise<RebuildLexicalIndexResponse> {
  return invoke<RebuildLexicalIndexResponse>("admin_rebuild_lexical_index", {
    input,
  });
}

export async function getSemanticMaintenanceStatus(
  input: GetSemanticMaintenanceStatusInput,
): Promise<SemanticMaintenanceStatusInfo> {
  return invoke<SemanticMaintenanceStatusInfo>(
    "admin_get_semantic_maintenance_status",
    { input },
  );
}

export async function getSemanticReliabilityStatus(
  input: GetSemanticReliabilityStatusInput,
): Promise<GetSemanticReliabilityStatusResponse> {
  return invoke<GetSemanticReliabilityStatusResponse>(
    "admin_get_semantic_reliability_status",
    { input },
  );
}

export async function rebuildSemanticRule(
  input: RebuildSemanticRuleInput,
): Promise<RebuildSemanticRuleResponse> {
  try {
    return await invoke<RebuildSemanticRuleResponse>(
      "admin_rebuild_semantic_rule",
      { input },
    );
  } catch (err) {
    throw normalizeAppError(err, "Failed to rebuild semantic rule");
  }
}

export async function listSemanticMaintenanceWork(
  input: ListSemanticMaintenanceWorkInput,
): Promise<ListSemanticMaintenanceWorkResponse> {
  return invoke<ListSemanticMaintenanceWorkResponse>(
    "admin_list_semantic_maintenance_work",
    { input },
  );
}

export async function analyzeSemanticDirtyWork(
  input: AnalyzeSemanticDirtyWorkInput,
): Promise<AnalyzeSemanticDirtyWorkResponse> {
  return invoke<AnalyzeSemanticDirtyWorkResponse>(
    "admin_analyze_semantic_dirty_work",
    { input },
  );
}

export async function processSemanticDirtyWork(
  input: ProcessSemanticDirtyWorkInput,
): Promise<ProcessSemanticDirtyWorkResponse> {
  return invoke<ProcessSemanticDirtyWorkResponse>(
    "admin_process_semantic_dirty_work",
    { input },
  );
}

export async function backfillSemanticRule(
  input: BackfillSemanticRuleInput,
): Promise<BackfillSemanticRuleResponse> {
  return invoke<BackfillSemanticRuleResponse>("admin_backfill_semantic_rule", {
    input,
  });
}

export async function retrySemanticMaintenanceWork(
  input: SemanticMaintenanceWorkActionInput,
): Promise<SemanticMaintenanceWorkItemInfo> {
  return invoke<SemanticMaintenanceWorkItemInfo>(
    "admin_retry_semantic_maintenance_work",
    { input },
  );
}

export async function cancelSemanticMaintenanceWork(
  input: SemanticMaintenanceWorkActionInput,
): Promise<SemanticMaintenanceWorkItemInfo> {
  return invoke<SemanticMaintenanceWorkItemInfo>(
    "admin_cancel_semantic_maintenance_work",
    { input },
  );
}

export async function createPrincipal(
  input: CreatePrincipalInput,
): Promise<PrincipalInfo> {
  return invoke<PrincipalInfo>("admin_create_principal", { input });
}

export async function disablePrincipal(
  input: DisablePrincipalInput,
): Promise<PrincipalInfo> {
  return invoke<PrincipalInfo>("admin_disable_principal", { input });
}

export async function enablePrincipal(
  principalId: string,
): Promise<PrincipalInfo> {
  return invoke<PrincipalInfo>("admin_enable_principal", { principalId });
}

export async function deletePrincipal(
  input: DeletePrincipalInput,
): Promise<PrincipalInfo> {
  return invoke<PrincipalInfo>("admin_delete_principal", { input });
}

export async function setPrincipalPassword(
  input: SetPrincipalPasswordInput,
): Promise<PrincipalInfo> {
  return invoke<PrincipalInfo>("admin_set_principal_password", { input });
}

export async function revokePrincipalSession(
  input: RevokePrincipalSessionInput,
): Promise<void> {
  await invoke<void>("admin_revoke_principal_session", { input });
}

export async function revokePrincipalSessions(
  principalId: string,
): Promise<RevokePrincipalSessionsResponse> {
  return invoke<RevokePrincipalSessionsResponse>(
    "admin_revoke_principal_sessions",
    { principalId },
  );
}

export async function getBackupPolicy(): Promise<BackupPolicyInfo> {
  return invoke<BackupPolicyInfo>("admin_get_backup_policy");
}

export async function updateBackupPolicy(
  input: BackupPolicyInfo,
): Promise<BackupPolicyInfo> {
  return invoke<BackupPolicyInfo>("admin_update_backup_policy", { input });
}

export async function listBackupRepositories(
  input: ListBackupRepositoriesInput = {},
): Promise<ListBackupRepositoriesResponse> {
  return invoke<ListBackupRepositoriesResponse>(
    "admin_list_backup_repositories",
    { input },
  );
}

export async function createBackupRepository(
  input: BackupRepositoryInput,
): Promise<BackupRepositoryInfo> {
  return invoke<BackupRepositoryInfo>("admin_create_backup_repository", {
    input,
  });
}

export async function updateBackupRepository(
  input: BackupRepositoryInput,
): Promise<BackupRepositoryInfo> {
  return invoke<BackupRepositoryInfo>("admin_update_backup_repository", {
    input,
  });
}

export async function validateBackupRepository(
  input: ValidateBackupRepositoryInput,
): Promise<ValidateBackupRepositoryResponse> {
  return invoke<ValidateBackupRepositoryResponse>(
    "admin_validate_backup_repository",
    { input },
  );
}

export async function deleteBackupRepository(
  input: ValidateBackupRepositoryInput,
): Promise<DeleteBackupRepositoryResponse> {
  return invoke<DeleteBackupRepositoryResponse>(
    "admin_delete_backup_repository",
    { input },
  );
}

export async function planRepositoryRetention(
  input: PlanRepositoryRetentionInput,
): Promise<RepositoryRetentionResponse> {
  return invoke<RepositoryRetentionResponse>(
    "admin_plan_repository_retention",
    {
      input,
    },
  );
}

export async function applyRepositoryRetention(
  input: ApplyRepositoryRetentionInput,
): Promise<RepositoryRetentionResponse> {
  return invoke<RepositoryRetentionResponse>(
    "admin_apply_repository_retention",
    { input },
  );
}

export async function getBackupObservability(
  input: GetBackupObservabilityInput = {},
): Promise<GetBackupObservabilityResponse> {
  return invoke<GetBackupObservabilityResponse>(
    "admin_get_backup_observability",
    { input },
  );
}

export async function planRestore(
  input: PlanRestoreInput,
): Promise<PlanRestoreResponse> {
  return invoke<PlanRestoreResponse>("admin_plan_restore", { input });
}

export async function startBackup(
  input: StartBackupInput,
): Promise<StartBackupResponse> {
  return invoke<StartBackupResponse>("admin_start_backup", { input });
}

export async function getBackupOperation(
  input: GetBackupOperationInput = {},
): Promise<GetBackupOperationResponse> {
  return invoke<GetBackupOperationResponse>("admin_get_backup_operation", {
    input,
  });
}

export async function cancelBackupOperation(
  input: CancelBackupOperationInput,
): Promise<CancelBackupOperationResponse> {
  return invoke<CancelBackupOperationResponse>(
    "admin_cancel_backup_operation",
    {
      input,
    },
  );
}

export async function listBackupOperations(
  input: ListBackupOperationsInput = {},
): Promise<ListBackupOperationsResponse> {
  return invoke<ListBackupOperationsResponse>("admin_list_backup_operations", {
    input,
  });
}

export async function listBackupSets(
  input: ListBackupSetsInput = {},
): Promise<ListBackupSetsResponse> {
  return invoke<ListBackupSetsResponse>("admin_list_backup_sets", { input });
}

export async function validateBackupSet(
  input: ValidateBackupSetInput,
): Promise<ValidateBackupSetResponse> {
  return invoke<ValidateBackupSetResponse>("admin_validate_backup_set", {
    input,
  });
}

export async function deleteBackupSet(
  input: DeleteBackupSetInput,
): Promise<DeleteBackupSetResponse> {
  return invoke<DeleteBackupSetResponse>("admin_delete_backup_set", { input });
}

export async function listInferencePackages(
  input: ListInferencePackagesInput = {},
): Promise<ListInferencePackagesResponse> {
  return invoke<ListInferencePackagesResponse>(
    "admin_list_inference_packages",
    { input },
  );
}

export async function listModelEndpoints(
  input: ListModelEndpointsInput = {},
): Promise<ListModelEndpointsResponse> {
  return invoke<ListModelEndpointsResponse>("admin_list_model_endpoints", {
    input,
  });
}

export async function listModels(
  input: ListModelsInput = {},
): Promise<ListModelsResponse> {
  return invoke<ListModelsResponse>("admin_list_models", { input });
}

export async function listVectorStores(
  input: ListVectorStoresInput = {},
): Promise<ListVectorStoresResponse> {
  return invoke<ListVectorStoresResponse>("admin_list_vector_stores", {
    input,
  });
}

export async function listModelEndpointCapabilities(
  input: ListModelEndpointCapabilitiesInput = {},
): Promise<ListModelEndpointCapabilitiesResponse> {
  return invoke<ListModelEndpointCapabilitiesResponse>(
    "admin_list_model_endpoint_capabilities",
    { input },
  );
}

export async function applyInferencePackage(
  input: InferencePackageDocument,
): Promise<ApplyInferencePackageResponse> {
  return invoke<ApplyInferencePackageResponse>(
    "admin_apply_inference_package",
    { input },
  );
}

export async function listInferenceProfiles(
  input: ListInferenceProfilesInput = {},
): Promise<ListInferenceProfilesResponse> {
  return invoke<ListInferenceProfilesResponse>(
    "admin_list_inference_profiles",
    { input },
  );
}

export async function createInferenceProfile(
  input: CreateInferenceProfileInput,
): Promise<InferenceProfileResponse> {
  return invoke<InferenceProfileResponse>("admin_create_inference_profile", {
    input,
  });
}

export async function setInferenceProfileEnabled(
  input: InferenceProfileActionInput,
): Promise<InferenceProfileResponse> {
  return invoke<InferenceProfileResponse>(
    "admin_set_inference_profile_enabled",
    { input },
  );
}

export async function deleteInferenceProfile(
  input: InferenceProfileActionInput,
): Promise<Record<string, string>> {
  return invoke<Record<string, string>>("admin_delete_inference_profile", {
    input,
  });
}

export async function listInferenceCredentials(
  input: ListCredentialsInput = {},
): Promise<ListCredentialsResponse> {
  return invoke<ListCredentialsResponse>("admin_list_inference_credentials", {
    input,
  });
}

export async function createInferenceCredential(
  input: CreateCredentialInput,
): Promise<CredentialResponse> {
  return invoke<CredentialResponse>("admin_create_inference_credential", {
    input,
  });
}

export async function setInferenceCredentialStatus(
  input: CredentialStatusInput,
): Promise<CredentialResponse> {
  return invoke<CredentialResponse>("admin_set_inference_credential_status", {
    input,
  });
}

export async function rotateInferenceCredential(
  input: RotateCredentialInput,
): Promise<CredentialResponse> {
  return invoke<CredentialResponse>("admin_rotate_inference_credential", {
    input,
  });
}

export async function deleteInferenceCredential(
  input: DeleteCredentialInput,
): Promise<DeleteCredentialResponse> {
  return invoke<DeleteCredentialResponse>("admin_delete_inference_credential", {
    input,
  });
}

export async function listInferenceCredentialGrants(
  input: ListCredentialGrantsInput,
): Promise<ListCredentialGrantsResponse> {
  return invoke<ListCredentialGrantsResponse>(
    "admin_list_inference_credential_grants",
    { input },
  );
}

export async function createInferenceCredentialGrant(
  input: CreateCredentialGrantInput,
): Promise<CredentialGrantResponse> {
  return invoke<CredentialGrantResponse>(
    "admin_create_inference_credential_grant",
    { input },
  );
}

export async function expireInferenceCredentialGrant(
  input: CredentialGrantActionInput,
): Promise<CredentialGrantResponse> {
  return invoke<CredentialGrantResponse>(
    "admin_expire_inference_credential_grant",
    { input },
  );
}

export async function deleteInferenceCredentialGrant(
  input: CredentialGrantActionInput,
): Promise<DeleteCredentialGrantResponse> {
  return invoke<DeleteCredentialGrantResponse>(
    "admin_delete_inference_credential_grant",
    { input },
  );
}

export async function listInferencePolicies(
  input: ListInferencePoliciesInput,
): Promise<ListInferencePoliciesResponse> {
  return invoke<ListInferencePoliciesResponse>(
    "admin_list_inference_policies",
    { input },
  );
}

export async function createInferencePolicy(
  input: CreateInferencePolicyInput,
): Promise<InferencePolicyResponse> {
  return invoke<InferencePolicyResponse>("admin_create_inference_policy", {
    input,
  });
}

export async function expireInferencePolicy(
  input: InferencePolicyActionInput,
): Promise<InferencePolicyResponse> {
  return invoke<InferencePolicyResponse>("admin_expire_inference_policy", {
    input,
  });
}

export async function deleteInferencePolicy(
  input: InferencePolicyActionInput,
): Promise<DeleteInferencePolicyResponse> {
  return invoke<DeleteInferencePolicyResponse>(
    "admin_delete_inference_policy",
    { input },
  );
}

export async function listManagedInferenceAttempts(
  input: ListManagedInferenceAttemptsInput = {},
): Promise<ListManagedInferenceAttemptsResponse> {
  return invoke<ListManagedInferenceAttemptsResponse>(
    "admin_list_managed_inference_attempts",
    { input },
  );
}

export async function listManagedInferenceCredentialGrants(
  input: ListManagedInferenceAuthorizationInput = {},
): Promise<ManagedInferenceCredentialGrantInfo[]> {
  return invoke<ManagedInferenceCredentialGrantInfo[]>(
    "admin_list_managed_inference_credential_grants",
    { input },
  );
}

export async function createManagedInferenceCredentialGrant(
  input: CreateManagedInferenceCredentialGrantInput,
): Promise<ManagedInferenceCredentialGrantInfo> {
  return invoke<ManagedInferenceCredentialGrantInfo>(
    "admin_create_managed_inference_credential_grant",
    { input },
  );
}

export async function revokeManagedInferenceCredentialGrant(
  input: ManagedInferenceAuthorizationActionInput,
): Promise<ManagedInferenceCredentialGrantInfo> {
  return invoke<ManagedInferenceCredentialGrantInfo>(
    "admin_revoke_managed_inference_credential_grant",
    { input },
  );
}

export async function listManagedInferenceAuthorizationPolicies(
  input: ListManagedInferenceAuthorizationInput = {},
): Promise<ManagedInferenceAuthorizationPolicyInfo[]> {
  return invoke<ManagedInferenceAuthorizationPolicyInfo[]>(
    "admin_list_managed_inference_authorization_policies",
    { input },
  );
}

export async function createManagedInferenceAuthorizationPolicy(
  input: CreateManagedInferenceAuthorizationPolicyInput,
): Promise<ManagedInferenceAuthorizationPolicyInfo> {
  return invoke<ManagedInferenceAuthorizationPolicyInfo>(
    "admin_create_managed_inference_authorization_policy",
    { input },
  );
}

export async function expireManagedInferenceAuthorizationPolicy(
  input: ManagedInferenceAuthorizationActionInput,
): Promise<ManagedInferenceAuthorizationPolicyInfo> {
  return invoke<ManagedInferenceAuthorizationPolicyInfo>(
    "admin_expire_managed_inference_authorization_policy",
    { input },
  );
}

export async function listManagedInferenceBudgets(
  input: ListManagedInferenceBudgetsInput = {},
): Promise<ManagedInferenceBudgetInfo[]> {
  return invoke<ManagedInferenceBudgetInfo[]>(
    "admin_list_managed_inference_budgets",
    { input },
  );
}

export async function createManagedInferenceBudget(
  input: CreateManagedInferenceBudgetInput,
): Promise<ManagedInferenceBudgetInfo> {
  return invoke<ManagedInferenceBudgetInfo>(
    "admin_create_managed_inference_budget",
    { input },
  );
}

export async function listManagedInferenceBudgetVersions(
  input: ManagedInferenceBudgetVersionsInput,
): Promise<ManagedInferenceBudgetVersionInfo[]> {
  return invoke<ManagedInferenceBudgetVersionInfo[]>(
    "admin_list_managed_inference_budget_versions",
    { input },
  );
}

export async function createManagedInferenceBudgetVersion(
  input: CreateManagedInferenceBudgetVersionInput,
): Promise<ManagedInferenceBudgetVersionInfo> {
  return invoke<ManagedInferenceBudgetVersionInfo>(
    "admin_create_managed_inference_budget_version",
    { input },
  );
}

export async function activateManagedInferenceBudgetVersion(
  input: ActivateManagedInferenceBudgetVersionInput,
): Promise<ActivateManagedInferenceBudgetVersionResponse> {
  return invoke<ActivateManagedInferenceBudgetVersionResponse>(
    "admin_activate_managed_inference_budget_version",
    { input },
  );
}

export async function getManagedInferenceBudgetUsage(
  input: GetManagedInferenceBudgetUsageInput,
): Promise<ManagedInferenceBudgetUsageInfo> {
  return invoke<ManagedInferenceBudgetUsageInfo>(
    "admin_get_managed_inference_budget_usage",
    { input },
  );
}

export async function listManagedInferenceCatalogResources(
  input: ManagedInferenceCatalogScopeInput,
): Promise<ManagedInferenceCatalogResourceInfo[]> {
  return invoke<ManagedInferenceCatalogResourceInfo[]>(
    "admin_list_managed_inference_catalog_resources",
    { input },
  );
}

export async function createManagedInferenceCatalogResource(
  input: CreateManagedInferenceCatalogResourceInput,
): Promise<ManagedInferenceCatalogMutationResponse> {
  return invoke<ManagedInferenceCatalogMutationResponse>(
    "admin_create_managed_inference_catalog_resource",
    { input },
  );
}

export async function listManagedInferenceCatalogVersions(
  input: ManagedInferenceCatalogVersionsInput,
): Promise<ManagedInferenceCatalogVersionInfo[]> {
  return invoke<ManagedInferenceCatalogVersionInfo[]>(
    "admin_list_managed_inference_catalog_versions",
    { input },
  );
}

export async function createManagedInferenceCatalogVersion(
  input: CreateManagedInferenceCatalogVersionInput,
): Promise<ManagedInferenceCatalogVersionInfo> {
  return invoke<ManagedInferenceCatalogVersionInfo>(
    "admin_create_managed_inference_catalog_version",
    { input },
  );
}

export async function manageInferenceCatalogVersion(
  input: ManageInferenceCatalogVersionInput,
): Promise<ManagedInferenceCatalogMutationResponse> {
  return invoke<ManagedInferenceCatalogMutationResponse>(
    "admin_manage_inference_catalog_version",
    { input },
  );
}

export async function listManagedInferenceProfiles(
  input: ListManagedInferenceProfilesInput = {},
): Promise<ManagedInferenceProfileInfo[]> {
  return invoke<ManagedInferenceProfileInfo[]>(
    "admin_list_managed_inference_profiles",
    { input },
  );
}

export async function createManagedInferenceProfile(
  input: CreateManagedInferenceProfileInput,
): Promise<ManagedInferenceProfileInfo> {
  return invoke<ManagedInferenceProfileInfo>(
    "admin_create_managed_inference_profile",
    { input },
  );
}

export async function listManagedInferenceProfileVersions(
  input: ManagedInferenceProfileVersionsInput,
): Promise<ManagedInferenceProfileVersionInfo[]> {
  return invoke<ManagedInferenceProfileVersionInfo[]>(
    "admin_list_managed_inference_profile_versions",
    { input },
  );
}

export async function createManagedInferenceProfileVersion(
  input: CreateManagedInferenceProfileVersionInput,
): Promise<ManagedInferenceProfileVersionInfo> {
  return invoke<ManagedInferenceProfileVersionInfo>(
    "admin_create_managed_inference_profile_version",
    { input },
  );
}

export async function manageInferenceProfileVersionLifecycle(
  input: ManagedInferenceProfileVersionActionInput,
): Promise<ManagedInferenceProfileVersionMutationResponse> {
  return invoke<ManagedInferenceProfileVersionMutationResponse>(
    "admin_manage_inference_profile_version_lifecycle",
    { input },
  );
}

export async function deleteManagedInferenceProfile(
  input: DeleteManagedInferenceProfileInput,
): Promise<InferenceProfileOperationInfo> {
  return invoke<InferenceProfileOperationInfo>(
    "admin_delete_managed_inference_profile",
    { input },
  );
}

export async function listManagedInferenceProfileUsage(
  input: ManagedInferenceProfileUsageInput,
): Promise<InferenceProfileUsageInfo[]> {
  return invoke<InferenceProfileUsageInfo[]>(
    "admin_list_managed_inference_profile_usage",
    { input },
  );
}

export async function listManagedAnalyzers(
  input: ListManagedAnalyzersInput,
): Promise<ManagedAnalyzerInfo[]> {
  return invoke<ManagedAnalyzerInfo[]>("admin_list_managed_analyzers", {
    input,
  });
}

export async function createManagedAnalyzer(
  input: CreateManagedAnalyzerInput,
): Promise<ManagedAnalyzerInfo> {
  return invoke<ManagedAnalyzerInfo>("admin_create_managed_analyzer", {
    input,
  });
}

export async function listManagedAnalyzerVersions(
  input: ManagedAnalyzerVersionsInput,
): Promise<ManagedAnalyzerVersionInfo[]> {
  return invoke<ManagedAnalyzerVersionInfo[]>(
    "admin_list_managed_analyzer_versions",
    { input },
  );
}

export async function createManagedAnalyzerVersion(
  input: CreateManagedAnalyzerVersionInput,
): Promise<ManagedAnalyzerVersionInfo> {
  return invoke<ManagedAnalyzerVersionInfo>(
    "admin_create_managed_analyzer_version",
    { input },
  );
}

export async function manageAnalyzerVersionLifecycle(
  input: ManagedAnalyzerVersionActionInput,
): Promise<ManagedAnalyzerVersionMutationResponse> {
  return invoke<ManagedAnalyzerVersionMutationResponse>(
    "admin_manage_analyzer_version_lifecycle",
    { input },
  );
}

export async function deleteManagedAnalyzer(
  input: DeleteManagedAnalyzerInput,
): Promise<AnalyzerOperationInfo> {
  return invoke<AnalyzerOperationInfo>("admin_delete_managed_analyzer", {
    input,
  });
}

export async function listManagedAnalyzerUsage(
  input: ManagedAnalyzerUsageInput,
): Promise<AnalyzerUsageInfo[]> {
  return invoke<AnalyzerUsageInfo[]>("admin_list_managed_analyzer_usage", {
    input,
  });
}

export async function listManagedEmbeddingDefinitions(
  input: ListManagedEmbeddingDefinitionsInput,
): Promise<ManagedEmbeddingDefinitionInfo[]> {
  return invoke<ManagedEmbeddingDefinitionInfo[]>(
    "admin_list_managed_embedding_definitions",
    { input },
  );
}

export async function createManagedEmbeddingDefinition(
  input: CreateManagedEmbeddingDefinitionInput,
): Promise<ManagedEmbeddingDefinitionInfo> {
  return invoke<ManagedEmbeddingDefinitionInfo>(
    "admin_create_managed_embedding_definition",
    { input },
  );
}

export async function listManagedEmbeddingDefinitionVersions(
  input: ManagedEmbeddingDefinitionVersionsInput,
): Promise<ManagedEmbeddingDefinitionVersionInfo[]> {
  return invoke<ManagedEmbeddingDefinitionVersionInfo[]>(
    "admin_list_managed_embedding_definition_versions",
    { input },
  );
}

export async function createManagedEmbeddingDefinitionVersion(
  input: CreateManagedEmbeddingDefinitionVersionInput,
): Promise<ManagedEmbeddingDefinitionVersionInfo> {
  return invoke<ManagedEmbeddingDefinitionVersionInfo>(
    "admin_create_managed_embedding_definition_version",
    { input },
  );
}

export async function manageEmbeddingDefinitionVersionLifecycle(
  input: ManagedEmbeddingDefinitionVersionActionInput,
): Promise<ManagedEmbeddingDefinitionVersionMutationResponse> {
  return invoke<ManagedEmbeddingDefinitionVersionMutationResponse>(
    "admin_manage_embedding_definition_version_lifecycle",
    { input },
  );
}

export async function deleteManagedEmbeddingDefinition(
  input: DeleteManagedEmbeddingDefinitionInput,
): Promise<EmbeddingDefinitionOperationInfo> {
  return invoke<EmbeddingDefinitionOperationInfo>(
    "admin_delete_managed_embedding_definition",
    { input },
  );
}

export async function listManagedEmbeddingDefinitionUsage(
  input: ManagedEmbeddingDefinitionUsageInput,
): Promise<EmbeddingDefinitionUsageInfo[]> {
  return invoke<EmbeddingDefinitionUsageInfo[]>(
    "admin_list_managed_embedding_definition_usage",
    { input },
  );
}

export async function listEmbeddingSets(
  input: ListEmbeddingSetsInput,
): Promise<EmbeddingSetInfo[]> {
  return invoke<EmbeddingSetInfo[]>("client_list_embedding_sets", { input });
}

export async function listDerivedDataWork(
  input: EmbeddingScopeInput,
): Promise<DerivedDataWorkInfo[]> {
  return invoke<DerivedDataWorkInfo[]>("client_list_derived_data_work", {
    input,
  });
}

export async function startDerivedEmbeddingUpload(
  input: StartDerivedEmbeddingUploadInput,
): Promise<EmbeddingSetInfo> {
  return invoke<EmbeddingSetInfo>("client_start_derived_embedding_upload", {
    input,
  });
}

export async function uploadEmbeddingBatch(
  input: UploadEmbeddingBatchInput,
): Promise<EmbeddingSetInfo> {
  return invoke<EmbeddingSetInfo>("client_upload_embedding_batch", { input });
}

export async function finalizeEmbeddingSet(
  input: EmbeddingSetActionInput,
): Promise<EmbeddingSetInfo> {
  return invoke<EmbeddingSetInfo>("client_finalize_embedding_set", { input });
}

export async function publishEmbeddingSet(
  input: EmbeddingSetActionInput,
): Promise<EmbeddingSetInfo> {
  return invoke<EmbeddingSetInfo>("client_publish_embedding_set", { input });
}

export async function abortEmbeddingSet(
  input: EmbeddingSetActionInput,
): Promise<EmbeddingSetInfo> {
  return invoke<EmbeddingSetInfo>("client_abort_embedding_set", { input });
}

export async function deleteEmbeddingSet(
  input: EmbeddingSetActionInput,
): Promise<EmbeddingSetInfo> {
  return invoke<EmbeddingSetInfo>("client_delete_embedding_set", { input });
}

export async function exportEmbeddingSet(
  input: ExportEmbeddingSetInput,
): Promise<EmbeddingExportInfo> {
  return invoke<EmbeddingExportInfo>("client_export_embedding_set", { input });
}

export async function listManagedEmbeddingTypes(
  input: ListManagedEmbeddingTypesInput = {},
): Promise<ManagedEmbeddingTypeInfo[]> {
  return invoke<ManagedEmbeddingTypeInfo[]>(
    "admin_list_managed_embedding_types",
    { input },
  );
}

export async function createManagedEmbeddingType(
  input: CreateManagedEmbeddingTypeInput,
): Promise<ManagedEmbeddingTypeInfo> {
  return invoke<ManagedEmbeddingTypeInfo>(
    "admin_create_managed_embedding_type",
    { input },
  );
}

export async function updateManagedEmbeddingType(
  input: UpdateManagedEmbeddingTypeInput,
): Promise<ManagedEmbeddingTypeInfo> {
  return invoke<ManagedEmbeddingTypeInfo>(
    "admin_update_managed_embedding_type",
    { input },
  );
}

export async function manageEmbeddingTypeLifecycle(
  input: ManagedEmbeddingTypeActionInput,
): Promise<ManagedEmbeddingTypeMutationResponse> {
  return invoke<ManagedEmbeddingTypeMutationResponse>(
    "admin_manage_embedding_type_lifecycle",
    { input },
  );
}

export async function listManagedEmbeddingTypeClaims(
  input: ManagedEmbeddingTypeClaimsInput,
): Promise<ManagedEmbeddingTypeClaimInfo[]> {
  return invoke<ManagedEmbeddingTypeClaimInfo[]>(
    "admin_list_managed_embedding_type_claims",
    { input },
  );
}

export async function reconcileManagedEmbeddingTypeClaims(
  input: ReconcileManagedEmbeddingTypeClaimsInput,
): Promise<EmbeddingTypeOperationInfo> {
  return invoke<EmbeddingTypeOperationInfo>(
    "admin_reconcile_managed_embedding_type_claims",
    { input },
  );
}

export async function getPhase3ControlPlane(
  input: Phase3ControlPlaneInput = {},
): Promise<Phase3ControlPlaneResponse> {
  return invoke<Phase3ControlPlaneResponse>("admin_get_phase3_control_plane", {
    input,
  });
}

export async function createPhase3Credential(
  input: CreatePhase3CredentialInput,
): Promise<Phase3CredentialSummary> {
  return invoke<Phase3CredentialSummary>("admin_create_phase3_credential", {
    input,
  });
}

export async function rotatePhase3Credential(
  input: RotatePhase3CredentialInput,
): Promise<Phase3CredentialSummary> {
  return invoke<Phase3CredentialSummary>("admin_rotate_phase3_credential", {
    input,
  });
}

export async function setPhase3CredentialStatus(
  input: SetPhase3CredentialStatusInput,
): Promise<Phase3CredentialSummary> {
  return invoke<Phase3CredentialSummary>("admin_set_phase3_credential_status", {
    input,
  });
}

export async function deletePhase3Credential(
  input: DeletePhase3CredentialInput,
): Promise<DeletePhase3CredentialResponse> {
  return invoke<DeletePhase3CredentialResponse>(
    "admin_delete_phase3_credential",
    {
      input,
    },
  );
}

export async function listInferenceUsageEvents(
  input: ListUsageEventsInput,
): Promise<ListUsageEventsResponse> {
  return invoke<ListUsageEventsResponse>("admin_list_inference_usage_events", {
    input,
  });
}

export async function summarizeInferenceUsage(
  input: SummarizeUsageInput,
): Promise<SummarizeUsageResponse> {
  return invoke<SummarizeUsageResponse>("admin_summarize_inference_usage", {
    input,
  });
}

export async function listIndexes(
  input: ListIndexesInput,
): Promise<IndexInfo[]> {
  return invoke<IndexInfo[]>("admin_list_indexes", { input });
}

export async function listIndexVersions(
  input: ListIndexVersionsInput,
): Promise<IndexVersionInfo[]> {
  return invoke<IndexVersionInfo[]>("admin_list_index_versions", { input });
}

export async function listIndexGenerations(
  input: ListIndexGenerationsInput,
): Promise<IndexGenerationInfo[]> {
  return invoke<IndexGenerationInfo[]>("admin_list_index_generations", {
    input,
  });
}

export async function manageIndexVersion(
  input: ManageIndexVersionInput,
): Promise<IndexVersionInfo> {
  return invoke<IndexVersionInfo>("admin_manage_index_version", { input });
}

export async function deleteIndex(
  input: DeleteIndexInput,
): Promise<RetrievalMaintenanceOperationInfo> {
  return invoke<RetrievalMaintenanceOperationInfo>("admin_delete_index", {
    input,
  });
}

export async function inspectRetrievalMaintenance(
  input: RetrievalMaintenanceInput,
): Promise<RetrievalMaintenanceStatusInfo> {
  return invoke<RetrievalMaintenanceStatusInfo>(
    "admin_inspect_retrieval_maintenance",
    { input },
  );
}

export async function validateRetrievalMaintenance(
  input: RetrievalMaintenanceInput,
): Promise<RetrievalMaintenanceValidationInfo> {
  return invoke<RetrievalMaintenanceValidationInfo>(
    "admin_validate_retrieval_maintenance",
    { input },
  );
}

export async function startRetrievalRebuild(
  input: RetrievalMaintenanceInput,
): Promise<RetrievalMaintenanceOperationInfo> {
  return invoke<RetrievalMaintenanceOperationInfo>(
    "admin_start_retrieval_rebuild",
    {
      input,
    },
  );
}

export async function startRetrievalCompaction(
  input: RetrievalMaintenanceInput,
): Promise<RetrievalMaintenanceOperationInfo> {
  return invoke<RetrievalMaintenanceOperationInfo>(
    "admin_start_retrieval_compaction",
    { input },
  );
}

export async function startManagedEmbeddingGeneration(
  input: RetrievalGenerationInput,
): Promise<RetrievalMaintenanceOperationInfo> {
  return invoke<RetrievalMaintenanceOperationInfo>(
    "admin_start_managed_embedding_generation",
    { input },
  );
}

export async function startEmbeddingBackfill(
  input: RetrievalGenerationInput,
): Promise<RetrievalMaintenanceOperationInfo> {
  return invoke<RetrievalMaintenanceOperationInfo>(
    "admin_start_embedding_backfill",
    { input },
  );
}

export async function startRetrievalReconciliation(
  input: RetrievalMaintenanceInput,
): Promise<RetrievalMaintenanceOperationInfo> {
  return invoke<RetrievalMaintenanceOperationInfo>(
    "admin_start_retrieval_reconciliation",
    { input },
  );
}

export async function listRetrievalMaintenanceOperations(
  input: ListRetrievalMaintenanceOperationsInput,
): Promise<RetrievalMaintenanceOperationInfo[]> {
  return invoke<RetrievalMaintenanceOperationInfo[]>(
    "admin_list_retrieval_maintenance_operations",
    { input },
  );
}

export async function retryRetrievalMaintenanceOperation(
  input: CancelRetrievalMaintenanceInput,
): Promise<RetrievalMaintenanceOperationInfo> {
  return invoke<RetrievalMaintenanceOperationInfo>(
    "admin_retry_retrieval_maintenance_operation",
    { input },
  );
}

export async function getRetrievalMaintenanceOperation(
  input: CancelRetrievalMaintenanceInput,
): Promise<RetrievalMaintenanceOperationInfo> {
  return invoke<RetrievalMaintenanceOperationInfo>(
    "admin_get_retrieval_maintenance_operation",
    { input },
  );
}

export async function cancelRetrievalMaintenanceOperation(
  input: CancelRetrievalMaintenanceInput,
): Promise<RetrievalMaintenanceOperationInfo> {
  return invoke<RetrievalMaintenanceOperationInfo>(
    "admin_cancel_retrieval_maintenance_operation",
    { input },
  );
}

export async function executeExactRetrieval(
  input: ExecuteExactRetrievalInput,
): Promise<RetrievalPageInfo> {
  return invoke<RetrievalPageInfo>("client_execute_exact_retrieval", { input });
}

export async function continueExactRetrieval(
  input: ContinueExactRetrievalInput,
): Promise<RetrievalPageInfo> {
  return invoke<RetrievalPageInfo>("client_continue_exact_retrieval", {
    input,
  });
}

export async function cancelExactRetrieval(
  input: ContinueExactRetrievalInput,
): Promise<void> {
  return invoke<void>("client_cancel_exact_retrieval", { input });
}

export async function explainExactRetrieval(
  input: ExecuteExactRetrievalInput,
): Promise<ExplainRetrievalInfo> {
  return invoke<ExplainRetrievalInfo>("client_explain_exact_retrieval", {
    input,
  });
}

export async function executeSearchProfile(
  input: ExecuteSearchProfileInput,
): Promise<RetrievalPageInfo> {
  return invoke<RetrievalPageInfo>("client_execute_search_profile", { input });
}
export async function continueSearchProfile(
  input: ContinueSearchProfileInput,
): Promise<RetrievalPageInfo> {
  return invoke<RetrievalPageInfo>("client_continue_search_profile", { input });
}
export async function cancelSearchProfile(
  input: ContinueSearchProfileInput,
): Promise<void> {
  return invoke<void>("client_cancel_search_profile", { input });
}
export async function explainSearchProfile(
  input: ExecuteSearchProfileInput,
): Promise<ExplainRetrievalInfo> {
  return invoke<ExplainRetrievalInfo>("client_explain_search_profile", {
    input,
  });
}

export async function listSearchProfiles(
  input: SearchProfileScopeInput,
): Promise<SearchProfileInfo[]> {
  return invoke<SearchProfileInfo[]>("admin_list_search_profiles", { input });
}
export async function listSearchProfileVersions(
  input: SearchProfileScopeInput,
  searchProfileId: string,
): Promise<SearchProfileVersionInfo[]> {
  return invoke<SearchProfileVersionInfo[]>(
    "admin_list_search_profile_versions",
    { input, searchProfileId },
  );
}
export async function createSearchProfile(
  input: CreateSearchProfileInput,
): Promise<SearchProfileInfo> {
  return invoke<SearchProfileInfo>("admin_create_search_profile", { input });
}
export async function createSearchProfileVersion(
  input: CreateSearchProfileVersionInput,
): Promise<SearchProfileVersionInfo> {
  return invoke<SearchProfileVersionInfo>(
    "admin_create_search_profile_version",
    { input },
  );
}
export async function validateSearchProfileVersion(
  input: SearchProfileScopeInput,
  searchProfileVersionId: string,
): Promise<SearchProfileValidationInfo> {
  return invoke<SearchProfileValidationInfo>(
    "admin_validate_search_profile_version",
    { input, searchProfileVersionId },
  );
}
export async function manageSearchProfileVersion(
  input: SearchProfileVersionActionInput,
): Promise<SearchProfileVersionInfo> {
  return invoke<SearchProfileVersionInfo>(
    "admin_manage_search_profile_version",
    { input },
  );
}
export async function deleteSearchProfile(
  input: DeleteSearchProfileInput,
): Promise<SearchProfileInfo> {
  return invoke<SearchProfileInfo>("admin_delete_search_profile", { input });
}
