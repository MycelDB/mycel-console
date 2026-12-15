import type { Page } from "@playwright/test";

const session = {
  addr: "127.0.0.1:19091",
  principalId: "00000000-0000-0000-0000-000000000013",
  username: "phase13-operator",
  compatibility: {
    daemonBuildVersion: "0.26.0-phase13",
    apiContractId: "myceldb-semantic-refactoring-2.0",
    featureContractVersions: { retrieval: "search-v1", query: "query-resource-v1" },
    enabledServices: ["RetrievalService", "QueryService", "AdminRetrievalStorageService"],
  },
};

const responses: Record<string, unknown> = {
  admin_whoami: session,
  admin_get_my_access: {
    principal: session,
    effectiveRoles: ["system.admin"],
    effectiveCapabilities: ["*"],
    roles: [{ role: "system.admin", source: "phase13-fixture" }],
    capabilities: [{ capability: "*", source: "phase13-fixture", role: "system.admin" }],
    warnings: [],
    complete: true,
  },
  admin_get_cluster_runtime_status: {
    engine: "raft",
    clusterName: "phase13-fixture",
    raftNodeCount: 3,
    raftPartitionCount: 1,
    raftReplicaFactor: 3,
    localRaftNodeId: 1,
    raftNodeAddrs: ["node-1", "node-2", "node-3"],
    raftGroupCount: 2,
    raftGroupsWithLeader: 2,
  },
  admin_get_cluster_status: {
    node: { nodeId: "node_1", nodeName: "node-a", state: "clustered", admitted: true },
    cluster: { clusterId: "phase13", clusterName: "phase13-fixture", mode: "raft" },
    peers: [],
    readiness: {
      clientReady: true,
      metadataApplied: true,
      metadataValidated: true,
      partitionGroupsStarted: true,
      authoritativeClusterId: "phase13",
      localClusterId: "phase13",
      expectedMemberCount: 3,
      readinessBlockers: [],
    },
  },
  admin_get_cluster_health: {
    status: "healthy",
    warnings: [],
    activeMembers: 3,
    pendingMembers: 0,
    unreachablePeers: 0,
    readiness: {
      clientReady: true,
      metadataApplied: true,
      metadataValidated: true,
      partitionGroupsStarted: true,
      authoritativeClusterId: "phase13",
      localClusterId: "phase13",
      expectedMemberCount: 3,
      readinessBlockers: [],
    },
  },
  admin_list_raft_groups: { groups: [], nextPageToken: "" },
  admin_list_activity_events: { events: [], nextPageToken: "", summary: { totalCount: 0, warningCount: 0, errorCount: 0 } },
  admin_list_spaces: {
    spaces: [{ spaceId: "space-phase13", name: "Phase 13", state: "SPACE_STATE_ACTIVE" }],
    nextPageToken: "",
  },
  admin_list_domains: {
    domains: [{
      spaceId: "space-phase13",
      domainId: "domain-phase13",
      key: "phase13",
      name: "Phase 13",
      description: "Deterministic replacement-surface fixture",
      state: "DOMAIN_STATE_ACTIVE",
      isDefault: true,
      system: false,
    }],
    nextPageToken: "",
  },
  admin_list_search_profiles: [],
  admin_get_backup_observability: { snapshot: null },
  admin_list_backup_sets: { backupSets: [], nextPageToken: "" },
  admin_logout: null,
};

export async function installPhase13Fixtures(page: Page): Promise<void> {
  await page.addInitScript((fixtureResponses) => {
    const calls: string[] = [];
    Object.defineProperty(window, "__MYCEL_PHASE13_E2E_CALLS__", { value: calls, configurable: false });
    Object.defineProperty(window, "__MYCEL_PHASE13_E2E_INVOKE__", {
      configurable: false,
      value: async (command: string) => {
        calls.push(command);
        if (Object.prototype.hasOwnProperty.call(fixtureResponses, command)) {
          return structuredClone(fixtureResponses[command]);
        }
        throw {
          kind: "unavailable",
          severity: "warning",
          message: `Phase 13 deterministic fixture does not implement ${command}`,
        };
      },
    });
  }, responses);
}
