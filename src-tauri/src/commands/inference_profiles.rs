use std::collections::HashMap;

use mycel_sdk::proto::{
    admin::v1::{
        CreateInferenceProfileRequest, CreateInferenceProfileVersionRequest, InferenceProfile,
        InferenceProfileVersion, ListInferenceProfileUsageRequest,
        ListInferenceProfileVersionsRequest, ListInferenceProfilesRequest,
    },
    common::v1::{
        parameter_value, InferenceOperation, InferencePrivacyClass, InferencePrivacyRequirement,
        InferenceRoutePolicy, InferenceRouteTarget, InferenceWorkloadMode, LongRunningOperation,
        ParameterValue, ResourceScope, StringList, TypedParameterDefinition, UsageReference,
        ValidationDiagnostic,
    },
};
use tauri::State;

use crate::state::{AdminSession, AppState};

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ListManagedInferenceProfilesInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    #[serde(default)]
    pub include_deleted: bool,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateManagedInferenceProfileInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    pub inference_profile_id: String,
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
pub struct ManagedInferenceProfileVersionsInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    pub inference_profile_id: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceRouteTargetInput {
    pub endpoint_version_id: String,
    pub model_version_id: String,
    pub capability_version_id: String,
    #[serde(default)]
    pub credential_id: String,
    pub priority: u32,
    #[serde(default)]
    pub failover_eligible: bool,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateManagedInferenceProfileVersionInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    pub inference_profile_id: String,
    pub inference_profile_version_id: String,
    pub operation: String,
    pub usage_modes: Vec<String>,
    #[serde(default)]
    pub embedding_type_id: String,
    pub model_version_id: String,
    #[serde(default)]
    pub allowed_privacy_classes: Vec<String>,
    #[serde(default)]
    pub require_local_endpoint: bool,
    #[serde(default)]
    pub disallow_third_party: bool,
    pub route_targets: Vec<InferenceRouteTargetInput>,
    #[serde(default)]
    pub retry_ambiguous_outcomes: bool,
    pub maximum_attempts: u32,
    #[serde(default)]
    pub budget_policy_version_id: String,
    #[serde(default)]
    pub default_parameters: HashMap<String, serde_json::Value>,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedInferenceProfileVersionActionInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    pub inference_profile_version_id: String,
    pub action: String,
    #[serde(default)]
    pub reason: String,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DeleteManagedInferenceProfileInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    pub inference_profile_id: String,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedInferenceProfileUsageInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    pub inference_profile_id: String,
    #[serde(default)]
    pub inference_profile_version_id: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedInferenceProfileInfo {
    pub inference_profile_id: String,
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
pub struct ManagedInferenceProfileVersionInfo {
    pub inference_profile_version_id: String,
    pub inference_profile_id: String,
    pub version: String,
    pub space_id: String,
    pub domain_id: String,
    pub operation: String,
    pub usage_modes: Vec<String>,
    pub embedding_type_id: String,
    pub embedding_type_usage_claim_id: String,
    pub model_version_id: String,
    pub preprocessing: InferencePreprocessingInfo,
    pub output: InferenceOutputInfo,
    pub privacy: InferencePrivacyInfo,
    pub route_policy: InferenceRoutePolicyInfo,
    pub budget_policy_version_id: String,
    pub parameter_definitions: Vec<InferenceParameterDefinitionInfo>,
    pub default_parameters: HashMap<String, serde_json::Value>,
    pub resolved_dependencies: Vec<InferenceProfileDependencyInfo>,
    pub lifecycle: String,
    pub readiness: String,
    pub diagnostics: Vec<InferenceProfileDiagnosticInfo>,
    pub create_revision: String,
    pub create_time: String,
    pub update_time: String,
}

#[derive(Debug, Clone, Default, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferencePreprocessingInfo {
    pub contract_id: String,
    pub contract_version: u32,
    pub ordered_steps: Vec<String>,
    pub parameters: HashMap<String, serde_json::Value>,
}

#[derive(Debug, Clone, Default, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceOutputInfo {
    pub embedding_type_id: String,
    pub output_schema_id: String,
}

#[derive(Debug, Clone, Default, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferencePrivacyInfo {
    pub allowed_privacy_classes: Vec<String>,
    pub require_local_endpoint: bool,
    pub disallow_third_party: bool,
}

