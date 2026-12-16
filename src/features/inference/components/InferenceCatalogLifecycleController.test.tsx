import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { InferenceCatalogLifecycleController } from "./InferenceCatalogLifecycleController";
import type {
  CreateManagedInferenceCatalogResourceInput,
  ManageInferenceCatalogVersionInput,
  ManagedInferenceCatalogResourceInfo,
  ManagedInferenceCatalogVersionInfo,
} from "../../../types/inferenceCatalog";

const endpointResource: ManagedInferenceCatalogResourceInfo = {
  resourceKind: "endpoint",
  resourceId: "endpoint-1",
  spaceId: "space-1",
  domainId: "",
  key: "primary",
  displayName: "Primary",
  description: "",
  activeVersionId: "version-1",
  labels: {},
  createTime: "1",
  updateTime: "1",
};

const endpointVersion: ManagedInferenceCatalogVersionInfo = {
  inferenceCatalogVersionId: "version-2",
  resourceKind: "endpoint",
  resourceId: "endpoint-1",
  version: "9007199254740993",
  spaceId: "space-1",
  domainId: "",
  endpoint: {
    connectorType: "openai-compatible",
    endpointUrl: "https://inference.example.test/v1",
    networkClass: "public_internet",
    privacyClass: "third_party",
    credentialAuthTypes: ["bearer"],
    parameterDefinitions: [],
    resolvedParameters: {},
  },
  model: null,
  capability: null,
  priceDefinition: null,
  resolvedDependencies: [],
  lifecycle: "active",
  readiness: "ready",
  diagnostics: [],
  createTime: "1",
  updateTime: "1",
};

