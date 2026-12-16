import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  applyRetrievalStorageAction,
  inspectRetrievalStorage,
  listRetrievalStorageOperations,
  planRetrievalStorageAction,
} from "../../api/retrievalStorageApi";
import { RetrievalStoragePage } from "./RetrievalStoragePage";

jest.mock("../../api/retrievalStorageApi", () => ({
  inspectRetrievalStorage: jest.fn(),
  planRetrievalStorageAction: jest.fn(),
  applyRetrievalStorageAction: jest.fn(),
  listRetrievalStorageOperations: jest.fn(),
  getRetrievalStorageOperation: jest.fn(),
  cancelRetrievalStorageOperation: jest.fn(),
}));

const inspectMock = inspectRetrievalStorage as jest.MockedFunction<
  typeof inspectRetrievalStorage
>;
const planMock = planRetrievalStorageAction as jest.MockedFunction<
  typeof planRetrievalStorageAction
>;
const applyMock = applyRetrievalStorageAction as jest.MockedFunction<
  typeof applyRetrievalStorageAction
>;
const listMock = listRetrievalStorageOperations as jest.MockedFunction<
  typeof listRetrievalStorageOperations
>;

beforeEach(() => {
  jest.clearAllMocks();
  listMock.mockResolvedValue([]);
});

test("keeps opaque evidence behind handles and requires typed confirmation", async () => {
  inspectMock.mockResolvedValue({
    inspectionHandle: "inspection-handle",
    inspectedRevision: "12",
    readinessBlocked: false,
    inspectTime: "now",
    diagnostics: [],
    items: [
      {
        itemId: "opaque-item-1",
        classification: "RebuildableDerived",
        kind: "IndexGeneration",
        state: "Stale",
        resourceId: "index-1",
        versionId: "version-1",
        nodeId: "1",
        formatId: "flat-v1",
        regenerable: true,
        externallyGenerated: false,
        diagnostics: [],
      },
    ],
  });
  planMock.mockResolvedValue({
    planHandle: "plan-handle",
    planId: "plan-1",
    action: "rebuildDerived",
    baseRevision: "12",
    selectedItemIds: ["opaque-item-1"],
    consequences: ["DerivedRebuildRequired"],
    requirements: {
      requiresDomainQuiescence: true,
      requiresVerifiedBackup: false,
      requiresExternalDataAcknowledgement: false,
      developmentOnly: false,
    },
    diagnostics: [],
    applicable: true,
    expireTime: "soon",
    requiredConfirmation: "REBUILD DERIVED",
  });
  applyMock.mockResolvedValue({
    operationId: "operation-1",
    operationType: "retrieval_storage.rebuild_derived",
    state: "Pending",
    completedUnits: "0",
    totalUnits: "1",
    unit: "items",
    stage: "pending",
    cancellable: true,
    terminalReason: "",
    retryDisposition: "Unspecified",
    createTime: "now",
    updateTime: "now",
  });

  const user = userEvent.setup();
  render(<RetrievalStoragePage />);
  await user.type(screen.getByLabelText("Space ID"), "space-1");
  await user.type(screen.getByLabelText("Domain ID"), "domain-1");
  await user.click(screen.getByRole("button", { name: "Inspect storage" }));

  expect(await screen.findByText("Index Generation")).toBeInTheDocument();
  await user.click(screen.getByLabelText("Select Index Generation"));
  await user.selectOptions(screen.getByLabelText("Action"), "rebuildDerived");
  await user.click(screen.getByRole("button", { name: "Review plan" }));

  expect(await screen.findByText("Plan review")).toBeInTheDocument();
  expect(planMock).toHaveBeenCalledWith({
    inspectionHandle: "inspection-handle",
    action: "rebuildDerived",
    selectedItemIds: ["opaque-item-1"],
  });

  await user.click(screen.getByRole("button", { name: "Confirm and apply" }));
  await user.type(
    screen.getByLabelText("Type REBUILD DERIVED"),
    "REBUILD DERIVED",
  );
  await user.click(screen.getByRole("button", { name: "Confirm" }));

  await waitFor(() => expect(applyMock).toHaveBeenCalledTimes(1));
  expect(applyMock.mock.calls[0][0]).toMatchObject({
    planHandle: "plan-handle",
    confirmation: "REBUILD DERIVED",
  });
  expect(JSON.stringify(applyMock.mock.calls[0][0])).not.toContain("planDigest");
  expect(JSON.stringify(applyMock.mock.calls[0][0])).not.toContain(
    "confirmationToken",
  );
  expect(await screen.findByText("operation-1")).toBeInTheDocument();
});
