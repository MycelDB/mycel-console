import { invokeAdminCommand } from "../../../services/adminService";
import type {
  ApplyRetrievalStorageInput,
  PlanRetrievalStorageInput,
  RetrievalStorageInspection,
  RetrievalStorageOperation,
  RetrievalStorageOperationInput,
  RetrievalStoragePlan,
  RetrievalStorageScopeInput,
} from "../types/retrievalStorage";

export function inspectRetrievalStorage(
  input: RetrievalStorageScopeInput,
): Promise<RetrievalStorageInspection> {
  return invokeAdminCommand("admin_inspect_retrieval_storage", { input });
}

export function planRetrievalStorageAction(
  input: PlanRetrievalStorageInput,
): Promise<RetrievalStoragePlan> {
  return invokeAdminCommand("admin_plan_retrieval_storage_action", { input });
}

export function applyRetrievalStorageAction(
  input: ApplyRetrievalStorageInput,
): Promise<RetrievalStorageOperation> {
  return invokeAdminCommand("admin_apply_retrieval_storage_action", { input });
}

export function listRetrievalStorageOperations(
  input: RetrievalStorageScopeInput,
): Promise<RetrievalStorageOperation[]> {
  return invokeAdminCommand("admin_list_retrieval_storage_operations", { input });
}

export function getRetrievalStorageOperation(
  input: RetrievalStorageOperationInput,
): Promise<RetrievalStorageOperation> {
  return invokeAdminCommand("admin_get_retrieval_storage_operation", { input });
}

export function cancelRetrievalStorageOperation(
  input: RetrievalStorageOperationInput,
): Promise<RetrievalStorageOperation> {
  return invokeAdminCommand("admin_cancel_retrieval_storage_operation", { input });
}
