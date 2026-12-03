use std::collections::HashMap;

use mycel_sdk::proto::{
    admin::v1::{
        CreateInferenceBudgetPolicyRequest, CreateInferenceBudgetPolicyVersionRequest,
        GetInferenceBudgetUsageRequest, InferenceBudgetPolicy, InferenceBudgetPolicyVersion,
        InferenceBudgetUsageStatus, ListInferenceBudgetPoliciesRequest,
        ListInferenceBudgetPolicyVersionsRequest,
    },
    common::v1::{
        InferenceBatchingMode, InferenceBudgetLimits, InferenceBudgetUsage, InferenceOperation,
        InferenceWorkloadMode, InferenceWorkloadScope, ResourceScope, ValidationDiagnostic,
    },
};
use tauri::State;

use crate::state::{AdminSession, AppState};

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ListManagedInferenceBudgetsInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateManagedInferenceBudgetInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    pub inference_budget_policy_id: String,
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
pub struct ManagedInferenceBudgetVersionsInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    pub inference_budget_policy_id: String,
}

#[derive(Debug, Clone, Default, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceBudgetLimitsInput {
    #[serde(default)]
    pub maximum_requests: String,
    #[serde(default)]
    pub maximum_attempts: String,
    #[serde(default)]
    pub maximum_retry_attempts: String,
    #[serde(default)]
    pub maximum_concurrent_provider_calls: String,
    pub batching_mode: String,
    #[serde(default)]
    pub maximum_batch_items: String,
    #[serde(default)]
    pub maximum_input_tokens_per_request: String,
    #[serde(default)]
    pub maximum_output_tokens_per_request: String,
    #[serde(default)]
    pub maximum_input_tokens: String,
    #[serde(default)]
    pub maximum_output_tokens: String,
    #[serde(default)]
    pub maximum_provider_millis_per_request: String,
    #[serde(default)]
    pub maximum_provider_millis: String,
    #[serde(default)]
    pub currency: String,
    #[serde(default)]
    pub price_definition_version_id: String,
    #[serde(default)]
    pub maximum_estimated_cost_micros: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateManagedInferenceBudgetVersionInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    pub inference_budget_policy_id: String,
    pub inference_budget_policy_version_id: String,
    pub operations: Vec<String>,
    pub usage_modes: Vec<String>,
    pub limits: InferenceBudgetLimitsInput,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ActivateManagedInferenceBudgetVersionInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    pub inference_budget_policy_version_id: String,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GetManagedInferenceBudgetUsageInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    pub inference_budget_policy_version_id: String,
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

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedInferenceBudgetInfo {
    pub inference_budget_policy_id: String,
    pub space_id: String,
    pub domain_id: String,
    pub key: String,
    pub display_name: String,
    pub description: String,
    pub active_version_id: String,
    pub labels: HashMap<String, String>,
    pub create_time: String,
    pub update_time: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedInferenceBudgetVersionInfo {
    pub inference_budget_policy_version_id: String,
    pub inference_budget_policy_id: String,
    pub version: String,
    pub space_id: String,
    pub domain_id: String,
    pub operations: Vec<String>,
    pub usage_modes: Vec<String>,
    pub limits: InferenceBudgetLimitsInfo,
    pub resolved_dependencies: Vec<InferenceBudgetDependencyInfo>,
    pub lifecycle: String,
    pub readiness: String,
    pub diagnostics: Vec<InferenceBudgetDiagnosticInfo>,
    pub create_revision: String,
    pub create_time: String,
    pub update_time: String,
}

#[derive(Debug, Clone, Default, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceBudgetLimitsInfo {
    pub maximum_requests: String,
    pub maximum_attempts: String,
    pub maximum_retry_attempts: String,
    pub maximum_concurrent_provider_calls: String,
    pub batching_mode: String,
    pub maximum_batch_items: String,
    pub maximum_input_tokens_per_request: String,
    pub maximum_output_tokens_per_request: String,
    pub maximum_input_tokens: String,
    pub maximum_output_tokens: String,
    pub maximum_provider_millis_per_request: String,
    pub maximum_provider_millis: String,
    pub currency: String,
    pub price_definition_version_id: String,
    pub maximum_estimated_cost_micros: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceBudgetDependencyInfo {
    pub resource_type: String,
    pub resource_id: String,
    pub version_id: String,
    pub space_id: String,
    pub domain_id: String,
    pub dependency_kind: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceBudgetDiagnosticInfo {
    pub code: String,
    pub severity: String,
    pub path: String,
    pub message: String,
    pub metadata: HashMap<String, String>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ActivateManagedInferenceBudgetVersionResponse {
    pub budget: ManagedInferenceBudgetInfo,
    pub budget_version: ManagedInferenceBudgetVersionInfo,
}

#[derive(Debug, Clone, Default, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceBudgetWorkloadScopeInfo {
    pub space_id: String,
    pub domain_id: String,
    pub principal_id: String,
    pub definition_version_id: String,
    pub procedure_id: String,
    pub automation_id: String,
    pub invocation_id: String,
    pub run_id: String,
}

#[derive(Debug, Clone, Default, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceBudgetUsageInfo {
    pub requests: String,
    pub attempts: String,
    pub retry_attempts: String,
    pub batch_items: String,
    pub active_provider_calls: String,
    pub input_tokens: String,
    pub output_tokens: String,
    pub provider_millis: String,
    pub estimated_cost_micros: String,
    pub ambiguous_attempts: String,
    pub accounting_overflow: bool,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedInferenceBudgetUsageInfo {
    pub inference_budget_policy_version_id: String,
    pub workload_scope: InferenceBudgetWorkloadScopeInfo,
    pub effective_limits: InferenceBudgetLimitsInfo,
    pub usage: InferenceBudgetUsageInfo,
    pub window_start_time: String,
    pub window_end_time: String,
    pub observed_revision: String,
}

#[tauri::command]
pub async fn admin_list_managed_inference_budgets(
    input: ListManagedInferenceBudgetsInput,
    state: State<'_, AppState>,
) -> Result<Vec<ManagedInferenceBudgetInfo>, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let resources = session
        ._client
        .list_all_inference_budget_policies(Some(ListInferenceBudgetPoliciesRequest {
            scope: Some(scope),
            page_size: 100,
            ..Default::default()
        }))
        .await
        .map_err(|error| error.to_string())?;
    Ok(resources.into_iter().map(budget_info).collect())
}

#[tauri::command]
pub async fn admin_create_managed_inference_budget(
    input: CreateManagedInferenceBudgetInput,
    state: State<'_, AppState>,
) -> Result<ManagedInferenceBudgetInfo, String> {
    let request = CreateInferenceBudgetPolicyRequest {
        scope: Some(scope(&input.space_id, &input.domain_id)?),
        inference_budget_policy_id: required(
            &input.inference_budget_policy_id,
            "Inference budget policy ID",
        )?,
        key: required(&input.key, "Inference budget key")?,
        display_name: required(&input.display_name, "Display name")?,
        description: input.description.trim().to_owned(),
        labels: input.labels,
        idempotency_key: required(&input.idempotency_key, "Idempotency key")?,
    };
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let response = session
        ._client
        .create_managed_inference_budget_policy(request)
        .await
        .map_err(|error| error.to_string())?;
    response
        .inference_budget_policy
        .map(budget_info)
        .ok_or_else(|| "Create inference budget response did not include a resource".to_string())
}

#[tauri::command]
pub async fn admin_list_managed_inference_budget_versions(
    input: ManagedInferenceBudgetVersionsInput,
    state: State<'_, AppState>,
) -> Result<Vec<ManagedInferenceBudgetVersionInfo>, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let versions = session
        ._client
        .list_all_inference_budget_policy_versions(Some(ListInferenceBudgetPolicyVersionsRequest {
            scope: Some(scope),
            inference_budget_policy_id: required(
                &input.inference_budget_policy_id,
                "Inference budget policy ID",
            )?,
            page_size: 100,
            ..Default::default()
        }))
        .await
        .map_err(|error| error.to_string())?;
    Ok(versions.into_iter().map(budget_version_info).collect())
}

