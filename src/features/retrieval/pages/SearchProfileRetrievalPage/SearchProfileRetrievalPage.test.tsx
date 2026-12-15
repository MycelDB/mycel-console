import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SearchProfileRetrievalPage } from "./SearchProfileRetrievalPage";
import type { RetrievalPageInfo } from "../../../../types/retrieval";

const page: RetrievalPageInfo = {
  results: [
    {
      entityKind: "Node",
      entityId: "node-1",
      score: 0.02,
      rank: 1,
      freshness: "Current",
      embeddingId: "",
      embeddingSetId: "",
      embeddingDefinitionVersionId: "",
      indexId: "",
      indexVersionId: "",
      indexGenerationId: "",
      metric: "Unspecified",
      rawMetricValue: 0,
      rawMetricOrientation: "Unspecified",
      lexicalDocumentId: "doc-1",
      projectionId: "projection-1",
      rankingAlgorithm: "Bm25",
      matchedLexicalFieldIds: ["body"],
      pathEvidence: [
        {
          pathId: "lexical",
          originalRank: 1,
          rawScore: 2.5,
          reciprocalRankContribution: 0.02,
          sourceEntityId: "node-1",
          graphEvidence: [],
          degraded: false,
        },
      ],
      fusionEvidence: {
        algorithm: "WeightedReciprocalRank",
        reciprocalRankConstant: 60,
        contributingPathIds: ["lexical"],
      },
    },
  ],
  requestedRevision: "7",
  servedRevision: "7",
  visibleRevision: "7",
  requestedCoverage: "SnapshotComplete",
  achievedCoverage: "SnapshotComplete",
  requestedAccuracy: "Exact",
  achievedAccuracy: "Exact",
  fallback: "None",
  paths: [],
  partial: false,
  truncated: false,
  candidatesExamined: "1",
  vectorsScored: "0",
  authoritativeVectorBytesRead: "0",
  pendingRevisionsProcessed: "0",
  lexicalDocumentsAnalyzed: "1",
  lexicalSourceBytesRead: "10",
  postingsDecoded: "1",
  retainedMemoryBytes: "20",
  elapsedMilliseconds: "1",
  hasMore: false,
  searchProfileId: "profile-1",
  searchProfileVersionId: "version-1",
};

test("executes a typed Search Profile request and renders fusion evidence", async () => {
  const executeService = jest.fn().mockResolvedValue(page);
  render(
    <SearchProfileRetrievalPage
      listSpacesService={jest
        .fn()
        .mockResolvedValue({
          spaces: [{ spaceId: "space-1", name: "Space" }],
          nextPageToken: "",
        })}
      listDomainsService={jest
        .fn()
        .mockResolvedValue({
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
        })}
      executeService={executeService}
    />,
  );
  await waitFor(() =>
    expect(screen.getByLabelText("Search Profile ID")).toBeEnabled(),
  );
  await userEvent.type(screen.getByLabelText("Search Profile ID"), "profile-1");
  await userEvent.type(
    screen.getByLabelText(
      "Version ID (optional; active version is pinned when omitted)",
    ),
    "version-1",
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Execute profile" }),
  );
  await waitFor(() =>
    expect(executeService).toHaveBeenCalledWith(
      expect.objectContaining({
        spaceId: "space-1",
        domainId: "domain-1",
        searchProfileId: "profile-1",
        searchProfileVersionId: "version-1",
        parameters: { query: { kind: "scalar", value: "graph recovery" } },
      }),
    ),
  );
  expect(await screen.findByText(/lexical:0.02/)).toBeInTheDocument();
});
