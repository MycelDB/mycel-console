import type {
  RetrievalStorageAction,
  RetrievalStorageOperation,
  RetrievalStoragePlan,
} from "../types/retrievalStorage";

export const retrievalStorageActions: ReadonlyArray<{
  value: RetrievalStorageAction;
  label: string;
  destructive: boolean;
}> = [
  { value: "validate", label: "Validate inventory", destructive: false },
  { value: "rebuildDerived", label: "Rebuild derived artifacts", destructive: true },
  {
    value: "archiveAmbiguousLegacy",
    label: "Archive ambiguous legacy storage",
    destructive: true,
  },
  {
    value: "resetAuthoritativeEmbeddings",
    label: "Reset authoritative embeddings",
    destructive: true,
  },
];

export function isTerminalStorageOperation(
  operation: RetrievalStorageOperation,
): boolean {
  return ["Succeeded", "Failed", "Cancelled"].includes(operation.state);
}

export function canApplyStoragePlan(
  plan: RetrievalStoragePlan | null,
  hasApplyCapability: boolean,
): boolean {
  return Boolean(plan?.applicable && hasApplyCapability);
}

export function humanizeStorageValue(value: string): string {
  return value
    .replace(/^RetrievalStorage/, "")
    .replace(/^OperationState/, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .trim();
}
