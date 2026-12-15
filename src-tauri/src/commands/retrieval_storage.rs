use mycel_sdk::{
    proto::{
        admin::v1::{
            ListRetrievalStorageOperationsRequest, RetrievalStorageAction,
            RetrievalStorageActionPlan, RetrievalStorageClassification,
            RetrievalStorageConsequence, RetrievalStorageInspection, RetrievalStorageInventoryItem,
            RetrievalStorageItemKind, RetrievalStorageItemState,
        },
        common::v1::{LongRunningOperation, OperationState, ResourceScope, ValidationDiagnostic},
    },
    RetrievalStorageApplyOptions,
};
use tauri::State;

use super::command_error::{sdk_error, validation_error, ConsoleCommandError};
use crate::state::AppState;

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RetrievalStorageScopeInput {
    pub space_id: String,
    pub domain_id: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlanRetrievalStorageInput {
    pub inspection_handle: String,
    pub action: String,
    #[serde(default)]
    pub selected_item_ids: Vec<String>,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ApplyRetrievalStorageInput {
    pub plan_handle: String,
    pub confirmation: String,
    pub idempotency_key: String,
    pub verified_backup_set_id: Option<String>,
    #[serde(default)]
    pub acknowledge_external_data_cannot_be_regenerated: bool,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RetrievalStorageOperationInput {
    pub space_id: String,
    pub domain_id: String,
    pub operation_id: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RetrievalStorageDiagnosticInfo {
    pub code: String,
    pub severity: String,
    pub message: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RetrievalStorageItemInfo {
    pub item_id: String,
    pub classification: String,
    pub kind: String,
    pub state: String,
    pub resource_id: String,
    pub version_id: String,
    pub node_id: String,
    pub format_id: String,
    pub regenerable: bool,
    pub externally_generated: bool,
    pub diagnostics: Vec<RetrievalStorageDiagnosticInfo>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RetrievalStorageInspectionInfo {
    pub inspection_handle: String,
    pub inspected_revision: Option<String>,
    pub readiness_blocked: bool,
    pub items: Vec<RetrievalStorageItemInfo>,
    pub diagnostics: Vec<RetrievalStorageDiagnosticInfo>,
    pub inspect_time: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RetrievalStorageRequirementsInfo {
    pub requires_domain_quiescence: bool,
    pub requires_verified_backup: bool,
    pub requires_external_data_acknowledgement: bool,
    pub development_only: bool,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RetrievalStoragePlanInfo {
    pub plan_handle: String,
    pub plan_id: String,
    pub action: String,
    pub base_revision: Option<String>,
    pub selected_item_ids: Vec<String>,
    pub consequences: Vec<String>,
    pub requirements: RetrievalStorageRequirementsInfo,
    pub diagnostics: Vec<RetrievalStorageDiagnosticInfo>,
    pub applicable: bool,
    pub expire_time: String,
    pub required_confirmation: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RetrievalStorageOperationInfo {
    pub operation_id: String,
    pub operation_type: String,
    pub state: String,
    pub completed_units: String,
    pub total_units: String,
    pub unit: String,
    pub stage: String,
    pub cancellable: bool,
    pub logical_intent_revision: Option<String>,
    pub terminal_reason: String,
    pub retry_disposition: String,
    pub create_time: String,
    pub update_time: String,
}

#[tauri::command]
pub async fn admin_inspect_retrieval_storage(
    state: State<'_, AppState>,
    input: RetrievalStorageScopeInput,
) -> Result<RetrievalStorageInspectionInfo, ConsoleCommandError> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let inspection = session
        ._client
        .inspect_retrieval_storage(scope)
        .await
        .map_err(sdk_error)?;
    drop(admin);

    let handle = mycel_sdk::new_operation_id();
    state
        .retrieval_storage_inspections
        .write()
        .await
        .insert(handle.clone(), inspection.clone());
    Ok(inspection_info(handle, inspection))
}

#[tauri::command]
pub async fn admin_plan_retrieval_storage_action(
    state: State<'_, AppState>,
    input: PlanRetrievalStorageInput,
) -> Result<RetrievalStoragePlanInfo, ConsoleCommandError> {
    let inspection_handle = required(&input.inspection_handle, "inspection handle")?;
    let inspection = state
        .retrieval_storage_inspections
        .read()
        .await
        .get(&inspection_handle)
        .cloned()
        .ok_or_else(|| validation_error("Inspection evidence is unavailable; inspect again"))?;
    let action = parse_action(&input.action)?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let plan = session
        ._client
        .plan_retrieval_storage_action(&inspection, action, input.selected_item_ids)
        .await
        .map_err(sdk_error)?;
    drop(admin);

    let handle = mycel_sdk::new_operation_id();
    state
        .retrieval_storage_plans
        .write()
        .await
        .insert(handle.clone(), plan.clone());
    Ok(plan_info(handle, plan))
}

#[tauri::command]
pub async fn admin_apply_retrieval_storage_action(
    state: State<'_, AppState>,
    input: ApplyRetrievalStorageInput,
) -> Result<RetrievalStorageOperationInfo, ConsoleCommandError> {
    let plan_handle = required(&input.plan_handle, "plan handle")?;
    let plan = state
        .retrieval_storage_plans
        .read()
        .await
        .get(&plan_handle)
        .cloned()
        .ok_or_else(|| validation_error("Plan evidence is unavailable; inspect and plan again"))?;
    let action = RetrievalStorageAction::try_from(plan.action)
        .unwrap_or(RetrievalStorageAction::Unspecified);
    let expected_confirmation = required_confirmation(action);
    if input.confirmation.trim() != expected_confirmation {
        return Err(validation_error(format!(
            "Type {expected_confirmation} exactly to confirm this action"
        )));
    }
    let idempotency_key = required(&input.idempotency_key, "idempotency key")?;
    let requirements = plan.requirements.unwrap_or_default();
    let verified_backup_set_id = input
        .verified_backup_set_id
        .unwrap_or_default()
        .trim()
        .to_string();
    if requirements.requires_verified_backup && verified_backup_set_id.is_empty() {
        return Err(validation_error(
            "This plan requires a verified backup set id",
        ));
    }
    if requirements.requires_external_data_acknowledgement
        && !input.acknowledge_external_data_cannot_be_regenerated
    {
        return Err(validation_error(
            "This plan requires explicit acknowledgement that external data may not regenerate",
        ));
    }

    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let operation = session
        ._client
        .apply_retrieval_storage_action(
            &plan,
            RetrievalStorageApplyOptions {
                idempotency_key,
                verified_backup_set_id,
                acknowledge_external_data_cannot_be_regenerated: input
                    .acknowledge_external_data_cannot_be_regenerated,
            },
        )
        .await
        .map_err(sdk_error)?;
    drop(admin);
    state
        .retrieval_storage_plans
        .write()
        .await
        .remove(&plan_handle);
    Ok(operation_info(operation))
}

#[tauri::command]
pub async fn admin_list_retrieval_storage_operations(
    state: State<'_, AppState>,
    input: RetrievalStorageScopeInput,
) -> Result<Vec<RetrievalStorageOperationInfo>, ConsoleCommandError> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let operations = session
        ._client
        .list_all_retrieval_storage_operations(ListRetrievalStorageOperationsRequest {
            scope: Some(scope),
            page_size: 100,
            ..Default::default()
        })
        .await
        .map_err(sdk_error)?;
    Ok(operations.into_iter().map(operation_info).collect())
}

#[tauri::command]
pub async fn admin_get_retrieval_storage_operation(
    state: State<'_, AppState>,
    input: RetrievalStorageOperationInput,
) -> Result<RetrievalStorageOperationInfo, ConsoleCommandError> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let operation_id = required(&input.operation_id, "operation id")?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let operation = session
        ._client
        .get_retrieval_storage_operation(scope, operation_id)
        .await
        .map_err(sdk_error)?;
    Ok(operation_info(operation))
}

#[tauri::command]
pub async fn admin_cancel_retrieval_storage_operation(
    state: State<'_, AppState>,
    input: RetrievalStorageOperationInput,
) -> Result<RetrievalStorageOperationInfo, ConsoleCommandError> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let operation_id = required(&input.operation_id, "operation id")?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let operation = session
        ._client
        .cancel_retrieval_storage_operation(scope, operation_id)
        .await
        .map_err(sdk_error)?;
    Ok(operation_info(operation))
}

fn scope(space_id: &str, domain_id: &str) -> Result<ResourceScope, ConsoleCommandError> {
    Ok(ResourceScope {
        space_id: required(space_id, "space id")?,
        domain_id: required(domain_id, "domain id")?,
    })
}

fn required(value: &str, label: &str) -> Result<String, ConsoleCommandError> {
    let value = value.trim();
    if value.is_empty() {
        return Err(validation_error(format!("{label} is required")));
    }
    Ok(value.to_string())
}

fn parse_action(value: &str) -> Result<RetrievalStorageAction, ConsoleCommandError> {
    match value.trim() {
        "validate" => Ok(RetrievalStorageAction::Validate),
        "rebuildDerived" => Ok(RetrievalStorageAction::RebuildDerived),
        "archiveAmbiguousLegacy" => Ok(RetrievalStorageAction::ArchiveAmbiguousLegacy),
        "resetAuthoritativeEmbeddings" => Ok(RetrievalStorageAction::ResetAuthoritativeEmbeddings),
        _ => Err(validation_error("Unsupported retrieval storage action")),
    }
}

fn required_confirmation(action: RetrievalStorageAction) -> &'static str {
    match action {
        RetrievalStorageAction::Validate => "VALIDATE",
        RetrievalStorageAction::RebuildDerived => "REBUILD DERIVED",
        RetrievalStorageAction::ArchiveAmbiguousLegacy => "ARCHIVE AMBIGUOUS LEGACY",
        RetrievalStorageAction::ResetAuthoritativeEmbeddings => "RESET AUTHORITATIVE EMBEDDINGS",
        RetrievalStorageAction::Unspecified => "CONFIRM",
    }
}

fn inspection_info(
    inspection_handle: String,
    value: RetrievalStorageInspection,
) -> RetrievalStorageInspectionInfo {
    RetrievalStorageInspectionInfo {
        inspection_handle,
        inspected_revision: value
            .inspected_revision
            .map(|revision| revision.revision.to_string()),
        readiness_blocked: value.readiness_blocked,
        items: value.items.into_iter().map(item_info).collect(),
        diagnostics: diagnostics(value.diagnostics),
        inspect_time: timestamp_string(value.inspect_time),
    }
}

fn item_info(value: RetrievalStorageInventoryItem) -> RetrievalStorageItemInfo {
    RetrievalStorageItemInfo {
        item_id: value.item_id,
        classification: enum_name(
            RetrievalStorageClassification::try_from(value.classification)
                .unwrap_or(RetrievalStorageClassification::Unspecified),
        ),
        kind: enum_name(
            RetrievalStorageItemKind::try_from(value.kind)
                .unwrap_or(RetrievalStorageItemKind::Unspecified),
        ),
        state: enum_name(
            RetrievalStorageItemState::try_from(value.state)
                .unwrap_or(RetrievalStorageItemState::Unspecified),
        ),
        resource_id: value.resource_id,
        version_id: value.version_id,
        node_id: value.node_id.to_string(),
        format_id: value.format_id,
        regenerable: value.regenerable,
        externally_generated: value.externally_generated,
        diagnostics: diagnostics(value.diagnostics),
    }
}

fn plan_info(plan_handle: String, value: RetrievalStorageActionPlan) -> RetrievalStoragePlanInfo {
    let action = RetrievalStorageAction::try_from(value.action)
        .unwrap_or(RetrievalStorageAction::Unspecified);
    let requirements = value.requirements.unwrap_or_default();
    RetrievalStoragePlanInfo {
        plan_handle,
        plan_id: value.plan_id,
        action: action_name(action).to_string(),
        base_revision: value
            .base_revision
            .map(|revision| revision.revision.to_string()),
        selected_item_ids: value.selected_item_ids,
        consequences: value
            .consequences
            .into_iter()
            .map(|raw| {
                enum_name(
                    RetrievalStorageConsequence::try_from(raw)
                        .unwrap_or(RetrievalStorageConsequence::Unspecified),
                )
            })
            .collect(),
        requirements: RetrievalStorageRequirementsInfo {
            requires_domain_quiescence: requirements.requires_domain_quiescence,
            requires_verified_backup: requirements.requires_verified_backup,
            requires_external_data_acknowledgement: requirements
                .requires_external_data_acknowledgement,
            development_only: requirements.development_only,
        },
        diagnostics: diagnostics(value.diagnostics),
        applicable: value.applicable,
        expire_time: timestamp_string(value.expire_time),
        required_confirmation: required_confirmation(action).to_string(),
    }
}

fn action_name(value: RetrievalStorageAction) -> &'static str {
    match value {
        RetrievalStorageAction::Validate => "validate",
        RetrievalStorageAction::RebuildDerived => "rebuildDerived",
        RetrievalStorageAction::ArchiveAmbiguousLegacy => "archiveAmbiguousLegacy",
        RetrievalStorageAction::ResetAuthoritativeEmbeddings => "resetAuthoritativeEmbeddings",
        RetrievalStorageAction::Unspecified => "unspecified",
    }
}

fn operation_info(value: LongRunningOperation) -> RetrievalStorageOperationInfo {
    let progress = value.progress.unwrap_or_default();
    let terminal_error = value.terminal_error.unwrap_or_default();
    let retry_disposition = format!("{:?}", terminal_error.retry_disposition());
    RetrievalStorageOperationInfo {
        operation_id: value.operation_id,
        operation_type: value.operation_type,
        state: enum_name(
            OperationState::try_from(value.state).unwrap_or(OperationState::Unspecified),
        ),
        completed_units: progress.completed_units.to_string(),
        total_units: progress.total_units.to_string(),
        unit: progress.unit,
        stage: progress.stage,
        cancellable: value.cancellable,
        logical_intent_revision: value
            .logical_intent_revision
            .map(|revision| revision.revision.to_string()),
        terminal_reason: terminal_error.reason,
        retry_disposition,
        create_time: timestamp_string(value.create_time),
        update_time: timestamp_string(value.update_time),
    }
}

fn diagnostics(values: Vec<ValidationDiagnostic>) -> Vec<RetrievalStorageDiagnosticInfo> {
    values
        .into_iter()
        .map(|value| {
            let severity = format!("{:?}", value.severity());
            RetrievalStorageDiagnosticInfo {
                code: value.code,
                severity,
                message: value.message,
            }
        })
        .collect()
}

fn enum_name<T: std::fmt::Debug>(value: T) -> String {
    format!("{value:?}")
}

fn timestamp_string(value: Option<prost_types::Timestamp>) -> String {
    value
        .and_then(|timestamp| std::time::SystemTime::try_from(timestamp).ok())
        .map(|value| {
            let duration = value
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap_or_default();
            format!("{}.{:09}Z", duration.as_secs(), duration.subsec_nanos())
        })
        .unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn destructive_actions_require_exact_confirmation_phrases() {
        assert_eq!(
            required_confirmation(RetrievalStorageAction::ResetAuthoritativeEmbeddings),
            "RESET AUTHORITATIVE EMBEDDINGS"
        );
        assert_eq!(
            required_confirmation(RetrievalStorageAction::ArchiveAmbiguousLegacy),
            "ARCHIVE AMBIGUOUS LEGACY"
        );
    }

    #[test]
    fn action_parser_rejects_unknown_actions() {
        assert_eq!(
            parse_action("rebuildDerived").unwrap(),
            RetrievalStorageAction::RebuildDerived
        );
        assert!(parse_action("deleteEverything").is_err());
    }

    #[test]
    fn plan_view_omits_daemon_confirmation_evidence() {
        let info = plan_info(
            "handle".into(),
            RetrievalStorageActionPlan {
                plan_id: "plan".into(),
                action: RetrievalStorageAction::Validate as i32,
                inventory_digest: vec![1; 32],
                plan_digest: vec![2; 32],
                confirmation_token: b"secret-evidence".to_vec(),
                applicable: true,
                ..Default::default()
            },
        );
        let json = serde_json::to_string(&info).unwrap();
        assert!(!json.contains("inventoryDigest"));
        assert!(!json.contains("planDigest"));
        assert!(!json.contains("confirmationToken"));
        assert!(!json.contains("secret-evidence"));
    }
}
