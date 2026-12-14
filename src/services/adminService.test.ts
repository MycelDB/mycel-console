import { invoke } from "@tauri-apps/api/core";
import {
  AUTH_EXPIRED_EVENT,
  applyInferencePackage,
  cancelBackupOperation,
  connectionDiagnostics,
  createSpace,
  deleteBackupSet,
  deleteSpace,
  disableGraphProcedure,
  enableGraphProcedure,
  executeGql,
  explainGql,
  getBackupOperation,
  getBackupPolicy,
  getClusterHealth,
  getClusterRuntimeStatus,
  getClusterStatus,
  getGraphConsistencyReport,
  getLocalGraphConsistency,
  getLocalGraphForensicExport,
  getMyAccess,
  getPrincipal,
  getProcedureInferenceAttempt,
  getSpace,
  isAuthExpiredError,
  grantPrincipalCapability,
  grantPrincipalRole,
  lexicalSearch,
  getLexicalIndexStatus,
  rebuildLexicalIndex,
  listBackupOperations,
  listBackupSets,
  listPrincipalCapabilities,
  listPrincipalRoles,
  listPrincipalSessions,
  listProcedureInferenceAttemptChanges,
  listProcedureInferenceAttempts,
  listDomains,
  listInferencePackages,
  listModelEndpointCapabilities,
  listModelEndpoints,
  cancelSemanticMaintenanceWork,
  getSemanticMaintenanceStatus,
  getSemanticReliabilityStatus,
  rebuildSemanticRule,
  getUsage,
  getUsageAccountingHealth,
  listUsage,
  batchGetUsage,
  listSemanticMaintenanceWork,
  retrySemanticMaintenanceWork,
  listModels,
  listRaftGroups,
  listSemanticRules,
  revokePrincipalCapability,
  semanticSearch,
  revokePrincipalRole,
  revokePrincipalSession,
  revokePrincipalSessions,
  setPrincipalCapabilitiesForScope,
  setPrincipalRolesForScope,
  listVectorStores,
  startBackup,
  updateBackupPolicy,
  validateBackupSet,
  login,
  normalizeAppError,
} from "./adminService";
import type { BackupPolicyInfo } from "../types/backups";

jest.mock("@tauri-apps/api/core", () => ({
  invoke: jest.fn(),
}));

const invokeMock = jest.mocked(invoke);

beforeEach(() => {
  invokeMock.mockReset();
});

test("forwards typed query parameters, resource limits, and explain requests", async () => {
  const input = {
    spaceId: "space-1",
    domainId: "domain-1",
    query: "MATCH (n) SEARCH n USING LEXICAL INDEX 'notes' QUERY TEXT $query AS hit RETURN n, SCORE(hit)",
    parameters: { query: { kind: "value" as const, value: "raft recovery" } },
    resourceLimits: { maximumCandidatesExamined: 1000 },
    readWrite: false,
  };
  invokeMock.mockResolvedValueOnce({ result: {}, diagnostics: {} });
  await expect(executeGql(input)).resolves.toEqual({ result: {}, diagnostics: {} });
  expect(invokeMock).toHaveBeenLastCalledWith("admin_console_execute_gql", { input });
  invokeMock.mockResolvedValueOnce({ diagnostics: { explainOnly: true } });
  await expect(explainGql(input)).resolves.toEqual({ diagnostics: { explainOnly: true } });
  expect(invokeMock).toHaveBeenLastCalledWith("admin_console_explain_gql", { input });
});

test("normalizes structured app errors", () => {
  expect(normalizeAppError({ kind: "authentication", severity: "warning", message: "invalid credentials" })).toEqual({ kind: "authentication", severity: "warning", message: "invalid credentials" });
  expect(normalizeAppError({ kind: "bogus", severity: "bogus", message: "bad" })).toEqual({ kind: "unknown", severity: "error", message: "bad" });
  expect(normalizeAppError("transport error: connection refused")).toEqual({ kind: "unknown", severity: "error", message: "transport error: connection refused" });
});

test("login rejects with normalized structured app errors", async () => {
  const input = { addr: "127.0.0.1:19091", username: "admin", password: "bad" };
  invokeMock.mockRejectedValue({ kind: "authentication", severity: "warning", message: "invalid credentials" });

  await expect(login(input)).rejects.toEqual({ kind: "authentication", severity: "warning", message: "invalid credentials" });
});

