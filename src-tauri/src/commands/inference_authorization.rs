use mycel_sdk::proto::{
    admin::v1::{
        CreateInferenceAuthorizationPolicyRequest, CreateInferenceCredentialGrantRequest,
        InferenceAuthorizationPolicy, InferenceCredentialGrant,
        ListInferenceAuthorizationPoliciesRequest, ListInferenceCredentialGrantsRequest,
    },
    common::v1::{
        InferenceAuthorizationState, InferenceOperation, InferencePolicyAction,
        InferencePrivacyClass, InferencePrivacyRequirement, InferenceWorkloadMode,
        InferenceWorkloadScope, ResourceScope,
    },
};
use prost_types::Timestamp;
use tauri::State;

use crate::state::{AdminSession, AppState};

#[derive(Debug, Clone, Default, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ListManagedInferenceAuthorizationInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    #[serde(default)]
    pub include_inactive: bool,
    #[serde(default)]
    pub inference_credential_id: String,
}

#[derive(Debug, Clone, Default, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceWorkloadScopeInput {
    #[serde(default)]
    pub workload_space_id: String,
    #[serde(default)]
    pub workload_domain_id: String,
    #[serde(default)]
    pub principal_id: String,
    #[serde(default)]
    pub definition_version_id: String,
    #[serde(default)]
    pub procedure_id: String,
    #[serde(default)]
    pub automation_id: String,
    #[serde(default)]
    pub invocation_id: String,
    #[serde(default)]
    pub run_id: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateManagedInferenceCredentialGrantInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    pub inference_credential_grant_id: String,
    pub inference_credential_id: String,
    #[serde(flatten)]
    pub workload_scope: InferenceWorkloadScopeInput,
    pub operations: Vec<String>,
    pub usage_modes: Vec<String>,
    #[serde(default)]
    pub inference_profile_version_ids: Vec<String>,
    #[serde(default)]
    pub capability_version_ids: Vec<String>,
    pub actor_principal_ids: Vec<String>,
    #[serde(default)]
    pub on_behalf_of_principal_ids: Vec<String>,
    pub priority: String,
    #[serde(default)]
    pub expire_time_seconds: String,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateManagedInferenceAuthorizationPolicyInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    pub inference_authorization_policy_id: String,
    #[serde(flatten)]
    pub workload_scope: InferenceWorkloadScopeInput,
    pub operations: Vec<String>,
    pub usage_modes: Vec<String>,
    #[serde(default)]
    pub inference_profile_version_ids: Vec<String>,
    #[serde(default)]
    pub endpoint_version_ids: Vec<String>,
    #[serde(default)]
    pub model_version_ids: Vec<String>,
    #[serde(default)]
    pub capability_version_ids: Vec<String>,
    pub action: String,
    #[serde(default)]
    pub no_inference: bool,
    #[serde(default)]
    pub allowed_privacy_classes: Vec<String>,
    #[serde(default)]
    pub require_local_endpoint: bool,
    #[serde(default)]
    pub disallow_third_party: bool,
    pub maximum_input_tokens: String,
    pub maximum_output_tokens: String,
    pub maximum_requests_per_run: String,
    #[serde(default)]
    pub data_classes: Vec<String>,
    pub priority: String,
    #[serde(default)]
    pub expire_time_seconds: String,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedInferenceAuthorizationActionInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    pub resource_id: String,
    pub reason: String,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, Default, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceWorkloadScopeInfo {
    pub space_id: String,
    pub domain_id: String,
    pub principal_id: String,
    pub definition_version_id: String,
    pub procedure_id: String,
    pub automation_id: String,
    pub invocation_id: String,
    pub run_id: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedInferenceCredentialGrantInfo {
    pub inference_credential_grant_id: String,
    pub revision: String,
    pub space_id: String,
    pub domain_id: String,
    pub inference_credential_id: String,
    pub workload_scope: InferenceWorkloadScopeInfo,
    pub operations: Vec<String>,
    pub usage_modes: Vec<String>,
    pub inference_profile_version_ids: Vec<String>,
    pub capability_version_ids: Vec<String>,
    pub actor_principal_ids: Vec<String>,
    pub on_behalf_of_principal_ids: Vec<String>,
    pub priority: String,
    pub state: String,
    pub create_time: String,
    pub expire_time: String,
    pub revoke_time: String,
    pub revoke_reason: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedInferenceAuthorizationPolicyInfo {
    pub inference_authorization_policy_id: String,
    pub revision: String,
    pub space_id: String,
    pub domain_id: String,
    pub workload_scope: InferenceWorkloadScopeInfo,
    pub operations: Vec<String>,
    pub usage_modes: Vec<String>,
    pub inference_profile_version_ids: Vec<String>,
    pub endpoint_version_ids: Vec<String>,
    pub model_version_ids: Vec<String>,
    pub capability_version_ids: Vec<String>,
    pub action: String,
    pub no_inference: bool,
    pub allowed_privacy_classes: Vec<String>,
    pub require_local_endpoint: bool,
    pub disallow_third_party: bool,
    pub maximum_input_tokens: String,
    pub maximum_output_tokens: String,
    pub maximum_requests_per_run: String,
    pub data_classes: Vec<String>,
    pub priority: String,
    pub state: String,
    pub create_time: String,
    pub expire_time: String,
    pub expire_reason: String,
}

#[tauri::command]
pub async fn admin_list_managed_inference_credential_grants(
    input: ListManagedInferenceAuthorizationInput,
    state: State<'_, AppState>,
) -> Result<Vec<ManagedInferenceCredentialGrantInfo>, String> {
    let resource_scope = scope(&input.space_id, &input.domain_id)?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let grants = session
        ._client
        .list_all_inference_credential_grants(Some(ListInferenceCredentialGrantsRequest {
            resource_scope: Some(resource_scope),
            page_size: 100,
            inference_credential_id: input.inference_credential_id.trim().to_owned(),
            state: active_state_filter(input.include_inactive),
            ..Default::default()
        }))
        .await
        .map_err(|error| error.to_string())?;
    Ok(grants.into_iter().map(grant_info).collect())
}

#[tauri::command]
pub async fn admin_create_managed_inference_credential_grant(
    input: CreateManagedInferenceCredentialGrantInput,
    state: State<'_, AppState>,
) -> Result<ManagedInferenceCredentialGrantInfo, String> {
    let resource_scope = scope(&input.space_id, &input.domain_id)?;
    let request = CreateInferenceCredentialGrantRequest {
        resource_scope: Some(resource_scope.clone()),
        inference_credential_grant_id: required(
            &input.inference_credential_grant_id,
            "Inference credential grant ID",
        )?,
        inference_credential_id: required(
            &input.inference_credential_id,
            "Inference credential ID",
        )?,
        workload_scope: Some(workload_scope(&resource_scope, input.workload_scope)?),
        operations: parse_operations(&input.operations)?,
        usage_modes: parse_usage_modes(&input.usage_modes)?,
        inference_profile_version_ids: normalized_values(input.inference_profile_version_ids),
        capability_version_ids: normalized_values(input.capability_version_ids),
        actor_principal_ids: required_values(input.actor_principal_ids, "Actor principal IDs")?,
        on_behalf_of_principal_ids: normalized_values(input.on_behalf_of_principal_ids),
        priority: parse_i32(&input.priority, "Credential grant priority")?,
        expire_time: optional_timestamp(&input.expire_time_seconds)?,
        idempotency_key: required(&input.idempotency_key, "Idempotency key")?,
    };
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let response = session
        ._client
        .create_inference_credential_grant(request)
        .await
        .map_err(|error| error.to_string())?;
    response
        .grant
        .map(grant_info)
        .ok_or_else(|| "Create credential grant response did not include a resource".to_string())
}

#[tauri::command]
pub async fn admin_revoke_managed_inference_credential_grant(
    input: ManagedInferenceAuthorizationActionInput,
    state: State<'_, AppState>,
) -> Result<ManagedInferenceCredentialGrantInfo, String> {
    let resource_scope = scope(&input.space_id, &input.domain_id)?;
    let resource_id = required(&input.resource_id, "Inference credential grant ID")?;
    let reason = required(&input.reason, "Revocation reason")?;
    let idempotency_key = required(&input.idempotency_key, "Idempotency key")?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let current = session
        ._client
        .get_inference_credential_grant(resource_scope, resource_id)
        .await
        .map_err(|error| error.to_string())?;
    let response = session
        ._client
        .revoke_inference_credential_grant(&current, reason, idempotency_key)
        .await
        .map_err(|error| error.to_string())?;
    response
        .grant
        .map(grant_info)
        .ok_or_else(|| "Revoke credential grant response did not include a resource".to_string())
}

#[tauri::command]
pub async fn admin_list_managed_inference_authorization_policies(
    input: ListManagedInferenceAuthorizationInput,
    state: State<'_, AppState>,
) -> Result<Vec<ManagedInferenceAuthorizationPolicyInfo>, String> {
    let resource_scope = scope(&input.space_id, &input.domain_id)?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let policies = session
        ._client
        .list_all_inference_authorization_policies(Some(
            ListInferenceAuthorizationPoliciesRequest {
                resource_scope: Some(resource_scope),
                page_size: 100,
                state: active_state_filter(input.include_inactive),
                ..Default::default()
            },
        ))
        .await
        .map_err(|error| error.to_string())?;
    Ok(policies.into_iter().map(policy_info).collect())
}

#[tauri::command]
pub async fn admin_create_managed_inference_authorization_policy(
    input: CreateManagedInferenceAuthorizationPolicyInput,
    state: State<'_, AppState>,
) -> Result<ManagedInferenceAuthorizationPolicyInfo, String> {
    let resource_scope = scope(&input.space_id, &input.domain_id)?;
    let request = CreateInferenceAuthorizationPolicyRequest {
        resource_scope: Some(resource_scope.clone()),
        inference_authorization_policy_id: required(
            &input.inference_authorization_policy_id,
            "Inference authorization policy ID",
        )?,
        workload_scope: Some(workload_scope(&resource_scope, input.workload_scope)?),
        operations: parse_operations_allow_empty(&input.operations)?,
        usage_modes: parse_usage_modes_allow_empty(&input.usage_modes)?,
        inference_profile_version_ids: normalized_values(input.inference_profile_version_ids),
        endpoint_version_ids: normalized_values(input.endpoint_version_ids),
        model_version_ids: normalized_values(input.model_version_ids),
        capability_version_ids: normalized_values(input.capability_version_ids),
        action: parse_policy_action(&input.action)?.into(),
        no_inference: input.no_inference,
        privacy_requirement: Some(InferencePrivacyRequirement {
            allowed_privacy_classes: input
                .allowed_privacy_classes
                .iter()
                .map(|value| parse_privacy_class(value).map(Into::into))
                .collect::<Result<Vec<_>, _>>()?,
            require_local_endpoint: input.require_local_endpoint,
            disallow_third_party: input.disallow_third_party,
        }),
        maximum_input_tokens: parse_u32(&input.maximum_input_tokens, "Maximum input tokens")?,
        maximum_output_tokens: parse_u32(&input.maximum_output_tokens, "Maximum output tokens")?,
        maximum_requests_per_run: parse_u32(
            &input.maximum_requests_per_run,
            "Maximum requests per run",
        )?,
        data_classes: normalized_values(input.data_classes),
        priority: parse_i32(&input.priority, "Authorization policy priority")?,
        expire_time: optional_timestamp(&input.expire_time_seconds)?,
        idempotency_key: required(&input.idempotency_key, "Idempotency key")?,
    };
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let response = session
        ._client
        .create_inference_authorization_policy(request)
        .await
        .map_err(|error| error.to_string())?;
    response.policy.map(policy_info).ok_or_else(|| {
        "Create authorization policy response did not include a resource".to_string()
    })
}

#[tauri::command]
pub async fn admin_expire_managed_inference_authorization_policy(
    input: ManagedInferenceAuthorizationActionInput,
    state: State<'_, AppState>,
) -> Result<ManagedInferenceAuthorizationPolicyInfo, String> {
    let resource_scope = scope(&input.space_id, &input.domain_id)?;
    let resource_id = required(&input.resource_id, "Inference authorization policy ID")?;
    let reason = required(&input.reason, "Expiration reason")?;
    let idempotency_key = required(&input.idempotency_key, "Idempotency key")?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let current = session
        ._client
        .get_inference_authorization_policy(resource_scope, resource_id)
        .await
        .map_err(|error| error.to_string())?;
    let response = session
        ._client
        .expire_inference_authorization_policy(&current, reason, idempotency_key)
        .await
        .map_err(|error| error.to_string())?;
    response.policy.map(policy_info).ok_or_else(|| {
        "Expire authorization policy response did not include a resource".to_string()
    })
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
        return Err("Domain-scoped inference authorization requires a space ID".to_string());
    }
    Ok(ResourceScope {
        space_id,
        domain_id,
    })
}

fn workload_scope(
    owner: &ResourceScope,
    input: InferenceWorkloadScopeInput,
) -> Result<InferenceWorkloadScope, String> {
    let workload_space_id = if input.workload_space_id.trim().is_empty() {
        owner.space_id.clone()
    } else {
        input.workload_space_id.trim().to_owned()
    };
    let workload_domain_id = if input.workload_domain_id.trim().is_empty() {
        owner.domain_id.clone()
    } else {
        input.workload_domain_id.trim().to_owned()
    };
    let resource_scope = scope(&workload_space_id, &workload_domain_id)?;
    Ok(InferenceWorkloadScope {
        resource_scope: Some(resource_scope),
        principal_id: input.principal_id.trim().to_owned(),
        definition_version_id: input.definition_version_id.trim().to_owned(),
        procedure_id: input.procedure_id.trim().to_owned(),
        automation_id: input.automation_id.trim().to_owned(),
        invocation_id: input.invocation_id.trim().to_owned(),
        run_id: input.run_id.trim().to_owned(),
    })
}

fn required(value: &str, label: &str) -> Result<String, String> {
    let value = value.trim();
    if value.is_empty() {
        return Err(format!("{label} is required"));
    }
    Ok(value.to_owned())
}

fn normalized_values(values: Vec<String>) -> Vec<String> {
    let mut values = values
        .into_iter()
        .map(|value| value.trim().to_owned())
        .filter(|value| !value.is_empty())
        .collect::<Vec<_>>();
    values.sort();
    values.dedup();
    values
}

fn required_values(values: Vec<String>, label: &str) -> Result<Vec<String>, String> {
    let values = normalized_values(values);
    if values.is_empty() {
        return Err(format!("{label} are required"));
    }
    Ok(values)
}

fn parse_i32(value: &str, label: &str) -> Result<i32, String> {
    required(value, label)?
        .parse::<i32>()
        .map_err(|_| format!("{label} must be a signed 32-bit decimal integer"))
}

fn parse_u32(value: &str, label: &str) -> Result<u32, String> {
    required(value, label)?
        .parse::<u32>()
        .map_err(|_| format!("{label} must be a non-negative 32-bit decimal integer"))
}

fn optional_timestamp(value: &str) -> Result<Option<Timestamp>, String> {
    let value = value.trim();
    if value.is_empty() {
        return Ok(None);
    }
    let seconds = value
        .parse::<i64>()
        .map_err(|_| "Expiration time must be Unix seconds as a decimal integer".to_string())?;
    if seconds <= 0 {
        return Err("Expiration time must be positive Unix seconds".to_string());
    }
    Ok(Some(Timestamp { seconds, nanos: 0 }))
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
        _ => Err("Inference authorization operation is unsupported".to_string()),
    }
}

