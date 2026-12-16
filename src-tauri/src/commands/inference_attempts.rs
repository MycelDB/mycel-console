use std::collections::HashMap;

use mycel_sdk::proto::{
    admin::v1::{ListInferenceAttemptsRequest, ListInferenceAttemptsResponse},
    common::v1::{InferenceAttemptState, InferenceOperation, ResourceScope},
};
use prost_types::Timestamp;
use tauri::State;

use crate::{commands::command_error::authenticated_rpc, state::AppState};

#[derive(Debug, Clone, Default, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ListManagedInferenceAttemptsInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    #[serde(default)]
    pub states: Vec<String>,
    #[serde(default)]
    pub inference_profile_version_id: String,
    #[serde(default)]
    pub page_size: Option<i32>,
    #[serde(default)]
    pub page_token: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedInferenceAttemptInfo {
    pub inference_attempt_id: String,
    pub request_id: String,
    pub duplicate_of_attempt_id: String,
    pub space_id: String,
    pub domain_id: String,
    pub workload_principal_id: String,
    pub operation: String,
    pub usage_mode: String,
    pub state: String,
    pub inference_profile_version_id: String,
    pub endpoint_version_id: String,
    pub model_version_id: String,
    pub capability_version_id: String,
    pub inference_credential_id: String,
    pub credential_grant_id: String,
    pub authorization_policy_id: String,
    pub budget_policy_version_id: String,
    pub budget_reservation_id: String,
    pub price_definition_version_id: String,
    pub reserved_cost_micros: i64,
    pub sequence: u64,
    pub provider_start_fenced: bool,
    pub usage_known: bool,
    pub outcome_known: bool,
    pub provider_duration_known: bool,
    pub input_tokens: i64,
    pub output_tokens: i64,
    pub provider_millis: i64,
    pub charged_cost_micros: i64,
    pub provider_request_id: String,
    pub error_reason: String,
    pub sanitized_evidence: HashMap<String, String>,
    pub admitted_time: String,
    pub provider_start_time: String,
    pub completed_time: String,
    pub update_time: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ListManagedInferenceAttemptsResponse {
    pub attempts: Vec<ManagedInferenceAttemptInfo>,
    pub next_page_token: String,
}

#[tauri::command]
pub async fn admin_list_managed_inference_attempts(
    input: ListManagedInferenceAttemptsInput,
    state: State<'_, AppState>,
) -> Result<ListManagedInferenceAttemptsResponse, String> {
    let states = input
        .states
        .iter()
        .filter_map(|value| parse_attempt_state(value))
        .map(i32::from)
        .collect();
    let mut guard = state.admin.write().await;
    let session = guard
        .as_mut()
        .ok_or_else(|| "Not authenticated".to_string())?;
    let response = authenticated_rpc!(
        session._client,
        inference_attempts.list_inference_attempts(ListInferenceAttemptsRequest {
            scope: Some(ResourceScope {
                space_id: input.space_id,
                domain_id: input.domain_id,
            }),
            state: states,
            inference_profile_version_id: input.inference_profile_version_id,
            request_id: String::new(),
            create_time_at_or_after: None,
            create_time_before: None,
            page_size: input.page_size.unwrap_or(100),
            page_token: input.page_token,
        })
    )
    .map_err(|error| error.to_string())?
    .into_inner();
    Ok(list_attempts_response(response))
}

fn list_attempts_response(
    value: ListInferenceAttemptsResponse,
) -> ListManagedInferenceAttemptsResponse {
    ListManagedInferenceAttemptsResponse {
        attempts: value
            .attempts
            .into_iter()
            .map(|attempt| {
                let scope = attempt.resource_scope.unwrap_or_default();
                let workload = attempt.workload_scope.unwrap_or_default();
                ManagedInferenceAttemptInfo {
                    inference_attempt_id: attempt.inference_attempt_id,
                    request_id: attempt.request_id,
                    duplicate_of_attempt_id: attempt.duplicate_of_attempt_id,
                    space_id: scope.space_id,
                    domain_id: scope.domain_id,
                    workload_principal_id: workload.principal_id,
                    operation: enum_name::<InferenceOperation>(
                        attempt.operation,
                        "INFERENCE_OPERATION_",
                    ),
                    usage_mode: mycel_sdk::proto::common::v1::InferenceWorkloadMode::try_from(
                        attempt.usage_mode,
                    )
                    .map(|value| {
                        value
                            .as_str_name()
                            .trim_start_matches("INFERENCE_WORKLOAD_MODE_")
                            .to_ascii_lowercase()
                    })
                    .unwrap_or_default(),
                    state: enum_name::<InferenceAttemptState>(
                        attempt.state,
                        "INFERENCE_ATTEMPT_STATE_",
                    ),
                    inference_profile_version_id: attempt.inference_profile_version_id,
                    endpoint_version_id: attempt.endpoint_version_id,
                    model_version_id: attempt.model_version_id,
                    capability_version_id: attempt.capability_version_id,
                    inference_credential_id: attempt.inference_credential_id,
                    credential_grant_id: attempt.credential_grant_id,
                    authorization_policy_id: attempt.authorization_policy_id,
                    budget_policy_version_id: attempt.budget_policy_version_id,
                    budget_reservation_id: attempt.budget_reservation_id,
                    price_definition_version_id: attempt.price_definition_version_id,
                    reserved_cost_micros: attempt.reserved_cost_micros,
                    sequence: attempt.sequence,
                    provider_start_fenced: attempt.provider_start_fenced,
                    usage_known: attempt.usage_known,
                    outcome_known: attempt.outcome_known,
                    provider_duration_known: attempt.provider_duration_known,
                    input_tokens: attempt.input_tokens,
                    output_tokens: attempt.output_tokens,
                    provider_millis: attempt.provider_millis,
                    charged_cost_micros: attempt.charged_cost_micros,
                    provider_request_id: attempt.provider_request_id,
                    error_reason: attempt.error_reason,
                    sanitized_evidence: attempt.sanitized_evidence,
                    admitted_time: timestamp_string(attempt.admitted_time),
                    provider_start_time: timestamp_string(attempt.provider_start_time),
                    completed_time: timestamp_string(attempt.completed_time),
                    update_time: timestamp_string(attempt.update_time),
                }
            })
            .collect(),
        next_page_token: value.next_page_token,
    }
}

fn parse_attempt_state(value: &str) -> Option<InferenceAttemptState> {
    InferenceAttemptState::from_str_name(&format!(
        "INFERENCE_ATTEMPT_STATE_{}",
        value.trim().to_ascii_uppercase()
    ))
}

trait ProtoEnumName: Sized {
    fn try_from_i32(value: i32) -> Option<Self>;
    fn name(&self) -> &'static str;
}

impl ProtoEnumName for InferenceOperation {
    fn try_from_i32(value: i32) -> Option<Self> {
        Self::try_from(value).ok()
    }
    fn name(&self) -> &'static str {
        self.as_str_name()
    }
}

