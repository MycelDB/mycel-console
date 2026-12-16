use std::collections::HashMap;

use mycel_sdk::proto::{
    admin::v1::{
        CreateEmbeddingTypeRequest, EmbeddingComponentFormat, EmbeddingMetric,
        EmbeddingNormalization, EmbeddingNumericalContract, EmbeddingType,
        EmbeddingTypeClaimRootClass, EmbeddingTypeUsageClaim, EmbeddingTypeUsageClaimState,
        ListEmbeddingTypeUsageClaimsRequest, ListEmbeddingTypesRequest,
    },
    common::v1::{LongRunningOperation, ValidationDiagnostic},
};
use tauri::State;

use crate::state::AppState;

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ListManagedEmbeddingTypesInput {
    #[serde(default)]
    pub include_deleted: bool,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateManagedEmbeddingTypeInput {
    pub embedding_type_id: String,
    pub key: String,
    pub display_name: String,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub space_id: String,
    pub dimensions: u32,
    pub component_format: String,
    pub metric: String,
    pub normalization: String,
    #[serde(default)]
    pub preserve_finite_subnormals: bool,
    #[serde(default)]
    pub preserve_signed_zero_bytes: bool,
    #[serde(default)]
    pub unit_l2_tolerance: f64,
    #[serde(default)]
    pub labels: HashMap<String, String>,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateManagedEmbeddingTypeInput {
    pub embedding_type_id: String,
    pub display_name: String,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub labels: HashMap<String, String>,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedEmbeddingTypeActionInput {
    pub embedding_type_id: String,
    pub action: String,
    #[serde(default)]
    pub reason: String,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedEmbeddingTypeClaimsInput {
    pub embedding_type_id: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ReconcileManagedEmbeddingTypeClaimsInput {
    pub embedding_type_id: String,
    #[serde(default)]
    pub owner_partition_ids: Vec<String>,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedEmbeddingTypeInfo {
    pub embedding_type_id: String,
    pub key: String,
    pub display_name: String,
    pub description: String,
    pub space_id: String,
    pub dimensions: u32,
    pub component_format: String,
    pub metric: String,
    pub normalization: String,
    pub preserve_finite_subnormals: bool,
    pub preserve_signed_zero_bytes: bool,
    pub unit_l2_tolerance: f64,
    pub lifecycle: String,
    pub readiness: String,
    pub diagnostics: Vec<EmbeddingTypeDiagnosticInfo>,
    pub labels: HashMap<String, String>,
    pub create_time: String,
    pub update_time: String,
    pub delete_time: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EmbeddingTypeDiagnosticInfo {
    pub code: String,
    pub severity: String,
    pub path: String,
    pub message: String,
    pub metadata: HashMap<String, String>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedEmbeddingTypeClaimInfo {
    pub usage_claim_id: String,
    pub embedding_type_id: String,
    pub owner_partition_id: String,
    pub root_resource_type: String,
    pub root_resource_id: String,
    pub root_version_id: String,
    pub root_space_id: String,
    pub root_domain_id: String,
    pub root_class: String,
    pub state: String,
    pub partition_fence: String,
    pub retirement_acknowledged: bool,
    pub diagnostics: Vec<EmbeddingTypeDiagnosticInfo>,
    pub update_time: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedEmbeddingTypeMutationResponse {
    pub resource: Option<ManagedEmbeddingTypeInfo>,
    pub operation: Option<EmbeddingTypeOperationInfo>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EmbeddingTypeOperationInfo {
    pub operation_id: String,
    pub operation_type: String,
    pub state: String,
    pub cancellable: bool,
    pub logical_intent_revision: String,
}

#[tauri::command]
pub async fn admin_list_managed_embedding_types(
    input: Option<ListManagedEmbeddingTypesInput>,
    state: State<'_, AppState>,
) -> Result<Vec<ManagedEmbeddingTypeInfo>, String> {
    let input = input.unwrap_or(ListManagedEmbeddingTypesInput {
        include_deleted: false,
    });
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let resources = session
        ._client
        .list_all_embedding_types(Some(ListEmbeddingTypesRequest {
            page_size: 100,
            include_deleted: input.include_deleted,
            ..Default::default()
        }))
        .await
        .map_err(|error| error.to_string())?;
    Ok(resources.into_iter().map(embedding_type_info).collect())
}

#[tauri::command]
pub async fn admin_create_managed_embedding_type(
    input: CreateManagedEmbeddingTypeInput,
    state: State<'_, AppState>,
) -> Result<ManagedEmbeddingTypeInfo, String> {
    validate_identity(&input.embedding_type_id, "Embedding type ID")?;
    validate_identity(&input.key, "Embedding type key")?;
    validate_identity(&input.idempotency_key, "Idempotency key")?;
    if input.dimensions == 0 {
        return Err("Dimensions must be greater than zero".to_string());
    }
    let request = CreateEmbeddingTypeRequest {
        embedding_type_id: input.embedding_type_id.trim().to_owned(),
        key: input.key.trim().to_owned(),
        display_name: input.display_name.trim().to_owned(),
        description: input.description.trim().to_owned(),
        space_id: input.space_id.trim().to_owned(),
        dimensions: input.dimensions,
        numerical_contract: Some(EmbeddingNumericalContract {
            component_format: parse_component_format(&input.component_format)?.into(),
            metric: parse_metric(&input.metric)?.into(),
            normalization: parse_normalization(&input.normalization)?.into(),
            preserve_finite_subnormals: input.preserve_finite_subnormals,
            preserve_signed_zero_bytes: input.preserve_signed_zero_bytes,
            unit_l2_tolerance: input.unit_l2_tolerance,
        }),
        labels: input.labels,
        idempotency_key: input.idempotency_key.trim().to_owned(),
    };
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let response = session
        ._client
        .create_managed_embedding_type(request)
        .await
        .map_err(|error| error.to_string())?;
    response
        .embedding_type
        .map(embedding_type_info)
        .ok_or_else(|| "Create embedding type response did not include a resource".to_string())
}

#[tauri::command]
pub async fn admin_update_managed_embedding_type(
    input: UpdateManagedEmbeddingTypeInput,
    state: State<'_, AppState>,
) -> Result<ManagedEmbeddingTypeInfo, String> {
    validate_identity(&input.embedding_type_id, "Embedding type ID")?;
    validate_identity(&input.idempotency_key, "Idempotency key")?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let current = session
        ._client
        .get_managed_embedding_type(input.embedding_type_id.trim())
        .await
        .map_err(|error| error.to_string())?;
    let response = session
        ._client
        .update_managed_embedding_type_metadata(
            &current,
            input.display_name.trim(),
            input.description.trim(),
            input.labels,
            input.idempotency_key.trim(),
        )
        .await
        .map_err(|error| error.to_string())?;
    response
        .embedding_type
        .map(embedding_type_info)
        .ok_or_else(|| "Update embedding type response did not include a resource".to_string())
}

#[tauri::command]
pub async fn admin_manage_embedding_type_lifecycle(
    input: ManagedEmbeddingTypeActionInput,
    state: State<'_, AppState>,
) -> Result<ManagedEmbeddingTypeMutationResponse, String> {
    validate_identity(&input.embedding_type_id, "Embedding type ID")?;
    validate_identity(&input.idempotency_key, "Idempotency key")?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let current = session
        ._client
        .get_managed_embedding_type(input.embedding_type_id.trim())
        .await
        .map_err(|error| error.to_string())?;
    match input.action.trim().to_ascii_lowercase().as_str() {
        "deprecate" => {
            validate_identity(&input.reason, "Deprecation reason")?;
            let response = session
                ._client
                .deprecate_managed_embedding_type(
                    &current,
                    input.reason.trim(),
                    input.idempotency_key.trim(),
                )
                .await
                .map_err(|error| error.to_string())?;
            resource_mutation(response.embedding_type)
        }
        "reactivate" => {
            let response = session
                ._client
                .reactivate_managed_embedding_type(&current, input.idempotency_key.trim())
                .await
                .map_err(|error| error.to_string())?;
            resource_mutation(response.embedding_type)
        }
        "retire" => {
            let response = session
                ._client
                .retire_managed_embedding_type(&current, input.idempotency_key.trim())
                .await
                .map_err(|error| error.to_string())?;
            operation_mutation(response.operation)
        }
        "delete" => {
            let response = session
                ._client
                .delete_managed_embedding_type(&current, input.idempotency_key.trim())
                .await
                .map_err(|error| error.to_string())?;
            operation_mutation(response.operation)
        }
        _ => Err("Embedding type action must be deprecate, reactivate, retire, or delete".into()),
    }
}

#[tauri::command]
pub async fn admin_list_managed_embedding_type_claims(
    input: ManagedEmbeddingTypeClaimsInput,
    state: State<'_, AppState>,
) -> Result<Vec<ManagedEmbeddingTypeClaimInfo>, String> {
    validate_identity(&input.embedding_type_id, "Embedding type ID")?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let claims = session
        ._client
        .list_all_embedding_type_usage_claims(Some(ListEmbeddingTypeUsageClaimsRequest {
            embedding_type_id: input.embedding_type_id.trim().to_owned(),
            page_size: 100,
            ..Default::default()
        }))
        .await
        .map_err(|error| error.to_string())?;
    Ok(claims.into_iter().map(claim_info).collect())
}

#[tauri::command]
pub async fn admin_reconcile_managed_embedding_type_claims(
    input: ReconcileManagedEmbeddingTypeClaimsInput,
    state: State<'_, AppState>,
) -> Result<EmbeddingTypeOperationInfo, String> {
    validate_identity(&input.embedding_type_id, "Embedding type ID")?;
    validate_identity(&input.idempotency_key, "Idempotency key")?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let response = session
        ._client
        .reconcile_managed_embedding_type_usage_claims(
            input.embedding_type_id.trim(),
            input
                .owner_partition_ids
                .into_iter()
                .map(|value| value.trim().to_owned())
                .filter(|value| !value.is_empty())
                .collect(),
            input.idempotency_key.trim(),
        )
        .await
        .map_err(|error| error.to_string())?;
    response
        .operation
        .map(operation_info)
        .ok_or_else(|| "Reconcile response did not include an operation".to_string())
}

fn authenticated_session<'a>(
    guard: &'a mut Option<crate::state::AdminSession>,
) -> Result<&'a mut crate::state::AdminSession, String> {
    guard
        .as_mut()
        .ok_or_else(|| "Not authenticated".to_string())
}

fn validate_identity(value: &str, label: &str) -> Result<(), String> {
    if value.trim().is_empty() {
        return Err(format!("{label} is required"));
    }
    Ok(())
}

fn parse_component_format(value: &str) -> Result<EmbeddingComponentFormat, String> {
    match normalize_enum(value).as_str() {
        "float32" => Ok(EmbeddingComponentFormat::Float32),
        _ => Err("Component format must be float32".to_string()),
    }
}

fn parse_metric(value: &str) -> Result<EmbeddingMetric, String> {
    match normalize_enum(value).as_str() {
        "cosine" => Ok(EmbeddingMetric::Cosine),
        "inner_product" => Ok(EmbeddingMetric::InnerProduct),
        "squared_l2" => Ok(EmbeddingMetric::SquaredL2),
        _ => Err("Metric must be cosine, inner_product, or squared_l2".to_string()),
    }
}

fn parse_normalization(value: &str) -> Result<EmbeddingNormalization, String> {
    match normalize_enum(value).as_str() {
        "none" => Ok(EmbeddingNormalization::None),
        "unit_l2" => Ok(EmbeddingNormalization::UnitL2),
        _ => Err("Normalization must be none or unit_l2".to_string()),
    }
}

fn normalize_enum(value: &str) -> String {
    value.trim().to_ascii_lowercase().replace(['-', ' '], "_")
}

fn embedding_type_info(value: EmbeddingType) -> ManagedEmbeddingTypeInfo {
    let contract = value.numerical_contract.unwrap_or_default();
    ManagedEmbeddingTypeInfo {
        embedding_type_id: value.embedding_type_id,
        key: value.key,
        display_name: value.display_name,
        description: value.description,
        space_id: value.space_id,
        dimensions: value.dimensions,
        component_format: component_format_name(contract.component_format),
        metric: metric_name(contract.metric),
        normalization: normalization_name(contract.normalization),
        preserve_finite_subnormals: contract.preserve_finite_subnormals,
        preserve_signed_zero_bytes: contract.preserve_signed_zero_bytes,
        unit_l2_tolerance: contract.unit_l2_tolerance,
        lifecycle: lifecycle_name(value.lifecycle),
        readiness: readiness_name(value.readiness),
        diagnostics: value.diagnostics.into_iter().map(diagnostic_info).collect(),
        labels: value.labels,
        create_time: timestamp_string(value.create_time),
        update_time: timestamp_string(value.update_time),
        delete_time: timestamp_string(value.delete_time),
    }
}

fn claim_info(value: EmbeddingTypeUsageClaim) -> ManagedEmbeddingTypeClaimInfo {
    let root = value.root_resource.unwrap_or_default();
    let scope = root.scope.unwrap_or_default();
    ManagedEmbeddingTypeClaimInfo {
        usage_claim_id: value.usage_claim_id,
        embedding_type_id: value.embedding_type_id,
        owner_partition_id: value.owner_partition_id,
        root_resource_type: root.resource_type,
        root_resource_id: root.resource_id,
        root_version_id: root.version_id,
        root_space_id: scope.space_id,
        root_domain_id: scope.domain_id,
        root_class: claim_root_class_name(value.root_class),
        state: claim_state_name(value.state),
        partition_fence: value.partition_fence.to_string(),
        retirement_acknowledged: value.retirement_acknowledged,
        diagnostics: value.diagnostics.into_iter().map(diagnostic_info).collect(),
        update_time: timestamp_string(value.update_time),
    }
}

fn resource_mutation(
    value: Option<EmbeddingType>,
) -> Result<ManagedEmbeddingTypeMutationResponse, String> {
    Ok(ManagedEmbeddingTypeMutationResponse {
        resource: Some(embedding_type_info(value.ok_or_else(|| {
            "Embedding type mutation response did not include a resource".to_string()
        })?)),
        operation: None,
    })
}

fn operation_mutation(
    value: Option<LongRunningOperation>,
) -> Result<ManagedEmbeddingTypeMutationResponse, String> {
    Ok(ManagedEmbeddingTypeMutationResponse {
        resource: None,
        operation: Some(operation_info(value.ok_or_else(|| {
            "Embedding type mutation response did not include an operation".to_string()
        })?)),
    })
}

fn operation_info(value: LongRunningOperation) -> EmbeddingTypeOperationInfo {
    EmbeddingTypeOperationInfo {
        operation_id: value.operation_id,
        operation_type: value.operation_type,
        state: mycel_sdk::proto::common::v1::OperationState::try_from(value.state)
            .map(|state| {
                state
                    .as_str_name()
                    .trim_start_matches("OPERATION_STATE_")
                    .to_ascii_lowercase()
            })
            .unwrap_or_default(),
        cancellable: value.cancellable,
        logical_intent_revision: value
            .logical_intent_revision
            .filter(|revision| revision.revision != 0)
            .map(|revision| revision.revision.to_string())
            .unwrap_or_default(),
    }
}

fn diagnostic_info(value: ValidationDiagnostic) -> EmbeddingTypeDiagnosticInfo {
    EmbeddingTypeDiagnosticInfo {
        code: value.code,
        severity: mycel_sdk::proto::common::v1::DiagnosticSeverity::try_from(value.severity)
            .map(|severity| {
                severity
                    .as_str_name()
                    .trim_start_matches("DIAGNOSTIC_SEVERITY_")
                    .to_ascii_lowercase()
            })
            .unwrap_or_default(),
        path: value.path,
        message: value.message,
        metadata: value.metadata,
    }
}

fn lifecycle_name(value: i32) -> String {
    mycel_sdk::proto::common::v1::ResourceLifecycle::try_from(value)
        .map(|lifecycle| {
            lifecycle
                .as_str_name()
                .trim_start_matches("RESOURCE_LIFECYCLE_")
                .to_ascii_lowercase()
        })
        .unwrap_or_default()
}

fn readiness_name(value: i32) -> String {
    mycel_sdk::proto::common::v1::ResourceReadiness::try_from(value)
        .map(|readiness| {
            readiness
                .as_str_name()
                .trim_start_matches("RESOURCE_READINESS_")
                .to_ascii_lowercase()
        })
        .unwrap_or_default()
}

fn component_format_name(value: i32) -> String {
    EmbeddingComponentFormat::try_from(value)
        .map(|value| {
            value
                .as_str_name()
                .trim_start_matches("EMBEDDING_COMPONENT_FORMAT_")
                .to_ascii_lowercase()
        })
        .unwrap_or_default()
}

fn metric_name(value: i32) -> String {
    EmbeddingMetric::try_from(value)
        .map(|value| {
            value
                .as_str_name()
                .trim_start_matches("EMBEDDING_METRIC_")
                .to_ascii_lowercase()
        })
        .unwrap_or_default()
}

fn normalization_name(value: i32) -> String {
    EmbeddingNormalization::try_from(value)
        .map(|value| {
            value
                .as_str_name()
                .trim_start_matches("EMBEDDING_NORMALIZATION_")
                .to_ascii_lowercase()
        })
        .unwrap_or_default()
}

fn claim_root_class_name(value: i32) -> String {
    EmbeddingTypeClaimRootClass::try_from(value)
        .map(|value| {
            value
                .as_str_name()
                .trim_start_matches("EMBEDDING_TYPE_CLAIM_ROOT_CLASS_")
                .to_ascii_lowercase()
        })
        .unwrap_or_default()
}

fn claim_state_name(value: i32) -> String {
    EmbeddingTypeUsageClaimState::try_from(value)
        .map(|value| {
            value
                .as_str_name()
                .trim_start_matches("EMBEDDING_TYPE_USAGE_CLAIM_STATE_")
                .to_ascii_lowercase()
        })
        .unwrap_or_default()
}

fn timestamp_string(value: Option<prost_types::Timestamp>) -> String {
    value
        .map(|timestamp| {
            if timestamp.nanos == 0 {
                timestamp.seconds.to_string()
            } else {
                format!("{}.{:09}", timestamp.seconds, timestamp.nanos)
            }
        })
        .unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn enum_inputs_are_typed_and_fail_closed() {
        assert_eq!(
            parse_component_format("FLOAT32").unwrap(),
            EmbeddingComponentFormat::Float32
        );
        assert_eq!(
            parse_metric("inner-product").unwrap(),
            EmbeddingMetric::InnerProduct
        );
        assert_eq!(
            parse_normalization("unit l2").unwrap(),
            EmbeddingNormalization::UnitL2
        );
        assert!(parse_metric("euclidean").is_err());
        assert!(parse_normalization("automatic").is_err());
    }

    #[test]
    fn public_mapping_excludes_etags_and_fingerprints() {
        let mapped = embedding_type_info(EmbeddingType {
            embedding_type_id: "type-1".into(),
            dimensions: 1536,
            structural_fingerprint: vec![1, 2, 3],
            etag: vec![4, 5, 6],
            ..Default::default()
        });
        assert_eq!(mapped.embedding_type_id, "type-1");
        assert_eq!(mapped.dimensions, 1536);
    }
}
