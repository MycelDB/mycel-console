import {
  canApplyStoragePlan,
  humanizeStorageValue,
  isTerminalStorageOperation,
} from "./retrievalStorage";
import type {
  RetrievalStorageOperation,
  RetrievalStoragePlan,
} from "../types/retrievalStorage";

const operation = (state: string): RetrievalStorageOperation => ({
  operationId: "operation-1",
  operationType: "retrieval_storage.validate",
  state,
  completedUnits: "0",
  totalUnits: "1",
  unit: "items",
  stage: "pending",
  cancellable: true,
  terminalReason: "",
  retryDisposition: "Unspecified",
  createTime: "",
  updateTime: "",
});

const plan = (applicable: boolean): RetrievalStoragePlan => ({
  planHandle: "handle",
  planId: "plan-1",
  action: "validate",
  selectedItemIds: [],
  consequences: [],
  requirements: {
    requiresDomainQuiescence: false,
    requiresVerifiedBackup: false,
    requiresExternalDataAcknowledgement: false,
    developmentOnly: false,
  },
  diagnostics: [],
  applicable,
  expireTime: "",
  requiredConfirmation: "VALIDATE",
});

describe("retrieval storage model", () => {
  it("treats only durable terminal states as terminal", () => {
    expect(isTerminalStorageOperation(operation("Running"))).toBe(false);
    expect(isTerminalStorageOperation(operation("Succeeded"))).toBe(true);
    expect(isTerminalStorageOperation(operation("Failed"))).toBe(true);
    expect(isTerminalStorageOperation(operation("Cancelled"))).toBe(true);
  });

  it("requires daemon applicability and explicit apply capability", () => {
    expect(canApplyStoragePlan(plan(true), true)).toBe(true);
    expect(canApplyStoragePlan(plan(false), true)).toBe(false);
    expect(canApplyStoragePlan(plan(true), false)).toBe(false);
  });

  it("formats generated enum names without changing their meaning", () => {
    expect(humanizeStorageValue("RebuildableDerived")).toBe(
      "Rebuildable Derived",
    );
  });
});
