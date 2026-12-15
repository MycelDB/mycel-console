import type { ReactNode } from "react";
import { Navigate, Route, Routes, useParams } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { AccountPage } from "../../features/account";
import { BackupsPage } from "../../features/backups";
import { ClusterPage, NodeDetailPage } from "../../features/cluster";
import { DashboardPage } from "../../features/dashboard/pages/DashboardPage";
import { ActivityPage } from "../../features/activity/ActivityPage";
import { AccessPage } from "../../features/intelligence/access";
import { ModelsPage } from "../../features/intelligence/models";
import { AutomationsPage } from "../../features/intelligence/automations";
import {
  SemanticRuleEditorPage,
  SemanticRulesPage,
} from "../../features/intelligence/semantic";
import { IndexesPage } from "../../features/intelligence/indexes/pages/IndexesPage";
import { VectorStoresPage } from "../../features/intelligence/vector-stores";
import { SearchProfilesPage } from "../../features/intelligence/search-profiles";
import { ExactRetrievalPage } from "../../features/retrieval/pages/ExactRetrievalPage";
import { SearchProfileRetrievalPage } from "../../features/retrieval/pages/SearchProfileRetrievalPage";
import { RetrievalStoragePage } from "../../features/retrieval-storage";
import { SpaceDetailPage, SpacesPage } from "../../features/spaces";
import { UsagePage } from "../../features/usage";
import { UserDetailPage, UsersPage } from "../../features/users";
import { Text, themeClasses } from "../typography";
import {
  evaluateRequirements,
  navigationCapabilityState,
  requirement,
  type CapabilityRequirement,
  type ConsolePrincipalContext,
} from "../../features/console";
import type { PrincipalSession } from "../../types/auth";
import type { Theme } from "../../types/theme";

export type AppShellProps = {
  session: PrincipalSession;
  loggingOut: boolean;
  logoutError: string;
  principalContext?: ConsolePrincipalContext | null;
  principalContextLoading?: boolean;
  theme: Theme;
  onToggleTheme: () => void;
  onLogout: () => void;
};