test("login normalizes legacy string errors", async () => {
  const input = { addr: "127.0.0.1:19091", username: "admin", password: "bad" };
  invokeMock.mockRejectedValue("transport error: connection refused");

  await expect(login(input)).rejects.toEqual({ kind: "unknown", severity: "error", message: "transport error: connection refused" });
});

test("detects access and refresh session authentication failures", () => {
  expect(isAuthExpiredError("rpc error: code = Unauthenticated desc = authorization token is expired")).toBe(true);
  expect(isAuthExpiredError(new Error("access token is expired"))).toBe(true);
  expect(isAuthExpiredError("status: Unauthenticated, message: refresh token revoked")).toBe(true);
  expect(isAuthExpiredError({ kind: "authentication", severity: "warning", message: "session revoked" })).toBe(true);
  expect(isAuthExpiredError("permission denied")).toBe(false);
});

test("emits auth expired event for protected command failures", async () => {
  const listener = jest.fn();
  window.addEventListener(AUTH_EXPIRED_EVENT, listener);
  invokeMock.mockRejectedValue("rpc error: code = Unauthenticated desc = authorization token is expired");

  await expect(getClusterStatus()).rejects.toMatch("authorization token is expired");

  expect(listener).toHaveBeenCalledTimes(1);
  expect(listener.mock.calls[0][0]).toMatchObject({ detail: { message: expect.stringContaining("authorization token is expired") } });
  window.removeEventListener(AUTH_EXPIRED_EVENT, listener);
});

test("emits auth expired event when refresh session renewal fails", async () => {
  const listener = jest.fn();
  window.addEventListener(AUTH_EXPIRED_EVENT, listener);
  invokeMock.mockRejectedValue("status: Unauthenticated, message: refresh token revoked");

  await expect(getClusterStatus()).rejects.toMatch("refresh token revoked");

  expect(listener).toHaveBeenCalledTimes(1);
  expect(listener.mock.calls[0][0]).toMatchObject({
    detail: { message: expect.stringContaining("refresh token revoked") },
  });
  window.removeEventListener(AUTH_EXPIRED_EVENT, listener);
});

const policy: BackupPolicyInfo = {
  defaultRepositoryId: "repo-1",
  captureProvider: "BACKUP_CAPTURE_PROVIDER_AUTO",
  quiesceReadProfile: "BACKUP_QUIESCE_READ_PROFILE_CONTROL_ONLY",
  allowReadOnlyDuringQuiesce: true,
  derivedSubsystems: [],
  retentionPolicy: {
    keepLastSuccessful: 10,
    keepForSeconds: 604800,
    deleteIncompleteAfterSeconds: 86400,
  },
  validationOptions: {
    includeArtifactChecks: true,
    includeExternalDependencyChecks: true,
    includeCapacityEstimates: true,
    requireCompleteMarker: true,
  },
};

test("connectionDiagnostics invokes diagnostics command", async () => {
  const response = { addr: "127.0.0.1:19091", checks: [] };
  const input = { addr: "127.0.0.1:19091", username: "admin", password: "secret" };
  invokeMock.mockResolvedValue(response);

  await expect(connectionDiagnostics(input)).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_connection_diagnostics", { input });
});

test("getMyAccess invokes self-access command", async () => {
  const response = { principal: { addr: "127.0.0.1:19091", principalId: "prn_alice", username: "alice" }, effectiveRoles: [], effectiveCapabilities: [], roles: [], capabilities: [], warnings: [], complete: true };
  const input = { scope: { type: "domain", spaceId: "sp_main", domainId: "dom_default" } };
  invokeMock.mockResolvedValue(response);

  await expect(getMyAccess(input)).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_get_my_access", { input });
});

