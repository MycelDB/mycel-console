use mycel_sdk::proto::{
    admin::v1::{
        CreateInferenceCredentialRequest, ListAnalyzersRequest,
        ListEmbeddingTypeUsageClaimsRequest, ListInferenceAuthorizationPoliciesRequest,
        ListInferenceBudgetPoliciesRequest, ListInferenceCredentialGrantsRequest,
        ListInferenceCredentialsRequest, ListInferenceProfilesRequest,
        RotateInferenceCredentialRequest,
    },
    common::v1::{
        InferenceAuthorizationState, InferenceCredentialAuthType, InferenceCredentialStatus,
        ResourceScope,
    },
};
use tauri::State;

use crate::state::AppState;

#[derive(Clone, Default, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Phase3ControlPlaneInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    #[serde(default)]
    pub include_inactive: bool,
}

#[derive(Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Phase3ResourceSummary {
    pub resource_id: String,
    pub key: String,
    pub display_name: String,
    pub active_version_id: String,
    pub state: String,
    pub space_id: String,
    pub domain_id: String,
}

#[derive(Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Phase3CredentialSummary {
    pub inference_credential_id: String,
    pub key: String,
    pub display_name: String,
    pub endpoint_id: String,
    pub auth_type: String,
    pub status: String,
    pub current_secret_version: String,
    pub secret_suffix: String,
    pub space_id: String,
    pub domain_id: String,
    pub create_time: String,
    pub update_time: String,
    pub rotate_time: String,
    pub revoke_time: String,
}

#[derive(Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Phase3AuthorizationSummary {
    pub resource_id: String,
    pub credential_id: String,
    pub state: String,
    pub priority: i32,
}

#[derive(Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Phase3ControlPlaneResponse {
    pub profiles: Vec<Phase3ResourceSummary>,
    pub credentials: Vec<Phase3CredentialSummary>,
    pub budgets: Vec<Phase3ResourceSummary>,
    pub analyzers: Vec<Phase3ResourceSummary>,
    pub grants: Vec<Phase3AuthorizationSummary>,
    pub policies: Vec<Phase3AuthorizationSummary>,
    pub unresolved_embedding_claims: usize,
}

