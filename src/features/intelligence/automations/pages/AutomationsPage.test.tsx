import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import type { ConsolePrincipalContext } from "../../../console";
import { AutomationsPage, type AutomationsPageProps } from "./AutomationsPage";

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

function services(): Required<
  Pick<
    AutomationsPageProps,
    | "listSpacesService"
    | "listDomainsService"
    | "listAutomationsService"
    | "listAutomationInvocationsService"
    | "listGraphProceduresService"
    | "listGraphAutomationBindingsService"
    | "listManagedInferenceProfilesService"
  >
> {
  return {
    listSpacesService: jest.fn().mockResolvedValue({
      spaces: [{ spaceId: "sp1", name: "Research" }],
      nextPageToken: "",
    }),
    listDomainsService: jest.fn().mockResolvedValue({
      domains: [
        {
          spaceId: "sp1",
          domainId: "dom1",
          key: "main",
          name: "Main",
          description: "",
          state: "active",
          isDefault: true,
          system: false,
        },
      ],
      nextPageToken: "",
    }),
    listAutomationsService: jest.fn().mockResolvedValue({
      automations: [
        {
          id: "summarize",
          name: "Summarize pages",
          version: 1,
          status: "enabled",
          events: ["node.updated"],
          labels: ["Page"],
          updatedAt: "",
        },
      ],
    }),
    listAutomationInvocationsService: jest.fn().mockResolvedValue({
      invocations: [
        {
          id: "run1",
          automationId: "summarize",
          automationVersion: 1,
          eventId: "event1",
          changedElementId: "node1",
          eventType: "node.updated",
          status: "succeeded",
          skipReason: "",
          createdAt: "",
          updatedAt: "",
        },
      ],
    }),
    listGraphProceduresService: jest.fn().mockResolvedValue({ procedures: [] }),
    listGraphAutomationBindingsService: jest.fn().mockResolvedValue({ bindings: [] }),
    listManagedInferenceProfilesService: jest.fn().mockResolvedValue([]),
  };
}

function renderPage(overrides: Partial<AutomationsPageProps> = {}) {
  const props = { ...services(), ...overrides };
  render(
    <MemoryRouter>
      <AutomationsPage
        {...props}
        principalContext={principalContext}
      />
    </MemoryRouter>,
  );
  return props;
}

test("renders graph automation inventory without retired usage summaries", async () => {
  renderPage();

  expect(
    screen.getByRole("heading", { level: 1, name: "Automations" }),
  ).toBeInTheDocument();
  expect(await screen.findByText("Summarize pages")).toBeInTheDocument();
  expect(screen.queryByText(/usage tokens/i)).not.toBeInTheDocument();
});

test("renders recent runs", async () => {
  renderPage();
  await screen.findByText("Summarize pages");
  await userEvent.click(screen.getByRole("tab", { name: "Runs" }));
  expect(await screen.findByText("run1")).toBeInTheDocument();
});

test("loads authoritative managed profiles for the automation editor", async () => {
  const listManagedInferenceProfilesService = jest.fn().mockResolvedValue([
    {
      inferenceProfileId: "profile-1",
      spaceId: "sp1",
      domainId: "dom1",
      key: "automation-chat",
      displayName: "Automation chat",
      description: "",
      activeVersionId: "version-1",
      labels: {},
      createTime: "",
      updateTime: "",
      deleteTime: "",
    },
  ]);
  renderPage({
    listManagedInferenceProfilesService,
    validateAutomationService: jest.fn().mockResolvedValue({
      valid: true,
      error: "",
      normalizedDefinitionJson: "",
    }),
  });

  await screen.findByText("Summarize pages");
  await userEvent.click(screen.getByRole("button", { name: "Create automation" }));

  await waitFor(() =>
    expect(listManagedInferenceProfilesService).toHaveBeenCalledWith({
      spaceId: "sp1",
      domainId: "dom1",
      includeDeleted: false,
    }),
  );
  expect(await screen.findByText(/Automation chat/)).toBeInTheDocument();
});