test("principal grant mutations invoke access commands", async () => {
  invokeMock.mockResolvedValue({ grant: {}, effectiveCapabilities: [] });

  await grantPrincipalRole({ principalId: "prn_alice", role: "automation.admin", scope: { type: "space", spaceId: "sp_main" }, reason: "author" });
  expect(invokeMock).toHaveBeenLastCalledWith("admin_grant_principal_role", { input: { principalId: "prn_alice", role: "automation.admin", scope: { type: "space", spaceId: "sp_main" }, reason: "author" } });

  await grantPrincipalCapability({ principalId: "prn_alice", capability: "CAPABILITY_GRAPH_READ", scope: { type: "space", spaceId: "sp_main" }, reason: "read" });
  expect(invokeMock).toHaveBeenLastCalledWith("admin_grant_principal_capability", { input: { principalId: "prn_alice", capability: "CAPABILITY_GRAPH_READ", scope: { type: "space", spaceId: "sp_main" }, reason: "read" } });

  await revokePrincipalRole({ principalId: "prn_alice", roleGrantId: "role_1", reason: "done" });
  expect(invokeMock).toHaveBeenLastCalledWith("admin_revoke_principal_role", { input: { principalId: "prn_alice", roleGrantId: "role_1", reason: "done" } });

  await revokePrincipalCapability({ principalId: "prn_alice", capabilityGrantId: "cap_1", reason: "done" });
  expect(invokeMock).toHaveBeenLastCalledWith("admin_revoke_principal_capability", { input: { principalId: "prn_alice", capabilityGrantId: "cap_1", reason: "done" } });

  await setPrincipalRolesForScope({ principalId: "prn_alice", roles: ["space.viewer"], scope: { type: "space", spaceId: "sp_main" }, reason: "sync roles" });
  expect(invokeMock).toHaveBeenLastCalledWith("admin_set_principal_roles_for_scope", { input: { principalId: "prn_alice", roles: ["space.viewer"], scope: { type: "space", spaceId: "sp_main" }, reason: "sync roles" } });

  await setPrincipalCapabilitiesForScope({ principalId: "prn_alice", capabilities: ["CAPABILITY_GRAPH_READ"], scope: { type: "space", spaceId: "sp_main" }, reason: "sync capabilities" });
  expect(invokeMock).toHaveBeenLastCalledWith("admin_set_principal_capabilities_for_scope", { input: { principalId: "prn_alice", capabilities: ["CAPABILITY_GRAPH_READ"], scope: { type: "space", spaceId: "sp_main" }, reason: "sync capabilities" } });
});

test("usage accounting commands invoke Tauri usage bridge", async () => {
  const snapshot = {
    scope: { kind: "space", spaceId: "sp_main", domainId: "" },
    metrics: [],
    blockers: [],
    warnings: [],
  };
  invokeMock.mockResolvedValue(snapshot);

  await expect(getUsage({ scope: { kind: "space", spaceId: "sp_main" } })).resolves.toEqual(snapshot);
  expect(invokeMock).toHaveBeenLastCalledWith("admin_get_usage", { input: { scope: { kind: "space", spaceId: "sp_main" } } });

  invokeMock.mockResolvedValue({ results: [] });
  await expect(batchGetUsage({ requests: [{ scope: { kind: "space", spaceId: "sp_main" } }] })).resolves.toEqual({ results: [] });
  expect(invokeMock).toHaveBeenLastCalledWith("admin_batch_get_usage", { input: { requests: [{ scope: { kind: "space", spaceId: "sp_main" } }] } });

  invokeMock.mockResolvedValue({ snapshots: [snapshot], nextPageToken: "" });
  await expect(listUsage({ mode: "USAGE_LIST_MODE_SPACES" })).resolves.toMatchObject({ snapshots: [snapshot] });
  expect(invokeMock).toHaveBeenLastCalledWith("admin_list_usage", { input: { mode: "USAGE_LIST_MODE_SPACES" } });

  invokeMock.mockResolvedValue({ state: "USAGE_ACCOUNTING_STATE_READY" });
  await expect(getUsageAccountingHealth({ includeDiagnosticCollectors: true })).resolves.toEqual({ state: "USAGE_ACCOUNTING_STATE_READY" });
  expect(invokeMock).toHaveBeenLastCalledWith("admin_get_usage_accounting_health", { input: { includeDiagnosticCollectors: true } });
});

test("getBackupPolicy invokes backup policy command", async () => {
  invokeMock.mockResolvedValue(policy);

  await expect(getBackupPolicy()).resolves.toEqual(policy);

  expect(invokeMock).toHaveBeenCalledWith("admin_get_backup_policy");
});