impl ProtoEnumName for InferenceAttemptState {
    fn try_from_i32(value: i32) -> Option<Self> {
        Self::try_from(value).ok()
    }
    fn name(&self) -> &'static str {
        self.as_str_name()
    }
}

fn enum_name<T: ProtoEnumName>(value: i32, prefix: &str) -> String {
    T::try_from_i32(value)
        .map(|value| value.name().trim_start_matches(prefix).to_ascii_lowercase())
        .unwrap_or_default()
}

fn timestamp_string(value: Option<Timestamp>) -> String {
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

#[cfg(test)]
mod tests {
    use super::*;
    use mycel_sdk::proto::admin::v1::InferenceAttempt;

    #[test]
    fn attempt_mapping_exposes_only_sanitized_control_plane_evidence() {
        let response = list_attempts_response(ListInferenceAttemptsResponse {
            attempts: vec![InferenceAttempt {
                inference_attempt_id: "attempt-1".into(),
                state: InferenceAttemptState::Ambiguous.into(),
                operation: InferenceOperation::Chat.into(),
                error_reason: "provider_outcome_ambiguous".into(),
                price_definition_version_id: "price-version-1".into(),
                reserved_cost_micros: 45,
                sanitized_evidence: HashMap::from([("route_priority".into(), "0".into())]),
                authorization_revision: vec![1, 2, 3],
                ..Default::default()
            }],
            ..Default::default()
        });
        assert_eq!(response.attempts[0].state, "ambiguous");
        assert_eq!(response.attempts[0].operation, "chat");
        assert_eq!(
            response.attempts[0].price_definition_version_id,
            "price-version-1"
        );
        assert_eq!(response.attempts[0].reserved_cost_micros, 45);
        assert_eq!(
            response.attempts[0].sanitized_evidence["route_priority"],
            "0"
        );
    }
}