#[tauri::command]
pub async fn admin_create_managed_inference_budget_version(
    input: CreateManagedInferenceBudgetVersionInput,
    state: State<'_, AppState>,
) -> Result<ManagedInferenceBudgetVersionInfo, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let policy_id = required(
        &input.inference_budget_policy_id,
        "Inference budget policy ID",
    )?;
    let operations = input
        .operations
        .iter()
        .map(|value| parse_operation(value).map(Into::into))
        .collect::<Result<Vec<_>, _>>()?;
    if operations.is_empty() {
        return Err("At least one inference budget operation is required".to_string());
    }
    let usage_modes = input
        .usage_modes
        .iter()
        .map(|value| parse_workload_mode(value).map(Into::into))
        .collect::<Result<Vec<_>, _>>()?;
    if usage_modes.is_empty() {
        return Err("At least one inference budget usage mode is required".to_string());
    }
    let limits = budget_limits(input.limits)?;
    let request = CreateInferenceBudgetPolicyVersionRequest {
        scope: Some(scope.clone()),
        inference_budget_policy_id: policy_id.clone(),
        inference_budget_policy_version_id: required(
            &input.inference_budget_policy_version_id,
            "Inference budget policy version ID",
        )?,
        operations,
        usage_modes,
        limits: Some(limits),
        policy_precondition: None,
        idempotency_key: required(&input.idempotency_key, "Idempotency key")?,
    };
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let current = session
        ._client
        .get_managed_inference_budget_policy(scope, policy_id)
        .await
        .map_err(|error| error.to_string())?;
    let response = session
        ._client
        .create_managed_inference_budget_policy_version(&current, request)
        .await
        .map_err(|error| error.to_string())?;
    response
        .inference_budget_policy_version
        .map(budget_version_info)
        .ok_or_else(|| {
            "Create inference budget version response did not include a resource".to_string()
        })
}