fn parse_operations(values: &[String]) -> Result<Vec<i32>, String> {
    let values = parse_operations_allow_empty(values)?;
    if values.is_empty() {
        return Err("At least one inference authorization operation is required".to_string());
    }
    Ok(values)
}

fn parse_operations_allow_empty(values: &[String]) -> Result<Vec<i32>, String> {
    values
        .iter()
        .map(|value| parse_operation(value).map(Into::into))
        .collect()
}

fn parse_workload_mode(value: &str) -> Result<InferenceWorkloadMode, String> {
    match normalize_enum(value).as_str() {
        "interactive" => Ok(InferenceWorkloadMode::Interactive),
        "automation" => Ok(InferenceWorkloadMode::Automation),
        "background" => Ok(InferenceWorkloadMode::Background),
        "retrieval" => Ok(InferenceWorkloadMode::Retrieval),
        "managed_generation" => Ok(InferenceWorkloadMode::ManagedGeneration),
        _ => Err("Inference authorization workload mode is unsupported".to_string()),
    }
}

fn parse_usage_modes(values: &[String]) -> Result<Vec<i32>, String> {
    let values = parse_usage_modes_allow_empty(values)?;
    if values.is_empty() {
        return Err("At least one inference authorization workload mode is required".to_string());
    }
    Ok(values)
}

