use mycel_sdk::proto::{
    admin::v1::{
        GetRetrievalMaintenanceOperationRequest, Index, IndexGeneration, IndexVersion,
        InspectRetrievalMaintenanceRequest, ListIndexGenerationsRequest, ListIndexVersionsRequest,
        ListIndexesRequest, ListRetrievalMaintenanceOperationsRequest, RetrievalMaintenanceStatus,
        RetrievalMaintenanceTarget, RetryRetrievalMaintenanceOperationRequest,
        StartEmbeddingBackfillRequest, StartManagedEmbeddingGenerationRequest,
        StartRetrievalCompactionRequest, StartRetrievalRebuildRequest,
        StartRetrievalReconciliationRequest, ValidateRetrievalMaintenanceRequest,
    },
    common::v1::{LongRunningOperation, ResourceScope, ValidationDiagnostic},
};
use tauri::State;

use crate::state::AppState;

use super::command_error::{sdk_error, validation_error, ConsoleCommandError};

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ListIndexesInput {
    pub space_id: String,
    pub domain_id: String,
    pub include_deleted: Option<bool>,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ListIndexVersionsInput {
    pub space_id: String,
    pub domain_id: String,
    pub index_id: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ListIndexGenerationsInput {
    pub space_id: String,
    pub domain_id: String,
    pub index_id: Option<String>,
    pub index_version_id: Option<String>,
    pub partition_key: Option<String>,
    pub node_id: Option<String>,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ManageIndexVersionInput {
    pub space_id: String,
    pub domain_id: String,
    pub index_version_id: String,
    pub action: String,
    pub reason: Option<String>,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DeleteIndexInput {
    pub space_id: String,
    pub domain_id: String,
    pub index_id: String,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, Default, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RetrievalMaintenanceTargetInput {
    pub index_id: Option<String>,
    pub index_version_id: Option<String>,
    pub index_generation_id: Option<String>,
    pub partition_key: Option<String>,
    pub node_id: Option<String>,
    pub embedding_definition_version_id: Option<String>,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RetrievalMaintenanceInput {
    pub space_id: String,
    pub domain_id: String,
    pub target: RetrievalMaintenanceTargetInput,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RetrievalMaintenanceOperationInput {
    pub space_id: String,
    pub domain_id: String,
    pub operation_id: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RetrievalGenerationInput {
    pub space_id: String,
    pub domain_id: String,
    pub embedding_definition_version_id: String,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ListRetrievalMaintenanceOperationsInput {
    pub space_id: String,
    pub domain_id: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DiagnosticInfo {
    pub code: String,
    pub severity: String,
    pub message: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct IndexInfo {
    pub index_id: String,
    pub key: String,
    pub display_name: String,
    pub description: String,
    pub kind: String,
    pub active_version_id: String,
    pub labels: std::collections::HashMap<String, String>,
    pub create_time: String,
    pub update_time: String,
    pub delete_time: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LexicalFieldConfigurationInfo {
    pub lexical_field_id: String,
    pub source_field_id: String,
    pub index_analyzer_version_id: String,
    pub search_analyzer_version_id: String,
    pub emit_positions: bool,
    pub emit_offsets: bool,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LexicalDocumentProjectionInfo {
    pub projection_id: String,
    pub entity_kind: String,
    pub fields: Vec<LexicalFieldConfigurationInfo>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LexicalFieldRankingInfo {
    pub lexical_field_id: String,
    pub weight: f64,
    pub b: Option<f64>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LexicalRankingConfigurationInfo {
    pub algorithm: String,
    pub k1: Option<f64>,
    pub b: Option<f64>,
    pub fields: Vec<LexicalFieldRankingInfo>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct IndexVersionInfo {
    pub index_version_id: String,
    pub index_id: String,
    pub version: String,
    pub kind: String,
    pub embedding_definition_version_ids: Vec<String>,
    pub partition_mode: String,
    pub partition_field_id: String,
    pub embedding_type_id: String,
    pub metric: String,
    pub permitted_algorithms: Vec<String>,
    pub hnsw_maximum_connections: Option<u32>,
    pub hnsw_construction_effort: Option<u32>,
    pub lexical_projections: Vec<LexicalDocumentProjectionInfo>,
    pub lexical_default_ranking: Option<LexicalRankingConfigurationInfo>,
    pub lifecycle: String,
    pub readiness: String,
    pub diagnostics: Vec<DiagnosticInfo>,
    pub activation_revision: Option<String>,
    pub create_time: String,
    pub update_time: String,
    pub operation: Option<RetrievalMaintenanceOperationInfo>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct IndexGenerationInfo {
    pub index_generation_id: String,
    pub index_version_id: String,
    pub partition_key: String,
    pub node_id: String,
    pub algorithm: String,
    pub state: String,
    pub build_revision: Option<String>,
    pub applied_revision: Option<String>,
    pub durable_revision: Option<String>,
    pub entry_count: String,
    pub storage_bytes: String,
    pub diagnostics: Vec<DiagnosticInfo>,
    pub create_time: String,
    pub update_time: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RetrievalMaintenanceStatusInfo {
    pub visible_revision: Option<String>,
    pub desired_revision: Option<String>,
    pub outstanding_work: String,
    pub generations: Vec<IndexGenerationInfo>,
    pub diagnostics: Vec<DiagnosticInfo>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RetrievalMaintenanceValidationInfo {
    pub valid: bool,
    pub validated_revision: Option<String>,
    pub diagnostics: Vec<DiagnosticInfo>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RetrievalMaintenanceOperationInfo {
    pub operation_id: String,
    pub operation_type: String,
    pub state: String,
    pub cancellable: bool,
    pub resource_type: String,
    pub resource_id: String,
    pub version_id: String,
    pub terminal_reason: String,
    pub retry_disposition: String,
    pub create_time: String,
    pub update_time: String,
}

#[tauri::command]
pub async fn admin_list_indexes(
    state: State<'_, AppState>,
    input: ListIndexesInput,
) -> Result<Vec<IndexInfo>, ConsoleCommandError> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let values = session
        ._client
        .list_all_indexes(Some(ListIndexesRequest {
            scope: Some(scope),
            include_deleted: input.include_deleted.unwrap_or(false),
            ..Default::default()
        }))
        .await
        .map_err(sdk_error)?;
    Ok(values.into_iter().map(index_info).collect())
}

#[tauri::command]
pub async fn admin_list_index_versions(
    state: State<'_, AppState>,
    input: ListIndexVersionsInput,
) -> Result<Vec<IndexVersionInfo>, ConsoleCommandError> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let values = session
        ._client
        .list_all_index_versions(Some(ListIndexVersionsRequest {
            scope: Some(scope),
            index_id: required(&input.index_id, "index id")?,
            ..Default::default()
        }))
        .await
        .map_err(sdk_error)?;
    Ok(values.into_iter().map(index_version_info).collect())
}

#[tauri::command]
pub async fn admin_list_index_generations(
    state: State<'_, AppState>,
    input: ListIndexGenerationsInput,
) -> Result<Vec<IndexGenerationInfo>, ConsoleCommandError> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let node_id = input
        .node_id
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .map(|value| value.parse::<u64>())
        .transpose()
        .map_err(|_| validation_error("node id must be an unsigned decimal"))?
        .unwrap_or_default();
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let values = session
        ._client
        .list_all_index_generations(Some(ListIndexGenerationsRequest {
            scope: Some(scope),
            index_id: input.index_id.unwrap_or_default(),
            index_version_id: input.index_version_id.unwrap_or_default(),
            partition_key: input.partition_key.unwrap_or_default(),
            node_id,
            ..Default::default()
        }))
        .await
        .map_err(sdk_error)?;
    Ok(values.into_iter().map(index_generation_info).collect())
}

#[tauri::command]
pub async fn admin_manage_index_version(
    state: State<'_, AppState>,
    input: ManageIndexVersionInput,
) -> Result<IndexVersionInfo, ConsoleCommandError> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let version_id = required(&input.index_version_id, "index version id")?;
    let idempotency_key = required(&input.idempotency_key, "idempotency key")?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let value = match input.action.as_str() {
        "activate" => {
            session
                ._client
                .activate_index_version(scope, version_id, idempotency_key)
                .await
                .map_err(sdk_error)?
                .index_version
        }
        "deprecate" => {
            session
                ._client
                .deprecate_index_version(
                    scope,
                    version_id,
                    input.reason.unwrap_or_default(),
                    idempotency_key,
                )
                .await
                .map_err(sdk_error)?
                .index_version
        }
        "reactivate" => {
            session
                ._client
                .reactivate_index_version(scope, version_id, idempotency_key)
                .await
                .map_err(sdk_error)?
                .index_version
        }
        "retire" => {
            let response = session
                ._client
                .retire_index_version(scope, version_id.clone(), idempotency_key)
                .await
                .map_err(sdk_error)?;
            return response
                .operation
                .map(operation_info)
                .map(|operation| IndexVersionInfo {
                    index_version_id: version_id,
                    lifecycle: "Retiring".into(),
                    operation: Some(operation),
                    ..empty_index_version_info()
                })
                .ok_or_else(|| validation_error("Retire response is missing operation"));
        }
        _ => return Err(validation_error("Index version action is invalid")),
    }
    .ok_or_else(|| validation_error("Index version response is missing"))?;
    Ok(index_version_info(value))
}

#[tauri::command]
pub async fn admin_delete_index(
    state: State<'_, AppState>,
    input: DeleteIndexInput,
) -> Result<RetrievalMaintenanceOperationInfo, ConsoleCommandError> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let response = session
        ._client
        .delete_index(
            scope,
            required(&input.index_id, "index id")?,
            required(&input.idempotency_key, "idempotency key")?,
        )
        .await
        .map_err(sdk_error)?;
    response
        .operation
        .map(operation_info)
        .ok_or_else(|| validation_error("Delete response is missing operation"))
}

#[tauri::command]
pub async fn admin_inspect_retrieval_maintenance(
    state: State<'_, AppState>,
    input: RetrievalMaintenanceInput,
) -> Result<RetrievalMaintenanceStatusInfo, ConsoleCommandError> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let target = Some(maintenance_target(input.target)?);
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let status = session
        ._client
        .inspect_retrieval_maintenance(InspectRetrievalMaintenanceRequest {
            scope: Some(scope),
            target,
        })
        .await
        .map_err(sdk_error)?;
    Ok(maintenance_status_info(status))
}

#[tauri::command]
pub async fn admin_validate_retrieval_maintenance(
    state: State<'_, AppState>,
    input: RetrievalMaintenanceInput,
) -> Result<RetrievalMaintenanceValidationInfo, ConsoleCommandError> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let target = Some(maintenance_target(input.target)?);
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let response = session
        ._client
        .validate_retrieval_maintenance(ValidateRetrievalMaintenanceRequest {
            scope: Some(scope),
            target,
        })
        .await
        .map_err(sdk_error)?;
    Ok(RetrievalMaintenanceValidationInfo {
        valid: response.valid,
        validated_revision: revision_string(response.validated_revision),
        diagnostics: response
            .diagnostics
            .into_iter()
            .map(diagnostic_info)
            .collect(),
    })
}

#[tauri::command]
pub async fn admin_start_retrieval_rebuild(
    state: State<'_, AppState>,
    input: RetrievalMaintenanceInput,
) -> Result<RetrievalMaintenanceOperationInfo, ConsoleCommandError> {
    start_maintenance(state, input, true).await
}

#[tauri::command]
pub async fn admin_start_retrieval_compaction(
    state: State<'_, AppState>,
    input: RetrievalMaintenanceInput,
) -> Result<RetrievalMaintenanceOperationInfo, ConsoleCommandError> {
    start_maintenance(state, input, false).await
}

#[tauri::command]
pub async fn admin_start_managed_embedding_generation(
    state: State<'_, AppState>,
    input: RetrievalGenerationInput,
) -> Result<RetrievalMaintenanceOperationInfo, ConsoleCommandError> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let operation = session
        ._client
        .start_managed_embedding_generation(StartManagedEmbeddingGenerationRequest {
            scope: Some(scope),
            embedding_definition_version_id: required(
                &input.embedding_definition_version_id,
                "embedding definition version id",
            )?,
            idempotency_key: required(&input.idempotency_key, "idempotency key")?,
        })
        .await
        .map_err(sdk_error)?;
    Ok(operation_info(operation))
}

#[tauri::command]
pub async fn admin_start_embedding_backfill(
    state: State<'_, AppState>,
    input: RetrievalGenerationInput,
) -> Result<RetrievalMaintenanceOperationInfo, ConsoleCommandError> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let operation = session
        ._client
        .start_embedding_backfill(StartEmbeddingBackfillRequest {
            scope: Some(scope),
            embedding_definition_version_id: required(
                &input.embedding_definition_version_id,
                "embedding definition version id",
            )?,
            idempotency_key: required(&input.idempotency_key, "idempotency key")?,
        })
        .await
        .map_err(sdk_error)?;
    Ok(operation_info(operation))
}

#[tauri::command]
pub async fn admin_start_retrieval_reconciliation(
    state: State<'_, AppState>,
    input: RetrievalMaintenanceInput,
) -> Result<RetrievalMaintenanceOperationInfo, ConsoleCommandError> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let target = Some(maintenance_target(input.target)?);
    let idempotency_key = required(&input.idempotency_key, "idempotency key")?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let operation = session
        ._client
        .start_retrieval_reconciliation(StartRetrievalReconciliationRequest {
            scope: Some(scope),
            target,
            idempotency_key,
        })
        .await
        .map_err(sdk_error)?;
    Ok(operation_info(operation))
}

async fn start_maintenance(
    state: State<'_, AppState>,
    input: RetrievalMaintenanceInput,
    rebuild: bool,
) -> Result<RetrievalMaintenanceOperationInfo, ConsoleCommandError> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let target = Some(maintenance_target(input.target)?);
    let idempotency_key = required(&input.idempotency_key, "idempotency key")?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let operation = if rebuild {
        session
            ._client
            .start_retrieval_rebuild(StartRetrievalRebuildRequest {
                scope: Some(scope),
                target,
                idempotency_key,
            })
            .await
            .map_err(sdk_error)?
    } else {
        session
            ._client
            .start_retrieval_compaction(StartRetrievalCompactionRequest {
                scope: Some(scope),
                target,
                idempotency_key,
            })
            .await
            .map_err(sdk_error)?
    };
    Ok(operation_info(operation))
}

#[tauri::command]
pub async fn admin_list_retrieval_maintenance_operations(
    state: State<'_, AppState>,
    input: ListRetrievalMaintenanceOperationsInput,
) -> Result<Vec<RetrievalMaintenanceOperationInfo>, ConsoleCommandError> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    session
        ._client
        .list_all_retrieval_maintenance_operations(Some(
            ListRetrievalMaintenanceOperationsRequest {
                scope: Some(scope),
                kind: Vec::new(),
                state: Vec::new(),
                page_size: 100,
                page_token: String::new(),
            },
        ))
        .await
        .map(|operations| operations.into_iter().map(operation_info).collect())
        .map_err(sdk_error)
}

#[tauri::command]
pub async fn admin_retry_retrieval_maintenance_operation(
    state: State<'_, AppState>,
    input: RetrievalMaintenanceOperationInput,
) -> Result<RetrievalMaintenanceOperationInfo, ConsoleCommandError> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let operation_id = required(&input.operation_id, "operation id")?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let operation = session
        ._client
        .retry_retrieval_maintenance(RetryRetrievalMaintenanceOperationRequest {
            scope: Some(scope),
            operation_id,
        })
        .await
        .map_err(sdk_error)?;
    Ok(operation_info(operation))
}

#[tauri::command]
pub async fn admin_get_retrieval_maintenance_operation(
    state: State<'_, AppState>,
    input: RetrievalMaintenanceOperationInput,
) -> Result<RetrievalMaintenanceOperationInfo, ConsoleCommandError> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let operation_id = required(&input.operation_id, "operation id")?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let operation = session
        ._client
        .get_retrieval_maintenance_operation(GetRetrievalMaintenanceOperationRequest {
            scope: Some(scope),
            operation_id,
        })
        .await
        .map_err(sdk_error)?;
    Ok(operation_info(operation))
}

#[tauri::command]
pub async fn admin_cancel_retrieval_maintenance_operation(
    state: State<'_, AppState>,
    input: RetrievalMaintenanceOperationInput,
) -> Result<RetrievalMaintenanceOperationInfo, ConsoleCommandError> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let operation = session
        ._client
        .cancel_retrieval_maintenance(scope, required(&input.operation_id, "operation id")?)
        .await
        .map_err(sdk_error)?;
    Ok(operation_info(operation))
}

fn maintenance_target(
    input: RetrievalMaintenanceTargetInput,
) -> Result<RetrievalMaintenanceTarget, ConsoleCommandError> {
    let node_id = input
        .node_id
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .map(|value| value.parse::<u64>())
        .transpose()
        .map_err(|_| validation_error("node id must be an unsigned decimal"))?
        .unwrap_or_default();
    Ok(RetrievalMaintenanceTarget {
        index_id: input.index_id.unwrap_or_default(),
        index_version_id: input.index_version_id.unwrap_or_default(),
        index_generation_id: input.index_generation_id.unwrap_or_default(),
        partition_key: input.partition_key.unwrap_or_default(),
        node_id,
        embedding_definition_version_id: input.embedding_definition_version_id.unwrap_or_default(),
    })
}

fn index_info(value: Index) -> IndexInfo {
    IndexInfo {
        index_id: value.index_id,
        key: value.key,
        display_name: value.display_name,
        description: value.description,
        kind: enum_name::<mycel_sdk::proto::admin::v1::IndexKind>(value.kind),
        active_version_id: value.active_version_id,
        labels: value.labels,
        create_time: timestamp_string(value.create_time),
        update_time: timestamp_string(value.update_time),
        delete_time: timestamp_string(value.delete_time),
    }
}

fn index_version_info(value: IndexVersion) -> IndexVersionInfo {
    let membership = value.membership.unwrap_or_default();
    let embedding_definition_version_ids = membership.embedding_definition_version_ids;
    let lexical_projections = membership
        .lexical_projections
        .into_iter()
        .map(|projection| LexicalDocumentProjectionInfo {
            projection_id: projection.projection_id,
            entity_kind: enum_name::<mycel_sdk::proto::common::v1::EntityKind>(
                projection.entity_kind,
            ),
            fields: projection
                .fields
                .into_iter()
                .map(|field| LexicalFieldConfigurationInfo {
                    lexical_field_id: field.lexical_field_id,
                    source_field_id: field.source_field_id,
                    index_analyzer_version_id: field.index_analyzer_version_id,
                    search_analyzer_version_id: field.search_analyzer_version_id,
                    emit_positions: field.emit_positions,
                    emit_offsets: field.emit_offsets,
                })
                .collect(),
        })
        .collect();
    let lexical_default_ranking = value
        .lexical_configuration
        .and_then(|configuration| configuration.default_ranking)
        .map(|ranking| LexicalRankingConfigurationInfo {
            algorithm: enum_name::<mycel_sdk::proto::common::v1::LexicalRankingAlgorithm>(
                ranking.algorithm,
            ),
            k1: ranking.k1,
            b: ranking.b,
            fields: ranking
                .fields
                .into_iter()
                .map(|field| LexicalFieldRankingInfo {
                    lexical_field_id: field.lexical_field_id,
                    weight: field.weight,
                    b: field.b,
                })
                .collect(),
        });
    let partitioning = value.partitioning.unwrap_or_default();
    let vector = value.vector_configuration.unwrap_or_default();
    let hnsw = vector.hnsw.clone();
    IndexVersionInfo {
        index_version_id: value.index_version_id,
        index_id: value.index_id,
        version: value.version.to_string(),
        kind: enum_name::<mycel_sdk::proto::admin::v1::IndexKind>(value.kind),
        embedding_definition_version_ids,
        partition_mode: enum_name::<mycel_sdk::proto::admin::v1::IndexPartitionMode>(
            partitioning.mode,
        ),
        partition_field_id: partitioning.field_id,
        embedding_type_id: vector.embedding_type_id,
        metric: enum_name::<mycel_sdk::proto::common::v1::VectorMetric>(vector.metric),
        permitted_algorithms: vector
            .permitted_algorithms
            .into_iter()
            .map(enum_name::<mycel_sdk::proto::admin::v1::IndexAlgorithm>)
            .collect(),
        hnsw_maximum_connections: hnsw
            .as_ref()
            .and_then(|configuration| configuration.maximum_connections),
        hnsw_construction_effort: hnsw.and_then(|configuration| configuration.construction_effort),
        lexical_projections,
        lexical_default_ranking,
        lifecycle: enum_name::<mycel_sdk::proto::admin::v1::IndexVersionLifecycle>(value.lifecycle),
        readiness: enum_name::<mycel_sdk::proto::common::v1::ResourceReadiness>(value.readiness),
        diagnostics: value.diagnostics.into_iter().map(diagnostic_info).collect(),
        activation_revision: revision_string(value.activation_revision),
        create_time: timestamp_string(value.create_time),
        update_time: timestamp_string(value.update_time),
        operation: None,
    }
}

fn empty_index_version_info() -> IndexVersionInfo {
    IndexVersionInfo {
        index_version_id: String::new(),
        index_id: String::new(),
        version: String::new(),
        kind: String::new(),
        embedding_definition_version_ids: Vec::new(),
        partition_mode: String::new(),
        partition_field_id: String::new(),
        embedding_type_id: String::new(),
        metric: String::new(),
        permitted_algorithms: Vec::new(),
        hnsw_maximum_connections: None,
        hnsw_construction_effort: None,
        lexical_projections: Vec::new(),
        lexical_default_ranking: None,
        lifecycle: String::new(),
        readiness: String::new(),
        diagnostics: Vec::new(),
        activation_revision: None,
        create_time: String::new(),
        update_time: String::new(),
        operation: None,
    }
}

fn index_generation_info(value: IndexGeneration) -> IndexGenerationInfo {
    IndexGenerationInfo {
        index_generation_id: value.index_generation_id,
        index_version_id: value.index_version_id,
        partition_key: value.partition_key,
        node_id: value.node_id.to_string(),
        algorithm: enum_name::<mycel_sdk::proto::admin::v1::IndexAlgorithm>(value.algorithm),
        state: enum_name::<mycel_sdk::proto::admin::v1::IndexGenerationState>(value.state),
        build_revision: revision_string(value.build_revision),
        applied_revision: revision_string(value.applied_revision),
        durable_revision: revision_string(value.durable_revision),
        entry_count: value.entry_count.to_string(),
        storage_bytes: value.storage_bytes.to_string(),
        diagnostics: value.diagnostics.into_iter().map(diagnostic_info).collect(),
        create_time: timestamp_string(value.create_time),
        update_time: timestamp_string(value.update_time),
    }
}

fn maintenance_status_info(value: RetrievalMaintenanceStatus) -> RetrievalMaintenanceStatusInfo {
    RetrievalMaintenanceStatusInfo {
        visible_revision: revision_string(value.visible_revision),
        desired_revision: revision_string(value.desired_revision),
        outstanding_work: value.outstanding_work.to_string(),
        generations: value
            .generations
            .into_iter()
            .map(index_generation_info)
            .collect(),
        diagnostics: value.diagnostics.into_iter().map(diagnostic_info).collect(),
    }
}

fn operation_info(value: LongRunningOperation) -> RetrievalMaintenanceOperationInfo {
    let target = value.target.unwrap_or_default();
    let terminal = value.terminal_error.unwrap_or_default();
    RetrievalMaintenanceOperationInfo {
        operation_id: value.operation_id,
        operation_type: value.operation_type,
        state: enum_name::<mycel_sdk::proto::common::v1::OperationState>(value.state),
        cancellable: value.cancellable,
        resource_type: target.resource_type,
        resource_id: target.resource_id,
        version_id: target.version_id,
        terminal_reason: terminal.reason,
        retry_disposition: enum_name::<mycel_sdk::proto::common::v1::RetryDisposition>(
            terminal.retry_disposition,
        ),
        create_time: timestamp_string(value.create_time),
        update_time: timestamp_string(value.update_time),
    }
}

fn diagnostic_info(value: ValidationDiagnostic) -> DiagnosticInfo {
    DiagnosticInfo {
        code: value.code,
        severity: enum_name::<mycel_sdk::proto::common::v1::DiagnosticSeverity>(value.severity),
        message: value.message,
    }
}

fn scope(space_id: &str, domain_id: &str) -> Result<ResourceScope, ConsoleCommandError> {
    Ok(ResourceScope {
        space_id: required(space_id, "space id")?,
        domain_id: required(domain_id, "domain id")?,
    })
}

fn revision_string(value: Option<mycel_sdk::proto::common::v1::DomainRevision>) -> Option<String> {
    value.map(|value| value.revision.to_string())
}

fn timestamp_string(value: Option<prost_types::Timestamp>) -> String {
    value
        .map(|value| {
            if value.nanos == 0 {
                value.seconds.to_string()
            } else {
                format!("{}.{:09}", value.seconds, value.nanos)
            }
        })
        .unwrap_or_default()
}

fn enum_name<T>(value: i32) -> String
where
    T: TryFrom<i32> + std::fmt::Debug,
{
    T::try_from(value)
        .map(|value| format!("{value:?}"))
        .unwrap_or_else(|_| format!("Unknown({value})"))
}

fn required(value: &str, label: &str) -> Result<String, ConsoleCommandError> {
    let value = value.trim();
    if value.is_empty() {
        Err(validation_error(format!("{label} is required")))
    } else {
        Ok(value.to_owned())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn index_version_projection_excludes_opaque_preconditions_and_fingerprints() {
        let value = IndexVersion {
            index_version_id: "version-1".into(),
            index_id: "index-1".into(),
            etag: vec![0xde, 0xad, 0xbe, 0xef],
            structural_fingerprint: vec![1, 2, 3],
            vector_configuration: Some(mycel_sdk::proto::admin::v1::VectorIndexConfiguration {
                hnsw: Some(mycel_sdk::proto::admin::v1::HnswConstructionConfiguration {
                    maximum_connections: Some(32),
                    construction_effort: Some(400),
                }),
                ..Default::default()
            }),
            ..Default::default()
        };
        let info = index_version_info(value);
        assert_eq!(info.hnsw_maximum_connections, Some(32));
        assert_eq!(info.hnsw_construction_effort, Some(400));
        let encoded = serde_json::to_string(&info).unwrap();
        assert!(!encoded.contains("etag"));
        assert!(!encoded.contains("fingerprint"));
        assert!(!encoded.contains("deadbeef"));
    }

    #[test]
    fn lexical_index_configuration_is_projected_without_execution_state() {
        let value = IndexVersion {
            kind: mycel_sdk::proto::admin::v1::IndexKind::Lexical as i32,
            membership: Some(mycel_sdk::proto::admin::v1::IndexMembershipDefinition {
                embedding_definition_version_ids: Vec::new(),
                lexical_projections: vec![mycel_sdk::proto::admin::v1::LexicalDocumentProjection {
                    projection_id: "projection-1".into(),
                    entity_kind: mycel_sdk::proto::common::v1::EntityKind::Node as i32,
                    fields: vec![mycel_sdk::proto::admin::v1::LexicalFieldConfiguration {
                        lexical_field_id: "field-title".into(),
                        source_field_id: "source-title".into(),
                        index_analyzer_version_id: "analyzer-index".into(),
                        search_analyzer_version_id: "analyzer-search".into(),
                        emit_positions: true,
                        emit_offsets: false,
                    }],
                }],
            }),
            lexical_configuration: Some(mycel_sdk::proto::admin::v1::LexicalIndexConfiguration {
                default_ranking: Some(mycel_sdk::proto::common::v1::LexicalRankingConfiguration {
                    algorithm: mycel_sdk::proto::common::v1::LexicalRankingAlgorithm::Bm25f as i32,
                    k1: Some(1.2),
                    b: Some(0.75),
                    fields: vec![mycel_sdk::proto::common::v1::LexicalFieldRanking {
                        lexical_field_id: "field-title".into(),
                        weight: 2.0,
                        b: Some(0.5),
                    }],
                }),
            }),
            ..Default::default()
        };
        let info = index_version_info(value);
        assert_eq!(info.lexical_projections.len(), 1);
        assert_eq!(info.lexical_projections[0].entity_kind, "Node");
        assert_eq!(
            info.lexical_projections[0].fields[0].lexical_field_id,
            "field-title"
        );
        let ranking = info.lexical_default_ranking.as_ref().unwrap();
        assert_eq!(ranking.algorithm, "Bm25f");
        assert_eq!(ranking.fields[0].weight, 2.0);
        let encoded = serde_json::to_string(&info).unwrap();
        assert!(!encoded.contains("query"));
        assert!(!encoded.contains("execution"));
    }

    #[test]
    fn generation_counters_are_projected_as_decimal_strings() {
        let value = IndexGeneration {
            node_id: u64::MAX,
            entry_count: u64::MAX,
            storage_bytes: u64::MAX,
            ..Default::default()
        };
        let info = index_generation_info(value);
        assert_eq!(info.node_id, u64::MAX.to_string());
        assert_eq!(info.entry_count, u64::MAX.to_string());
        assert_eq!(info.storage_bytes, u64::MAX.to_string());
    }
}