#[tauri::command]
pub async fn admin_activate_managed_inference_budget_version(
    input: ActivateManagedInferenceBudgetVersionInput,
    state: State<'_, AppState>,
) -> Result<ActivateManagedInferenceBudgetVersionResponse, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let version_id = required(
        &input.inference_budget_policy_version_id,
        "Inference budget policy version ID",
    )?;
    let idempotency_key = required(&input.idempotency_key, "Idempotency key")?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let current = session
        ._client
        .get_managed_inference_budget_policy_version(scope, version_id)
        .await
        .map_err(|error| error.to_string())?;
    let response = session
        ._client
        .activate_managed_inference_budget_policy_version(&current, idempotency_key)
        .await
        .map_err(|error| error.to_string())?;
    Ok(ActivateManagedInferenceBudgetVersionResponse {
        budget: budget_info(response.inference_budget_policy.ok_or_else(|| {
            "Activate inference budget response did not include the parent policy".to_string()
        })?),
        budget_version: budget_version_info(response.inference_budget_policy_version.ok_or_else(
            || "Activate inference budget response did not include the policy version".to_string(),
        )?),
    })
}

#[tauri::command]
pub async fn admin_get_managed_inference_budget_usage(
    input: GetManagedInferenceBudgetUsageInput,
    state: State<'_, AppState>,
) -> Result<ManagedInferenceBudgetUsageInfo, String> {
    let owner_scope = scope(&input.space_id, &input.domain_id)?;
    let workload_scope = scope(&input.workload_space_id, &input.workload_domain_id)?;
    let request = GetInferenceBudgetUsageRequest {
        scope: Some(owner_scope),
        inference_budget_policy_version_id: required(
            &input.inference_budget_policy_version_id,
            "Inference budget policy version ID",
        )?,
        workload_scope: Some(InferenceWorkloadScope {
            resource_scope: Some(workload_scope),
            principal_id: input.principal_id.trim().to_owned(),
            definition_version_id: input.definition_version_id.trim().to_owned(),
            procedure_id: input.procedure_id.trim().to_owned(),
            automation_id: input.automation_id.trim().to_owned(),
            invocation_id: input.invocation_id.trim().to_owned(),
            run_id: input.run_id.trim().to_owned(),
        }),
    };
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let response = session
        ._client
        .get_managed_inference_budget_usage(request)
        .await
        .map_err(|error| error.to_string())?;
    response
        .usage
        .map(budget_usage_info)
        .ok_or_else(|| "Inference budget usage response did not include usage".to_string())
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
        return Err("Domain-scoped inference budgets require a space ID".to_string());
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
        _ => Err("Inference budget operation is unsupported".to_string()),
    }
}