fn parse_usage_modes_allow_empty(values: &[String]) -> Result<Vec<i32>, String> {
    values
        .iter()
        .map(|value| parse_workload_mode(value).map(Into::into))
        .collect()
}

fn parse_policy_action(value: &str) -> Result<InferencePolicyAction, String> {
    match normalize_enum(value).as_str() {
        "allow" => Ok(InferencePolicyAction::Allow),
        "restrict" => Ok(InferencePolicyAction::Restrict),
        "deny" => Ok(InferencePolicyAction::Deny),
        _ => Err("Inference authorization policy action is unsupported".to_string()),
    }
}

fn parse_privacy_class(value: &str) -> Result<InferencePrivacyClass, String> {
    match normalize_enum(value).as_str() {
        "local_only" => Ok(InferencePrivacyClass::LocalOnly),
        "private" => Ok(InferencePrivacyClass::Private),
        "third_party" => Ok(InferencePrivacyClass::ThirdParty),
        _ => Err("Inference authorization privacy class is unsupported".to_string()),
    }
}

fn active_state_filter(include_inactive: bool) -> Vec<i32> {
    if include_inactive {
        Vec::new()
    } else {
        vec![InferenceAuthorizationState::Active.into()]
    }
}

fn grant_info(value: InferenceCredentialGrant) -> ManagedInferenceCredentialGrantInfo {
    let scope = value.resource_scope.unwrap_or_default();
    ManagedInferenceCredentialGrantInfo {
        inference_credential_grant_id: value.inference_credential_grant_id,
        revision: value.revision.to_string(),
        space_id: scope.space_id,
        domain_id: scope.domain_id,
        inference_credential_id: value.inference_credential_id,
        workload_scope: workload_scope_info(value.workload_scope),
        operations: value.operations.into_iter().map(operation_name).collect(),
        usage_modes: value
            .usage_modes
            .into_iter()
            .map(workload_mode_name)
            .collect(),
        inference_profile_version_ids: value.inference_profile_version_ids,
        capability_version_ids: value.capability_version_ids,
        actor_principal_ids: value.actor_principal_ids,
        on_behalf_of_principal_ids: value.on_behalf_of_principal_ids,
        priority: value.priority.to_string(),
        state: authorization_state_name(value.state),
        create_time: timestamp_string(value.create_time),
        expire_time: timestamp_string(value.expire_time),
        revoke_time: timestamp_string(value.revoke_time),
        revoke_reason: value.revoke_reason,
    }
}

