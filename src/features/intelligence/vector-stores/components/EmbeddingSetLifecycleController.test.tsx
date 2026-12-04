import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { EmbeddingSetLifecycleController } from "./EmbeddingSetLifecycleController";
import type { EmbeddingSetInfo } from "../../../../types/embeddingSets";

const readySet: EmbeddingSetInfo = {
  embeddingSetId: "set-ready",
  spaceId: "space-1",
  domainId: "domain-1",
  owner: { entityKind: "node", entityId: "node-1" },
  embeddingDefinitionVersionId: "definition-version-1",
  embeddingTypeId: "type-1",
  generation: "18446744073709551615",
  state: "ready",
  origin: "external_worker",
  sourceCount: "1",
  expectedCount: "1",
  embeddingCount: "1",
  vectorBytes: "16",
  committedBatchCount: "1",
  workEpochId: "work-1",
  revision: "18446744073709551615",
  createTime: "1",
  updateTime: "2",
  finalizeTime: "2",
  publishTime: "",
  abortTime: "",
  deleteTime: "",
};

function renderController(overrides: Partial<Parameters<typeof EmbeddingSetLifecycleController>[0]> = {}) {
  const services = {
    listSetsService: jest.fn().mockResolvedValue([readySet]),
    listWorkService: jest.fn().mockResolvedValue([]),
    startUploadService: jest.fn(),
    uploadBatchService: jest.fn(),
    finalizeSetService: jest.fn(),
    publishSetService: jest.fn().mockResolvedValue({ ...readySet, state: "published" }),
    abortSetService: jest.fn().mockResolvedValue({ ...readySet, state: "aborted" }),
    deleteSetService: jest.fn().mockResolvedValue({ ...readySet, state: "deleted" }),
    exportSetService: jest.fn(),
  };
  render(
    <EmbeddingSetLifecycleController
      canRead
      canWrite
      canDelete
      canReadWork
      canPublishWork
      {...services}
      {...overrides}
    />,
  );
  return services;
}

async function loadScope() {
  await userEvent.type(screen.getByLabelText("Embedding set space ID"), "space-1");
  await userEvent.type(screen.getByLabelText("Embedding set domain ID"), "domain-1");
  await userEvent.click(screen.getByRole("button", { name: "Refresh embedding sets" }));
  await screen.findByText("set-ready");
}

test("renders JavaScript-visible embedding revisions and counters as decimal strings", async () => {
  renderController();
  await loadScope();

  expect(screen.getByText(/generation 18446744073709551615/i)).toBeInTheDocument();
  expect(screen.getByText(/revision 18446744073709551615/i)).toBeInTheDocument();
  expect(screen.queryByText(/publicationToken|sourceSnapshotToken|fingerprint|segmentId/i)).not.toBeInTheDocument();
});

test("requires explicit publication review before invoking the service", async () => {
  const { publishSetService } = renderController();
  await loadScope();

  await userEvent.click(screen.getByRole("button", { name: "Publish" }));
  expect(publishSetService).not.toHaveBeenCalled();
  expect(screen.getByRole("dialog")).toHaveTextContent(/atomically replaces/i);

  await userEvent.click(screen.getByRole("button", { name: "Confirm publish" }));
  await waitFor(() => expect(publishSetService).toHaveBeenCalledTimes(1));
  expect(publishSetService.mock.calls[0][0]).toMatchObject({
    spaceId: "space-1",
    domainId: "domain-1",
    embeddingSetId: "set-ready",
  });
  expect(publishSetService.mock.calls[0][0].idempotencyKey).toBeTruthy();
});

test("uploads numeric vectors through Tauri and clears submitted browser state", async () => {
  const building = { ...readySet, embeddingSetId: "set-building", state: "building", embeddingCount: "0" };
  const uploadBatchService = jest.fn().mockResolvedValue({ ...building, embeddingCount: "1" });
  renderController({
    listSetsService: jest.fn().mockResolvedValue([building]),
    uploadBatchService,
  });
  await userEvent.type(screen.getByLabelText("Embedding set space ID"), "space-1");
  await userEvent.type(screen.getByLabelText("Embedding set domain ID"), "domain-1");
  await userEvent.click(screen.getByRole("button", { name: "Refresh embedding sets" }));
  await screen.findByText("set-building");
  await userEvent.click(screen.getByRole("button", { name: "Upload" }));

  const editor = screen.getByLabelText("Vector batch JSON");
  fireEvent.change(editor, {
    target: { value: JSON.stringify([{ embeddingId: "vector-1", instanceKey: "only", values: [0.5, -0.25] }]) },
  });
  await userEvent.click(screen.getByRole("button", { name: "Upload replay-safe batch" }));

  await waitFor(() => expect(uploadBatchService).toHaveBeenCalledTimes(1));
  expect(uploadBatchService.mock.calls[0][0].vectors).toEqual([
    { embeddingId: "vector-1", instanceKey: "only", values: [0.5, -0.25] },
  ]);
  await waitFor(() => expect((editor as HTMLTextAreaElement).value).not.toContain("vector-1"));
});

test("requires explicit deletion review before invoking the service", async () => {
  const superseded = { ...readySet, embeddingSetId: "set-superseded", state: "superseded" };
  const deleteSetService = jest.fn().mockResolvedValue({ ...superseded, state: "deleted" });
  renderController({
    listSetsService: jest.fn().mockResolvedValue([superseded]),
    deleteSetService,
  });
  await userEvent.type(screen.getByLabelText("Embedding set space ID"), "space-1");
  await userEvent.type(screen.getByLabelText("Embedding set domain ID"), "domain-1");
  await userEvent.click(screen.getByRole("button", { name: "Refresh embedding sets" }));
  await screen.findByText("set-superseded");

  await userEvent.click(screen.getByRole("button", { name: "Delete" }));
  expect(deleteSetService).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole("button", { name: "Confirm delete" }));
  await waitFor(() => expect(deleteSetService).toHaveBeenCalledTimes(1));
});

test("requires an abort reason and explicit destructive review", async () => {
  const building = { ...readySet, embeddingSetId: "set-building", state: "building" };
  const abortSetService = jest.fn().mockResolvedValue({ ...building, state: "aborted" });
  renderController({
    listSetsService: jest.fn().mockResolvedValue([building]),
    abortSetService,
  });
  await userEvent.type(screen.getByLabelText("Embedding set space ID"), "space-1");
  await userEvent.type(screen.getByLabelText("Embedding set domain ID"), "domain-1");
  await userEvent.click(screen.getByRole("button", { name: "Refresh embedding sets" }));
  await screen.findByText("set-building");

  await userEvent.click(screen.getByRole("button", { name: "Abort" }));
  await userEvent.click(screen.getByRole("button", { name: "Confirm abort" }));
  expect(abortSetService).not.toHaveBeenCalled();
  expect(screen.getByText("An abort reason is required.")).toBeInTheDocument();

  await userEvent.type(screen.getByLabelText("Abort reason"), "source mapping is obsolete");
  await userEvent.click(screen.getByRole("button", { name: "Confirm abort" }));
  await waitFor(() => expect(abortSetService).toHaveBeenCalledTimes(1));
  expect(abortSetService.mock.calls[0][0].reason).toBe("source mapping is obsolete");
});
