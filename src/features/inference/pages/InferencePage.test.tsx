import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import { InferencePage } from "./InferencePage";
import type {
  ApplyInferencePackageResponse,
  ListInferencePackagesInput,
  ListInferencePackagesResponse,
  ManagedInferenceAttemptInfo,
} from "../../../types/inference";

const packagesResponse: ListInferencePackagesResponse = {
  packages: [
    {
      inferencePackageId: "pkg-1",
      name: "standard-openai-chat",
      version: "2026-10",
      source: "standard-openai-chat.json",
      checksum: "abc",
      definitionCounts: { model_endpoints: 1, models: 2 },
      installedAt: "2026-07-06T20:00:00Z",
      installedBy: "admin",
    },
  ],
  nextPageToken: "",
};

function catalogEndpoint(key: string) {
  return {
    modelEndpointId: key,
    key,
    name: `Endpoint ${key}`,
    connectorType: "openai-compatible",
    endpointUrl: `https://${key}.example.test/v1`,
    networkClass: "external_https",
    privacyClass: "third_party",
    authModes: ["api_key"],
    operations: ["chat"],
    enabled: true,
  };
}

function catalogModel(modelId: string) {
  return {
    modelId,
    key: `provider/${modelId}`,
    kind: "generative",
    modelName: modelId,
    connectorTypes: ["custom"],
    dimensions: 0,
    inputModalities: ["text"],
    outputModalities: ["text"],
    vectorSpaceKey: "",
  };
}

function catalogCapability(
  modelEndpointCapabilityId: string,
  modelId: string,
  operation: string,
) {
  return {
    modelEndpointCapabilityId,
    modelEndpointId: "endpoint",
    modelId,
    operation,
    enabled: true,
  };
}

function LocationView() {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <div data-testid="location">{location.pathname}{location.search}</div>
      <button type="button" onClick={() => navigate(-1)}>Browser back</button>
    </>
  );
}

function renderPage(
  overrides: Partial<Parameters<typeof InferencePage>[0]> = {},
  initialEntry = "/intelligence/models",
) {
  const services = {
    listInferencePackagesService: jest
      .fn<
        Promise<ListInferencePackagesResponse>,
        [ListInferencePackagesInput | undefined]
      >()
      .mockResolvedValue(packagesResponse),
    applyInferencePackageService: jest
      .fn<Promise<ApplyInferencePackageResponse>, any>()
      .mockResolvedValue({
        package: packagesResponse.packages[0],
        modelEndpointCount: 1,
        modelCount: 2,
        vectorStoreCount: 1,
        capabilityCount: 2,
      }),
    listManagedInferenceCatalogResourcesService: jest.fn().mockResolvedValue([]),
    createManagedInferenceCatalogResourceService: jest.fn(),
    listManagedInferenceCatalogVersionsService: jest.fn().mockResolvedValue([]),
    createManagedInferenceCatalogVersionService: jest.fn(),
    manageInferenceCatalogVersionService: jest.fn(),
    listModelEndpointsService: jest.fn().mockResolvedValue({
      modelEndpoints: [
        {
          modelEndpointId: "ep1",
          key: "openai",
          name: "OpenAI",
          connectorType: "openai-compatible",
          endpointUrl: "https://api.openai.com/v1",
          networkClass: "external_https",
          privacyClass: "third_party",
          authModes: ["api_key"],
          operations: ["embeddings"],
          enabled: true,
        },
      ],
      nextPageToken: "",
    }),
    listModelsService: jest.fn().mockResolvedValue({
      models: [
        {
          modelId: "m1",
          key: "openai/text-embedding-3-small",
          kind: "embedding",
          modelName: "text-embedding-3-small",
          connectorTypes: ["openai-compatible"],
          dimensions: 1536,
          inputModalities: ["text"],
          outputModalities: ["embedding"],
          vectorSpaceKey: "openai/text-embedding-3-small",
        },
        {
          modelId: "m2",
          key: "openai/gpt-5.6-terra",
          kind: "generative",
          modelName: "gpt-5.6-terra",
          connectorTypes: ["openai-compatible"],
          dimensions: 0,
          inputModalities: ["text", "image"],
          outputModalities: ["text", "json"],
          vectorSpaceKey: "",
          metadata: {
            context_tokens: 1_050_000,
            max_output_tokens: 128_000,
          },
        },
      ],
      nextPageToken: "",
    }),
    listVectorStoresService: jest.fn().mockResolvedValue({
      vectorStores: [
        {
          vectorStoreId: "vs1",
          key: "mycel-file",
          name: "Mycel File",
          type: "mycel-file",
          privacyClass: "local_only",
          enabled: true,
        },
      ],
      nextPageToken: "",
    }),
    getPhase3ControlPlaneService: jest.fn().mockResolvedValue({
      profiles: [],
      credentials: [],
      budgets: [],
      analyzers: [],
      grants: [],
      policies: [],
      unresolvedEmbeddingClaims: 0,
    }),
    createPhase3CredentialService: jest.fn(),
    rotatePhase3CredentialService: jest.fn(),
    listModelEndpointCapabilitiesService: jest.fn().mockResolvedValue({
      modelEndpointCapabilities: [
        {
          modelEndpointCapabilityId: "cap1",
          modelEndpointId: "ep1",
          modelEndpointKey: "openai",
          modelId: "m1",
          modelKey: "openai/text-embedding-3-small",
          operation: "embeddings",
          enabled: true,
        },
        {
          modelEndpointCapabilityId: "cap2",
          modelEndpointId: "ep1",
          modelEndpointKey: "openai",
          modelId: "m2",
          modelKey: "openai/gpt-5.6-terra",
          operation: "chat",
          enabled: true,
        },
      ],
      nextPageToken: "",
    }),
    ...overrides,
  };
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <InferencePage {...services} />
      <LocationView />
    </MemoryRouter>,
  );
  return services;
}

