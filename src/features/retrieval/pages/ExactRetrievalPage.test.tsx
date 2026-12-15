import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ExactRetrievalPage } from "./ExactRetrievalPage";
import type { RetrievalPageInfo } from "../../../types/retrieval";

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

function page(overrides: Partial<RetrievalPageInfo> = {}): RetrievalPageInfo {
  return {
    results: [
      {
        entityKind: "Node",
        entityId: "node-1",
        score: 0.9,
        rank: 1,
        freshness: "Current",
        embeddingId: "embedding-1",
        embeddingSetId: "set-1",
        embeddingDefinitionVersionId: "definition-version-1",
        indexId: "index-1",
        indexVersionId: "index-version-1",
        indexGenerationId: "generation-1",
        metric: "Cosine",
        rawMetricValue: 0.9,
        rawMetricOrientation: "HigherIsBetter",
        lexicalDocumentId: "",
        projectionId: "",
        rankingAlgorithm: "Unspecified",
        matchedLexicalFieldIds: [],
        pathEvidence: [],
      },
    ],
    requestedRevision: "10",
    servedRevision: "10",
    visibleRevision: "10",
    requestedCoverage: "SnapshotComplete",
    achievedCoverage: "SnapshotComplete",
    requestedAccuracy: "Exact",
    achievedAccuracy: "Exact",
    fallback: "None",
    paths: [],
    partial: false,
    truncated: false,
    candidatesExamined: "1",
    vectorsScored: "1",
    authoritativeVectorBytesRead: "12",
    pendingRevisionsProcessed: "0",
    lexicalDocumentsAnalyzed: "0",
    lexicalSourceBytesRead: "0",
    postingsDecoded: "0",
    retainedMemoryBytes: "100",
    elapsedMilliseconds: "1",
    hasMore: false,
    searchProfileId: "",
    searchProfileVersionId: "",
    ...overrides,
  };
}

function renderPage(
  overrides: Partial<Parameters<typeof ExactRetrievalPage>[0]> = {},
) {
  const executeService = jest
    .fn()
    .mockResolvedValue(
      page({ hasMore: true, retrievalSessionId: "local-session" }),
    );
  const continueService = jest.fn().mockResolvedValue(
    page({
      results: [{ ...page().results[0], entityId: "node-2", rank: 2 }],
    }),
  );
  const cancelService = jest.fn().mockResolvedValue(undefined);
  render(
    <ExactRetrievalPage
      listSpacesService={jest.fn().mockResolvedValue(spaces)}
      listDomainsService={jest.fn().mockResolvedValue(domains)}
      executeService={executeService}
      continueService={continueService}
      cancelService={cancelService}
      explainService={jest.fn().mockResolvedValue({
        operators: [],
        preconditions: [],
        requestedCoverage: "SnapshotComplete",
        requestedAccuracy: "Exact",
        plannedFallback: "None",
        resolvedIndexId: "index-1",
        resolvedIndexVersionId: "index-version-1",
        resolvedEmbeddingDefinitionVersionId: "definition-version-1",
        resolvedInferenceProfileVersionId: "profile-version-1",
        providerInvocationRequiredAtExecution: true,
        executableInSelectedTransaction: true,
        resolvedSearchProfileId: "",
        resolvedSearchProfileVersionId: "",
        resolvedSearchProfileStructuralFingerprintHex: "",
      })}
      {...overrides}
    />,
  );
  return { executeService, continueService, cancelService };
}

test("executes natural-language exact retrieval and continues retained pagination", async () => {
  const services = renderPage();
  await screen.findByLabelText("Domain");
  await waitFor(() =>
    expect(screen.getByLabelText("Domain")).toHaveValue("domain-1"),
  );
  await userEvent.type(
    screen.getByLabelText("Embedding definition version ID"),
    "definition-version-1",
  );
  await userEvent.type(
    screen.getByLabelText("Query text"),
    "find the recovery note",
  );
  await userEvent.type(
    screen.getByLabelText("Inference profile version ID"),
    "profile-version-1",
  );
  await userEvent.click(screen.getByRole("button", { name: "Execute" }));

  await waitFor(() => expect(services.executeService).toHaveBeenCalledTimes(1));
  expect(services.executeService).toHaveBeenCalledWith(
    expect.objectContaining({
      queryMode: "naturalLanguage",
      queryText: "find the recovery note",
      coverage: "snapshotComplete",
      accuracy: "exact",
      freshness: "currentOnly",
      partialResults: "disallow",
    }),
  );
  expect(await screen.findByText("Node:node-1")).toBeInTheDocument();
  expect(screen.getByLabelText("Query text")).toHaveValue("");

  await userEvent.click(
    screen.getByRole("button", { name: "Load next retained page" }),
  );
  await waitFor(() =>
    expect(services.continueService).toHaveBeenCalledWith({
      retrievalSessionId: "local-session",
    }),
  );
  expect(await screen.findByText("Node:node-2")).toBeInTheDocument();
});

