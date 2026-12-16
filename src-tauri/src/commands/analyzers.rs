use std::collections::HashMap;

use mycel_sdk::proto::{
    admin::v1::{
        Analyzer, AnalyzerComponent, AnalyzerComponentKind, AnalyzerPipeline, AnalyzerVersion,
        CreateAnalyzerRequest, CreateAnalyzerVersionRequest, ListAnalyzerUsageRequest,
        ListAnalyzerVersionsRequest, ListAnalyzersRequest,
    },
    common::v1::{
        parameter_value, LongRunningOperation, ParameterValue, ResourceScope, StringList,
        UsageReference, ValidationDiagnostic,
    },
};
use tauri::State;

use crate::state::{AdminSession, AppState};

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ListManagedAnalyzersInput {
    pub space_id: String,
    pub domain_id: String,
    #[serde(default)]
    pub include_deleted: bool,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateManagedAnalyzerInput {
    pub space_id: String,
    pub domain_id: String,
    pub analyzer_id: String,
    pub key: String,
    pub display_name: String,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub labels: HashMap<String, String>,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AnalyzerComponentInput {
    #[serde(default)]
    pub component_id: String,
    pub implementation: String,
    #[serde(default)]
    pub parameters: HashMap<String, serde_json::Value>,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AnalyzerPipelineInput {
    #[serde(default)]
    pub character_filters: Vec<AnalyzerComponentInput>,
    pub tokenizer: AnalyzerComponentInput,
    #[serde(default)]
    pub token_filters: Vec<AnalyzerComponentInput>,
    #[serde(default = "default_true")]
    pub emit_positions: bool,
    #[serde(default = "default_true")]
    pub emit_offsets: bool,
    #[serde(default = "default_offset_unit")]
    pub offset_unit: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateManagedAnalyzerVersionInput {
    pub space_id: String,
    pub domain_id: String,
    pub analyzer_id: String,
    pub analyzer_version_id: String,
    pub index_pipeline: AnalyzerPipelineInput,
    pub search_pipeline: AnalyzerPipelineInput,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedAnalyzerVersionsInput {
    pub space_id: String,
    pub domain_id: String,
    pub analyzer_id: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedAnalyzerVersionActionInput {
    pub space_id: String,
    pub domain_id: String,
    pub analyzer_version_id: String,
    pub action: String,
    #[serde(default)]
    pub reason: String,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DeleteManagedAnalyzerInput {
    pub space_id: String,
    pub domain_id: String,
    pub analyzer_id: String,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedAnalyzerUsageInput {
    pub space_id: String,
    pub domain_id: String,
    pub analyzer_id: String,
    #[serde(default)]
    pub analyzer_version_id: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedAnalyzerInfo {
    pub analyzer_id: String,
    pub space_id: String,
    pub domain_id: String,
    pub key: String,
    pub display_name: String,
    pub description: String,
    pub active_version_id: String,
    pub built_in: bool,
    pub labels: HashMap<String, String>,
    pub create_time: String,
    pub update_time: String,
    pub delete_time: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedAnalyzerVersionInfo {
    pub analyzer_version_id: String,
    pub analyzer_id: String,
    pub version: String,
    pub space_id: String,
    pub domain_id: String,
    pub index_pipeline: AnalyzerPipelineInfo,
    pub search_pipeline: AnalyzerPipelineInfo,
    pub lifecycle: String,
    pub readiness: String,
    pub diagnostics: Vec<AnalyzerDiagnosticInfo>,
    pub create_revision: String,
    pub create_time: String,
    pub update_time: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AnalyzerPipelineInfo {
    pub character_filters: Vec<AnalyzerComponentInfo>,
    pub tokenizer: Option<AnalyzerComponentInfo>,
    pub token_filters: Vec<AnalyzerComponentInfo>,
    pub emit_positions: bool,
    pub emit_offsets: bool,
    pub offset_unit: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AnalyzerComponentInfo {
    pub component_id: String,
    pub kind: String,
    pub implementation: String,
    pub parameters: HashMap<String, serde_json::Value>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AnalyzerDiagnosticInfo {
    pub code: String,
    pub severity: String,
    pub path: String,
    pub message: String,
    pub metadata: HashMap<String, String>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AnalyzerUsageInfo {
    pub resource_type: String,
    pub resource_id: String,
    pub version_id: String,
    pub space_id: String,
    pub domain_id: String,
    pub usage_kind: String,
    pub owner_revision: String,
    pub create_time: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedAnalyzerVersionMutationResponse {
    pub analyzer: Option<ManagedAnalyzerInfo>,
    pub analyzer_version: Option<ManagedAnalyzerVersionInfo>,
    pub operation: Option<AnalyzerOperationInfo>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AnalyzerOperationInfo {
    pub operation_id: String,
    pub operation_type: String,
    pub state: String,
    pub logical_intent_revision: String,
}

#[tauri::command]
pub async fn admin_list_managed_analyzers(
    input: ListManagedAnalyzersInput,
    state: State<'_, AppState>,
) -> Result<Vec<ManagedAnalyzerInfo>, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let resources = session
        ._client
        .list_all_analyzers(Some(ListAnalyzersRequest {
            scope: Some(scope),
            page_size: 100,
            include_deleted: input.include_deleted,
            ..Default::default()
        }))
        .await
        .map_err(|error| error.to_string())?;
    Ok(resources.into_iter().map(analyzer_info).collect())
}

#[tauri::command]
pub async fn admin_create_managed_analyzer(
    input: CreateManagedAnalyzerInput,
    state: State<'_, AppState>,
) -> Result<ManagedAnalyzerInfo, String> {
    let request = CreateAnalyzerRequest {
        scope: Some(scope(&input.space_id, &input.domain_id)?),
        analyzer_id: required(&input.analyzer_id, "Analyzer ID")?,
        key: required(&input.key, "Analyzer key")?,
        display_name: required(&input.display_name, "Display name")?,
        description: input.description.trim().to_owned(),
        labels: input.labels,
        idempotency_key: required(&input.idempotency_key, "Idempotency key")?,
    };
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let response = session
        ._client
        .create_managed_analyzer(request)
        .await
        .map_err(|error| error.to_string())?;
    response
        .analyzer
        .map(analyzer_info)
        .ok_or_else(|| "Create analyzer response did not include a resource".to_string())
}

#[tauri::command]
pub async fn admin_list_managed_analyzer_versions(
    input: ManagedAnalyzerVersionsInput,
    state: State<'_, AppState>,
) -> Result<Vec<ManagedAnalyzerVersionInfo>, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let versions = session
        ._client
        .list_all_analyzer_versions(Some(ListAnalyzerVersionsRequest {
            scope: Some(scope),
            analyzer_id: required(&input.analyzer_id, "Analyzer ID")?,
            page_size: 100,
            ..Default::default()
        }))
        .await
        .map_err(|error| error.to_string())?;
    Ok(versions.into_iter().map(analyzer_version_info).collect())
}

#[tauri::command]
pub async fn admin_create_managed_analyzer_version(
    input: CreateManagedAnalyzerVersionInput,
    state: State<'_, AppState>,
) -> Result<ManagedAnalyzerVersionInfo, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let analyzer_id = required(&input.analyzer_id, "Analyzer ID")?;
    let request = CreateAnalyzerVersionRequest {
        scope: Some(scope.clone()),
        analyzer_id: analyzer_id.clone(),
        analyzer_version_id: required(&input.analyzer_version_id, "Analyzer version ID")?,
        index_pipeline: Some(pipeline(input.index_pipeline)?),
        search_pipeline: Some(pipeline(input.search_pipeline)?),
        analyzer_precondition: None,
        idempotency_key: required(&input.idempotency_key, "Idempotency key")?,
    };
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let current = session
        ._client
        .get_managed_analyzer(scope, analyzer_id)
        .await
        .map_err(|error| error.to_string())?;
    let response = session
        ._client
        .create_managed_analyzer_version(&current, request)
        .await
        .map_err(|error| error.to_string())?;
    response
        .analyzer_version
        .map(analyzer_version_info)
        .ok_or_else(|| "Create analyzer version response did not include a resource".to_string())
}

#[tauri::command]
pub async fn admin_manage_analyzer_version_lifecycle(
    input: ManagedAnalyzerVersionActionInput,
    state: State<'_, AppState>,
) -> Result<ManagedAnalyzerVersionMutationResponse, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let version_id = required(&input.analyzer_version_id, "Analyzer version ID")?;
    let idempotency_key = required(&input.idempotency_key, "Idempotency key")?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let current = session
        ._client
        .get_managed_analyzer_version(scope, version_id)
        .await
        .map_err(|error| error.to_string())?;
    match input.action.trim().to_ascii_lowercase().as_str() {
        "activate" => {
            let response = session
                ._client
                .activate_managed_analyzer_version(&current, idempotency_key)
                .await
                .map_err(|error| error.to_string())?;
            Ok(ManagedAnalyzerVersionMutationResponse {
                analyzer: Some(analyzer_info(response.analyzer.ok_or_else(|| {
                    "Activate analyzer response did not include the parent".to_string()
                })?)),
                analyzer_version: Some(analyzer_version_info(
                    response.analyzer_version.ok_or_else(|| {
                        "Activate analyzer response did not include the version".to_string()
                    })?,
                )),
                operation: None,
            })
        }
        "deprecate" => {
            let reason = required(&input.reason, "Deprecation reason")?;
            let response = session
                ._client
                .deprecate_managed_analyzer_version(&current, reason, idempotency_key)
                .await
                .map_err(|error| error.to_string())?;
            version_mutation(response.analyzer_version)
        }
        "reactivate" => {
            let response = session
                ._client
                .reactivate_managed_analyzer_version(&current, idempotency_key)
                .await
                .map_err(|error| error.to_string())?;
            version_mutation(response.analyzer_version)
        }
        "retire" => {
            let response = session
                ._client
                .retire_managed_analyzer_version(&current, idempotency_key)
                .await
                .map_err(|error| error.to_string())?;
            operation_mutation(response.operation)
        }
        _ => {
            Err("Analyzer version action must be activate, deprecate, reactivate, or retire".into())
        }
    }
}

#[tauri::command]
pub async fn admin_delete_managed_analyzer(
    input: DeleteManagedAnalyzerInput,
    state: State<'_, AppState>,
) -> Result<AnalyzerOperationInfo, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let analyzer_id = required(&input.analyzer_id, "Analyzer ID")?;
    let idempotency_key = required(&input.idempotency_key, "Idempotency key")?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let current = session
        ._client
        .get_managed_analyzer(scope, analyzer_id)
        .await
        .map_err(|error| error.to_string())?;
    let response = session
        ._client
        .delete_managed_analyzer(&current, idempotency_key)
        .await
        .map_err(|error| error.to_string())?;
    response
        .operation
        .map(operation_info)
        .ok_or_else(|| "Delete analyzer response did not include an operation".to_string())
}

#[tauri::command]
pub async fn admin_list_managed_analyzer_usage(
    input: ManagedAnalyzerUsageInput,
    state: State<'_, AppState>,
) -> Result<Vec<AnalyzerUsageInfo>, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let usage = session
        ._client
        .list_all_analyzer_usage(Some(ListAnalyzerUsageRequest {
            scope: Some(scope),
            analyzer_id: required(&input.analyzer_id, "Analyzer ID")?,
            analyzer_version_id: input.analyzer_version_id.trim().to_owned(),
            page_size: 100,
            ..Default::default()
        }))
        .await
        .map_err(|error| error.to_string())?;
    Ok(usage.into_iter().map(usage_info).collect())
}

fn authenticated_session<'a>(
    guard: &'a mut Option<AdminSession>,
) -> Result<&'a mut AdminSession, String> {
    guard
        .as_mut()
        .ok_or_else(|| "Not authenticated".to_string())
}

fn scope(space_id: &str, domain_id: &str) -> Result<ResourceScope, String> {
    Ok(ResourceScope {
        space_id: required(space_id, "Space ID")?,
        domain_id: required(domain_id, "Domain ID")?,
    })
}

fn required(value: &str, label: &str) -> Result<String, String> {
    let value = value.trim();
    if value.is_empty() {
        return Err(format!("{label} is required"));
    }
    Ok(value.to_owned())
}

fn default_true() -> bool {
    true
}

fn default_offset_unit() -> String {
    "UTF8_BYTES".to_string()
}

fn pipeline(input: AnalyzerPipelineInput) -> Result<AnalyzerPipeline, String> {
    Ok(AnalyzerPipeline {
        character_filters: input
            .character_filters
            .into_iter()
            .map(|component| component_proto(component, AnalyzerComponentKind::CharacterFilter))
            .collect::<Result<Vec<_>, _>>()?,
        tokenizer: Some(component_proto(
            input.tokenizer,
            AnalyzerComponentKind::Tokenizer,
        )?),
        token_filters: input
            .token_filters
            .into_iter()
            .map(|component| component_proto(component, AnalyzerComponentKind::TokenFilter))
            .collect::<Result<Vec<_>, _>>()?,
        emit_positions: input.emit_positions,
        emit_offsets: input.emit_offsets,
        offset_unit: input.offset_unit.trim().to_owned(),
    })
}

fn component_proto(
    input: AnalyzerComponentInput,
    kind: AnalyzerComponentKind,
) -> Result<AnalyzerComponent, String> {
    let implementation = required(&input.implementation, "Analyzer component implementation")?;
    let mut parameters = HashMap::with_capacity(input.parameters.len());
    for (name, value) in input.parameters {
        let name = required(&name, "Analyzer parameter name")?;
        parameters.insert(name, parameter_value(value)?);
    }
    Ok(AnalyzerComponent {
        component_id: input.component_id.trim().to_owned(),
        kind: kind.into(),
        implementation,
        parameters,
        parameter_definitions: Vec::new(),
    })
}

fn parameter_value(value: serde_json::Value) -> Result<ParameterValue, String> {
    let value =
        match value {
            serde_json::Value::String(value) => parameter_value::Value::StringValue(value),
            serde_json::Value::Bool(value) => parameter_value::Value::BooleanValue(value),
            serde_json::Value::Number(value) => {
                if let Some(value) = value.as_i64() {
                    parameter_value::Value::IntegerValue(value)
                } else if let Some(value) = value.as_f64() {
                    parameter_value::Value::NumberValue(value)
                } else {
                    return Err("Analyzer numeric parameter is outside supported range".to_string());
                }
            }
            serde_json::Value::Array(values) => {
                let mut strings = Vec::with_capacity(values.len());
                for value in values {
                    strings.push(
                        value
                            .as_str()
                            .ok_or_else(|| {
                                "Analyzer list parameters must contain only strings".to_string()
                            })?
                            .to_owned(),
                    );
                }
                parameter_value::Value::StringListValue(StringList { values: strings })
            }
            _ => return Err(
                "Analyzer parameters must be strings, integers, numbers, booleans, or string lists"
                    .to_string(),
            ),
        };
    Ok(ParameterValue { value: Some(value) })
}

fn analyzer_info(value: Analyzer) -> ManagedAnalyzerInfo {
    let scope = value.scope.unwrap_or_default();
    ManagedAnalyzerInfo {
        analyzer_id: value.analyzer_id,
        space_id: scope.space_id,
        domain_id: scope.domain_id,
        key: value.key,
        display_name: value.display_name,
        description: value.description,
        active_version_id: value.active_version_id,
        built_in: value.built_in,
        labels: value.labels,
        create_time: timestamp_string(value.create_time),
        update_time: timestamp_string(value.update_time),
        delete_time: timestamp_string(value.delete_time),
    }
}

fn analyzer_version_info(value: AnalyzerVersion) -> ManagedAnalyzerVersionInfo {
    let scope = value.scope.unwrap_or_default();
    ManagedAnalyzerVersionInfo {
        analyzer_version_id: value.analyzer_version_id,
        analyzer_id: value.analyzer_id,
        version: value.version.to_string(),
        space_id: scope.space_id,
        domain_id: scope.domain_id,
        index_pipeline: pipeline_info(value.index_pipeline),
        search_pipeline: pipeline_info(value.search_pipeline),
        lifecycle: lifecycle_name(value.lifecycle),
        readiness: readiness_name(value.readiness),
        diagnostics: value.diagnostics.into_iter().map(diagnostic_info).collect(),
        create_revision: revision_string(value.create_revision),
        create_time: timestamp_string(value.create_time),
        update_time: timestamp_string(value.update_time),
    }
}

fn pipeline_info(value: Option<AnalyzerPipeline>) -> AnalyzerPipelineInfo {
    let value = value.unwrap_or_default();
    AnalyzerPipelineInfo {
        character_filters: value
            .character_filters
            .into_iter()
            .map(component_info)
            .collect(),
        tokenizer: value.tokenizer.map(component_info),
        token_filters: value
            .token_filters
            .into_iter()
            .map(component_info)
            .collect(),
        emit_positions: value.emit_positions,
        emit_offsets: value.emit_offsets,
        offset_unit: value.offset_unit,
    }
}

fn component_info(value: AnalyzerComponent) -> AnalyzerComponentInfo {
    AnalyzerComponentInfo {
        component_id: value.component_id,
        kind: AnalyzerComponentKind::try_from(value.kind)
            .map(|kind| {
                kind.as_str_name()
                    .trim_start_matches("ANALYZER_COMPONENT_KIND_")
                    .to_ascii_lowercase()
            })
            .unwrap_or_default(),
        implementation: value.implementation,
        parameters: value
            .parameters
            .into_iter()
            .map(|(name, value)| {
                (
                    name,
                    parameter_json(value).unwrap_or(serde_json::Value::Null),
                )
            })
            .collect(),
    }
}

fn parameter_json(value: ParameterValue) -> Option<serde_json::Value> {
    match value.value? {
        parameter_value::Value::StringValue(value) => Some(value.into()),
        parameter_value::Value::IntegerValue(value) => Some(value.into()),
        parameter_value::Value::NumberValue(value) => {
            serde_json::Number::from_f64(value).map(Into::into)
        }
        parameter_value::Value::BooleanValue(value) => Some(value.into()),
        parameter_value::Value::StringListValue(value) => Some(
            value
                .values
                .into_iter()
                .map(serde_json::Value::String)
                .collect::<Vec<_>>()
                .into(),
        ),
    }
}

fn usage_info(value: UsageReference) -> AnalyzerUsageInfo {
    let owner = value.owner.unwrap_or_default();
    let scope = owner.scope.unwrap_or_default();
    AnalyzerUsageInfo {
        resource_type: owner.resource_type,
        resource_id: owner.resource_id,
        version_id: owner.version_id,
        space_id: scope.space_id,
        domain_id: scope.domain_id,
        usage_kind: value.usage_kind,
        owner_revision: revision_string(value.owner_revision),
        create_time: timestamp_string(value.create_time),
    }
}

fn version_mutation(
    value: Option<AnalyzerVersion>,
) -> Result<ManagedAnalyzerVersionMutationResponse, String> {
    Ok(ManagedAnalyzerVersionMutationResponse {
        analyzer: None,
        analyzer_version: Some(analyzer_version_info(value.ok_or_else(|| {
            "Analyzer version mutation response did not include a version".to_string()
        })?)),
        operation: None,
    })
}

fn operation_mutation(
    value: Option<LongRunningOperation>,
) -> Result<ManagedAnalyzerVersionMutationResponse, String> {
    Ok(ManagedAnalyzerVersionMutationResponse {
        analyzer: None,
        analyzer_version: None,
        operation: Some(operation_info(value.ok_or_else(|| {
            "Analyzer version mutation response did not include an operation".to_string()
        })?)),
    })
}

fn operation_info(value: LongRunningOperation) -> AnalyzerOperationInfo {
    AnalyzerOperationInfo {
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
        logical_intent_revision: revision_string(value.logical_intent_revision),
    }
}

fn diagnostic_info(value: ValidationDiagnostic) -> AnalyzerDiagnosticInfo {
    AnalyzerDiagnosticInfo {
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

fn revision_string(value: Option<mycel_sdk::proto::common::v1::DomainRevision>) -> String {
    value
        .map(|revision| revision.revision.to_string())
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
    fn parameter_values_are_typed_and_fail_closed() {
        assert!(matches!(
            parameter_value(serde_json::json!("english")).unwrap().value,
            Some(parameter_value::Value::StringValue(_))
        ));
        assert!(matches!(
            parameter_value(serde_json::json!(3)).unwrap().value,
            Some(parameter_value::Value::IntegerValue(3))
        ));
        assert!(matches!(
            parameter_value(serde_json::json!(["a", "b"]))
                .unwrap()
                .value,
            Some(parameter_value::Value::StringListValue(_))
        ));
        assert!(parameter_value(serde_json::json!({"nested": true})).is_err());
        assert!(parameter_value(serde_json::json!(["a", 2])).is_err());
    }

    #[test]
    fn analyzer_mapping_excludes_etags_and_fingerprints() {
        let mapped = analyzer_version_info(AnalyzerVersion {
            analyzer_version_id: "version-1".into(),
            version: u64::MAX,
            structural_fingerprint: vec![1, 2],
            etag: vec![3, 4],
            ..Default::default()
        });
        assert_eq!(mapped.analyzer_version_id, "version-1");
        assert_eq!(mapped.version, u64::MAX.to_string());
    }
}