#[derive(Debug, Clone, Default, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceRoutePolicyInfo {
    pub ordered_targets: Vec<InferenceRouteTargetInfo>,
    pub retry_ambiguous_outcomes: bool,
    pub maximum_attempts: u32,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceRouteTargetInfo {
    pub endpoint_version_id: String,
    pub model_version_id: String,
    pub capability_version_id: String,
    pub credential_id: String,
    pub priority: u32,
    pub failover_eligible: bool,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceParameterDefinitionInfo {
    pub name: String,
    pub display_name: String,
    pub description: String,
    pub value_type: String,
    pub required: bool,
    pub sensitive: bool,
    pub default_value: Option<serde_json::Value>,
    pub allowed_values: Vec<serde_json::Value>,
    pub minimum_number: f64,
    pub maximum_number: f64,
    pub maximum_length: u32,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceProfileDependencyInfo {
    pub resource_type: String,
    pub resource_id: String,
    pub version_id: String,
    pub space_id: String,
    pub domain_id: String,
    pub dependency_kind: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceProfileDiagnosticInfo {
    pub code: String,
    pub severity: String,
    pub path: String,
    pub message: String,
    pub metadata: HashMap<String, String>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceProfileUsageInfo {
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
pub struct ManagedInferenceProfileVersionMutationResponse {
    pub profile: Option<ManagedInferenceProfileInfo>,
    pub profile_version: Option<ManagedInferenceProfileVersionInfo>,
    pub operation: Option<InferenceProfileOperationInfo>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceProfileOperationInfo {
    pub operation_id: String,
    pub operation_type: String,
    pub state: String,
    pub logical_intent_revision: String,
}

#[tauri::command]
pub async fn admin_list_managed_inference_profiles(
    input: ListManagedInferenceProfilesInput,
    state: State<'_, AppState>,
) -> Result<Vec<ManagedInferenceProfileInfo>, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let resources = session
        ._client
        .list_all_managed_inference_profiles(Some(ListInferenceProfilesRequest {
            scope: Some(scope),
            page_size: 100,
            include_deleted: input.include_deleted,
            ..Default::default()
        }))
        .await
        .map_err(|error| error.to_string())?;
    Ok(resources.into_iter().map(profile_info).collect())
}

#[tauri::command]
pub async fn admin_create_managed_inference_profile(
    input: CreateManagedInferenceProfileInput,
    state: State<'_, AppState>,
) -> Result<ManagedInferenceProfileInfo, String> {
    let request = CreateInferenceProfileRequest {
        scope: Some(scope(&input.space_id, &input.domain_id)?),
        inference_profile_id: required(&input.inference_profile_id, "Inference profile ID")?,
        key: required(&input.key, "Inference profile key")?,
        display_name: required(&input.display_name, "Display name")?,
        description: input.description.trim().to_owned(),
        labels: input.labels,
        idempotency_key: required(&input.idempotency_key, "Idempotency key")?,
    };
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let response = session
        ._client
        .create_managed_inference_profile(request)
        .await
        .map_err(|error| error.to_string())?;
    response
        .inference_profile
        .map(profile_info)
        .ok_or_else(|| "Create inference profile response did not include a resource".to_string())
}

#[tauri::command]
pub async fn admin_list_managed_inference_profile_versions(
    input: ManagedInferenceProfileVersionsInput,
    state: State<'_, AppState>,
) -> Result<Vec<ManagedInferenceProfileVersionInfo>, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let versions = session
        ._client
        .list_all_managed_inference_profile_versions(Some(ListInferenceProfileVersionsRequest {
            scope: Some(scope),
            inference_profile_id: required(&input.inference_profile_id, "Inference profile ID")?,
            page_size: 100,
            ..Default::default()
        }))
        .await
        .map_err(|error| error.to_string())?;
    Ok(versions.into_iter().map(profile_version_info).collect())
}

#[tauri::command]
pub async fn admin_create_managed_inference_profile_version(
    input: CreateManagedInferenceProfileVersionInput,
    state: State<'_, AppState>,
) -> Result<ManagedInferenceProfileVersionInfo, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let profile_id = required(&input.inference_profile_id, "Inference profile ID")?;
    let operation = parse_operation(&input.operation)?;
    let usage_modes = input
        .usage_modes
        .iter()
        .map(|value| parse_workload_mode(value).map(Into::into))
        .collect::<Result<Vec<_>, _>>()?;
    if usage_modes.is_empty() {
        return Err("At least one inference usage mode is required".to_string());
    }
    let allowed_privacy_classes = input
        .allowed_privacy_classes
        .iter()
        .map(|value| parse_privacy_class(value).map(Into::into))
        .collect::<Result<Vec<_>, _>>()?;
    let route_targets = input
        .route_targets
        .into_iter()
        .map(route_target)
        .collect::<Result<Vec<_>, _>>()?;
    if route_targets.is_empty() || input.maximum_attempts == 0 {
        return Err("Inference route policy requires targets and maximum attempts".to_string());
    }
    let mut default_parameters = HashMap::with_capacity(input.default_parameters.len());
    for (name, value) in input.default_parameters {
        default_parameters.insert(
            required(&name, "Inference parameter name")?,
            parameter_value(value)?,
        );
    }
    let request = CreateInferenceProfileVersionRequest {
        scope: Some(scope.clone()),
        inference_profile_id: profile_id.clone(),
        inference_profile_version_id: required(
            &input.inference_profile_version_id,
            "Inference profile version ID",
        )?,
        operation: operation.into(),
        usage_modes,
        embedding_type_id: input.embedding_type_id.trim().to_owned(),
        model_version_id: required(&input.model_version_id, "Model version ID")?,
        // The Rust SDK replaces both contracts with the exact immutable server
        // model-version contracts before sending the request.
        preprocessing_contract: None,
        output_contract: None,
        privacy_requirement: Some(InferencePrivacyRequirement {
            allowed_privacy_classes,
            require_local_endpoint: input.require_local_endpoint,
            disallow_third_party: input.disallow_third_party,
        }),
        route_policy: Some(InferenceRoutePolicy {
            ordered_targets: route_targets,
            retry_ambiguous_outcomes: input.retry_ambiguous_outcomes,
            maximum_attempts: input.maximum_attempts,
            structural_fingerprint: Vec::new(),
        }),
        budget_policy_version_id: input.budget_policy_version_id.trim().to_owned(),
        default_parameters,
        profile_precondition: None,
        idempotency_key: required(&input.idempotency_key, "Idempotency key")?,
    };
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let current = session
        ._client
        .get_managed_inference_profile(scope, profile_id)
        .await
        .map_err(|error| error.to_string())?;
    let response = session
        ._client
        .create_managed_inference_profile_version(&current, request)
        .await
        .map_err(|error| error.to_string())?;
    response
        .inference_profile_version
        .map(profile_version_info)
        .ok_or_else(|| {
            "Create inference profile version response did not include a resource".to_string()
        })
}

#[tauri::command]
pub async fn admin_manage_inference_profile_version_lifecycle(
    input: ManagedInferenceProfileVersionActionInput,
    state: State<'_, AppState>,
) -> Result<ManagedInferenceProfileVersionMutationResponse, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let version_id = required(
        &input.inference_profile_version_id,
        "Inference profile version ID",
    )?;
    let idempotency_key = required(&input.idempotency_key, "Idempotency key")?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let current = session
        ._client
        .get_managed_inference_profile_version(scope, version_id)
        .await
        .map_err(|error| error.to_string())?;
    match input.action.trim().to_ascii_lowercase().as_str() {
        "activate" => {
            let response = session
                ._client
                .activate_managed_inference_profile_version(&current, idempotency_key)
                .await
                .map_err(|error| error.to_string())?;
            Ok(ManagedInferenceProfileVersionMutationResponse {
                profile: Some(profile_info(response.inference_profile.ok_or_else(
                    || "Activate response did not include the parent profile".to_string(),
                )?)),
                profile_version: Some(profile_version_info(
                    response.inference_profile_version.ok_or_else(|| {
                        "Activate response did not include the profile version".to_string()
                    })?,
                )),
                operation: None,
            })
        }
        "deprecate" => {
            let reason = required(&input.reason, "Deprecation reason")?;
            let response = session
                ._client
                .deprecate_managed_inference_profile_version(&current, reason, idempotency_key)
                .await
                .map_err(|error| error.to_string())?;
            version_mutation(response.inference_profile_version)
        }
        "reactivate" => {
            let response = session
                ._client
                .reactivate_managed_inference_profile_version(&current, idempotency_key)
                .await
                .map_err(|error| error.to_string())?;
            version_mutation(response.inference_profile_version)
        }
        "retire" => {
            let response = session
                ._client
                .retire_managed_inference_profile_version(&current, idempotency_key)
                .await
                .map_err(|error| error.to_string())?;
            operation_mutation(response.operation)
        }
        _ => Err(
            "Inference profile version action must be activate, deprecate, reactivate, or retire"
                .to_string(),
        ),
    }
}

#[tauri::command]
pub async fn admin_delete_managed_inference_profile(
    input: DeleteManagedInferenceProfileInput,
    state: State<'_, AppState>,
) -> Result<InferenceProfileOperationInfo, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let profile_id = required(&input.inference_profile_id, "Inference profile ID")?;
    let idempotency_key = required(&input.idempotency_key, "Idempotency key")?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let current = session
        ._client
        .get_managed_inference_profile(scope, profile_id)
        .await
        .map_err(|error| error.to_string())?;
    let response = session
        ._client
        .delete_managed_inference_profile(&current, idempotency_key)
        .await
        .map_err(|error| error.to_string())?;
    response
        .operation
        .map(operation_info)
        .ok_or_else(|| "Delete inference profile response did not include an operation".to_string())
}

#[tauri::command]
pub async fn admin_list_managed_inference_profile_usage(
    input: ManagedInferenceProfileUsageInput,
    state: State<'_, AppState>,
) -> Result<Vec<InferenceProfileUsageInfo>, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let usage = session
        ._client
        .list_all_managed_inference_profile_usage(Some(ListInferenceProfileUsageRequest {
            scope: Some(scope),
            inference_profile_id: required(&input.inference_profile_id, "Inference profile ID")?,
            inference_profile_version_id: input.inference_profile_version_id.trim().to_owned(),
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
    let space_id = space_id.trim().to_owned();
    let domain_id = domain_id.trim().to_owned();
    if !domain_id.is_empty() && space_id.is_empty() {
        return Err("Domain-scoped inference profiles require a space ID".to_string());
    }
    Ok(ResourceScope {
        space_id,
        domain_id,
    })
}

fn required(value: &str, label: &str) -> Result<String, String> {
    let value = value.trim();
    if value.is_empty() {
        return Err(format!("{label} is required"));
    }
    Ok(value.to_owned())
}

fn normalize_enum(value: &str) -> String {
    value.trim().to_ascii_lowercase().replace(['-', ' '], "_")
}

fn parse_operation(value: &str) -> Result<InferenceOperation, String> {
    match normalize_enum(value).as_str() {
        "embeddings" => Ok(InferenceOperation::Embeddings),
        "chat" => Ok(InferenceOperation::Chat),
        "rerank" => Ok(InferenceOperation::Rerank),
        "summarize" => Ok(InferenceOperation::Summarize),
        "classify" => Ok(InferenceOperation::Classify),
        "image_analysis" => Ok(InferenceOperation::ImageAnalysis),
        _ => Err("Inference operation is unsupported".to_string()),
    }
}

fn parse_workload_mode(value: &str) -> Result<InferenceWorkloadMode, String> {
    match normalize_enum(value).as_str() {
        "interactive" => Ok(InferenceWorkloadMode::Interactive),
        "automation" => Ok(InferenceWorkloadMode::Automation),
        "background" => Ok(InferenceWorkloadMode::Background),
        "retrieval" => Ok(InferenceWorkloadMode::Retrieval),
        "managed_generation" => Ok(InferenceWorkloadMode::ManagedGeneration),
        _ => Err("Inference workload mode is unsupported".to_string()),
    }
}

fn parse_privacy_class(value: &str) -> Result<InferencePrivacyClass, String> {
    match normalize_enum(value).as_str() {
        "local_only" => Ok(InferencePrivacyClass::LocalOnly),
        "private" => Ok(InferencePrivacyClass::Private),
        "third_party" => Ok(InferencePrivacyClass::ThirdParty),
        _ => Err("Inference privacy class is unsupported".to_string()),
    }
}

fn route_target(input: InferenceRouteTargetInput) -> Result<InferenceRouteTarget, String> {
    if input.priority == 0 {
        return Err("Inference route target priority must be positive".to_string());
    }
    Ok(InferenceRouteTarget {
        endpoint_version_id: required(&input.endpoint_version_id, "Endpoint version ID")?,
        model_version_id: required(&input.model_version_id, "Route model version ID")?,
        capability_version_id: required(&input.capability_version_id, "Capability version ID")?,
        credential_id: input.credential_id.trim().to_owned(),
        priority: input.priority,
        failover_eligible: input.failover_eligible,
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
                return Err("Inference numeric parameter is outside supported range".to_string());
            }
        }
        serde_json::Value::Array(values) => {
            let values = values
                .into_iter()
                .map(|value| {
                    value.as_str().map(str::to_owned).ok_or_else(|| {
                        "Inference list parameters must contain only strings".to_string()
                    })
                })
                .collect::<Result<Vec<_>, _>>()?;
            parameter_value::Value::StringListValue(StringList { values })
        }
        _ => return Err(
            "Inference parameters must be strings, integers, numbers, booleans, or string lists"
                .to_string(),
        ),
    };
    Ok(ParameterValue { value: Some(value) })
}

fn profile_info(value: InferenceProfile) -> ManagedInferenceProfileInfo {
    let scope = value.scope.unwrap_or_default();
    ManagedInferenceProfileInfo {
        inference_profile_id: value.inference_profile_id,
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

fn profile_version_info(value: InferenceProfileVersion) -> ManagedInferenceProfileVersionInfo {
    let scope = value.scope.unwrap_or_default();
    let preprocessing = value.preprocessing_contract.unwrap_or_default();
    let output = value.output_contract.unwrap_or_default();
    let privacy = value.privacy_requirement.unwrap_or_default();
    let route_policy = value.route_policy.unwrap_or_default();
    ManagedInferenceProfileVersionInfo {
        inference_profile_version_id: value.inference_profile_version_id,
        inference_profile_id: value.inference_profile_id,
        version: value.version.to_string(),
        space_id: scope.space_id,
        domain_id: scope.domain_id,
        operation: operation_name(value.operation),
        usage_modes: value
            .usage_modes
            .into_iter()
            .map(workload_mode_name)
            .collect(),
        embedding_type_id: value.embedding_type_id,
        embedding_type_usage_claim_id: value.embedding_type_usage_claim_id,
        model_version_id: value.model_version_id,
        preprocessing: InferencePreprocessingInfo {
            contract_id: preprocessing.contract_id,
            contract_version: preprocessing.contract_version,
            ordered_steps: preprocessing.ordered_steps,
            parameters: preprocessing
                .parameters
                .into_iter()
                .filter_map(|(name, value)| parameter_json(value).map(|value| (name, value)))
                .collect(),
        },
        output: InferenceOutputInfo {
            embedding_type_id: output.embedding_type_id,
            output_schema_id: output.output_schema_id,
        },
        privacy: InferencePrivacyInfo {
            allowed_privacy_classes: privacy
                .allowed_privacy_classes
                .into_iter()
                .map(privacy_class_name)
                .collect(),
            require_local_endpoint: privacy.require_local_endpoint,
            disallow_third_party: privacy.disallow_third_party,
        },
        route_policy: InferenceRoutePolicyInfo {
            ordered_targets: route_policy
                .ordered_targets
                .into_iter()
                .map(route_target_info)
                .collect(),
            retry_ambiguous_outcomes: route_policy.retry_ambiguous_outcomes,
            maximum_attempts: route_policy.maximum_attempts,
        },
        budget_policy_version_id: value.budget_policy_version_id,
        parameter_definitions: value
            .parameter_definitions
            .into_iter()
            .map(parameter_definition_info)
            .collect(),
        default_parameters: value
            .default_parameters
            .into_iter()
            .filter_map(|(name, value)| parameter_json(value).map(|value| (name, value)))
            .collect(),
        resolved_dependencies: value
            .resolved_dependencies
            .into_iter()
            .map(|dependency| {
                let identity = dependency.identity.unwrap_or_default();
                let scope = identity.scope.unwrap_or_default();
                InferenceProfileDependencyInfo {
                    resource_type: identity.resource_type,
                    resource_id: identity.resource_id,
                    version_id: identity.version_id,
                    space_id: scope.space_id,
                    domain_id: scope.domain_id,
                    dependency_kind: dependency.dependency_kind,
                }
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

fn route_target_info(value: InferenceRouteTarget) -> InferenceRouteTargetInfo {
    InferenceRouteTargetInfo {
        endpoint_version_id: value.endpoint_version_id,
        model_version_id: value.model_version_id,
        capability_version_id: value.capability_version_id,
        credential_id: value.credential_id,
        priority: value.priority,
        failover_eligible: value.failover_eligible,
    }
}

fn parameter_definition_info(value: TypedParameterDefinition) -> InferenceParameterDefinitionInfo {
    let sensitive = value.sensitive;
    InferenceParameterDefinitionInfo {
        name: value.name,
        display_name: value.display_name,
        description: value.description,
        value_type: mycel_sdk::proto::common::v1::ParameterValueType::try_from(value.value_type)
            .map(|kind| {
                kind.as_str_name()
                    .trim_start_matches("PARAMETER_VALUE_TYPE_")
                    .to_ascii_lowercase()
            })
            .unwrap_or_default(),
        required: value.required,
        sensitive,
        default_value: if sensitive {
            None
        } else {
            value.default_value.and_then(parameter_json)
        },
        allowed_values: if sensitive {
            Vec::new()
        } else {
            value
                .allowed_values
                .into_iter()
                .filter_map(parameter_json)
                .collect()
        },
        minimum_number: value.minimum_number,
        maximum_number: value.maximum_number,
        maximum_length: value.maximum_length,
    }
}

fn usage_info(value: UsageReference) -> InferenceProfileUsageInfo {
    let owner = value.owner.unwrap_or_default();
    let scope = owner.scope.unwrap_or_default();
    InferenceProfileUsageInfo {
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
    value: Option<InferenceProfileVersion>,
) -> Result<ManagedInferenceProfileVersionMutationResponse, String> {
    Ok(ManagedInferenceProfileVersionMutationResponse {
        profile: None,
        profile_version: Some(profile_version_info(value.ok_or_else(|| {
            "Inference profile version mutation response did not include a version".to_string()
        })?)),
        operation: None,
    })
}

fn operation_mutation(
    value: Option<LongRunningOperation>,
) -> Result<ManagedInferenceProfileVersionMutationResponse, String> {
    Ok(ManagedInferenceProfileVersionMutationResponse {
        profile: None,
        profile_version: None,
        operation: Some(operation_info(value.ok_or_else(|| {
            "Inference profile version mutation response did not include an operation".to_string()
        })?)),
    })
}

fn operation_info(value: LongRunningOperation) -> InferenceProfileOperationInfo {
    InferenceProfileOperationInfo {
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

fn operation_name(value: i32) -> String {
    InferenceOperation::try_from(value)
        .map(|value| {
            value
                .as_str_name()
                .trim_start_matches("INFERENCE_OPERATION_")
                .to_ascii_lowercase()
        })
        .unwrap_or_default()
}

fn workload_mode_name(value: i32) -> String {
    InferenceWorkloadMode::try_from(value)
        .map(|value| {
            value
                .as_str_name()
                .trim_start_matches("INFERENCE_WORKLOAD_MODE_")
                .to_ascii_lowercase()
        })
        .unwrap_or_default()
}

fn privacy_class_name(value: i32) -> String {
    InferencePrivacyClass::try_from(value)
        .map(|value| {
            value
                .as_str_name()
                .trim_start_matches("INFERENCE_PRIVACY_CLASS_")
                .to_ascii_lowercase()
        })
        .unwrap_or_default()
}

fn diagnostic_info(value: ValidationDiagnostic) -> InferenceProfileDiagnosticInfo {
    InferenceProfileDiagnosticInfo {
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
    fn profile_inputs_are_typed_and_fail_closed() {
        assert_eq!(
            parse_operation("image-analysis").unwrap(),
            InferenceOperation::ImageAnalysis
        );
        assert_eq!(
            parse_workload_mode("managed generation").unwrap(),
            InferenceWorkloadMode::ManagedGeneration
        );
        assert!(parse_operation("completion").is_err());
        assert!(scope("", "domain-1").is_err());
        assert!(parameter_value(serde_json::json!({"nested": true})).is_err());
    }

    #[test]
    fn sensitive_parameter_definitions_never_expose_values() {
        let mapped = parameter_definition_info(TypedParameterDefinition {
            name: "api_hint".into(),
            sensitive: true,
            default_value: Some(ParameterValue {
                value: Some(parameter_value::Value::StringValue("secret".into())),
            }),
            allowed_values: vec![ParameterValue {
                value: Some(parameter_value::Value::StringValue("secret".into())),
            }],
            ..Default::default()
        });
        assert!(mapped.sensitive);
        assert!(mapped.default_value.is_none());
        assert!(mapped.allowed_values.is_empty());
    }

    #[test]
    fn profile_mapping_excludes_etags_fingerprints_and_secret_material() {
        let mapped = profile_version_info(InferenceProfileVersion {
            inference_profile_version_id: "version-1".into(),
            version: u64::MAX,
            embedding_type_fingerprint: vec![1],
            structural_fingerprint: vec![2],
            etag: vec![3],
            ..Default::default()
        });
        assert_eq!(mapped.inference_profile_version_id, "version-1");
        assert_eq!(mapped.version, u64::MAX.to_string());
    }
}