#[tauri::command]
pub async fn admin_get_phase3_control_plane(
    input: Phase3ControlPlaneInput,
    state: State<'_, AppState>,
) -> Result<Phase3ControlPlaneResponse, String> {
    let scope = resource_scope(&input.space_id, &input.domain_id)?;
    let mut guard = state.admin.write().await;
    let session = guard
        .as_mut()
        .ok_or_else(|| "Not authenticated".to_string())?;

    let profiles = session
        ._client
        .list_all_managed_inference_profiles(Some(ListInferenceProfilesRequest {
            scope: Some(scope.clone()),
            include_deleted: input.include_inactive,
            page_size: 200,
            page_token: String::new(),
        }))
        .await
        .map_err(|error| error.to_string())?;
    let credentials = session
        ._client
        .list_all_managed_inference_credentials(Some(ListInferenceCredentialsRequest {
            scope: Some(scope.clone()),
            page_size: 200,
            page_token: String::new(),
            status: if input.include_inactive {
                Vec::new()
            } else {
                vec![InferenceCredentialStatus::Active.into()]
            },
            endpoint_id: String::new(),
        }))
        .await
        .map_err(|error| error.to_string())?;
    let budgets = session
        ._client
        .list_all_inference_budget_policies(Some(ListInferenceBudgetPoliciesRequest {
            scope: Some(scope.clone()),
            page_size: 200,
            page_token: String::new(),
        }))
        .await
        .map_err(|error| error.to_string())?;
    let analyzers = session
        ._client
        .list_all_analyzers(Some(ListAnalyzersRequest {
            scope: Some(scope.clone()),
            page_size: 200,
            page_token: String::new(),
            include_deleted: input.include_inactive,
        }))
        .await
        .map_err(|error| error.to_string())?;
    let grants = session
        ._client
        .list_all_inference_credential_grants(Some(ListInferenceCredentialGrantsRequest {
            resource_scope: Some(scope.clone()),
            page_size: 200,
            page_token: String::new(),
            inference_credential_id: String::new(),
            state: if input.include_inactive {
                Vec::new()
            } else {
                vec![InferenceAuthorizationState::Active.into()]
            },
        }))
        .await
        .map_err(|error| error.to_string())?;
    let policies = session
        ._client
        .list_all_inference_authorization_policies(Some(
            ListInferenceAuthorizationPoliciesRequest {
                resource_scope: Some(scope.clone()),
                page_size: 200,
                page_token: String::new(),
                state: if input.include_inactive {
                    Vec::new()
                } else {
                    vec![InferenceAuthorizationState::Active.into()]
                },
            },
        ))
        .await
        .map_err(|error| error.to_string())?;
    let claims = session
        ._client
        .list_all_embedding_type_usage_claims(Some(ListEmbeddingTypeUsageClaimsRequest {
            embedding_type_id: String::new(),
            page_size: 500,
            page_token: String::new(),
            state: Vec::new(),
            owner_partition_id: String::new(),
        }))
        .await
        .map_err(|error| error.to_string())?;

    Ok(Phase3ControlPlaneResponse {
        profiles: profiles
            .into_iter()
            .map(|value| {
                let scope = value.scope.unwrap_or_default();
                Phase3ResourceSummary {
                    resource_id: value.inference_profile_id,
                    key: value.key,
                    display_name: value.display_name,
                    active_version_id: value.active_version_id,
                    state: if value.delete_time.is_some() {
                        "deleted".into()
                    } else {
                        "active".into()
                    },
                    space_id: scope.space_id,
                    domain_id: scope.domain_id,
                }
            })
            .collect(),
        credentials: credentials
            .into_iter()
            .map(credential_summary)
            .collect::<Result<Vec<_>, _>>()?,
        budgets: budgets
            .into_iter()
            .map(|value| {
                let scope = value.scope.unwrap_or_default();
                Phase3ResourceSummary {
                    resource_id: value.inference_budget_policy_id,
                    key: value.key,
                    display_name: value.display_name,
                    active_version_id: value.active_version_id,
                    state: "active".into(),
                    space_id: scope.space_id,
                    domain_id: scope.domain_id,
                }
            })
            .collect(),
        analyzers: analyzers
            .into_iter()
            .map(|value| {
                let scope = value.scope.unwrap_or_default();
                Phase3ResourceSummary {
                    resource_id: value.analyzer_id,
                    key: value.key,
                    display_name: value.display_name,
                    active_version_id: value.active_version_id,
                    state: if value.delete_time.is_some() {
                        "deleted".into()
                    } else {
                        "active".into()
                    },
                    space_id: scope.space_id,
                    domain_id: scope.domain_id,
                }
            })
            .collect(),
        grants: grants
            .into_iter()
            .map(|value| Phase3AuthorizationSummary {
                resource_id: value.inference_credential_grant_id,
                credential_id: value.inference_credential_id,
                state: enum_suffix::<InferenceAuthorizationState>(
                    value.state,
                    "INFERENCE_AUTHORIZATION_STATE_",
                ),
                priority: value.priority,
            })
            .collect(),
        policies: policies
            .into_iter()
            .map(|value| Phase3AuthorizationSummary {
                resource_id: value.inference_authorization_policy_id,
                credential_id: String::new(),
                state: enum_suffix::<InferenceAuthorizationState>(
                    value.state,
                    "INFERENCE_AUTHORIZATION_STATE_",
                ),
                priority: value.priority,
            })
            .collect(),
        unresolved_embedding_claims: claims
            .iter()
            .filter(|claim| {
                mycel_sdk::proto::admin::v1::EmbeddingTypeUsageClaimState::try_from(claim.state)
                    .is_ok_and(|state| {
                        state
                            == mycel_sdk::proto::admin::v1::EmbeddingTypeUsageClaimState::Unresolved
                    })
            })
            .count(),
    })
}

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreatePhase3CredentialInput {
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    pub inference_credential_id: String,
    pub key: String,
    #[serde(default)]
    pub display_name: String,
    pub endpoint_id: String,
    #[serde(default)]
    pub auth_type: String,
    pub secret_value: Vec<u8>,
    pub idempotency_key: String,
}

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RotatePhase3CredentialInput {
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    pub inference_credential_id: String,
    pub secret_value: Vec<u8>,
    pub idempotency_key: String,
}

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SetPhase3CredentialStatusInput {
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    pub inference_credential_id: String,
    pub status: String,
    #[serde(default)]
    pub reason: String,
    pub idempotency_key: String,
}

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DeletePhase3CredentialInput {
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    pub inference_credential_id: String,
    pub idempotency_key: String,
}

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DeletePhase3CredentialResponse {
    pub inference_credential_id: String,
    pub delete_time: String,
}