test("updateBackupPolicy sends repository policy input", async () => {
  invokeMock.mockResolvedValue({ ...policy, defaultRepositoryId: "repo-2" });

  await expect(updateBackupPolicy(policy)).resolves.toMatchObject({ defaultRepositoryId: "repo-2" });

  expect(invokeMock).toHaveBeenCalledWith("admin_update_backup_policy", { input: policy });
});

test("cluster status preserves readiness diagnostics", async () => {
  const response = {
    node: { nodeId: "node-a", state: "clustered" },
    cluster: { clusterId: "cluster-a", mode: "clustered" },
    peers: [],
    readiness: {
      clientReady: true,
      metadataApplied: true,
      metadataValidated: true,
      partitionGroupsStarted: true,
      authoritativeClusterId: "cluster-a",
      localClusterId: "cluster-a",
      expectedMemberCount: 3,
      readinessBlockers: [],
    },
  };
  invokeMock.mockResolvedValue(response);

  await expect(getClusterStatus()).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_get_cluster_status");
});

test("cluster health preserves readiness blockers", async () => {
  const response = {
    status: "degraded",
    warnings: ["metadata not applied"],
    activeMembers: 2,
    pendingMembers: 1,
    unreachablePeers: 0,
    readiness: {
      clientReady: false,
      metadataApplied: false,
      metadataValidated: false,
      partitionGroupsStarted: false,
      expectedMemberCount: 3,
      readinessBlockers: ["system raft metadata has not been applied"],
    },
  };
  invokeMock.mockResolvedValue(response);

  await expect(getClusterHealth()).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_get_cluster_health");
});

test("cluster runtime preserves raft transport diagnostics", async () => {
  const response = {
    engine: "raft",
    clusterName: "dev",
    raftNodeCount: 3,
    raftPartitionCount: 16,
    raftReplicaFactor: 3,
    localRaftNodeId: 1,
    raftNodeAddrs: ["a:9091", "b:9091"],
    raftGroupCount: 17,
    raftGroupsWithLeader: 16,
    raftTransport: {
      sendAttempts: 20,
      sendFailures: 1,
      authFailures: 0,
      missingSenderFailures: 1,
      lastErrorAt: "2026-07-20T10:00:00Z",
      lastFailureReason: "missing_sender",
      lastGroupId: "partition-3",
      lastSourceNodeId: 1,
      lastTargetNodeId: 2,
      lastMessageType: "MsgApp",
      targets: [{ groupId: "partition-3", targetNodeId: 2, sendAttempts: 10, sendFailures: 1, authFailures: 0, missingSenderFailures: 1 }],
    },
  };
  invokeMock.mockResolvedValue(response);

  await expect(getClusterRuntimeStatus()).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_get_cluster_runtime_status");
});

test("raft groups preserve read diagnostics", async () => {
  const response = {
    groups: [{
      groupId: "partition-3",
      kind: "partition",
      partitionId: 3,
      localNodeId: 1,
      leaderNodeId: 1,
      replicaNodeIds: [1, 2, 3],
      health: "healthy",
      term: 4,
      commitIndex: 100,
      appliedIndex: 99,
      applyLag: 1,
      lastIndex: 101,
      snapshotIndex: 50,
      healthReason: "ok",
      readDiagnostics: {
        readIndexAttempts: 8,
        readIndexSuccesses: 7,
        readIndexFailures: 1,
        readIndexTimeouts: 1,
        readIndexNoLeader: 0,
        readIndexNotLeader: 0,
        applyWaitFailures: 0,
        lastFailureReason: "timeout",
        lastReadIndex: 100,
        lastAppliedWaitIndex: 99,
        lastAppliedWaitSuccess: 99,
        lastAppliedWaitMillis: 12,
      },
    }],
  };
  invokeMock.mockResolvedValue(response);

  await expect(listRaftGroups()).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_list_raft_groups");
});

test("local graph consistency sends space and domain input", async () => {
  const input = { spaceId: "sp_main", domainId: "dom_default" };
  const response = { stats: { spaceId: "sp_main", domainId: "dom_default", partitionId: 1 }, warnings: [] };
  invokeMock.mockResolvedValue(response);

  await expect(getLocalGraphConsistency(input)).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_get_local_graph_consistency", { input });
});