fn parse_workload_mode(value: &str) -> Result<InferenceWorkloadMode, String> {
    match normalize_enum(value).as_str() {
        "interactive" => Ok(InferenceWorkloadMode::Interactive),
        "automation" => Ok(InferenceWorkloadMode::Automation),
        "background" => Ok(InferenceWorkloadMode::Background),
        "retrieval" => Ok(InferenceWorkloadMode::Retrieval),
        "managed_generation" => Ok(InferenceWorkloadMode::ManagedGeneration),
        _ => Err("Inference budget workload mode is unsupported".to_string()),
    }
}

fn parse_batching_mode(value: &str) -> Result<InferenceBatchingMode, String> {
    match normalize_enum(value).as_str() {
        "single" => Ok(InferenceBatchingMode::Single),
        "batch" => Ok(InferenceBatchingMode::Batch),
        _ => Err("Inference budget batching mode must be single or batch".to_string()),
    }
}

fn parse_nonnegative_i64(value: &str, label: &str) -> Result<i64, String> {
    let value = value.trim();
    if value.is_empty() {
        return Ok(0);
    }
    if !value.bytes().all(|byte| byte.is_ascii_digit()) {
        return Err(format!("{label} must be a non-negative decimal integer"));
    }
    value
        .parse::<i64>()
        .map_err(|_| format!("{label} is outside the signed 64-bit range"))
}

fn budget_limits(input: InferenceBudgetLimitsInput) -> Result<InferenceBudgetLimits, String> {
    let limits = InferenceBudgetLimits {
        maximum_requests: parse_nonnegative_i64(&input.maximum_requests, "Maximum requests")?,
        maximum_attempts: parse_nonnegative_i64(&input.maximum_attempts, "Maximum attempts")?,
        maximum_retry_attempts: parse_nonnegative_i64(
            &input.maximum_retry_attempts,
            "Maximum retry attempts",
        )?,
        maximum_concurrent_provider_calls: parse_nonnegative_i64(
            &input.maximum_concurrent_provider_calls,
            "Maximum concurrent provider calls",
        )?,
        batching_mode: parse_batching_mode(&input.batching_mode)?.into(),
        maximum_batch_items: parse_nonnegative_i64(
            &input.maximum_batch_items,
            "Maximum batch items",
        )?,
        maximum_input_tokens_per_request: parse_nonnegative_i64(
            &input.maximum_input_tokens_per_request,
            "Maximum input tokens per request",
        )?,
        maximum_output_tokens_per_request: parse_nonnegative_i64(
            &input.maximum_output_tokens_per_request,
            "Maximum output tokens per request",
        )?,
        maximum_input_tokens: parse_nonnegative_i64(
            &input.maximum_input_tokens,
            "Maximum input tokens",
        )?,
        maximum_output_tokens: parse_nonnegative_i64(
            &input.maximum_output_tokens,
            "Maximum output tokens",
        )?,
        maximum_provider_millis_per_request: parse_nonnegative_i64(
            &input.maximum_provider_millis_per_request,
            "Maximum provider milliseconds per request",
        )?,
        maximum_provider_millis: parse_nonnegative_i64(
            &input.maximum_provider_millis,
            "Maximum provider milliseconds",
        )?,
        currency: input.currency.trim().to_ascii_uppercase(),
        price_definition_version_id: input.price_definition_version_id.trim().to_owned(),
        maximum_estimated_cost_micros: parse_nonnegative_i64(
            &input.maximum_estimated_cost_micros,
            "Maximum estimated cost micros",
        )?,
    };
    if limits.batching_mode == InferenceBatchingMode::Batch as i32
        && limits.maximum_batch_items == 0
    {
        return Err("Batch budgets require maximum batch items".to_string());
    }
    if limits.maximum_attempts > 0 && limits.maximum_retry_attempts > limits.maximum_attempts {
        return Err("Maximum retry attempts cannot exceed maximum attempts".to_string());
    }
    if limits.maximum_requests > 0
        && limits.maximum_attempts > 0
        && limits.maximum_attempts < limits.maximum_requests
    {
        return Err("Maximum attempts cannot be lower than maximum requests".to_string());
    }
    if limits.maximum_estimated_cost_micros > 0 && limits.price_definition_version_id.is_empty() {
        return Err("Cost budgets require an exact price definition version ID".to_string());
    }
    if limits.maximum_estimated_cost_micros > 0 && limits.currency.len() != 3 {
        return Err("Cost budgets require a three-letter currency".to_string());
    }
    if !limits.price_definition_version_id.is_empty() && limits.currency.len() != 3 {
        return Err("Price-bound budgets require a three-letter currency".to_string());
    }
    Ok(limits)
}

