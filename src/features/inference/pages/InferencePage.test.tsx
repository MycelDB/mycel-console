import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import type { ConsolePrincipalContext } from "../../console";
import { InferencePage } from "./InferencePage";

const principalContext: ConsolePrincipalContext = {
  session: { addr: "127.0.0.1:9091", principalId: "operator", username: "operator" },
  roles: [],
  capabilities: ["inference.catalog.read", "inference.catalog.manage"],
  capabilityState: {
    kind: "complete",
    capabilities: [
      { capability: "inference.catalog.read" },
      { capability: "inference.catalog.manage" },
    ],
  },
  warnings: [],
};

function services() {
  return {
    listInferencePackagesService: jest.fn().mockResolvedValue({
      packages: [
        {
          inferencePackageId: "package-1",
          name: "managed",
          version: "1",
          source: "builtin",
          checksum: "sha256:test",
          definitionCounts: {},
          installedAt: "",
          installedBy: "operator",
        },
      ],
      nextPageToken: "",
    }),
    listModelEndpointsService: jest.fn().mockResolvedValue({
      modelEndpoints: [],
      nextPageToken: "",
    }),
    listModelsService: jest.fn().mockResolvedValue({
      models: [
        {
          modelId: "model-1",
          key: "provider/model",
          kind: "generative",
          modelName: "model",
          connectorTypes: ["openai"],
          dimensions: 0,
          inputModalities: ["text"],
          outputModalities: ["text"],
          vectorSpaceKey: "",
          contextTokens: 8192,
          maxOutputTokens: 1024,
          enabled: true,
        },
      ],
      nextPageToken: "",
    }),
    listModelEndpointCapabilitiesService: jest.fn().mockResolvedValue({
      modelEndpointCapabilities: [
        {
          modelEndpointCapabilityId: "capability-1",
          modelEndpointId: "endpoint-1",
          modelEndpointKey: "provider",
          modelId: "model-1",
          modelKey: "provider/model",
          operation: "chat",
          enabled: true,
        },
      ],
      nextPageToken: "",
    }),
    listManagedInferenceCatalogResourcesService: jest.fn().mockResolvedValue([]),
    createManagedInferenceCatalogResourceService: jest.fn(),
    listManagedInferenceCatalogVersionsService: jest.fn().mockResolvedValue([]),
    createManagedInferenceCatalogVersionService: jest.fn(),
    manageInferenceCatalogVersionService: jest.fn(),
    applyInferencePackageService: jest.fn(),
  };
}

function renderPage(path = "/intelligence/models?tab=generative") {
  const props = services();
  render(
    <MemoryRouter initialEntries={[path]}>
      <InferencePage {...props} principalContext={principalContext} />
    </MemoryRouter>,
  );
  return props;
}

test("renders replacement catalog and generic model inventory", async () => {
  const props = renderPage();

  expect(screen.getByRole("heading", { name: "Models" })).toBeInTheDocument();
  expect(
    screen.getByRole("heading", { name: "Replacement inference catalog" }),
  ).toBeInTheDocument();
  expect(await screen.findByText("provider/model")).toBeInTheDocument();
  await waitFor(() =>
    expect(props.listManagedInferenceCatalogResourcesService).toHaveBeenCalled(),
  );
});

test("loads import history without exposing retired access tabs", async () => {
  const props = renderPage();
  await userEvent.click(screen.getByRole("tab", { name: "Import history" }));

  expect(await screen.findByText("managed")).toBeInTheDocument();
  expect(props.listInferencePackagesService).toHaveBeenCalled();
  expect(screen.queryByRole("tab", { name: "Credentials" })).not.toBeInTheDocument();
  expect(screen.queryByRole("tab", { name: "Policies" })).not.toBeInTheDocument();
});
