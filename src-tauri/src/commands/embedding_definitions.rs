use std::collections::HashMap;

use mycel_sdk::proto::{
    admin::v1::{
        CreateEmbeddingDefinitionRequest, CreateEmbeddingDefinitionVersionRequest,
        EmbeddingDefinition, EmbeddingDefinitionVersion, EmbeddingFieldBinding,
        EmbeddingGenerationMode, EmbeddingSourceCardinality, EmbeddingSourceSelector,
        EmbeddingSourceValueKind, ListEmbeddingDefinitionUsageRequest,
        ListEmbeddingDefinitionVersionsRequest, ListEmbeddingDefinitionsRequest,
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
pub struct ListManagedEmbeddingDefinitionsInput {
    pub space_id: String,
    pub domain_id: String,
    #[serde(default)]
    pub include_deleted: bool,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateManagedEmbeddingDefinitionInput {
    pub space_id: String,
    pub domain_id: String,
    pub embedding_definition_id: String,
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
pub struct EmbeddingSourceSelectorInput {
    pub value_kind: String,
    #[serde(default)]
    pub entity_type_id: String,
    #[serde(default)]
    pub field_id: String,
    #[serde(default)]
    pub dynamic_path: String,
    #[serde(default)]
    pub subpath: String,
    pub cardinality: String,
    #[serde(default)]
    pub required: bool,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EmbeddingFieldBindingInput {
    #[serde(default)]
    pub binding_id: String,
    pub output_name: String,
    pub source: EmbeddingSourceSelectorInput,
    pub order: u32,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateManagedEmbeddingDefinitionVersionInput {
    pub space_id: String,
    pub domain_id: String,
    pub embedding_definition_id: String,
    pub embedding_definition_version_id: String,
    pub embedding_type_id: String,
    pub generation_mode: String,
    pub field_bindings: Vec<EmbeddingFieldBindingInput>,
    #[serde(default)]
    pub managed_generation_profile_version_id: String,
    #[serde(default)]
    pub query_inference_profile_version_id: String,
    #[serde(default)]
    pub budget_policy_version_id: String,
    #[serde(default)]
    pub parameters: HashMap<String, serde_json::Value>,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedEmbeddingDefinitionVersionsInput {
    pub space_id: String,
    pub domain_id: String,
    pub embedding_definition_id: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedEmbeddingDefinitionVersionActionInput {
    pub space_id: String,
    pub domain_id: String,
    pub embedding_definition_version_id: String,
    pub action: String,
    #[serde(default)]
    pub reason: String,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DeleteManagedEmbeddingDefinitionInput {
    pub space_id: String,
    pub domain_id: String,
    pub embedding_definition_id: String,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedEmbeddingDefinitionUsageInput {
    pub space_id: String,
    pub domain_id: String,
    pub embedding_definition_id: String,
    #[serde(default)]
    pub embedding_definition_version_id: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedEmbeddingDefinitionInfo {
    pub embedding_definition_id: String,
    pub space_id: String,
    pub domain_id: String,
    pub key: String,
    pub display_name: String,
    pub description: String,
    pub active_version_id: String,
    pub labels: HashMap<String, String>,
    pub create_time: String,
    pub update_time: String,
    pub delete_time: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedEmbeddingDefinitionVersionInfo {
    pub embedding_definition_version_id: String,
    pub embedding_definition_id: String,
    pub version: String,
    pub space_id: String,
    pub domain_id: String,
    pub embedding_type_id: String,
    pub embedding_type_usage_claim_id: String,
    pub generation_mode: String,
    pub field_bindings: Vec<EmbeddingFieldBindingInfo>,
    pub managed_generation_profile_version_id: String,
    pub query_inference_profile_version_id: String,
    pub budget_policy_version_id: String,
    pub resolved_parameters: HashMap<String, serde_json::Value>,
    pub lifecycle: String,
    pub readiness: String,
    pub diagnostics: Vec<EmbeddingDefinitionDiagnosticInfo>,
    pub create_revision: String,
    pub create_time: String,
    pub update_time: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EmbeddingFieldBindingInfo {
    pub binding_id: String,
    pub output_name: String,
    pub order: u32,
    pub value_kind: String,
    pub entity_type_id: String,
    pub field_id: String,
    pub dynamic_path: String,
    pub subpath: String,
    pub cardinality: String,
    pub required: bool,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EmbeddingDefinitionDiagnosticInfo {
    pub code: String,
    pub severity: String,
    pub path: String,
    pub message: String,
    pub metadata: HashMap<String, String>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EmbeddingDefinitionUsageInfo {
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
pub struct ManagedEmbeddingDefinitionVersionMutationResponse {
    pub definition: Option<ManagedEmbeddingDefinitionInfo>,
    pub definition_version: Option<ManagedEmbeddingDefinitionVersionInfo>,
    pub operation: Option<EmbeddingDefinitionOperationInfo>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EmbeddingDefinitionOperationInfo {
    pub operation_id: String,
    pub operation_type: String,
    pub state: String,
    pub logical_intent_revision: String,
}

#[tauri::command]
pub async fn admin_list_managed_embedding_definitions(
    input: ListManagedEmbeddingDefinitionsInput,
    state: State<'_, AppState>,
) -> Result<Vec<ManagedEmbeddingDefinitionInfo>, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let resources = session
        ._client
        .list_all_embedding_definitions(Some(ListEmbeddingDefinitionsRequest {
            scope: Some(scope),
            page_size: 100,
            include_deleted: input.include_deleted,
            ..Default::default()
        }))
        .await
        .map_err(|error| error.to_string())?;
    Ok(resources.into_iter().map(definition_info).collect())
}

#[tauri::command]
pub async fn admin_create_managed_embedding_definition(
    input: CreateManagedEmbeddingDefinitionInput,
    state: State<'_, AppState>,
) -> Result<ManagedEmbeddingDefinitionInfo, String> {
    let request = CreateEmbeddingDefinitionRequest {
        scope: Some(scope(&input.space_id, &input.domain_id)?),
        embedding_definition_id: required(
            &input.embedding_definition_id,
            "Embedding definition ID",
        )?,
        key: required(&input.key, "Embedding definition key")?,
        display_name: required(&input.display_name, "Display name")?,
        description: input.description.trim().to_owned(),
        labels: input.labels,
        idempotency_key: required(&input.idempotency_key, "Idempotency key")?,
    };
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let response = session
        ._client
        .create_managed_embedding_definition(request)
        .await
        .map_err(|error| error.to_string())?;
    response
        .embedding_definition
        .map(definition_info)
        .ok_or_else(|| {
            "Create embedding definition response did not include a resource".to_string()
        })
}

#[tauri::command]
pub async fn admin_list_managed_embedding_definition_versions(
    input: ManagedEmbeddingDefinitionVersionsInput,
    state: State<'_, AppState>,
) -> Result<Vec<ManagedEmbeddingDefinitionVersionInfo>, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let versions = session
        ._client
        .list_all_embedding_definition_versions(Some(ListEmbeddingDefinitionVersionsRequest {
            scope: Some(scope),
            embedding_definition_id: required(
                &input.embedding_definition_id,
                "Embedding definition ID",
            )?,
            page_size: 100,
            ..Default::default()
        }))
        .await
        .map_err(|error| error.to_string())?;
    Ok(versions.into_iter().map(definition_version_info).collect())
}

#[tauri::command]
pub async fn admin_create_managed_embedding_definition_version(
    input: CreateManagedEmbeddingDefinitionVersionInput,
    state: State<'_, AppState>,
) -> Result<ManagedEmbeddingDefinitionVersionInfo, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let definition_id = required(&input.embedding_definition_id, "Embedding definition ID")?;
    let mut parameters = HashMap::with_capacity(input.parameters.len());
    for (name, value) in input.parameters {
        parameters.insert(
            required(&name, "Embedding parameter name")?,
            parameter_value(value)?,
        );
    }
    let request = CreateEmbeddingDefinitionVersionRequest {
        scope: Some(scope.clone()),
        embedding_definition_id: definition_id.clone(),
        embedding_definition_version_id: required(
            &input.embedding_definition_version_id,
            "Embedding definition version ID",
        )?,
        embedding_type_id: required(&input.embedding_type_id, "Embedding type ID")?,
        generation_mode: parse_generation_mode(&input.generation_mode)?.into(),
        field_bindings: input
            .field_bindings
            .into_iter()
            .map(field_binding)
            .collect::<Result<Vec<_>, _>>()?,
        managed_generation_profile_version_id: input
            .managed_generation_profile_version_id
            .trim()
            .to_owned(),
        query_inference_profile_version_id: input
            .query_inference_profile_version_id
            .trim()
            .to_owned(),
        budget_policy_version_id: input.budget_policy_version_id.trim().to_owned(),
        parameters,
        definition_precondition: None,
        idempotency_key: required(&input.idempotency_key, "Idempotency key")?,
    };
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let current = session
        ._client
        .get_managed_embedding_definition(scope, definition_id)
        .await
        .map_err(|error| error.to_string())?;
    let response = session
        ._client
        .create_managed_embedding_definition_version(&current, request)
        .await
        .map_err(|error| error.to_string())?;
    response
        .embedding_definition_version
        .map(definition_version_info)
        .ok_or_else(|| {
            "Create embedding definition version response did not include a resource".to_string()
        })
}

#[tauri::command]
pub async fn admin_manage_embedding_definition_version_lifecycle(
    input: ManagedEmbeddingDefinitionVersionActionInput,
    state: State<'_, AppState>,
) -> Result<ManagedEmbeddingDefinitionVersionMutationResponse, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let version_id = required(
        &input.embedding_definition_version_id,
        "Embedding definition version ID",
    )?;
    let idempotency_key = required(&input.idempotency_key, "Idempotency key")?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let current = session
        ._client
        .get_managed_embedding_definition_version(scope, version_id)
        .await
        .map_err(|error| error.to_string())?;
    match input.action.trim().to_ascii_lowercase().as_str() {
        "activate" => {
            let response = session
                ._client
                .activate_managed_embedding_definition_version(&current, idempotency_key)
                .await
                .map_err(|error| error.to_string())?;
            Ok(ManagedEmbeddingDefinitionVersionMutationResponse {
                definition: Some(definition_info(response.embedding_definition.ok_or_else(
                    || "Activate response did not include the parent definition".to_string(),
                )?)),
                definition_version: Some(definition_version_info(
                    response.embedding_definition_version.ok_or_else(|| {
                        "Activate response did not include the definition version".to_string()
                    })?,
                )),
                operation: None,
            })
        }
        "deprecate" => {
            let reason = required(&input.reason, "Deprecation reason")?;
            let response = session
                ._client
                .deprecate_managed_embedding_definition_version(
                    &current,
                    reason,
                    idempotency_key,
                )
                .await
                .map_err(|error| error.to_string())?;
            version_mutation(response.embedding_definition_version)
        }
        "reactivate" => {
            let response = session
                ._client
                .reactivate_managed_embedding_definition_version(&current, idempotency_key)
                .await
                .map_err(|error| error.to_string())?;
            version_mutation(response.embedding_definition_version)
        }
        "retire" => {
            let response = session
                ._client
                .retire_managed_embedding_definition_version(&current, idempotency_key)
                .await
                .map_err(|error| error.to_string())?;
            operation_mutation(response.operation)
        }
        _ => Err(
            "Embedding definition version action must be activate, deprecate, reactivate, or retire"
                .to_string(),
        ),
    }
}

#[tauri::command]
pub async fn admin_delete_managed_embedding_definition(
    input: DeleteManagedEmbeddingDefinitionInput,
    state: State<'_, AppState>,
) -> Result<EmbeddingDefinitionOperationInfo, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let definition_id = required(&input.embedding_definition_id, "Embedding definition ID")?;
    let idempotency_key = required(&input.idempotency_key, "Idempotency key")?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let current = session
        ._client
        .get_managed_embedding_definition(scope, definition_id)
        .await
        .map_err(|error| error.to_string())?;
    let response = session
        ._client
        .delete_managed_embedding_definition(&current, idempotency_key)
        .await
        .map_err(|error| error.to_string())?;
    response
        .operation
        .map(operation_info)
        .ok_or_else(|| "Delete definition response did not include an operation".to_string())
}

#[tauri::command]
pub async fn admin_list_managed_embedding_definition_usage(
    input: ManagedEmbeddingDefinitionUsageInput,
    state: State<'_, AppState>,
) -> Result<Vec<EmbeddingDefinitionUsageInfo>, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let usage = session
        ._client
        .list_all_embedding_definition_usage(Some(ListEmbeddingDefinitionUsageRequest {
            scope: Some(scope),
            embedding_definition_id: required(
                &input.embedding_definition_id,
                "Embedding definition ID",
            )?,
            embedding_definition_version_id: input
                .embedding_definition_version_id
                .trim()
                .to_owned(),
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

fn parse_generation_mode(value: &str) -> Result<EmbeddingGenerationMode, String> {
    match normalize_enum(value).as_str() {
        "mycel_managed" => Ok(EmbeddingGenerationMode::MycelManaged),
        "external" => Ok(EmbeddingGenerationMode::External),
        "either" => Ok(EmbeddingGenerationMode::Either),
        _ => Err("Generation mode must be mycel_managed, external, or either".to_string()),
    }
}

fn parse_value_kind(value: &str) -> Result<EmbeddingSourceValueKind, String> {
    match normalize_enum(value).as_str() {
        "node_property" => Ok(EmbeddingSourceValueKind::NodeProperty),
        "edge_property" => Ok(EmbeddingSourceValueKind::EdgeProperty),
        "edge_payload" => Ok(EmbeddingSourceValueKind::EdgePayload),
        "edge_meta" => Ok(EmbeddingSourceValueKind::EdgeMeta),
        "dynamic_path" => Ok(EmbeddingSourceValueKind::DynamicPath),
        _ => Err("Embedding source value_kind is unsupported".to_string()),
    }
}

fn parse_cardinality(value: &str) -> Result<EmbeddingSourceCardinality, String> {
    match normalize_enum(value).as_str() {
        "single" => Ok(EmbeddingSourceCardinality::Single),
        "multiple" => Ok(EmbeddingSourceCardinality::Multiple),
        _ => Err("Embedding source cardinality must be single or multiple".to_string()),
    }
}

fn normalize_enum(value: &str) -> String {
    value.trim().to_ascii_lowercase().replace(['-', ' '], "_")
}

fn field_binding(input: EmbeddingFieldBindingInput) -> Result<EmbeddingFieldBinding, String> {
    Ok(EmbeddingFieldBinding {
        binding_id: input.binding_id.trim().to_owned(),
        output_name: required(&input.output_name, "Embedding output name")?,
        source: Some(EmbeddingSourceSelector {
            value_kind: parse_value_kind(&input.source.value_kind)?.into(),
            entity_type_id: input.source.entity_type_id.trim().to_owned(),
            field_id: input.source.field_id.trim().to_owned(),
            dynamic_path: input.source.dynamic_path.trim().to_owned(),
            subpath: input.source.subpath.trim().to_owned(),
            cardinality: parse_cardinality(&input.source.cardinality)?.into(),
            required: input.source.required,
        }),
        order: input.order,
    })
}

fn parameter_value(value: serde_json::Value) -> Result<ParameterValue, String> {
    let value = match value {
        serde_json::Value::String(value) => parameter_value::Value::StringValue(value),
        serde_json::Value::Bool(value) => parameter_value::Value::BooleanValue(value),
        serde_json::Value::Number(value) => {
            if let Some(value) = value.as_i64() {
                parameter_value::Value::IntegerValue(value)
            } else if let Some(value) = value.as_f64() {
                parameter_value::Value::NumberValue(value)
            } else {
                return Err("Embedding numeric parameter is outside supported range".to_string());
            }
        }
        serde_json::Value::Array(values) => {
            let values = values
                .into_iter()
                .map(|value| {
                    value.as_str().map(str::to_owned).ok_or_else(|| {
                        "Embedding list parameters must contain only strings".to_string()
                    })
                })
                .collect::<Result<Vec<_>, _>>()?;
            parameter_value::Value::StringListValue(StringList { values })
        }
        _ => return Err(
            "Embedding parameters must be strings, integers, numbers, booleans, or string lists"
                .to_string(),
        ),
    };
    Ok(ParameterValue { value: Some(value) })
}

fn definition_info(value: EmbeddingDefinition) -> ManagedEmbeddingDefinitionInfo {
    let scope = value.scope.unwrap_or_default();
    ManagedEmbeddingDefinitionInfo {
        embedding_definition_id: value.embedding_definition_id,
        space_id: scope.space_id,
        domain_id: scope.domain_id,
        key: value.key,
        display_name: value.display_name,
        description: value.description,
        active_version_id: value.active_version_id,
        labels: value.labels,
        create_time: timestamp_string(value.create_time),
        update_time: timestamp_string(value.update_time),
        delete_time: timestamp_string(value.delete_time),
    }
}

fn definition_version_info(
    value: EmbeddingDefinitionVersion,
) -> ManagedEmbeddingDefinitionVersionInfo {
    let scope = value.scope.unwrap_or_default();
    ManagedEmbeddingDefinitionVersionInfo {
        embedding_definition_version_id: value.embedding_definition_version_id,
        embedding_definition_id: value.embedding_definition_id,
        version: value.version.to_string(),
        space_id: scope.space_id,
        domain_id: scope.domain_id,
        embedding_type_id: value.embedding_type_id,
        embedding_type_usage_claim_id: value.embedding_type_usage_claim_id,
        generation_mode: generation_mode_name(value.generation_mode),
        field_bindings: value.field_bindings.into_iter().map(binding_info).collect(),
        managed_generation_profile_version_id: value.managed_generation_profile_version_id,
        query_inference_profile_version_id: value.query_inference_profile_version_id,
        budget_policy_version_id: value.budget_policy_version_id,
        resolved_parameters: value
            .resolved_parameters
            .into_iter()
            .map(|(name, value)| {
                (
                    name,
                    parameter_json(value).unwrap_or(serde_json::Value::Null),
                )
            })
            .collect(),
        lifecycle: lifecycle_name(value.lifecycle),
        readiness: readiness_name(value.readiness),
        diagnostics: value.diagnostics.into_iter().map(diagnostic_info).collect(),
        create_revision: revision_string(value.create_revision),
        create_time: timestamp_string(value.create_time),
        update_time: timestamp_string(value.update_time),
    }
}

fn binding_info(value: EmbeddingFieldBinding) -> EmbeddingFieldBindingInfo {
    let source = value.source.unwrap_or_default();
    EmbeddingFieldBindingInfo {
        binding_id: value.binding_id,
        output_name: value.output_name,
        order: value.order,
        value_kind: value_kind_name(source.value_kind),
        entity_type_id: source.entity_type_id,
        field_id: source.field_id,
        dynamic_path: source.dynamic_path,
        subpath: source.subpath,
        cardinality: cardinality_name(source.cardinality),
        required: source.required,
    }
}

fn usage_info(value: UsageReference) -> EmbeddingDefinitionUsageInfo {
    let owner = value.owner.unwrap_or_default();
    let scope = owner.scope.unwrap_or_default();
    EmbeddingDefinitionUsageInfo {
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
    value: Option<EmbeddingDefinitionVersion>,
) -> Result<ManagedEmbeddingDefinitionVersionMutationResponse, String> {
    Ok(ManagedEmbeddingDefinitionVersionMutationResponse {
        definition: None,
        definition_version: Some(definition_version_info(value.ok_or_else(|| {
            "Definition version mutation response did not include a version".to_string()
        })?)),
        operation: None,
    })
}

fn operation_mutation(
    value: Option<LongRunningOperation>,
) -> Result<ManagedEmbeddingDefinitionVersionMutationResponse, String> {
    Ok(ManagedEmbeddingDefinitionVersionMutationResponse {
        definition: None,
        definition_version: None,
        operation: Some(operation_info(value.ok_or_else(|| {
            "Definition version mutation response did not include an operation".to_string()
        })?)),
    })
}

fn operation_info(value: LongRunningOperation) -> EmbeddingDefinitionOperationInfo {
    EmbeddingDefinitionOperationInfo {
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

fn generation_mode_name(value: i32) -> String {
    EmbeddingGenerationMode::try_from(value)
        .map(|value| {
            value
                .as_str_name()
                .trim_start_matches("EMBEDDING_GENERATION_MODE_")
                .to_ascii_lowercase()
        })
        .unwrap_or_default()
}

fn value_kind_name(value: i32) -> String {
    EmbeddingSourceValueKind::try_from(value)
        .map(|value| {
            value
                .as_str_name()
                .trim_start_matches("EMBEDDING_SOURCE_VALUE_KIND_")
                .to_ascii_lowercase()
        })
        .unwrap_or_default()
}

fn cardinality_name(value: i32) -> String {
    EmbeddingSourceCardinality::try_from(value)
        .map(|value| {
            value
                .as_str_name()
                .trim_start_matches("EMBEDDING_SOURCE_CARDINALITY_")
                .to_ascii_lowercase()
        })
        .unwrap_or_default()
}

fn diagnostic_info(value: ValidationDiagnostic) -> EmbeddingDefinitionDiagnosticInfo {
    EmbeddingDefinitionDiagnosticInfo {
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
    fn embedding_definition_inputs_are_typed_and_fail_closed() {
        assert_eq!(
            parse_generation_mode("MYCEL-MANAGED").unwrap(),
            EmbeddingGenerationMode::MycelManaged
        );
        assert_eq!(
            parse_value_kind("dynamic path").unwrap(),
            EmbeddingSourceValueKind::DynamicPath
        );
        assert!(parse_value_kind("raw_document").is_err());
        assert!(parameter_value(serde_json::json!({"nested": true})).is_err());
    }

    #[test]
    fn definition_mapping_excludes_etags_fingerprints_and_vectors() {
        let mapped = definition_version_info(EmbeddingDefinitionVersion {
            embedding_definition_version_id: "version-1".into(),
            version: u64::MAX,
            structural_fingerprint: vec![1],
            embedding_type_fingerprint: vec![2],
            etag: vec![3],
            ..Default::default()
        });
        assert_eq!(mapped.embedding_definition_version_id, "version-1");
        assert_eq!(mapped.version, u64::MAX.to_string());
    }
}