#[tauri::command]
pub async fn admin_create_phase3_credential(
    input: CreatePhase3CredentialInput,
    state: State<'_, AppState>,
) -> Result<Phase3CredentialSummary, String> {
    let mut secret = input.secret_value;
    let scope = match resource_scope(&input.space_id, &input.domain_id) {
        Ok(scope) => scope,
        Err(error) => {
            secret.fill(0);
            return Err(error);
        }
    };
    let auth_type = match parse_credential_auth_type(&input.auth_type) {
        Ok(auth_type) => auth_type,
        Err(error) => {
            secret.fill(0);
            return Err(error);
        }
    };
    let inference_credential_id =
        match required(&input.inference_credential_id, "Inference credential ID") {
            Ok(value) => value,
            Err(error) => {
                secret.fill(0);
                return Err(error);
            }
        };
    let key = match required(&input.key, "Credential key") {
        Ok(value) => value,
        Err(error) => {
            secret.fill(0);
            return Err(error);
        }
    };
    let endpoint_id = match required(&input.endpoint_id, "Endpoint ID") {
        Ok(value) => value,
        Err(error) => {
            secret.fill(0);
            return Err(error);
        }
    };
    let idempotency_key = match required(&input.idempotency_key, "Idempotency key") {
        Ok(value) => value,
        Err(error) => {
            secret.fill(0);
            return Err(error);
        }
    };
    if auth_type == InferenceCredentialAuthType::None && !secret.is_empty() {
        secret.fill(0);
        return Err("Credential-free authentication must not include a secret".to_string());
    }
    if auth_type != InferenceCredentialAuthType::None && secret.is_empty() {
        return Err("Inference credential secret is required".to_string());
    }
    let mut guard = state.admin.write().await;
    let session = match guard.as_mut() {
        Some(session) => session,
        None => {
            secret.fill(0);
            return Err("Not authenticated".to_string());
        }
    };
    let response = session
        ._client
        .create_managed_inference_credential(
            CreateInferenceCredentialRequest {
                scope: Some(scope),
                inference_credential_id,
                key,
                display_name: input.display_name,
                endpoint_id,
                auth_type: auth_type.into(),
                secret_value: Vec::new(),
                labels: Default::default(),
                idempotency_key,
            },
            &mut secret,
        )
        .await
        .map_err(|error| error.to_string())?;
    credential_summary(response.credential.ok_or_else(|| {
        "Inference credential create response did not include metadata".to_string()
    })?)
}

#[tauri::command]
pub async fn admin_rotate_phase3_credential(
    input: RotatePhase3CredentialInput,
    state: State<'_, AppState>,
) -> Result<Phase3CredentialSummary, String> {
    let mut secret = input.secret_value;
    let scope = match resource_scope(&input.space_id, &input.domain_id) {
        Ok(scope) => scope,
        Err(error) => {
            secret.fill(0);
            return Err(error);
        }
    };
    let credential_id = match required(&input.inference_credential_id, "Inference credential ID") {
        Ok(credential_id) => credential_id,
        Err(error) => {
            secret.fill(0);
            return Err(error);
        }
    };
    let idempotency_key = match required(&input.idempotency_key, "Idempotency key") {
        Ok(value) => value,
        Err(error) => {
            secret.fill(0);
            return Err(error);
        }
    };
    if secret.is_empty() {
        return Err("Inference credential secret is required".to_string());
    }
    let mut guard = state.admin.write().await;
    let session = match guard.as_mut() {
        Some(session) => session,
        None => {
            secret.fill(0);
            return Err("Not authenticated".to_string());
        }
    };
    let current = match session
        ._client
        .get_managed_inference_credential(scope, credential_id)
        .await
    {
        Ok(current) => current,
        Err(error) => {
            secret.fill(0);
            return Err(error.to_string());
        }
    };
    let response = session
        ._client
        .rotate_managed_inference_credential(
            &current,
            RotateInferenceCredentialRequest {
                secret_value: Vec::new(),
                idempotency_key,
                ..Default::default()
            },
            &mut secret,
        )
        .await
        .map_err(|error| error.to_string())?;
    credential_summary(response.credential.ok_or_else(|| {
        "Inference credential rotation response did not include metadata".to_string()
    })?)
}

