import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type {
  CreateManagedAnalyzerVersionInput,
  ManagedAnalyzerInfo,
  ManagedAnalyzerVersionActionInput,
  ManagedAnalyzerVersionInfo,
} from "../../../types/analyzers";
import { AnalyzerLifecycleController } from "./AnalyzerLifecycleController";

const scope = { spaceId: "space-1", domainId: "domain-1" };
const analyzer: ManagedAnalyzerInfo = {
  analyzerId: "analyzer-1",
  ...scope,
  key: "english",
  displayName: "English",
  description: "",
  activeVersionId: "",
  builtIn: false,
  labels: {},
  createTime: "1",
  updateTime: "1",
  deleteTime: "",
};
const version: ManagedAnalyzerVersionInfo = {
  analyzerVersionId: "version-1",
  analyzerId: analyzer.analyzerId,
  version: "9007199254740993",
  ...scope,
  indexPipeline: {
    characterFilters: [],
    tokenizer: {
      componentId: "component-1",
      kind: "tokenizer",
      implementation: "standard",
      parameters: {},
    },
    tokenFilters: [],
    emitPositions: true,
    emitOffsets: true,
    offsetUnit: "UTF8_BYTES",
  },
  searchPipeline: {
    characterFilters: [],
    tokenizer: {
      componentId: "component-2",
      kind: "tokenizer",
      implementation: "standard",
      parameters: {},
    },
    tokenFilters: [],
    emitPositions: true,
    emitOffsets: true,
    offsetUnit: "UTF8_BYTES",
  },
  lifecycle: "deprecated",
  readiness: "ready",
  diagnostics: [],
  createRevision: "9007199254740995",
  createTime: "1",
  updateTime: "1",
};

test("does not issue analyzer reads until the complete domain scope is present", async () => {
  const listAnalyzersService = jest.fn(async () => [analyzer]);
  render(
    <AnalyzerLifecycleController
      scope={{ spaceId: "", domainId: "" }}
      canManage
      listAnalyzersService={listAnalyzersService}
    />,
  );
  expect(screen.getByText(/enter both space and domain scope/i)).toBeInTheDocument();
  await waitFor(() => expect(listAnalyzersService).not.toHaveBeenCalled());
});

test("capability gates analyzer and version mutations", async () => {
  render(
    <AnalyzerLifecycleController
      scope={scope}
      canManage={false}
      listAnalyzersService={async () => [analyzer]}
    />,
  );
  expect(await screen.findByText("English")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Create analyzer" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "New version" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
});

test("creates a typed analyzer version without accepting a client etag", async () => {
  const listAnalyzersService = jest.fn(async () => [analyzer]);
  const createVersionService = jest.fn(
    async (_input: CreateManagedAnalyzerVersionInput) => ({ ...version, lifecycle: "active" }),
  );
  render(
    <AnalyzerLifecycleController
      scope={scope}
      canManage
      listAnalyzersService={listAnalyzersService}
      createVersionService={createVersionService}
    />,
  );

  expect(await screen.findByText("English")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "New version" }));
  fireEvent.click(screen.getByRole("button", { name: "Create version" }));

  await waitFor(() => expect(createVersionService).toHaveBeenCalledTimes(1));
  const submitted = createVersionService.mock.calls[0][0];
  expect(submitted.indexPipeline.tokenizer.implementation).toBe("standard");
  expect(submitted.indexPipeline.tokenFilters?.[0].implementation).toBe("lowercase");
  expect(submitted.analyzerVersionId).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  );
  expect("etag" in submitted).toBe(false);
});

test("preserves string-safe revisions and requires retirement confirmation", async () => {
  const manageVersionService = jest.fn(
    async (_input: ManagedAnalyzerVersionActionInput) => ({
      analyzer: null,
      analyzerVersion: null,
      operation: {
        operationId: "operation-1",
        operationType: "analyzer_version.retire",
        state: "succeeded",
        logicalIntentRevision: "9007199254740997",
      },
    }),
  );
  render(
    <AnalyzerLifecycleController
      scope={scope}
      canManage
      listAnalyzersService={async () => [analyzer]}
      listVersionsService={async () => [version]}
      manageVersionService={manageVersionService}
    />,
  );

  fireEvent.click(await screen.findByRole("button", { name: "Versions" }));
  expect(await screen.findByText(/revision 9007199254740995/i)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Retire" }));
  const confirm = screen.getByRole("button", { name: "Confirm retire" });
  fireEvent.click(confirm);
  expect(await screen.findByText(/confirm retirement before continuing/i)).toBeInTheDocument();
  expect(manageVersionService).not.toHaveBeenCalled();

  fireEvent.click(screen.getByLabelText(/reviewed analyzer usage/i));
  fireEvent.click(confirm);
  await waitFor(() => expect(manageVersionService).toHaveBeenCalledTimes(1));
  expect(manageVersionService.mock.calls[0][0].analyzerVersionId).toBe("version-1");
  expect("etag" in manageVersionService.mock.calls[0][0]).toBe(false);
});
