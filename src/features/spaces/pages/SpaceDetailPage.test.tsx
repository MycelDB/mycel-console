import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import type { ConsolePrincipalContext } from "../../console";
import { SpaceDetailPage, type SpaceDetailPageProps } from "./SpaceDetailPage";

const space = {
  spaceId: "sp_main",
  name: "Main",
  state: "SPACE_STATE_ACTIVE",
  owner: {
    principalType: "Principal Type User",
    id: "user_1",
    displayName: "Ada",
  },
  createTime: "1710000000",
  updateTime: "1710003600",
  callerAccess: {
    roles: ["SPACE_ROLE_OWNER"],
    capabilities: ["CAPABILITY_SPACE_READ", "CAPABILITY_GRAPH_WRITE"],
  },
};

const domain = {
  spaceId: "sp_main",
  domainId: "dom_default",
  key: "default",
  name: "Default",
  description: "",
  state: "DOMAIN_STATE_ACTIVE",
  isDefault: true,
  system: false,
};

const principalContext: ConsolePrincipalContext = {
  session: { addr: "127.0.0.1:9091", principalId: "operator", username: "operator" },
  roles: [],
  capabilities: ["automation.read", "automation.manage"],
  capabilityState: {
    kind: "complete",
    capabilities: [
      { capability: "automation.read" },
      { capability: "automation.manage" },
    ],
  },
  warnings: [],
};

function renderDetail(overrides: Partial<SpaceDetailPageProps> = {}) {
  const props = {
    getSpaceService: jest.fn().mockResolvedValue(space),
    listDomainsService: jest.fn().mockResolvedValue({
      domains: [domain],
      nextPageToken: "",
    }),
    lookupSpaceRouteService: jest.fn().mockResolvedValue({
      partitionId: 1,
      leaderNodeId: 2,
      replicaNodeIds: [2, 3],
    }),
    listAutomationsService: jest.fn().mockResolvedValue({ automations: [] }),
    listAutomationInvocationsService: jest.fn().mockResolvedValue({ invocations: [] }),
    listManagedInferenceProfilesService: jest.fn().mockResolvedValue([]),
    ...overrides,
  };
  render(
    <MemoryRouter initialEntries={["/spaces/sp_main"]}>
      <Routes>
        <Route
          path="/spaces/:spaceId"
          element={<SpaceDetailPage {...props} principalContext={principalContext} />}
        />
      </Routes>
    </MemoryRouter>,
  );
  return props;
}

test("loads space details without retired semantic surfaces", async () => {
  const props = renderDetail();

  expect(screen.getByText(/loading space/i)).toBeInTheDocument();
  expect(await screen.findByRole("heading", { name: "Main" })).toBeInTheDocument();
  expect(props.getSpaceService).toHaveBeenCalledWith("sp_main");
  expect(props.listDomainsService).toHaveBeenCalledWith({
    spaceId: "sp_main",
    pageSize: 100,
    pageToken: "",
    includeSystem: false,
  });
  expect(screen.getByText("Ada")).toBeInTheDocument();
  expect(screen.getByRole("tab", { name: "General" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  expect(screen.queryByRole("tab", { name: "Semantic" })).not.toBeInTheDocument();
});

test("uses managed inference profiles for automation editing", async () => {
  const listManagedInferenceProfilesService = jest.fn().mockResolvedValue([
    {
      inferenceProfileId: "profile-1",
      spaceId: "sp_main",
      domainId: "dom_default",
      key: "automation-chat",
      displayName: "Automation chat",
      description: "",
      activeVersionId: "profile-version-1",
      labels: {},
      createTime: "",
      updateTime: "",
      deleteTime: "",
    },
  ]);
  renderDetail({ listManagedInferenceProfilesService });

  await screen.findByRole("heading", { name: "Main" });
  await userEvent.click(screen.getByRole("tab", { name: "Automations" }));
  await userEvent.click(await screen.findByRole("button", { name: "Create automation" }));

  await waitFor(() =>
    expect(listManagedInferenceProfilesService).toHaveBeenCalledWith({
      spaceId: "sp_main",
      domainId: "dom_default",
      includeDeleted: false,
    }),
  );
  expect(
    await screen.findByRole("option", { name: /Automation chat/ }),
  ).toBeInTheDocument();
});

test("renders load errors", async () => {
  renderDetail({ getSpaceService: jest.fn().mockRejectedValue(new Error("space unavailable")) });
  expect(await screen.findByText("space unavailable")).toBeInTheDocument();
});