function RequireCapabilities({
  principalContext,
  requirements,
  children,
}: {
  principalContext?: ConsolePrincipalContext | null;
  requirements: CapabilityRequirement[];
  children: ReactNode;
}) {
  const state = navigationCapabilityState(principalContext);
  if (!evaluateRequirements(state, requirements).available) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

function PrincipalAccessRedirect() {
  const { principalId = "" } = useParams();
  return (
    <Navigate
      to={`/principals/${encodeURIComponent(principalId)}?tab=access`}
      replace
    />
  );
}

function RequireRaftCluster({
  principalContext,
  children,
}: {
  principalContext?: ConsolePrincipalContext | null;
  children: ReactNode;
}) {
  if (
    principalContext?.clusterRuntime &&
    principalContext.clusterRuntime.engine !== "raft"
  ) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

export function AppShell({
  session,
  loggingOut,
  logoutError,
  principalContext,
  principalContextLoading = false,
  theme,
  onToggleTheme,
  onLogout,
}: AppShellProps) {
  return (
    <div
      className={`flex h-screen overflow-hidden ${themeClasses.surface.app} ${themeClasses.text.parts.primaryLight} ${themeClasses.text.parts.darkPrimary}`}
    >
      <Sidebar
        session={session}
        theme={theme}
        loggingOut={loggingOut}
        principalContext={principalContext}
        onToggleTheme={onToggleTheme}
        onLogout={onLogout}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        {logoutError && (
          <Text
            intent="danger"
            size="sm"
            className="border-b border-red-500/30 bg-red-950/40 px-6 py-2"
          >
            {logoutError}
          </Text>
        )}
        <main className="min-h-0 flex-1 overflow-y-auto p-6">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route
              path="/dashboard"
              element={
                <DashboardPage
                  session={session}
                  principalContext={principalContext}
                />
              }
            />
            <Route path="/activity" element={<ActivityPage />} />
            <Route
              path="/me"
              element={
                <AccountPage
                  session={session}
                  principalContext={principalContext}
                  loading={principalContextLoading}
                />
              }
            />
            <Route
              path="/principals"
              element={
                <RequireCapabilities
                  principalContext={principalContext}
                  requirements={[requirement("identity.principal.read")]}
                >
                  <UsersPage principalContext={principalContext} />
                </RequireCapabilities>
              }
            />
            <Route
              path="/principals/:principalId"
              element={
                <RequireCapabilities
                  principalContext={principalContext}
                  requirements={[requirement("identity.principal.read")]}
                >
                  <UserDetailPage principalContext={principalContext} />
                </RequireCapabilities>
              }
            />
            <Route
              path="/principals/:principalId/access"
              element={<PrincipalAccessRedirect />}
            />
            <Route
              path="/access"
              element={<Navigate to="/principals" replace />}
            />
            <Route
              path="/operators"
              element={<Navigate to="/principals" replace />}
            />
            <Route
              path="/spaces"
              element={<SpacesPage principalContext={principalContext} />}
            />
            <Route
              path="/spaces/:spaceId"
              element={<SpaceDetailPage principalContext={principalContext} />}
            />
            <Route
              path="/intelligence/search-profiles"
              element={
                <RequireCapabilities
                  principalContext={principalContext}
                  requirements={[requirement("search.profile.read")]}
                >
                  <SearchProfilesPage principalContext={principalContext} />
                </RequireCapabilities>
              }
            />
            <Route
              path="/intelligence/retrieval-storage"
              element={
                <RequireCapabilities
                  principalContext={principalContext}
                  requirements={[requirement("retrieval.storage.inspect")]}
                >
                  <RetrievalStoragePage principalContext={principalContext} />
                </RequireCapabilities>
              }
            />
            <Route
              path="/search"
              element={<Navigate to="/retrieval" replace />}
            />
            <Route
              path="/retrieval"
              element={
                <RequireCapabilities
                  principalContext={principalContext}
                  requirements={[requirement("retrieval.execute")]}
                >
                  <ExactRetrievalPage principalContext={principalContext} />
                </RequireCapabilities>
              }
            />
            <Route
              path="/retrieval/profiles"
              element={
                <RequireCapabilities
                  principalContext={principalContext}
                  requirements={[requirement("search.profile.execute")]}
                >
                  <SearchProfileRetrievalPage
                    principalContext={principalContext}
                  />
                </RequireCapabilities>
              }
            />
            <Route
              path="/usage"
              element={
                <RequireCapabilities
                  principalContext={principalContext}
                  requirements={[requirement("usage.read")]}
                >
                  <UsagePage principalContext={principalContext} />
                </RequireCapabilities>
              }
            />
            <Route
              path="/backups"
              element={<BackupsPage principalContext={principalContext} />}
            />
            <Route
              path="/cluster"
              element={
                <RequireCapabilities
                  principalContext={principalContext}
                  requirements={[requirement("cluster.read")]}
                >
                  <RequireRaftCluster principalContext={principalContext}>
                    <ClusterPage />
                  </RequireRaftCluster>
                </RequireCapabilities>
              }
            />
            <Route
              path="/cluster/nodes/:nodeKey"
              element={
                <RequireCapabilities
                  principalContext={principalContext}
                  requirements={[requirement("cluster.read")]}
                >
                  <RequireRaftCluster principalContext={principalContext}>
                    <NodeDetailPage />
                  </RequireRaftCluster>
                </RequireCapabilities>
              }
            />
            <Route
              path="/inference"
              element={<Navigate to="/intelligence/models" replace />}
            />
            <Route
              path="/intelligence/access"
              element={
                <RequireCapabilities
                  principalContext={principalContext}
                  requirements={[
                    requirement("inference.catalog.read"),
                    requirement("inference.profile.read"),
                  ]}
                >
                  <AccessPage principalContext={principalContext} />
                </RequireCapabilities>
              }
            />
            <Route
              path="/intelligence/models"
              element={
                <RequireCapabilities
                  principalContext={principalContext}
                  requirements={[requirement("inference.catalog.read")]}
                >
                  <ModelsPage principalContext={principalContext} />
                </RequireCapabilities>
              }
            />
            <Route
              path="/intelligence/indexes"
              element={
                <RequireCapabilities
                  principalContext={principalContext}
                  requirements={[requirement("index.read")]}
                >
                  <IndexesPage principalContext={principalContext} />
                </RequireCapabilities>
              }
            />
            <Route
              path="/intelligence/vector-stores"
              element={
                <RequireCapabilities
                  principalContext={principalContext}
                  requirements={[requirement("inference.catalog.read")]}
                >
                  <VectorStoresPage principalContext={principalContext} />
                </RequireCapabilities>
              }
            />
            <Route
              path="/intelligence/automations"
              element={
                <RequireCapabilities
                  principalContext={principalContext}
                  requirements={[
                    requirement("automation.read"),
                    requirement("space.read"),
                    requirement("domain.read"),
                  ]}
                >
                  <AutomationsPage principalContext={principalContext} />
                </RequireCapabilities>
              }
            />
            <Route
              path="/intelligence/semantic-rules"
              element={
                <RequireCapabilities
                  principalContext={principalContext}
                  requirements={[
                    requirement("semantic.search"),
                    requirement("space.read"),
                    requirement("domain.read"),
                  ]}
                >
                  <SemanticRulesPage principalContext={principalContext} />
                </RequireCapabilities>
              }
            />
            <Route
              path="/intelligence/semantic-rules/new"
              element={
                <RequireCapabilities
                  principalContext={principalContext}
                  requirements={[
                    requirement("semantic.search"),
                    requirement("space.read"),
                    requirement("domain.read"),
                  ]}
                >
                  <SemanticRuleEditorPage
                    mode="create"
                    principalContext={principalContext}
                  />
                </RequireCapabilities>
              }
            />
            <Route
              path="/intelligence/semantic-rules/:ruleId"
              element={
                <RequireCapabilities
                  principalContext={principalContext}
                  requirements={[
                    requirement("semantic.search"),
                    requirement("space.read"),
                    requirement("domain.read"),
                  ]}
                >
                  <SemanticRuleEditorPage
                    mode="edit"
                    principalContext={principalContext}
                  />
                </RequireCapabilities>
              }
            />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
