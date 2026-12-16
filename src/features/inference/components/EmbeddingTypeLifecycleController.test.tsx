import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type {
  CreateManagedEmbeddingTypeInput,
  ManagedEmbeddingTypeActionInput,
  ManagedEmbeddingTypeInfo,
  ReconcileManagedEmbeddingTypeClaimsInput,
} from "../../../types/embeddingTypes";
import { EmbeddingTypeLifecycleController } from "./EmbeddingTypeLifecycleController";

const resource: ManagedEmbeddingTypeInfo = {
  embeddingTypeId: "type-1",
  key: "text-embedding",
  displayName: "Text embedding",
  description: "",
  spaceId: "",
  dimensions: 1536,
  componentFormat: "float32",
  metric: "cosine",
  normalization: "unit_l2",
  preserveFiniteSubnormals: true,
  preserveSignedZeroBytes: true,
  unitL2Tolerance: 0.00001,
  lifecycle: "active",
  readiness: "ready",
  diagnostics: [],
  labels: {},
  createTime: "1",
  updateTime: "1",
  deleteTime: "",
};

test("capability gates all embedding type mutations", async () => {
  const listService = jest.fn(async () => [resource]);
  render(
    <EmbeddingTypeLifecycleController
      canManage={false}
      listService={listService}
    />,
  );

  expect(await screen.findByText("Text embedding")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Create embedding type" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Edit metadata" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Retire" })).not.toBeInTheDocument();
});

test("creates a typed immutable numerical contract without an etag input", async () => {
  const listService = jest.fn(async () => [] as ManagedEmbeddingTypeInfo[]);
  const createService = jest.fn(async (_input: CreateManagedEmbeddingTypeInput) => resource);
  render(
    <EmbeddingTypeLifecycleController
      canManage
      listService={listService}
      createService={createService}
    />,
  );

  await waitFor(() => expect(listService).toHaveBeenCalled());
  fireEvent.click(screen.getByRole("button", { name: "Create embedding type" }));
  fireEvent.change(screen.getByLabelText("Embedding type key"), {
    target: { value: "text-embedding" },
  });
  fireEvent.change(screen.getByLabelText("Display name"), {
    target: { value: "Text embedding" },
  });
  fireEvent.change(screen.getByLabelText("Dimensions"), {
    target: { value: "768" },
  });
  fireEvent.change(screen.getByLabelText("Metric"), {
    target: { value: "inner_product" },
  });
  const createButton = screen.getByRole("button", { name: "Create immutable contract" });
  await waitFor(() => expect(createButton).not.toBeDisabled());
  fireEvent.click(createButton);

  await waitFor(() => expect(createService).toHaveBeenCalledTimes(1));
  const submitted = createService.mock.calls[0][0];
  expect(submitted.embeddingTypeId).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  );
  expect(submitted.dimensions).toBe(768);
  expect(submitted.componentFormat).toBe("float32");
  expect(submitted.metric).toBe("inner_product");
  expect(submitted.idempotencyKey).not.toBe("");
  expect("etag" in submitted).toBe(false);
});

test("requires explicit retirement confirmation and sends only resource identity", async () => {
  const listService = jest.fn(async () => [resource]);
  const lifecycleService = jest.fn(
    async (_input: ManagedEmbeddingTypeActionInput) => ({
      resource: null,
      operation: {
        operationId: "operation-1",
        operationType: "retire_embedding_type",
        state: "waiting",
        cancellable: false,
        logicalIntentRevision: "44",
      },
    }),
  );
  render(
    <EmbeddingTypeLifecycleController
      canManage
      listService={listService}
      lifecycleService={lifecycleService}
    />,
  );

  fireEvent.click(await screen.findByRole("button", { name: "Retire" }));
  const confirm = screen.getByRole("button", { name: "Confirm retire" });
  fireEvent.click(confirm);
  expect(await screen.findByText(/confirm retire before continuing/i)).toBeInTheDocument();
  expect(lifecycleService).not.toHaveBeenCalled();

  fireEvent.click(screen.getByLabelText(/reviewed active usage claims/i));
  fireEvent.click(confirm);
  await waitFor(() => expect(lifecycleService).toHaveBeenCalledTimes(1));
  const submitted = lifecycleService.mock.calls[0][0];
  expect(submitted.embeddingTypeId).toBe("type-1");
  expect(submitted.action).toBe("retire");
  expect("etag" in submitted).toBe(false);
});

test("renders unresolved claims and scopes reconciliation to their owners", async () => {
  const reconcileClaimsService = jest.fn(
    async (_input: ReconcileManagedEmbeddingTypeClaimsInput) => ({
      operationId: "reconcile-1",
      state: "running",
    }),
  );
  render(
    <EmbeddingTypeLifecycleController
      canManage
      listService={async () => [resource]}
      listClaimsService={async () => [
        {
          usageClaimId: "claim-1",
          embeddingTypeId: "type-1",
          ownerPartitionId: "partition-7",
          rootResourceType: "embedding_definition_version",
          rootResourceId: "definition-1",
          rootVersionId: "version-1",
          rootSpaceId: "space-1",
          rootDomainId: "domain-1",
          rootClass: "definition_version",
          state: "unresolved",
          partitionFence: "9007199254740993",
          retirementAcknowledged: false,
          diagnostics: [],
          updateTime: "1",
        },
      ]}
      reconcileClaimsService={reconcileClaimsService}
    />,
  );

  fireEvent.click(await screen.findByRole("button", { name: "Usage claims" }));
  expect(await screen.findByText(/1 unresolved/i)).toBeInTheDocument();
  expect(screen.getByText(/fence 9007199254740993/i)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Reconcile claims" }));

  await waitFor(() => expect(reconcileClaimsService).toHaveBeenCalledTimes(1));
  expect(reconcileClaimsService.mock.calls[0][0].ownerPartitionIds).toEqual([
    "partition-7",
  ]);
});