test("graph consistency report sends space and domain input", async () => {
  const input = { spaceId: "sp_main", domainId: "dom_default" };
  const response = { status: "consistent", spaceId: "sp_main", domainId: "dom_default", replicas: [], warnings: [] };
  invokeMock.mockResolvedValue(response);

  await expect(getGraphConsistencyReport(input)).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_get_graph_consistency_report", { input });
});

test("local graph forensic export sends pagination input", async () => {
  const input = { spaceId: "sp_main", domainId: "dom_default", pageSize: 50, pageToken: "next", sourceLabel: "admin-ui" };
  const response = { nodes: [], edges: [], truncated: false, warnings: [] };
  invokeMock.mockResolvedValue(response);

  await expect(getLocalGraphForensicExport(input)).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_get_local_graph_forensic_export", { input });
});

test("startBackup sends repository-backed backup input", async () => {
  const input = {
    repositoryId: "repo-1",
    reason: "release backup",
    archiveFormat: "BACKUP_ARCHIVE_FORMAT_TAR_ZST" as const,
    convergenceTimeoutSeconds: 120,
  };
  const response = { operation: { backupSetId: "backup-set-1" }, backupSet: null };
  invokeMock.mockResolvedValue(response);

  await expect(startBackup(input)).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_start_backup", { input });
});

test("getBackupOperation sends backup set id", async () => {
  const response = { operation: { backupSetId: "backup-set-1" } };
  invokeMock.mockResolvedValue(response);

  await expect(getBackupOperation({ backupSetId: "backup-set-1" })).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_get_backup_operation", { input: { backupSetId: "backup-set-1" } });
});

test("cancelBackupOperation sends cancel reason", async () => {
  const input = { backupSetId: "backup-set-1", reason: "operator requested" };
  const response = { operation: { backupSetId: "backup-set-1", state: "BACKUP_OPERATION_STATE_CANCELED" } };
  invokeMock.mockResolvedValue(response);

  await expect(cancelBackupOperation(input)).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_cancel_backup_operation", { input });
});

test("listBackupOperations sends pagination input", async () => {
  const response = { operations: [], nextPageToken: "next" };
  invokeMock.mockResolvedValue(response);

  await expect(listBackupOperations({ pageSize: 10, pageToken: "cursor" })).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_list_backup_operations", { input: { pageSize: 10, pageToken: "cursor" } });
});

test("listBackupSets sends repository pagination input", async () => {
  const response = { backupSets: [], nextPageToken: "next" };
  invokeMock.mockResolvedValue(response);

  await expect(listBackupSets({ repositoryId: "repo-1", pageSize: 10, pageToken: "cursor" })).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_list_backup_sets", { input: { repositoryId: "repo-1", pageSize: 10, pageToken: "cursor" } });
});

test("validateBackupSet sends repository backup set id", async () => {
  const input = { repositoryId: "repo-1", backupSetId: "backup-set-1" };
  const response = { valid: true, errors: [], backupSet: { backupSetId: "backup-set-1" } };
  invokeMock.mockResolvedValue(response);

  await expect(validateBackupSet(input)).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_validate_backup_set", { input });
});

test("deleteBackupSet sends repository backup set id", async () => {
  const input = { repositoryId: "repo-1", backupSetId: "backup-set-1", reason: "cleanup" };
  const response = { repositoryId: "repo-1", backupSetId: "backup-set-1", state: "BACKUP_DELETION_STATE_DELETED" };
  invokeMock.mockResolvedValue(response);

  await expect(deleteBackupSet(input)).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_delete_backup_set", { input });
});

test("getPrincipal sends principal id", async () => {
  const response = { principalId: "prn_alice", username: "alice", state: "PRINCIPAL_STATE_ACTIVE" };
  invokeMock.mockResolvedValue(response);

  await expect(getPrincipal("prn_alice")).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_get_principal", { principalId: "prn_alice" });
});

test("listPrincipalRoles sends principal id", async () => {
  const response = { grants: [], effectiveRoles: ["system_admin"] };
  invokeMock.mockResolvedValue(response);

  await expect(listPrincipalRoles("prn_alice")).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_list_principal_roles", { principalId: "prn_alice" });
});