#[tauri::command]
pub async fn admin_set_phase3_credential_status(
    input: SetPhase3CredentialStatusInput,
    state: State<'_, AppState>,
) -> Result<Phase3CredentialSummary, String> {
    let scope = resource_scope(&input.space_id, &input.domain_id)?;
    let credential_id = required(&input.inference_credential_id, "Inference credential ID")?;
    let status = parse_credential_status(&input.status)?;
    let reason = input.reason.trim().to_owned();
    if reason.chars().count() > 512 {
        return Err(
            "Inference credential status reason must not exceed 512 characters".to_string(),
        );
    }
    if status == InferenceCredentialStatus::Revoked && reason.is_empty() {
        return Err("Inference credential revocation reason is required".to_string());
    }
    let idempotency_key = required(&input.idempotency_key, "Idempotency key")?;
    let mut guard = state.admin.write().await;
    let session = guard
        .as_mut()
        .ok_or_else(|| "Not authenticated".to_string())?;
    let current = session
        ._client
        .get_managed_inference_credential(scope, credential_id)
        .await
        .map_err(|error| error.to_string())?;
    let response = session
        ._client
        .set_managed_inference_credential_status(&current, status, reason, idempotency_key)
        .await
        .map_err(|error| error.to_string())?;
    credential_summary(response.credential.ok_or_else(|| {
        "Inference credential status response did not include metadata".to_string()
    })?)
}

#[tauri::command]
pub async fn admin_delete_phase3_credential(
    input: DeletePhase3CredentialInput,
    state: State<'_, AppState>,
) -> Result<DeletePhase3CredentialResponse, String> {
    let scope = resource_scope(&input.space_id, &input.domain_id)?;
    let credential_id = required(&input.inference_credential_id, "Inference credential ID")?;
    let idempotency_key = required(&input.idempotency_key, "Idempotency key")?;
    let mut guard = state.admin.write().await;
    let session = guard
        .as_mut()
        .ok_or_else(|| "Not authenticated".to_string())?;
    let current = session
        ._client
        .get_managed_inference_credential(scope, credential_id)
        .await
        .map_err(|error| error.to_string())?;
    let expected_credential_id = current.inference_credential_id.clone();
    let response = session
        ._client
        .delete_managed_inference_credential(&current, idempotency_key)
        .await
        .map_err(|error| error.to_string())?;
    if response.inference_credential_id != expected_credential_id {
        return Err("Inference credential deletion response identity changed".to_string());
    }
    let delete_time = response
        .delete_time
        .ok_or_else(|| "Inference credential deletion response omitted delete time".to_string())?;
    Ok(DeletePhase3CredentialResponse {
        inference_credential_id: response.inference_credential_id,
        delete_time: timestamp_string(Some(delete_time)),
    })
}

fn resource_scope(space_id: &str, domain_id: &str) -> Result<ResourceScope, String> {
    let space_id = space_id.trim().to_owned();
    let domain_id = domain_id.trim().to_owned();
    if !domain_id.is_empty() && space_id.is_empty() {
        return Err("Domain-scoped inference credentials require a space ID".to_string());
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

fn credential_summary(
    value: mycel_sdk::proto::admin::v1::InferenceCredentialMetadata,
) -> Result<Phase3CredentialSummary, String> {
    let auth_type = InferenceCredentialAuthType::try_from(value.auth_type)
        .ok()
        .filter(|value| *value != InferenceCredentialAuthType::Unspecified)
        .ok_or_else(|| "Unsupported inference credential authentication type".to_string())?;
    let status = InferenceCredentialStatus::try_from(value.status)
        .ok()
        .filter(|value| *value != InferenceCredentialStatus::Unspecified)
        .ok_or_else(|| "Unsupported inference credential status".to_string())?;
    let scope = value.scope.unwrap_or_default();
    Ok(Phase3CredentialSummary {
        inference_credential_id: value.inference_credential_id,
        key: value.key,
        display_name: value.display_name,
        endpoint_id: value.endpoint_id,
        auth_type: enum_suffix::<InferenceCredentialAuthType>(
            auth_type.into(),
            "INFERENCE_CREDENTIAL_AUTH_TYPE_",
        ),
        status: enum_suffix::<InferenceCredentialStatus>(
            status.into(),
            "INFERENCE_CREDENTIAL_STATUS_",
        ),
        current_secret_version: value.current_secret_version.to_string(),
        secret_suffix: value.secret_suffix,
        space_id: scope.space_id,
        domain_id: scope.domain_id,
        create_time: timestamp_string(value.create_time),
        update_time: timestamp_string(value.update_time),
        rotate_time: timestamp_string(value.rotate_time),
        revoke_time: timestamp_string(value.revoke_time),
    })
}

fn parse_credential_status(value: &str) -> Result<InferenceCredentialStatus, String> {
    InferenceCredentialStatus::from_str_name(&format!(
        "INFERENCE_CREDENTIAL_STATUS_{}",
        value.trim().to_ascii_uppercase()
    ))
    .filter(|value| *value != InferenceCredentialStatus::Unspecified)
    .ok_or_else(|| "Unsupported inference credential status".to_string())
}

fn parse_credential_auth_type(value: &str) -> Result<InferenceCredentialAuthType, String> {
    let value = if value.trim().is_empty() {
        "bearer"
    } else {
        value.trim()
    };
    InferenceCredentialAuthType::from_str_name(&format!(
        "INFERENCE_CREDENTIAL_AUTH_TYPE_{}",
        value.to_ascii_uppercase()
    ))
    .filter(|value| *value != InferenceCredentialAuthType::Unspecified)
    .ok_or_else(|| "Unsupported inference credential authentication type".to_string())
}

trait NamedEnum: Sized {
    fn from_i32(value: i32) -> Option<Self>;
    fn name(&self) -> &'static str;
}

impl NamedEnum for InferenceCredentialAuthType {
    fn from_i32(value: i32) -> Option<Self> {
        Self::try_from(value).ok()
    }
    fn name(&self) -> &'static str {
        self.as_str_name()
    }
}

impl NamedEnum for InferenceCredentialStatus {
    fn from_i32(value: i32) -> Option<Self> {
        Self::try_from(value).ok()
    }
    fn name(&self) -> &'static str {
        self.as_str_name()
    }
}

