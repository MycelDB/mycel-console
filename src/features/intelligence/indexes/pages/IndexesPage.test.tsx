import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { IndexesPage } from "./IndexesPage";
import type { IndexVersionInfo } from "../../../../types/indexes";

const spaces = {
  spaces: [{ spaceId: "space-1", name: "Space One" }],
  nextPageToken: "",
};
const domains = {
  domains: [
    {
      spaceId: "space-1",
      domainId: "domain-1",
      key: "main",
      name: "Main",
      description: "",
      state: "DOMAIN_STATE_ACTIVE",
      isDefault: true,
      system: false,
    },
  ],
  nextPageToken: "",
};
const index = {
  indexId: "index-1",
  key: "documents",
  displayName: "Documents",
  description: "",
  kind: "Vector",
  activeVersionId: "version-1",
  labels: {},
  createTime: "1",
  updateTime: "2",
  deleteTime: "",
};
const version: IndexVersionInfo = {
  indexVersionId: "version-1",
  indexId: "index-1",
  version: "1",
  kind: "Vector",
  embeddingDefinitionVersionIds: ["definition-version-1"],
  partitionMode: "None",
  partitionFieldId: "",
  embeddingTypeId: "type-1",
  metric: "Cosine",
  permittedAlgorithms: ["Flat"],
  lexicalProjections: [],
  lifecycle: "Active",
  readiness: "Ready",
  diagnostics: [],
  activationRevision: "11",
  createTime: "1",
  updateTime: "2",
};

const lexicalVersion: IndexVersionInfo = {
  ...version,
  indexVersionId: "lexical-version-1",
  kind: "Lexical",
  embeddingDefinitionVersionIds: [],
  embeddingTypeId: "",
  metric: "Unspecified",
  permittedAlgorithms: [],
  lexicalProjections: [
    {
      projectionId: "projection-1",
      entityKind: "Node",
      fields: [
        {
          lexicalFieldId: "field-title",
          sourceFieldId: "source-title",
          indexAnalyzerVersionId: "analyzer-index",
          searchAnalyzerVersionId: "analyzer-search",
          emitPositions: true,
          emitOffsets: false,
        },
      ],
    },
  ],
  lexicalDefaultRanking: {
    algorithm: "Bm25f",
    k1: 1.2,
    b: 0.75,
    fields: [{ lexicalFieldId: "field-title", weight: 2, b: 0.5 }],
  },
};

function renderPage(
  capabilities = [
    "index.manage",
    "retrieval.maintenance.manage",
    "retrieval.maintenance.read",
  ],
  suppliedVersions: IndexVersionInfo[] = [version],
) {
  const manageVersionService = jest.fn().mockResolvedValue(version);
  const inspectMaintenanceService = jest.fn().mockResolvedValue({
    visibleRevision: "11",
    desiredRevision: "12",
    outstandingWork: "1",
    generations: [],
    diagnostics: [],
  });
  const validateMaintenanceService = jest.fn().mockResolvedValue({
    valid: true,
    validatedRevision: "11",
    diagnostics: [],
  });
  const startReconciliationService = jest.fn().mockResolvedValue({
    operationId: "operation-1",
    operationType: "retrieval.reconcile",
    state: "Running",
    cancellable: true,
    resourceType: "index_version",
    resourceId: "version-1",
    versionId: "version-1",
    terminalReason: "",
    retryDisposition: "Unspecified",
    createTime: "1",
    updateTime: "1",
  });
  render(
    <IndexesPage
      principalContext={{
        session: {
          addr: "127.0.0.1:19091",
          principalId: "principal-1",
          username: "operator",
        },
        roles: [],
        capabilities,
        capabilityState: {
          kind: "complete",
          capabilities: capabilities.map((capability) => ({ capability })),
        },
        warnings: [],
      }}
      listSpacesService={jest.fn().mockResolvedValue(spaces)}
      listDomainsService={jest.fn().mockResolvedValue(domains)}
      listIndexesService={jest.fn().mockResolvedValue([index])}
      listVersionsService={jest.fn().mockResolvedValue(suppliedVersions)}
      listGenerationsService={jest.fn().mockResolvedValue([
        {
          indexGenerationId: "generation-1",
          indexVersionId: "version-1",
          partitionKey: "",
          nodeId: "7",
          algorithm: "Flat",
          state: "Ready",
          buildRevision: "10",
          appliedRevision: "11",
          durableRevision: "11",
          entryCount: "42",
          storageBytes: "4096",
          diagnostics: [],
          createTime: "1",
          updateTime: "2",
        },
      ])}
      manageVersionService={manageVersionService}
      inspectMaintenanceService={inspectMaintenanceService}
      validateMaintenanceService={validateMaintenanceService}
      deleteIndexService={jest.fn()}
      startRebuildService={jest.fn()}
      startCompactionService={jest.fn()}
      startReconciliationService={startReconciliationService}
      getOperationService={jest.fn()}
      cancelOperationService={jest.fn()}
    />,
  );
  return {
    manageVersionService,
    inspectMaintenanceService,
    validateMaintenanceService,
    startReconciliationService,
  };
}

test("shows logical and physical evidence and requires confirmation for lifecycle actions", async () => {
  const { manageVersionService } = renderPage();
  expect(await screen.findByText("Documents")).toBeInTheDocument();
  expect(await screen.findByText("generation-1")).toBeInTheDocument();
  expect(screen.getByText(/11 \/ 11/)).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "Deprecate" }));
  expect(
    screen.getByRole("dialog", { name: "Review index operation" }),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Confirm" }));

  await waitFor(() =>
    expect(manageVersionService).toHaveBeenCalledWith(
      expect.objectContaining({
        spaceId: "space-1",
        domainId: "domain-1",
        indexVersionId: "version-1",
        action: "deprecate",
      }),
    ),
  );
});

test("inspects maintenance and explicitly reviews reconciliation", async () => {
  const services = renderPage();
  await screen.findByText("Documents");
  await screen.findByText(/Version 1/);

  await userEvent.click(
    screen.getByRole("button", { name: "Inspect maintenance" }),
  );
  await waitFor(() =>
    expect(services.inspectMaintenanceService).toHaveBeenCalledWith(
      expect.objectContaining({
        spaceId: "space-1",
        domainId: "domain-1",
        target: { indexId: "index-1", indexVersionId: "version-1" },
      }),
    ),
  );
  expect(await screen.findByText(/outstanding work 1/)).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "Reconcile" }));
  expect(
    screen.getByRole("dialog", { name: "Review index operation" }),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Confirm" }));
  await waitFor(() =>
    expect(services.startReconciliationService).toHaveBeenCalled(),
  );
  expect(await screen.findByText("operation-1")).toBeInTheDocument();
});

test("shows lexical index configuration without adding an execution route", async () => {
  renderPage(undefined, [lexicalVersion]);
  expect(await screen.findByText(/Lexical Bm25f/)).toBeInTheDocument();
  expect(
    await screen.findByText(/field-title \(analyzer-index \/ analyzer-search\)/),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Execute lexical retrieval" }),
  ).not.toBeInTheDocument();
});

test("keeps management and maintenance controls hidden without exact capabilities", async () => {
  renderPage([]);
  expect(await screen.findByText("Documents")).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Activate" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Rebuild" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Delete index" }),
  ).not.toBeInTheDocument();
});