function renderAccessPage(
  overrides: Partial<Parameters<typeof InferencePage>[0]> = {},
) {
  return renderPage(
    { section: "access", ...overrides },
    "/intelligence/access",
  );
}

async function submitInferencePackageImport() {
  await userEvent.click(
    screen.getByRole("button", { name: /import package json/i }),
  );
  fireEvent.change(screen.getByLabelText(/or paste package json/i), {
    target: {
      value: JSON.stringify({
        name: "standard-openai-chat",
        version: "2026-10",
        model_endpoints: [{ key: "openai", enabled: true }],
      }),
    },
  });
  await userEvent.click(
    screen.getByRole("button", { name: /^import package$/i }),
  );
}

test("lists authoritative attempts with conservative accounting evidence", async () => {
  const attempt = {
    inferenceAttemptId: "attempt-1",
    requestId: "request-1",
    duplicateOfAttemptId: "",
    spaceId: "",
    domainId: "",
    workloadPrincipalId: "actor-1",
    operation: "chat",
    usageMode: "interactive",
    state: "ambiguous",
    inferenceProfileVersionId: "profile-version-1",
    endpointVersionId: "endpoint-version-1",
    modelVersionId: "model-version-1",
    capabilityVersionId: "capability-version-1",
    inferenceCredentialId: "credential-1",
    credentialGrantId: "grant-1",
    authorizationPolicyId: "policy-1",
    budgetPolicyVersionId: "budget-version-1",
    budgetReservationId: "reservation-1",
    priceDefinitionVersionId: "price-version-1",
    reservedCostMicros: 45,
    sequence: 3,
    providerStartFenced: true,
    usageKnown: false,
    outcomeKnown: false,
    providerDurationKnown: false,
    inputTokens: 100,
    outputTokens: 50,
    providerMillis: 1000,
    chargedCostMicros: 0,
    errorReason: "provider_outcome_ambiguous",
    providerRequestId: "provider-request-1",
    sanitizedEvidence: { route_priority: "0" },
    admittedTime: "100",
    providerStartTime: "101",
    completedTime: "102",
    updateTime: "102",
  } satisfies ManagedInferenceAttemptInfo;
  const listManagedInferenceAttemptsService = jest.fn().mockResolvedValue({
    attempts: [attempt],
    nextPageToken: "",
  });
  renderAccessPage({
    listManagedInferenceAttemptsService,
    listSpacesService: jest.fn().mockResolvedValue({
      spaces: [],
      nextPageToken: "",
    }),
  });

  await userEvent.click(screen.getByRole("tab", { name: "Attempts" }));

  expect(await screen.findByText("attempt-1")).toBeInTheDocument();
  expect(screen.getByText("Conservatively reserved")).toBeInTheDocument();
  expect(listManagedInferenceAttemptsService).toHaveBeenCalledWith({
    spaceId: "",
    domainId: "",
    pageSize: 100,
  });
});

test("uses a supported concrete OpenAI model in the setup wizard", async () => {
  renderAccessPage();

  await userEvent.click(
    await screen.findByRole("button", { name: "Configure OpenAI" }),
  );

  expect(screen.getByLabelText("Model ref")).toHaveValue(
    "openai/gpt-5.6-terra",
  );
});