fn policy_info(value: InferenceAuthorizationPolicy) -> ManagedInferenceAuthorizationPolicyInfo {
    let scope = value.resource_scope.unwrap_or_default();
    let privacy = value.privacy_requirement.unwrap_or_default();
    ManagedInferenceAuthorizationPolicyInfo {
        inference_authorization_policy_id: value.inference_authorization_policy_id,
        revision: value.revision.to_string(),
        space_id: scope.space_id,
        domain_id: scope.domain_id,
        workload_scope: workload_scope_info(value.workload_scope),
        operations: value.operations.into_iter().map(operation_name).collect(),
        usage_modes: value
            .usage_modes
            .into_iter()
            .map(workload_mode_name)
            .collect(),
        inference_profile_version_ids: value.inference_profile_version_ids,
        endpoint_version_ids: value.endpoint_version_ids,
        model_version_ids: value.model_version_ids,
        capability_version_ids: value.capability_version_ids,
        action: policy_action_name(value.action),
        no_inference: value.no_inference,
        allowed_privacy_classes: privacy
            .allowed_privacy_classes
            .into_iter()
            .map(privacy_class_name)
            .collect(),
        require_local_endpoint: privacy.require_local_endpoint,
        disallow_third_party: privacy.disallow_third_party,
        maximum_input_tokens: value.maximum_input_tokens.to_string(),
        maximum_output_tokens: value.maximum_output_tokens.to_string(),
        maximum_requests_per_run: value.maximum_requests_per_run.to_string(),
        data_classes: value.data_classes,
        priority: value.priority.to_string(),
        state: authorization_state_name(value.state),
        create_time: timestamp_string(value.create_time),
        expire_time: timestamp_string(value.expire_time),
        expire_reason: value.expire_reason,
    }
}