test("submits approximate accuracy and renders requested versus achieved evidence", async () => {
  const executeService = jest.fn().mockResolvedValue(
    page({
      requestedAccuracy: "Approximate",
      achievedAccuracy: "Approximate",
    }),
  );
  renderPage({ executeService });
  await waitFor(() =>
    expect(screen.getByLabelText("Domain")).toHaveValue("domain-1"),
  );
  await userEvent.type(
    screen.getByLabelText("Embedding definition version ID"),
    "definition-version-1",
  );
  await userEvent.selectOptions(screen.getByLabelText("Input"), "typedVector");
  await userEvent.type(screen.getByLabelText(/Float32 components/), "1, 0");
  await userEvent.type(screen.getByLabelText("Embedding type ID"), "type-1");
  await userEvent.selectOptions(
    screen.getByLabelText("Accuracy"),
    "approximate",
  );
  await userEvent.click(screen.getByRole("button", { name: "Execute" }));

  await waitFor(() =>
    expect(executeService).toHaveBeenCalledWith(
      expect.objectContaining({ accuracy: "approximate" }),
    ),
  );
  expect(
    await screen.findByText(/accuracy Approximate → Approximate/),
  ).toBeInTheDocument();
});

test("submits a typed lexical expression without inference inputs", async () => {
  const executeService = jest.fn().mockResolvedValue(
    page({
      results: [
        {
          ...page().results[0],
          embeddingId: "",
          lexicalDocumentId: "document-1",
          projectionId: "projection-1",
          rankingAlgorithm: "Bm25",
          matchedLexicalFieldIds: ["title"],
        },
      ],
      postingsDecoded: "12",
    }),
  );
  renderPage({ executeService });
  await waitFor(() =>
    expect(screen.getByLabelText("Domain")).toHaveValue("domain-1"),
  );
  await userEvent.selectOptions(screen.getByLabelText("Input"), "lexical");
  await userEvent.type(screen.getByLabelText("Index ID"), "index-1");
  const expression = screen.getByLabelText(/Typed lexical expression/);
  fireEvent.change(expression, {
    target: {
      value:
        '{"kind":"field","lexicalFieldId":"title","child":{"kind":"term","value":"graph"}}',
    },
  });
  await userEvent.type(screen.getByLabelText(/Projection IDs/), "projection-1");
  await userEvent.click(screen.getByRole("button", { name: "Execute" }));

  await waitFor(() =>
    expect(executeService).toHaveBeenCalledWith(
      expect.objectContaining({
        queryMode: "lexical",
        indexId: "index-1",
        projectionIds: ["projection-1"],
        lexicalExpression: {
          kind: "field",
          lexicalFieldId: "title",
          child: { kind: "term", value: "graph" },
        },
      }),
    ),
  );
  expect(await screen.findByText(/Document document-1/)).toBeInTheDocument();
});

test("cancels retained pagination using only the local session handle", async () => {
  const services = renderPage();
  await waitFor(() =>
    expect(screen.getByLabelText("Domain")).toHaveValue("domain-1"),
  );
  await userEvent.type(
    screen.getByLabelText("Embedding definition version ID"),
    "definition-version-1",
  );
  await userEvent.selectOptions(screen.getByLabelText("Input"), "typedVector");
  await userEvent.type(
    screen.getByLabelText(/Float32 components/),
    "0.25, -0, 1.5",
  );
  await userEvent.type(
    screen.getByLabelText("Embedding type ID"),
    "embedding-type-1",
  );
  await userEvent.click(screen.getByRole("button", { name: "Execute" }));
  await screen.findByRole("button", { name: "Cancel retained pagination" });
  await userEvent.click(
    screen.getByRole("button", { name: "Cancel retained pagination" }),
  );

  await waitFor(() =>
    expect(services.cancelService).toHaveBeenCalledWith({
      retrievalSessionId: "local-session",
    }),
  );
  expect(
    screen.queryByRole("button", { name: "Load next retained page" }),
  ).not.toBeInTheDocument();
  expect(screen.getByLabelText(/Float32 components/)).toHaveValue("");
});

test("renders structured coverage and limit evidence without exposing token payloads", async () => {
  renderPage({
    executeService: jest.fn().mockRejectedValue({
      kind: "conflict",
      severity: "warning",
      message: "Complete authorized coverage is unavailable",
      reason: "SNAPSHOT_COMPLETE_COVERAGE_UNAVAILABLE",
      retryDisposition: "NEW_IDENTITY",
      retrieval: {
        requestedCoverage: "SnapshotComplete",
        requestedAccuracy: "Exact",
        indexId: "index-1",
        indexVersionId: "index-version-1",
        searchableRevision: "8",
        durableRevision: "7",
        attemptedFallback: "PendingExact",
      },
      limit: {
        limitName: "maximumPendingExactVectors",
        requested: "60000",
        effectiveLimit: "50000",
        unit: "vectors",
      },
    }),
  });
  await waitFor(() =>
    expect(screen.getByLabelText("Domain")).toHaveValue("domain-1"),
  );
  await userEvent.type(
    screen.getByLabelText("Embedding definition version ID"),
    "definition-version-1",
  );
  await userEvent.type(screen.getByLabelText("Query text"), "query");
  await userEvent.type(
    screen.getByLabelText("Inference profile version ID"),
    "profile-version-1",
  );
  await userEvent.click(screen.getByRole("button", { name: "Execute" }));

  expect(await screen.findByText(/searchable revision 8/)).toBeInTheDocument();
  expect(screen.getByText(/effective 50000 vectors/)).toBeInTheDocument();
  expect(
    screen.getByText(/Retry disposition: NEW_IDENTITY/),
  ).toBeInTheDocument();
});