test("listPrincipalCapabilities sends principal id", async () => {
  const response = { grants: [], effectiveCapabilities: ["CAPABILITY_IDENTITY_GRANT_MANAGE"] };
  invokeMock.mockResolvedValue(response);

  await expect(listPrincipalCapabilities("prn_alice")).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_list_principal_capabilities", { principalId: "prn_alice" });
});

test("listPrincipalSessions sends principal scoped input", async () => {
  const response = { sessions: [], nextPageToken: "" };
  invokeMock.mockResolvedValue(response);

  await expect(listPrincipalSessions({ principalId: "prn_alice", includeInactive: true })).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_list_principal_sessions", {
    input: { principalId: "prn_alice", includeInactive: true },
  });
});

test("revokePrincipalSession sends session input", async () => {
  invokeMock.mockResolvedValue(undefined);

  await expect(revokePrincipalSession({ principalId: "prn_alice", authSessionId: "sess_1" })).resolves.toBeUndefined();

  expect(invokeMock).toHaveBeenCalledWith("admin_revoke_principal_session", {
    input: { principalId: "prn_alice", authSessionId: "sess_1" },
  });
});

test("revokePrincipalSessions sends principal id", async () => {
  const response = { revokedCount: 2 };
  invokeMock.mockResolvedValue(response);

  await expect(revokePrincipalSessions("prn_alice")).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_revoke_principal_sessions", { principalId: "prn_alice" });
});

test("getSpace sends space id", async () => {
  const response = { spaceId: "sp_main", name: "Main", state: "SPACE_STATE_ACTIVE" };
  invokeMock.mockResolvedValue(response);

  await expect(getSpace("sp_main")).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_get_space", { spaceId: "sp_main" });
});

test("createSpace sends create input", async () => {
  const response = { space: { spaceId: "sp_main", name: "Main" }, defaultDomainId: "dom_default" };
  invokeMock.mockResolvedValue(response);

  await expect(createSpace({ name: "Main", ownerUsername: "martin", defaultDomainKey: "default", defaultDomainName: "Default" })).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_create_space", {
    input: { name: "Main", ownerUsername: "martin", defaultDomainKey: "default", defaultDomainName: "Default" },
  });
});

test("deleteSpace sends space id", async () => {
  invokeMock.mockResolvedValue(undefined);

  await expect(deleteSpace("sp_main")).resolves.toBeUndefined();

  expect(invokeMock).toHaveBeenCalledWith("admin_delete_space", { spaceId: "sp_main" });
});

test("listDomains sends space scoped input", async () => {
  const response = { domains: [], nextPageToken: "" };
  invokeMock.mockResolvedValue(response);

  await expect(listDomains({ spaceId: "sp_main", includeSystem: true })).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_list_domains", {
    input: { spaceId: "sp_main", includeSystem: true },
  });
});

test("getSemanticMaintenanceStatus sends space input", async () => {
  const response = { enabled: true, degraded: false };
  invokeMock.mockResolvedValue(response);

  await expect(getSemanticMaintenanceStatus({ spaceId: "sp_main" })).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_get_semantic_maintenance_status", {
    input: { spaceId: "sp_main" },
  });
});

test("getSemanticReliabilityStatus sends rule binding input", async () => {
  const response = { supported: true, status: { semanticGeneration: "9007199254740993" } };
  invokeMock.mockResolvedValue(response);

  await expect(getSemanticReliabilityStatus({
    spaceId: "sp_main",
    semanticRuleId: "rule_notes",
    embeddingBindingKey: "search",
  })).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_get_semantic_reliability_status", {
    input: {
      spaceId: "sp_main",
      semanticRuleId: "rule_notes",
      embeddingBindingKey: "search",
    },
  });
});

test("rebuildSemanticRule sends one guarded mutation request and preserves error category", async () => {
  const input = { spaceId: "sp_main", semanticRuleId: "rule_notes", embeddingBindingKey: "search" };
  invokeMock.mockRejectedValue({ kind: "unavailable", severity: "error", message: "semantic maintenance request failed" });

  await expect(rebuildSemanticRule(input)).rejects.toEqual({ kind: "unavailable", severity: "error", message: "semantic maintenance request failed", detail: undefined });
  expect(invokeMock).toHaveBeenCalledTimes(1);
  expect(invokeMock).toHaveBeenCalledWith("admin_rebuild_semantic_rule", { input });
});