fn workload_scope_info(value: Option<InferenceWorkloadScope>) -> InferenceWorkloadScopeInfo {
    let value = value.unwrap_or_default();
    let scope = value.resource_scope.unwrap_or_default();
    InferenceWorkloadScopeInfo {
        space_id: scope.space_id,
        domain_id: scope.domain_id,
        principal_id: value.principal_id,
        definition_version_id: value.definition_version_id,
        procedure_id: value.procedure_id,
        automation_id: value.automation_id,
        invocation_id: value.invocation_id,
        run_id: value.run_id,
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

fn authorization_state_name(value: i32) -> String {
    InferenceAuthorizationState::try_from(value)
        .map(|value| {
            value
                .as_str_name()
                .trim_start_matches("INFERENCE_AUTHORIZATION_STATE_")
                .to_ascii_lowercase()
        })
        .unwrap_or_default()
}

fn policy_action_name(value: i32) -> String {
    InferencePolicyAction::try_from(value)
        .map(|value| {
            value
                .as_str_name()
                .trim_start_matches("INFERENCE_POLICY_ACTION_")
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

fn timestamp_string(value: Option<Timestamp>) -> String {
    value
        .map(|value| {
            if value.nanos == 0 {
                value.seconds.to_string()
            } else {
                format!("{}.{:09}", value.seconds, value.nanos.unsigned_abs())
            }
        })
        .unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn authorization_mapping_keeps_revisions_decimal_and_opaque_evidence_private() {
        let mapped = grant_info(InferenceCredentialGrant {
            revision: 9_007_199_254_740_993,
            priority: -7,
            authorization_revision: vec![1, 2, 3],
            etag: vec![4, 5, 6],
            ..Default::default()
        });
        assert_eq!(mapped.revision, "9007199254740993");
        assert_eq!(mapped.priority, "-7");
    }

    #[test]
    fn authorization_parsers_are_typed_and_fail_closed() {
        assert_eq!(
            parse_policy_action("restrict").unwrap(),
            InferencePolicyAction::Restrict
        );
        assert_eq!(
            parse_operation("image-analysis").unwrap(),
            InferenceOperation::ImageAnalysis
        );
        assert!(parse_privacy_class("future").is_err());
        assert!(scope("", "domain-1").is_err());
        assert!(optional_timestamp("not-a-number").is_err());
    }
}