test("creates a typed endpoint without client etags or fingerprints", async () => {
  const createResourceService = jest.fn(
    async (_input: CreateManagedInferenceCatalogResourceInput) => ({
      resource: endpointResource,
      catalogVersion: endpointVersion,
      operation: null,
    }),
  );
  render(
    <InferenceCatalogLifecycleController
      scope={{ spaceId: "space-1", domainId: "" }}
      canManage
      listResourcesService={async () => []}
      createResourceService={createResourceService}
    />,
  );

  fireEvent.click(
    await screen.findByRole("button", { name: "Create catalog resource" }),
  );
  fireEvent.change(screen.getByLabelText("Catalog key"), {
    target: { value: "primary" },
  });
  fireEvent.change(screen.getByLabelText("Catalog display name"), {
    target: { value: "Primary" },
  });
  fireEvent.change(screen.getByLabelText("Endpoint URL"), {
    target: { value: "https://inference.example.test/v1" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Create catalog resource" }));

  await waitFor(() => expect(createResourceService).toHaveBeenCalledTimes(1));
  const submitted = createResourceService.mock.calls[0][0];
  expect(submitted.resourceKind).toBe("endpoint");
  expect(submitted.contract.endpoint).toEqual(
    expect.objectContaining({
      connectorType: "openai-compatible",
      endpointUrl: "https://inference.example.test/v1",
      credentialAuthTypes: ["bearer"],
    }),
  );
  expect("etag" in submitted).toBe(false);
  expect(JSON.stringify(submitted)).not.toMatch(/fingerprint/i);
});

test("creates models only from an exact server contract source", async () => {
  const createResourceService = jest.fn(
    async (_input: CreateManagedInferenceCatalogResourceInput) => ({
      resource: { ...endpointResource, resourceKind: "model" as const, resourceId: "model-1" },
      catalogVersion: null,
      operation: null,
    }),
  );
  render(
    <InferenceCatalogLifecycleController
      scope={{ spaceId: "space-1", domainId: "" }}
      canManage
      listResourcesService={async () => []}
      createResourceService={createResourceService}
    />,
  );

  fireEvent.change(await screen.findByLabelText("Catalog resource kind"), {
    target: { value: "model" },
  });
  fireEvent.click(
    await screen.findByRole("button", { name: "Create catalog resource" }),
  );
  fireEvent.change(screen.getByLabelText("Catalog key"), {
    target: { value: "chat" },
  });
  fireEvent.change(screen.getByLabelText("Catalog display name"), {
    target: { value: "Chat" },
  });
  fireEvent.change(screen.getByLabelText("Model contract source version ID"), {
    target: { value: "server-model-version-1" },
  });
  fireEvent.change(screen.getByLabelText("Provider model name"), {
    target: { value: "provider-chat" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Create catalog resource" }));

  await waitFor(() => expect(createResourceService).toHaveBeenCalledTimes(1));
  const model = createResourceService.mock.calls[0][0].contract.model;
  expect(model).toEqual(
    expect.objectContaining({
      contractSourceVersionId: "server-model-version-1",
      providerModelName: "provider-chat",
    }),
  );
  expect(model && "preprocessingContract" in model).toBe(false);
  expect(model && "outputContract" in model).toBe(false);
  expect(JSON.stringify(model)).not.toMatch(/fingerprint/i);
});

test("requires explicit review and sends no etag for catalog activation", async () => {
  const manageVersionService = jest.fn(
    async (_input: ManageInferenceCatalogVersionInput) => ({
      resource: null,
      catalogVersion: endpointVersion,
      operation: null,
    }),
  );
  render(
    <InferenceCatalogLifecycleController
      scope={{ spaceId: "space-1", domainId: "" }}
      canManage
      listResourcesService={async () => [endpointResource]}
      listVersionsService={async () => [endpointVersion]}
      manageVersionService={manageVersionService}
    />,
  );

  fireEvent.click(await screen.findByRole("button", { name: "Versions" }));
  fireEvent.click(await screen.findByRole("button", { name: "Activate" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirm activate" }));
  expect(
    await screen.findByText(/explicit catalog lifecycle confirmation/i),
  ).toBeInTheDocument();
  expect(manageVersionService).not.toHaveBeenCalled();
  fireEvent.click(
    screen.getByLabelText(/reviewed the immutable contract/i),
  );
  fireEvent.click(screen.getByRole("button", { name: "Confirm activate" }));

  await waitFor(() => expect(manageVersionService).toHaveBeenCalledTimes(1));
  const submitted = manageVersionService.mock.calls[0][0];
  expect(submitted).toEqual(
    expect.objectContaining({
      inferenceCatalogVersionId: "version-2",
      action: "activate",
    }),
  );
  expect("etag" in submitted).toBe(false);
});

test("preserves catalog versions and price rates as decimal strings", async () => {
  const priceResource: ManagedInferenceCatalogResourceInfo = {
    ...endpointResource,
    resourceKind: "price_definition",
    resourceId: "price-1",
    key: "chat-price",
  };
  const priceVersion: ManagedInferenceCatalogVersionInfo = {
    ...endpointVersion,
    resourceKind: "price_definition",
    resourceId: "price-1",
    endpoint: null,
    priceDefinition: {
      currency: "USD",
      capabilityVersionIds: ["capability-version-1"],
      fixedRequestMicros: "9007199254740993",
      batchItemMicros: "0",
      inputMicrosPerMillionTokens: "1000000",
      outputMicrosPerMillionTokens: "2000000",
    },
  };
  render(
    <InferenceCatalogLifecycleController
      scope={{ spaceId: "space-1", domainId: "" }}
      canManage={false}
      listResourcesService={async (input) =>
        input.resourceKind === "price_definition" ? [priceResource] : []
      }
      listVersionsService={async () => [priceVersion]}
    />,
  );

  fireEvent.change(await screen.findByLabelText("Catalog resource kind"), {
    target: { value: "price_definition" },
  });
  fireEvent.click(await screen.findByRole("button", { name: "Versions" }));
  expect(await screen.findByText(/Version 9007199254740993/)).toBeInTheDocument();
  expect(screen.getByText(/request 9007199254740993 µ/)).toBeInTheDocument();
});