test("retrySemanticMaintenanceWork sends action input", async () => {
  const response = { workItemId: "work_1" };
  invokeMock.mockResolvedValue(response);
  await expect(retrySemanticMaintenanceWork({ spaceId: "sp_main", workItemId: "work_1" })).resolves.toEqual(response);
  expect(invokeMock).toHaveBeenCalledWith("admin_retry_semantic_maintenance_work", { input: { spaceId: "sp_main", workItemId: "work_1" } });
});

test("cancelSemanticMaintenanceWork sends action input", async () => {
  const response = { workItemId: "work_1" };
  invokeMock.mockResolvedValue(response);
  await expect(cancelSemanticMaintenanceWork({ spaceId: "sp_main", workItemId: "work_1" })).resolves.toEqual(response);
  expect(invokeMock).toHaveBeenCalledWith("admin_cancel_semantic_maintenance_work", { input: { spaceId: "sp_main", workItemId: "work_1" } });
});

test("listSemanticMaintenanceWork sends filter input", async () => {
  const response = { items: [] };
  invokeMock.mockResolvedValue(response);

  await expect(listSemanticMaintenanceWork({ spaceId: "sp_main", status: "failed_retryable", limit: 20 })).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_list_semantic_maintenance_work", {
    input: { spaceId: "sp_main", status: "failed_retryable", limit: 20 },
  });
});

test("listSemanticRules sends space scoped input", async () => {
  const response = { rules: [], nextPageToken: "" };
  invokeMock.mockResolvedValue(response);

  await expect(listSemanticRules({ spaceId: "sp_main", includeDisabled: true })).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_list_semantic_rules", {
    input: { spaceId: "sp_main", includeDisabled: true },
  });
});

test("listInferencePackages sends pagination input", async () => {
  const response = { packages: [], nextPageToken: "next" };
  invokeMock.mockResolvedValue(response);

  await expect(listInferencePackages({ pageSize: 25, pageToken: "cursor" })).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_list_inference_packages", {
    input: { pageSize: 25, pageToken: "cursor" },
  });
});

test("listModelEndpoints sends include disabled input", async () => {
  const response = { modelEndpoints: [], nextPageToken: "" };
  invokeMock.mockResolvedValue(response);

  await expect(listModelEndpoints({ includeDisabled: true })).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_list_model_endpoints", {
    input: { includeDisabled: true },
  });
});

test("listModels sends kind filter", async () => {
  const response = { models: [], nextPageToken: "" };
  invokeMock.mockResolvedValue(response);

  await expect(listModels({ kind: "embedding" })).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_list_models", {
    input: { kind: "embedding" },
  });
});

test("listVectorStores sends include disabled input", async () => {
  const response = { vectorStores: [], nextPageToken: "" };
  invokeMock.mockResolvedValue(response);

  await expect(listVectorStores({ includeDisabled: true })).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_list_vector_stores", {
    input: { includeDisabled: true },
  });
});

test("procedure controls invoke typed enable and disable commands", async () => {
  const input = { spaceId: "sp1", domainId: "dom1", procedureId: "procedure-1" };
  const response = {
    control: {
      spaceId: "sp1",
      domainId: "dom1",
      procedureId: "procedure-1",
      procedureVersion: 1,
      targetStatus: "enabled",
      controlEpoch: "18446744073709551615",
      controllingPrincipalId: "principal-1",
      affectedPartitions: [0, 1],
      acknowledgedPartitions: [0, 1],
      completed: true,
      completionRevision: "18446744073709551614",
      committedAt: "1793478000",
      completedAt: "1793478001",
    },
  };
  invokeMock.mockResolvedValue(response);

  await expect(enableGraphProcedure(input)).resolves.toEqual(response);
  await expect(disableGraphProcedure(input)).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenNthCalledWith(1, "admin_enable_graph_procedure", { input });
  expect(invokeMock).toHaveBeenNthCalledWith(2, "admin_disable_graph_procedure", { input });
});