test("renders counted model-kind tabs without a nested model tab row", async () => {
  renderPage();

  expect(await screen.findByText("openai/gpt-5.6-terra")).toBeInTheDocument();
  expect(
    screen.getByRole("heading", { name: /^models$/i }),
  ).toBeInTheDocument();
  const tabs = screen.getAllByRole("tab").map((tab) => tab.textContent);
  expect(tabs).toEqual([
    "Generative (1)",
    "Embedding (1)",
    "Endpoints",
    "Import history",
  ]);
  expect(screen.getByRole("tab", { name: "Generative (1)" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  expect(screen.queryByRole("tab", { name: "Models" })).not.toBeInTheDocument();
  expect(screen.getAllByRole("tablist")).toHaveLength(1);

  await userEvent.click(screen.getByRole("tab", { name: "Import history" }));

  expect(await screen.findByText("standard-openai-chat")).toBeInTheDocument();
  expect(screen.getByText("2026-10")).toBeInTheDocument();
  expect(screen.getByText(/Model Endpoints: 1/)).toBeInTheDocument();
});

test("paginates models before reporting tab counts", async () => {
  const listModelsService = jest
    .fn()
    .mockResolvedValueOnce({
      models: [
        {
          modelId: "m2",
          key: "provider/generative",
          kind: "generative",
          modelName: "generative",
          connectorTypes: ["custom"],
          dimensions: 0,
          inputModalities: ["text"],
          outputModalities: ["text"],
          vectorSpaceKey: "",
        },
      ],
      nextPageToken: "model-page-2",
    })
    .mockResolvedValueOnce({
      models: [
        {
          modelId: "m1",
          key: "provider/embedding",
          kind: "embedding",
          modelName: "embedding",
          connectorTypes: ["custom"],
          dimensions: 768,
          inputModalities: ["text"],
          outputModalities: ["embedding"],
          vectorSpaceKey: "provider/embedding",
        },
      ],
      nextPageToken: "",
    });
  renderPage({ listModelsService });

  expect(
    await screen.findByRole("tab", { name: "Generative (1)" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("tab", { name: "Embedding (1)" }),
  ).toBeInTheDocument();
  expect(listModelsService).toHaveBeenNthCalledWith(1, { pageSize: 100 });
  expect(listModelsService).toHaveBeenNthCalledWith(2, {
    pageSize: 100,
    pageToken: "model-page-2",
  });
});

test("links catalog tabs through the URL and honors browser navigation", async () => {
  const services = renderPage();

  await screen.findByText("openai/gpt-5.6-terra");
  await userEvent.click(screen.getByRole("tab", { name: "Endpoints" }));

  expect(await screen.findByText("Openai Compatible")).toBeInTheDocument();
  expect(screen.getByTestId("location")).toHaveTextContent(
    "/intelligence/models?tab=endpoints",
  );
  expect(services.listModelEndpointsService).toHaveBeenCalledWith({
    pageSize: 100,
    includeDisabled: false,
  });

  await userEvent.click(screen.getByRole("button", { name: "Browser back" }));

  expect(
    await screen.findByRole("tab", { name: "Generative (1)" }),
  ).toHaveAttribute("aria-selected", "true");
});

test("filters generative models only by applicable supported operations", async () => {
  const summarizeModel = {
    modelId: "m3",
    key: "provider/summarizer",
    kind: "generative",
    modelName: "summarizer",
    connectorTypes: ["openai-compatible"],
    dimensions: 0,
    inputModalities: ["text"],
    outputModalities: ["text"],
    vectorSpaceKey: "",
  };
  const services = renderPage({
    listModelsService: jest.fn().mockResolvedValue({
      models: [
        {
          ...summarizeModel,
          modelId: "m2",
          key: "provider/chat-only",
          modelName: "chat-only",
        },
        summarizeModel,
      ],
      nextPageToken: "",
    }),
    listModelEndpointCapabilitiesService: jest.fn().mockResolvedValue({
      modelEndpointCapabilities: [
        {
          modelEndpointCapabilityId: "chat-cap",
          modelEndpointId: "ep1",
          modelEndpointKey: "provider",
          modelId: "m2",
          operation: "chat",
          enabled: true,
        },
        {
          modelEndpointCapabilityId: "summary-cap",
          modelEndpointId: "ep1",
          modelEndpointKey: "provider",
          modelId: "m3",
          operation: "summarize",
          enabled: true,
        },
      ],
      nextPageToken: "",
    }),
  });

  await screen.findByText("provider/chat-only");
  const operation = screen.getByLabelText("Filter operation");
  expect(within(operation).queryByRole("option", { name: "Embeddings" })).not.toBeInTheDocument();

  await userEvent.selectOptions(operation, "summarize");

  const summarizeKey = await screen.findByText("provider/summarizer");
  expect(screen.queryByText("provider/chat-only")).not.toBeInTheDocument();
  expect(
    within(summarizeKey.closest("tr") as HTMLElement).getByText(
      "Summarize · provider",
    ),
  ).toBeInTheDocument();
  expect(services.listModelEndpointCapabilitiesService).toHaveBeenLastCalledWith({
    pageSize: 500,
    operation: "summarize",
    includeDisabled: false,
  });
});

test("filters canonical disabled models until Include disabled is selected", async () => {
  renderPage({
    listModelsService: jest.fn().mockResolvedValue({
      models: [
        {
          modelId: "active-model",
          key: "provider/active",
          kind: "generative",
          modelName: "active",
          connectorTypes: ["custom"],
          dimensions: 0,
          inputModalities: ["text"],
          outputModalities: ["text"],
          vectorSpaceKey: "",
          enabled: true,
        },
        {
          modelId: "disabled-model",
          key: "provider/disabled",
          kind: "generative",
          modelName: "disabled",
          connectorTypes: ["custom"],
          dimensions: 0,
          inputModalities: ["text"],
          outputModalities: ["text"],
          vectorSpaceKey: "",
          enabled: false,
        },
      ],
      nextPageToken: "",
    }),
    listModelEndpointCapabilitiesService: jest.fn().mockResolvedValue({
      modelEndpointCapabilities: [],
      nextPageToken: "",
    }),
  });

  expect(await screen.findByText("provider/active")).toBeInTheDocument();
  expect(screen.queryByText("provider/disabled")).not.toBeInTheDocument();
  expect(screen.getByRole("tab", { name: "Generative (1)" })).toBeInTheDocument();

  await userEvent.click(screen.getByLabelText("Include disabled"));

  expect(await screen.findByText("provider/disabled")).toBeInTheDocument();
  expect(screen.getByRole("tab", { name: "Generative (2)" })).toBeInTheDocument();
});

test("supports direct embedding navigation without generative controls", async () => {
  const services = renderPage({}, "/intelligence/models?tab=embedding");

  expect(await screen.findByText("1,536")).toBeInTheDocument();
  expect(screen.getByText("Embeddings · openai")).toBeInTheDocument();
  expect(screen.getByRole("tab", { name: "Embedding (1)" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  expect(screen.queryByLabelText("Filter operation")).not.toBeInTheDocument();
  expect(screen.getByRole("columnheader", { name: "Vector compatibility" })).toBeInTheDocument();
  expect(screen.getByRole("columnheader", { name: "Availability" })).toBeInTheDocument();
  expect(services.listModelEndpointCapabilitiesService).toHaveBeenCalledWith({
    pageSize: 500,
    operation: "",
    includeDisabled: false,
  });

  await userEvent.click(screen.getByRole("button", { name: "Refresh" }));
  await waitFor(() => expect(services.listModelsService).toHaveBeenCalledTimes(2));
  expect(screen.getByRole("tab", { name: "Embedding (1)" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});

test("uses a model-kind-specific loading state", async () => {
  renderPage(
    {
      listModelsService: jest.fn().mockReturnValue(new Promise(() => {})),
      listModelEndpointCapabilitiesService: jest
        .fn()
        .mockReturnValue(new Promise(() => {})),
    },
    "/intelligence/models?tab=embedding",
  );

  expect(
    await screen.findByText("Loading embedding models…"),
  ).toBeInTheDocument();
});

test("exposes unknown model kinds through a conditional Other tab", async () => {
  renderPage({
    listModelsService: jest.fn().mockResolvedValue({
      models: [
        {
          modelId: "future-1",
          key: "provider/reranker",
          kind: "reranker",
          modelName: "reranker",
          connectorTypes: ["custom"],
          dimensions: 0,
          inputModalities: ["text"],
          outputModalities: ["score"],
          vectorSpaceKey: "",
        },
      ],
      nextPageToken: "",
    }),
  });

  const otherTab = await screen.findByRole("tab", { name: "Other (1)" });
  await userEvent.click(otherTab);

  expect(await screen.findByText("provider/reranker")).toBeInTheDocument();
  expect(screen.getByText("Reranker")).toBeInTheDocument();
  expect(screen.queryByLabelText("Filter operation")).not.toBeInTheDocument();
  expect(screen.getByTestId("location")).toHaveTextContent(
    "/intelligence/models?tab=other",
  );
});

test("supports keyboard navigation between model-kind tabs", async () => {
  renderPage();

  const generativeTab = await screen.findByRole("tab", {
    name: "Generative (1)",
  });
  generativeTab.focus();
  await userEvent.keyboard("{ArrowRight}");

  expect(screen.getByRole("tab", { name: "Embedding (1)" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  expect(screen.getByTestId("location")).toHaveTextContent(
    "/intelligence/models?tab=embedding",
  );
});

test("creates credentials from pasted API keys", async () => {
  const createInferenceCredentialService = jest.fn().mockResolvedValue({});
  renderAccessPage({
    listInferenceCredentialsService: jest
      .fn()
      .mockResolvedValue({ credentials: [], nextPageToken: "" }),
    createInferenceCredentialService,
  });

  await userEvent.click(screen.getByRole("tab", { name: "Credentials" }));
  expect(await screen.findByLabelText(/^Endpoint$/i)).toHaveValue("ep1");
  expect(screen.getByLabelText(/^Credential key$/i)).toBeInTheDocument();
  expect(screen.queryByLabelText(/^Display name$/i)).not.toBeInTheDocument();
  expect(screen.queryByLabelText(/^Owner type$/i)).not.toBeInTheDocument();
  expect(screen.queryByLabelText(/^Owner ID$/i)).not.toBeInTheDocument();
  expect(screen.queryByLabelText(/^Auth type$/i)).not.toBeInTheDocument();
  expect(screen.getByLabelText(/^Make default$/i)).toBeChecked();
  await userEvent.type(
    await screen.findByLabelText(/^API key$/i),
    "sk-test-secret",
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Create credential" }),
  );

  await waitFor(() =>
    expect(createInferenceCredentialService).toHaveBeenCalledWith(
      expect.objectContaining({
        key: "openai-default",
        displayName: "openai-default",
        modelEndpointId: "ep1",
        ownerType: "system",
        ownerId: "system",
        authType: "api_key",
        secretValue: "sk-test-secret",
        isDefault: true,
      }),
    ),
  );
  expect(screen.getByLabelText(/^API key$/i)).toHaveValue("");
});

test("revokes credentials from the credentials table", async () => {
  const credential = {
    credentialId: "cred1",
    key: "wrong-key",
    displayName: "Wrong key",
    modelEndpointId: "ep1",
    modelEndpointKey: "openai",
    ownerType: "system",
    ownerId: "system",
    authType: "api_key",
    secretId: "sec1",
    status: "active",
    isDefault: false,
    createTime: "",
    updateTime: "",
    lastUsedTime: "",
    secretVersion: "",
    secretSuffix: "bad1",
    rotatedAt: "",
  };
  const setInferenceCredentialStatusService = jest.fn().mockResolvedValue({
    credential: { ...credential, status: "revoked" },
  });
  const confirmSpy = jest.spyOn(window, "confirm");
  renderAccessPage({
    listInferenceCredentialsService: jest.fn().mockResolvedValue({
      credentials: [credential],
      nextPageToken: "",
    }),
    setInferenceCredentialStatusService,
  });

  await userEvent.click(screen.getByRole("tab", { name: "Credentials" }));
  expect(await screen.findByText("wrong-key")).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "Revoke" }));
  expect(confirmSpy).not.toHaveBeenCalled();
  expect(
    await screen.findByRole("heading", { name: "Revoke wrong-key?" }),
  ).toBeInTheDocument();
  expect(setInferenceCredentialStatusService).not.toHaveBeenCalled();

  await userEvent.click(
    screen.getByRole("button", { name: "Revoke credential" }),
  );

  await waitFor(() =>
    expect(setInferenceCredentialStatusService).toHaveBeenCalledWith({
      credential: "wrong-key",
      credentialId: "cred1",
      status: "revoked",
    }),
  );
  expect(
    await screen.findByText("Credential wrong-key revoked."),
  ).toBeInTheDocument();
  confirmSpy.mockRestore();
});

test("prompts for package import when no credential endpoints are available", async () => {
  renderAccessPage({
    listModelEndpointsService: jest
      .fn()
      .mockResolvedValue({ modelEndpoints: [], nextPageToken: "" }),
    listInferenceCredentialsService: jest
      .fn()
      .mockResolvedValue({ credentials: [], nextPageToken: "" }),
  });

  expect(screen.getByRole("tab", { name: "Credentials" })).toHaveAttribute(
    "aria-selected",
    "true",
  );

  expect(
    await screen.findByText(/No enabled endpoints are available/i),
  ).toBeInTheDocument();
  expect(screen.getByLabelText(/^Endpoint$/i)).toBeDisabled();
  expect(
    screen.getByRole("button", { name: "Create credential" }),
  ).toBeDisabled();
});

test("creates grants with dynamic resource selectors", async () => {
  const createInferenceCredentialGrantService = jest.fn().mockResolvedValue({});
  const services = renderAccessPage({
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
    listInferenceCredentialsService: jest.fn().mockResolvedValue({
      credentials: [
        {
          credentialId: "cred1",
          key: "openai-default",
          displayName: "OpenAI default",
          modelEndpointId: "ep1",
          modelEndpointKey: "openai",
          ownerType: "system",
          ownerId: "",
          authType: "api_key",
          secretId: "sec1",
          status: "active",
          isDefault: true,
          createTime: "",
          updateTime: "",
          lastUsedTime: "",
          secretVersion: "",
          secretSuffix: "test",
          rotatedAt: "",
        },
      ],
      nextPageToken: "",
    }),
    listInferenceCredentialGrantsService: jest
      .fn()
      .mockResolvedValue({ credentialGrants: [], nextPageToken: "" }),
    createInferenceCredentialGrantService,
  });

  await userEvent.click(screen.getByRole("tab", { name: "Grants" }));
  expect(screen.queryByLabelText(/^Space$/i)).not.toBeInTheDocument();
  await userEvent.click(
    await screen.findByRole("button", { name: /^Create grant$/i }),
  );
  await userEvent.selectOptions(
    await screen.findByLabelText(/^Space$/i),
    "sp1",
  );
  await waitFor(() =>
    expect(services.listDomainsService).toHaveBeenCalledWith({
      spaceId: "sp1",
      pageSize: 100,
      includeSystem: false,
    }),
  );
  await userEvent.selectOptions(
    await screen.findByLabelText(/^Domain$/i),
    "dom1",
  );
  await userEvent.selectOptions(screen.getByLabelText(/^Model$/i), "m1");
  await userEvent.selectOptions(screen.getByLabelText(/^Endpoint$/i), "ep1");
  await userEvent.selectOptions(
    screen.getByLabelText(/^Credential$/i),
    "cred1",
  );
  expect(screen.getByLabelText(/embeddings/i)).toBeChecked();

  await userEvent.click(
    screen.getByRole("button", { name: /^create grant$/i }),
  );

  await waitFor(() =>
    expect(createInferenceCredentialGrantService).toHaveBeenCalledWith(
      expect.objectContaining({
        spaceId: "sp1",
        credentialId: "cred1",
        modelEndpointId: "ep1",
        modelId: "m1",
        operations: ["embeddings"],
        scope: expect.objectContaining({
          spaceId: "sp1",
          domainId: "dom1",
          includeDescendants: true,
        }),
      }),
    ),
  );
});

test("filters grants with dynamic scope dropdowns", async () => {
  const services = renderAccessPage({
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
        {
          spaceId: "sp1",
          domainId: "dom2",
          key: "archive",
          name: "Archive",
          description: "",
          state: "active",
          isDefault: false,
          system: false,
        },
      ],
      nextPageToken: "",
    }),
    listInferenceCredentialsService: jest
      .fn()
      .mockResolvedValue({ credentials: [], nextPageToken: "" }),
    listInferenceCredentialGrantsService: jest.fn().mockResolvedValue({
      credentialGrants: [
        {
          credentialGrantId: "grant1",
          credentialId: "cred-main",
          scope: { spaceId: "sp1", domainId: "dom1" },
          operations: ["chat"],
          modelEndpointKey: "openai",
          modelKey: "gpt",
          state: "active",
        },
        {
          credentialGrantId: "grant2",
          credentialId: "cred-archive",
          scope: { spaceId: "sp1", domainId: "dom2" },
          operations: ["chat"],
          modelEndpointKey: "openai",
          modelKey: "gpt",
          state: "active",
        },
      ],
      nextPageToken: "",
    }),
  });

  await userEvent.click(screen.getByRole("tab", { name: "Grants" }));
  expect(screen.queryByLabelText(/^Space ID$/i)).not.toBeInTheDocument();
  await userEvent.selectOptions(
    await screen.findByLabelText(/^Filter space$/i),
    "sp1",
  );
  await waitFor(() =>
    expect(services.listInferenceCredentialGrantsService).toHaveBeenCalledWith({
      spaceId: "sp1",
      includeExpired: false,
      pageSize: 100,
    }),
  );
  expect(await screen.findByText("cred-main")).toBeInTheDocument();
  expect(screen.getByText("cred-archive")).toBeInTheDocument();

  await userEvent.selectOptions(
    await screen.findByLabelText(/^Filter domain$/i),
    "dom1",
  );
  await waitFor(() =>
    expect(screen.queryByText("cred-archive")).not.toBeInTheDocument(),
  );
  expect(screen.getByText("cred-main")).toBeInTheDocument();
});

test("creates profiles with dynamic scope and operation selectors", async () => {
  const createInferenceProfileService = jest.fn().mockResolvedValue({});
  const services = renderAccessPage({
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
    listInferenceProfilesService: jest
      .fn()
      .mockResolvedValue({ inferenceProfiles: [], nextPageToken: "" }),
    createInferenceProfileService,
  });

  await userEvent.click(screen.getByRole("tab", { name: "Profiles" }));
  expect(screen.queryByLabelText(/^Space ID$/i)).not.toBeInTheDocument();
  await userEvent.selectOptions(
    await screen.findByLabelText(/^Filter space$/i),
    "sp1",
  );
  await waitFor(() =>
    expect(services.listDomainsService).toHaveBeenCalledWith({
      spaceId: "sp1",
      pageSize: 100,
      includeSystem: false,
    }),
  );
  await userEvent.selectOptions(
    await screen.findByLabelText(/^Filter domain$/i),
    "dom1",
  );
  await userEvent.selectOptions(
    screen.getByLabelText(/^Operation$/i),
    "embeddings",
  );
  await userEvent.click(await screen.findByLabelText("Endpoint refs: openai"));
  await userEvent.click(
    await screen.findByLabelText("Model refs: openai/text-embedding-3-small"),
  );

  await userEvent.click(
    screen.getByRole("button", { name: /^Create profile$/i }),
  );

  await waitFor(() =>
    expect(createInferenceProfileService).toHaveBeenCalledWith(
      expect.objectContaining({
        spaceId: "sp1",
        operation: "embeddings",
        domainIds: ["dom1"],
        endpointRefs: ["openai"],
        modelRefs: ["openai/text-embedding-3-small"],
      }),
    ),
  );
});

test("uses multi-select endpoint and model refs for profile creation", async () => {
  const listModelsService = jest.fn().mockResolvedValue({
    models: [
      {
        modelId: "m-chat",
        key: "openai/gpt-5.6-terra",
        kind: "generative",
        modelName: "gpt-5.6-terra",
        connectorTypes: ["openai-compatible"],
        dimensions: 0,
        inputModalities: ["text"],
        outputModalities: ["embedding"],
        vectorSpaceKey: "",
      },
      {
        modelId: "m-embed",
        key: "openai/text-embedding-3-small",
        kind: "embedding",
        modelName: "text-embedding-3-small",
        connectorTypes: ["openai-compatible"],
        dimensions: 1536,
        inputModalities: ["text"],
        outputModalities: ["embedding"],
        vectorSpaceKey: "openai/text-embedding-3-small",
      },
    ],
    nextPageToken: "",
  });
  renderAccessPage({
    listSpacesService: jest
      .fn()
      .mockResolvedValue({ spaces: [], nextPageToken: "" }),
    listInferenceProfilesService: jest
      .fn()
      .mockResolvedValue({ inferenceProfiles: [], nextPageToken: "" }),
    listModelsService,
    listModelEndpointCapabilitiesService: jest.fn().mockResolvedValue({
      modelEndpointCapabilities: [
        {
          modelEndpointCapabilityId: "cap-chat",
          modelEndpointId: "ep1",
          modelEndpointKey: "openai",
          modelId: "m-chat",
          modelKey: "openai/gpt-5.6-terra",
          operation: "chat",
          enabled: true,
        },
        {
          modelEndpointCapabilityId: "cap-embed",
          modelEndpointId: "ep1",
          modelEndpointKey: "openai",
          modelId: "m-embed",
          modelKey: "openai/text-embedding-3-small",
          operation: "embeddings",
          enabled: true,
        },
      ],
      nextPageToken: "",
    }),
  });

  await userEvent.click(screen.getByRole("tab", { name: "Profiles" }));
  await waitFor(() =>
    expect(listModelsService).toHaveBeenCalledWith({ pageSize: 500 }),
  );
  await userEvent.selectOptions(
    await screen.findByLabelText(/^Operation$/i),
    "embeddings",
  );

  expect(screen.queryByText("openai/gpt-5.6-terra")).not.toBeInTheDocument();
  expect(
    await screen.findByText("openai/text-embedding-3-small"),
  ).toBeInTheDocument();
  expect(screen.getByText("openai")).toBeInTheDocument();
});

test("filters policies with dynamic scope dropdowns", async () => {
  const services = renderAccessPage({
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
        {
          spaceId: "sp1",
          domainId: "dom2",
          key: "archive",
          name: "Archive",
          description: "",
          state: "active",
          isDefault: false,
          system: false,
        },
      ],
      nextPageToken: "",
    }),
    listInferencePoliciesService: jest.fn().mockResolvedValue({
      inferencePolicies: [
        {
          inferencePolicyId: "policy1",
          scope: { spaceId: "sp1", domainId: "dom1" },
          effect: "allow",
          operations: ["chat"],
          action: "allow",
          state: "active",
          reason: "main policy",
        },
        {
          inferencePolicyId: "policy2",
          scope: { spaceId: "sp1", domainId: "dom2" },
          effect: "deny",
          operations: ["chat"],
          action: "deny",
          state: "active",
          reason: "archive policy",
        },
      ],
      nextPageToken: "",
    }),
  });

  await userEvent.click(screen.getByRole("tab", { name: "Policies" }));
  expect(screen.queryByLabelText(/^Space ID$/i)).not.toBeInTheDocument();
  await userEvent.selectOptions(
    await screen.findByLabelText(/^Filter space$/i),
    "sp1",
  );
  await waitFor(() =>
    expect(services.listInferencePoliciesService).toHaveBeenCalledWith({
      spaceId: "sp1",
      includeExpired: false,
      pageSize: 100,
    }),
  );
  expect(await screen.findByText("main policy")).toBeInTheDocument();
  expect(screen.getByText("archive policy")).toBeInTheDocument();

  await userEvent.selectOptions(
    await screen.findByLabelText(/^Filter domain$/i),
    "dom1",
  );
  await waitFor(() =>
    expect(screen.queryByText("archive policy")).not.toBeInTheDocument(),
  );
  expect(screen.getByText("main policy")).toBeInTheDocument();
});

test("creates policies with dynamic scope selectors", async () => {
  const createInferencePolicyService = jest.fn().mockResolvedValue({});
  const services = renderAccessPage({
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
    listInferencePoliciesService: jest
      .fn()
      .mockResolvedValue({ inferencePolicies: [], nextPageToken: "" }),
    createInferencePolicyService,
  });

  await userEvent.click(screen.getByRole("tab", { name: "Policies" }));
  expect(screen.queryByLabelText(/^Space ID$/i)).not.toBeInTheDocument();
  expect(screen.queryByLabelText(/^Space$/i)).not.toBeInTheDocument();
  await userEvent.click(
    await screen.findByRole("button", { name: /^Create policy$/i }),
  );
  await userEvent.selectOptions(
    await screen.findByLabelText(/^Space$/i),
    "sp1",
  );
  await waitFor(() =>
    expect(services.listDomainsService).toHaveBeenCalledWith({
      spaceId: "sp1",
      pageSize: 100,
      includeSystem: false,
    }),
  );
  await userEvent.selectOptions(
    await screen.findByLabelText(/^Domain$/i),
    "dom1",
  );
  expect(screen.getByLabelText(/^chat$/i)).toBeChecked();
  const createPolicyButtons = screen.getAllByRole("button", {
    name: "Create policy",
  });
  await userEvent.click(createPolicyButtons[createPolicyButtons.length - 1]);

  await waitFor(() =>
    expect(createInferencePolicyService).toHaveBeenCalledWith(
      expect.objectContaining({
        spaceId: "sp1",
        effect: "allow",
        operations: ["chat", "summarize", "classify"],
        reason: "allow automation inference profile use",
        scope: expect.objectContaining({
          spaceId: "sp1",
          domainId: "dom1",
          includeDescendants: true,
        }),
      }),
    ),
  );
});

test("renders empty package state", async () => {
  renderPage({
    listInferencePackagesService: jest
      .fn()
      .mockResolvedValue({ packages: [], nextPageToken: "" }),
  });

  await screen.findByText("openai/gpt-5.6-terra");
  await userEvent.click(screen.getByRole("tab", { name: "Import history" }));

  expect(
    await screen.findByText(/no inference packages imported yet/i),
  ).toBeInTheDocument();
});

test("loads additional package pages", async () => {
  const listInferencePackagesService = jest
    .fn<
      Promise<ListInferencePackagesResponse>,
      [ListInferencePackagesInput | undefined]
    >()
    .mockResolvedValueOnce({
      packages: [packagesResponse.packages[0]],
      nextPageToken: "next",
    })
    .mockResolvedValueOnce({
      packages: [
        {
          ...packagesResponse.packages[0],
          inferencePackageId: "pkg-2",
          name: "standard-local",
        },
      ],
      nextPageToken: "",
    });
  renderPage({ listInferencePackagesService });

  await screen.findByText("openai/gpt-5.6-terra");
  await userEvent.click(screen.getByRole("tab", { name: "Import history" }));
  expect(await screen.findByText("standard-openai-chat")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: /load more/i }));

  expect(await screen.findByText("standard-local")).toBeInTheDocument();
  expect(listInferencePackagesService).toHaveBeenLastCalledWith({
    pageSize: 50,
    pageToken: "next",
  });
});

test("refresh invokes the selected catalog service", async () => {
  const services = renderPage();

  await screen.findByText("openai/gpt-5.6-terra");
  await userEvent.click(screen.getByRole("tab", { name: "Endpoints" }));
  await screen.findByText("Openai Compatible");
  await userEvent.click(screen.getByRole("button", { name: /^refresh$/i }));

  await waitFor(() =>
    expect(services.listModelEndpointsService).toHaveBeenCalledTimes(2),
  );
});

test("keeps inference catalog readable while hiding package import without manage capability", async () => {
  const services = renderPage({
    principalContext: {
      session: {
        addr: "127.0.0.1:19091",
        principalId: "prn_reader",
        username: "reader",
      },
      roles: [],
      capabilities: ["CAPABILITY_INFERENCE_CATALOG_READ"],
      capabilityState: {
        kind: "complete",
        capabilities: [{ capability: "CAPABILITY_INFERENCE_CATALOG_READ" }],
      },
      warnings: [],
    },
  });

  expect(await screen.findByText("openai/gpt-5.6-terra")).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: /import package json/i }),
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole("region", { name: "Managed inference catalog lifecycle" }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Create catalog resource" }),
  ).not.toBeInTheDocument();
  expect(
    services.listManagedInferenceCatalogResourcesService,
  ).toHaveBeenCalledWith({
    spaceId: "",
    domainId: "",
    resourceKind: "endpoint",
  });
});

test("imports package JSON and shows summary", async () => {
  const services = renderPage();

  await screen.findByText("openai/gpt-5.6-terra");
  await submitInferencePackageImport();

  await waitFor(() =>
    expect(services.applyInferencePackageService).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "standard-openai-chat",
        version: "2026-10",
      }),
    ),
  );
  expect(
    await screen.findByText(/inference package imported/i),
  ).toBeInTheDocument();
  expect(screen.getByText("Model endpoints")).toBeInTheDocument();

  await userEvent.click(
    screen.getByRole("button", { name: /view endpoints/i }),
  );

  expect(await screen.findByText("Openai Compatible")).toBeInTheDocument();
  expect(screen.getByRole("tab", { name: "Endpoints" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});

test("refreshes an already-active endpoint catalog after import and from the summary action", async () => {
  const listModelEndpointsService = jest
    .fn()
    .mockResolvedValueOnce({
      modelEndpoints: [catalogEndpoint("existing-endpoint")],
      nextPageToken: "",
    })
    .mockResolvedValue({
      modelEndpoints: [
        catalogEndpoint("existing-endpoint"),
        catalogEndpoint("imported-endpoint"),
      ],
      nextPageToken: "",
    });
  const services = renderPage({ listModelEndpointsService });

  await userEvent.click(
    await screen.findByRole("tab", { name: "Endpoints" }),
  );
  expect(await screen.findByText("existing-endpoint")).toBeInTheDocument();

  await submitInferencePackageImport();

  expect(await screen.findByText("imported-endpoint")).toBeInTheDocument();
  expect(listModelEndpointsService).toHaveBeenCalledTimes(2);
  expect(services.listInferencePackagesService).toHaveBeenCalledTimes(2);

  await userEvent.click(
    screen.getByRole("button", { name: /view endpoints/i }),
  );
  await waitFor(() =>
    expect(listModelEndpointsService).toHaveBeenCalledTimes(3),
  );
  expect(services.applyInferencePackageService).toHaveBeenCalledTimes(1);
});

test("refreshes models and capabilities while the model tab remains active", async () => {
  const existingModel = catalogModel("existing-model");
  const importedModel = catalogModel("imported-model");
  const listModelsService = jest
    .fn()
    .mockResolvedValueOnce({
      models: [existingModel],
      nextPageToken: "",
    })
    .mockResolvedValue({
      models: [existingModel, importedModel],
      nextPageToken: "",
    });
  const listModelEndpointCapabilitiesService = jest
    .fn()
    .mockResolvedValueOnce({
      modelEndpointCapabilities: [
        catalogCapability("existing-capability", "existing-model", "chat"),
      ],
      nextPageToken: "",
    })
    .mockResolvedValue({
      modelEndpointCapabilities: [
        catalogCapability("existing-capability", "existing-model", "chat"),
        catalogCapability(
          "imported-capability",
          "imported-model",
          "summarize",
        ),
      ],
      nextPageToken: "",
    });
  const services = renderPage({
    listModelsService,
    listModelEndpointCapabilitiesService,
  });

  expect(await screen.findByText("provider/existing-model")).toBeInTheDocument();
  await submitInferencePackageImport();

  expect(await screen.findByText("provider/imported-model")).toBeInTheDocument();
  expect(screen.getByText("Summarize")).toBeInTheDocument();
  expect(listModelsService).toHaveBeenCalledTimes(2);
  expect(listModelEndpointCapabilitiesService).toHaveBeenCalledTimes(2);

  await userEvent.click(
    screen.getByRole("button", { name: /view models/i }),
  );
  await waitFor(() => expect(listModelsService).toHaveBeenCalledTimes(3));
  expect(listModelEndpointCapabilitiesService).toHaveBeenCalledTimes(3);
  expect(services.applyInferencePackageService).toHaveBeenCalledTimes(1);
});

test("preserves model filters while refreshing imported catalog data", async () => {
  let imported = false;
  const summarizingModel = catalogModel("summary-model");
  const chatModel = catalogModel("imported-chat-model");
  const listModelsService = jest.fn().mockImplementation(async () => ({
    models: imported ? [summarizingModel, chatModel] : [summarizingModel],
    nextPageToken: "",
  }));
  const listModelEndpointCapabilitiesService = jest
    .fn()
    .mockImplementation(async (input?: { operation?: string }) => ({
      modelEndpointCapabilities:
        input?.operation === "summarize"
          ? [
              catalogCapability(
                "summary-capability",
                "summary-model",
                "summarize",
              ),
            ]
          : [
              catalogCapability(
                "summary-capability",
                "summary-model",
                "summarize",
              ),
              ...(imported
                ? [
                    catalogCapability(
                      "chat-capability",
                      "imported-chat-model",
                      "chat",
                    ),
                  ]
                : []),
            ],
      nextPageToken: "",
    }));
  const applyInferencePackageService = jest.fn().mockImplementation(async () => {
    imported = true;
    return {
      package: packagesResponse.packages[0],
      modelEndpointCount: 1,
      modelCount: 1,
      vectorStoreCount: 0,
      capabilityCount: 1,
    };
  });
  renderPage({
    applyInferencePackageService,
    listModelsService,
    listModelEndpointCapabilitiesService,
  });

  expect(await screen.findByText("provider/summary-model")).toBeInTheDocument();
  await userEvent.selectOptions(
    screen.getByLabelText("Filter operation"),
    "summarize",
  );
  await waitFor(() =>
    expect(listModelEndpointCapabilitiesService).toHaveBeenCalledWith(
      expect.objectContaining({ operation: "summarize" }),
    ),
  );
  const capabilityReadsBeforeImport =
    listModelEndpointCapabilitiesService.mock.calls.length;

  await submitInferencePackageImport();

  await waitFor(() =>
    expect(listModelEndpointCapabilitiesService.mock.calls.length).toBeGreaterThan(
      capabilityReadsBeforeImport,
    ),
  );
  await screen.findByText(/inference package imported/i);
  expect(screen.getByLabelText("Filter operation")).toHaveValue("summarize");
  expect(screen.getByText("provider/summary-model")).toBeInTheDocument();
  expect(screen.queryByText("provider/imported-chat-model")).not.toBeInTheDocument();
  expect(applyInferencePackageService).toHaveBeenCalledTimes(1);
});

test("preserves import success and offers retry when catalog refresh fails", async () => {
  const existingModel = catalogModel("existing-model");
  const importedModel = catalogModel("imported-model");
  const listModelsService = jest
    .fn()
    .mockResolvedValueOnce({ models: [existingModel], nextPageToken: "" })
    .mockRejectedValueOnce(new Error("catalog read unavailable"))
    .mockResolvedValue({
      models: [existingModel, importedModel],
      nextPageToken: "",
    });
  const services = renderPage({ listModelsService });

  expect(await screen.findByText("provider/existing-model")).toBeInTheDocument();
  await submitInferencePackageImport();

  expect(
    await screen.findByText(/import succeeded, but the follow-up refresh failed/i),
  ).toBeInTheDocument();
  expect(screen.getAllByText(/catalog read unavailable/i).length).toBeGreaterThan(
    0,
  );
  expect(screen.getByText(/inference package imported/i)).toBeInTheDocument();
  expect(services.applyInferencePackageService).toHaveBeenCalledTimes(1);

  await userEvent.click(
    screen.getByRole("button", { name: /retry refresh/i }),
  );

  expect(await screen.findByText("provider/imported-model")).toBeInTheDocument();
  await waitFor(() =>
    expect(
      screen.queryByText(/follow-up refresh failed/i),
    ).not.toBeInTheDocument(),
  );
  expect(services.applyInferencePackageService).toHaveBeenCalledTimes(1);
});

test("routes the vector-store summary action to an authoritative catalog page", async () => {
  renderPage();

  await screen.findByText("openai/gpt-5.6-terra");
  await submitInferencePackageImport();
  await userEvent.click(
    await screen.findByRole("button", { name: /view vector stores/i }),
  );

  expect(screen.getByTestId("location")).toHaveTextContent(
    "/intelligence/vector-stores",
  );
});

test("renders invalid JSON errors", async () => {
  renderPage();

  await screen.findByText("openai/gpt-5.6-terra");
  await userEvent.click(
    screen.getByRole("button", { name: /import package json/i }),
  );
  await userEvent.type(
    screen.getByLabelText(/or paste package json/i),
    "not json",
  );
  await userEvent.click(
    screen.getByRole("button", { name: /^import package$/i }),
  );

  expect(await screen.findByRole("alert")).toHaveTextContent(
    /unexpected token|invalid/i,
  );
});