fn budget_info(value: InferenceBudgetPolicy) -> ManagedInferenceBudgetInfo {
    let scope = value.scope.unwrap_or_default();
    ManagedInferenceBudgetInfo {
        inference_budget_policy_id: value.inference_budget_policy_id,
        space_id: scope.space_id,
        domain_id: scope.domain_id,
        key: value.key,
        display_name: value.display_name,
        description: value.description,
        active_version_id: value.active_version_id,
        labels: value.labels,
        create_time: timestamp_string(value.create_time),
        update_time: timestamp_string(value.update_time),
    }
}

fn budget_version_info(value: InferenceBudgetPolicyVersion) -> ManagedInferenceBudgetVersionInfo {
    let scope = value.scope.unwrap_or_default();
    ManagedInferenceBudgetVersionInfo {
        inference_budget_policy_version_id: value.inference_budget_policy_version_id,
        inference_budget_policy_id: value.inference_budget_policy_id,
        version: value.version.to_string(),
        space_id: scope.space_id,
        domain_id: scope.domain_id,
        operations: value.operations.into_iter().map(operation_name).collect(),
        usage_modes: value
            .usage_modes
            .into_iter()
            .map(workload_mode_name)
            .collect(),
        limits: budget_limits_info(value.limits.unwrap_or_default()),
        resolved_dependencies: value
            .resolved_dependencies
            .into_iter()
            .map(|dependency| {
                let identity = dependency.identity.unwrap_or_default();
                let scope = identity.scope.unwrap_or_default();
                InferenceBudgetDependencyInfo {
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

fn budget_limits_info(value: InferenceBudgetLimits) -> InferenceBudgetLimitsInfo {
    InferenceBudgetLimitsInfo {
        maximum_requests: value.maximum_requests.to_string(),
        maximum_attempts: value.maximum_attempts.to_string(),
        maximum_retry_attempts: value.maximum_retry_attempts.to_string(),
        maximum_concurrent_provider_calls: value.maximum_concurrent_provider_calls.to_string(),
        batching_mode: batching_mode_name(value.batching_mode),
        maximum_batch_items: value.maximum_batch_items.to_string(),
        maximum_input_tokens_per_request: value.maximum_input_tokens_per_request.to_string(),
        maximum_output_tokens_per_request: value.maximum_output_tokens_per_request.to_string(),
        maximum_input_tokens: value.maximum_input_tokens.to_string(),
        maximum_output_tokens: value.maximum_output_tokens.to_string(),
        maximum_provider_millis_per_request: value.maximum_provider_millis_per_request.to_string(),
        maximum_provider_millis: value.maximum_provider_millis.to_string(),
        currency: value.currency,
        price_definition_version_id: value.price_definition_version_id,
        maximum_estimated_cost_micros: value.maximum_estimated_cost_micros.to_string(),
    }
}

fn budget_usage_info(value: InferenceBudgetUsageStatus) -> ManagedInferenceBudgetUsageInfo {
    let workload = value.scope.unwrap_or_default();
    let resource_scope = workload.resource_scope.unwrap_or_default();
    ManagedInferenceBudgetUsageInfo {
        inference_budget_policy_version_id: value.inference_budget_policy_version_id,
        workload_scope: InferenceBudgetWorkloadScopeInfo {
            space_id: resource_scope.space_id,
            domain_id: resource_scope.domain_id,
            principal_id: workload.principal_id,
            definition_version_id: workload.definition_version_id,
            procedure_id: workload.procedure_id,
            automation_id: workload.automation_id,
            invocation_id: workload.invocation_id,
            run_id: workload.run_id,
        },
        effective_limits: budget_limits_info(value.effective_limits.unwrap_or_default()),
        usage: inference_budget_usage_info(value.usage.unwrap_or_default()),
        window_start_time: timestamp_string(value.window_start_time),
        window_end_time: timestamp_string(value.window_end_time),
        observed_revision: revision_string(value.observed_revision),
    }
}

fn inference_budget_usage_info(value: InferenceBudgetUsage) -> InferenceBudgetUsageInfo {
    InferenceBudgetUsageInfo {
        requests: value.requests.to_string(),
        attempts: value.attempts.to_string(),
        retry_attempts: value.retry_attempts.to_string(),
        batch_items: value.batch_items.to_string(),
        active_provider_calls: value.active_provider_calls.to_string(),
        input_tokens: value.input_tokens.to_string(),
        output_tokens: value.output_tokens.to_string(),
        provider_millis: value.provider_millis.to_string(),
        estimated_cost_micros: value.estimated_cost_micros.to_string(),
        ambiguous_attempts: value.ambiguous_attempts.to_string(),
        accounting_overflow: value.accounting_overflow,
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

fn batching_mode_name(value: i32) -> String {
    InferenceBatchingMode::try_from(value)
        .map(|value| {
            value
                .as_str_name()
                .trim_start_matches("INFERENCE_BATCHING_MODE_")
                .to_ascii_lowercase()
        })
        .unwrap_or_default()
}

fn diagnostic_info(value: ValidationDiagnostic) -> InferenceBudgetDiagnosticInfo {
    InferenceBudgetDiagnosticInfo {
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
    fn budget_limits_use_exact_decimal_strings_and_fail_closed() {
        let limits = budget_limits(InferenceBudgetLimitsInput {
            maximum_requests: i64::MAX.to_string(),
            maximum_attempts: i64::MAX.to_string(),
            batching_mode: "single".into(),
            maximum_estimated_cost_micros: "9007199254740993".into(),
            currency: "usd".into(),
            price_definition_version_id: "price-version-1".into(),
            ..Default::default()
        })
        .unwrap();
        assert_eq!(limits.maximum_requests, i64::MAX);
        assert_eq!(limits.currency, "USD");
        assert!(parse_nonnegative_i64("-1", "value").is_err());
        assert!(parse_nonnegative_i64("90000000000000000000", "value").is_err());
        assert!(budget_limits(InferenceBudgetLimitsInput {
            batching_mode: "single".into(),
            maximum_estimated_cost_micros: "1".into(),
            currency: "USD".into(),
            ..Default::default()
        })
        .is_err());
    }

    #[test]
    fn budget_mapping_keeps_javascript_visible_counters_string_safe() {
        let mapped = budget_limits_info(InferenceBudgetLimits {
            maximum_requests: i64::MAX,
            maximum_estimated_cost_micros: 9_007_199_254_740_993,
            ..Default::default()
        });
        assert_eq!(mapped.maximum_requests, i64::MAX.to_string());
        assert_eq!(mapped.maximum_estimated_cost_micros, "9007199254740993");
    }

    #[test]
    fn budget_inputs_are_typed_and_scoped() {
        assert_eq!(
            parse_batching_mode("BATCH").unwrap(),
            InferenceBatchingMode::Batch
        );
        assert!(parse_operation("completion").is_err());
        assert!(scope("", "domain-1").is_err());
    }
}