test("procedure inference attempt services preserve opaque snapshot and change cursors", async () => {
  const filter = { domainId: "dom1", states: ["started" as const] };
  const snapshotInput = { spaceId: "sp1", filter, pageSize: 50, pageToken: "opaque snapshot token" };
  const changesInput = { spaceId: "sp1", filter, pageSize: 100, afterCursor: "opaque change cursor" };
  invokeMock.mockResolvedValueOnce({ attempts: [] }).mockResolvedValueOnce({ changes: [] });

  await listProcedureInferenceAttempts(snapshotInput);
  await listProcedureInferenceAttemptChanges(changesInput);

  expect(invokeMock).toHaveBeenNthCalledWith(1, "admin_list_procedure_inference_attempts", { input: snapshotInput });
  expect(invokeMock).toHaveBeenNthCalledWith(2, "admin_list_procedure_inference_attempt_changes", { input: changesInput });
});

test("getProcedureInferenceAttempt invokes the typed detail command", async () => {
  const input = { spaceId: "sp1", attemptId: "attempt-1" };
  invokeMock.mockResolvedValue({ id: "attempt-1" });

  await getProcedureInferenceAttempt(input);

  expect(invokeMock).toHaveBeenCalledWith("admin_get_procedure_inference_attempt", { input });
});

test("semanticSearch invokes client semantic search command", async () => {
  const response = {
    results: [],
    warnings: [],
    nextPageToken: "opaque-next",
    filterExecutionMode: "semantic_index_pushdown",
    examinedSemanticCandidates: 12,
    eligibleSemanticCandidates: 4,
  };
  const input = { spaceId: "sp1", domainId: "dom1", query: "graph memory", limit: 10 };
  invokeMock.mockResolvedValue(response);

  await expect(semanticSearch(input)).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("client_semantic_search", { input });
});

test("lexicalSearch invokes client lexical search command", async () => {
  const response = { results: [], nextPageToken: "", freshness: null, warnings: [] };
  const input = { spaceId: "sp1", domainId: "dom1", lexicalQuery: "graph AND memory", pageSize: 10 };
  invokeMock.mockResolvedValue(response);

  await expect(lexicalSearch(input)).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("client_lexical_search", { input });
});

test("getLexicalIndexStatus invokes client lexical status command", async () => {
  const input = { spaceId: "sp1", domainId: "dom1" };
  const response = { spaceId: "sp1", domainId: "dom1", state: "LEXICAL_INDEX_STATE_READY" };
  invokeMock.mockResolvedValue(response);

  await expect(getLexicalIndexStatus(input)).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("client_get_lexical_index_status", { input });
});

test("rebuildLexicalIndex invokes admin lexical rebuild command", async () => {
  const input = { spaceId: "sp1", domainId: "dom1", dryRun: true };
  const response = { spaceId: "sp1", domainId: "dom1", accepted: true, dryRun: true, warnings: [] };
  invokeMock.mockResolvedValue(response);

  await expect(rebuildLexicalIndex(input)).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_rebuild_lexical_index", { input });
});

test("listModelEndpointCapabilities sends filters", async () => {
  const response = { modelEndpointCapabilities: [], nextPageToken: "" };
  invokeMock.mockResolvedValue(response);

  await expect(listModelEndpointCapabilities({ operation: "embeddings", includeDisabled: true })).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_list_model_endpoint_capabilities", {
    input: { operation: "embeddings", includeDisabled: true },
  });
});

test("applyInferencePackage sends package document", async () => {
  const input = {
    name: "standard-openai-chat",
    version: "2026-06",
    source: "standard-openai-chat.json",
    model_endpoints: [{ key: "openai", enabled: true }],
    models: [{ key: "openai/gpt-4o", kind: "generative" }],
    vector_stores: [{ key: "mycel-file", enabled: true }],
    model_endpoint_capabilities: [{ model_endpoint: "openai", model: "openai/gpt-4o", operation: "chat" }],
  };
  const response = {
    package: { inferencePackageId: "pkg-1", name: input.name, version: input.version, source: input.source, checksum: "", definitionCounts: {}, installedAt: "", installedBy: "admin" },
    modelEndpointCount: 1,
    modelCount: 1,
    vectorStoreCount: 1,
    capabilityCount: 1,
  };
  invokeMock.mockResolvedValue(response);

  await expect(applyInferencePackage(input)).resolves.toEqual(response);

  expect(invokeMock).toHaveBeenCalledWith("admin_apply_inference_package", { input });
});