impl NamedEnum for InferenceAuthorizationState {
    fn from_i32(value: i32) -> Option<Self> {
        Self::try_from(value).ok()
    }
    fn name(&self) -> &'static str {
        self.as_str_name()
    }
}

fn enum_suffix<T: NamedEnum>(value: i32, prefix: &str) -> String {
    T::from_i32(value)
        .map(|value| value.name().trim_start_matches(prefix).to_ascii_lowercase())
        .unwrap_or_default()
}

fn timestamp_string(value: Option<prost_types::Timestamp>) -> String {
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
    fn phase3_inputs_do_not_derive_debug_and_auth_type_is_typed() {
        assert_eq!(
            parse_credential_auth_type("bearer").unwrap(),
            InferenceCredentialAuthType::Bearer
        );
        assert!(parse_credential_auth_type("future-auth").is_err());
        assert_eq!(
            parse_credential_status("disabled").unwrap(),
            InferenceCredentialStatus::Disabled
        );
        assert!(parse_credential_status("future-status").is_err());
        assert!(resource_scope("", "domain-1").is_err());
        assert_eq!(
            enum_suffix::<InferenceCredentialStatus>(
                InferenceCredentialStatus::Revoked.into(),
                "INFERENCE_CREDENTIAL_STATUS_"
            ),
            "revoked"
        );
    }

    #[test]
    fn control_plane_overview_does_not_expose_optimistic_or_authorization_evidence() {
        let value = serde_json::to_value(Phase3AuthorizationSummary {
            resource_id: "grant-1".into(),
            credential_id: "credential-1".into(),
            state: "active".into(),
            priority: 1,
        })
        .unwrap();
        assert!(value.get("etag").is_none());
        assert!(value.get("authorizationRevision").is_none());

        let credential =
            credential_summary(mycel_sdk::proto::admin::v1::InferenceCredentialMetadata {
                auth_type: InferenceCredentialAuthType::Bearer.into(),
                status: InferenceCredentialStatus::Active.into(),
                current_secret_version: 9_007_199_254_740_993,
                etag: vec![1, 2, 3],
                authorization_revision: vec![4, 5, 6],
                ..Default::default()
            })
            .unwrap();
        let value = serde_json::to_value(credential).unwrap();
        assert_eq!(value["currentSecretVersion"], "9007199254740993");
        assert!(value.get("etag").is_none());
        assert!(value.get("authorizationRevision").is_none());
        assert!(credential_summary(Default::default()).is_err());
        assert!(
            credential_summary(mycel_sdk::proto::admin::v1::InferenceCredentialMetadata {
                auth_type: InferenceCredentialAuthType::Bearer.into(),
                status: 999,
                ..Default::default()
            })
            .is_err()
        );
    }
}
