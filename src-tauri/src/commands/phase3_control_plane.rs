use mycel_sdk::proto::{
    admin::v1::{
        CreateInferenceCredentialRequest, ListAnalyzersRequest,
        ListEmbeddingTypeUsageClaimsRequest, ListInferenceAuthorizationPoliciesRequest,
        ListInferenceBudgetPoliciesRequest, ListInferenceCredentialGrantsRequest,
        ListInferenceCredentialsRequest, ListInferenceProfilesRequest,
        RotateInferenceCredentialRequest,
    },
    common::v1::{
        EtagPrecondition, InferenceAuthorizationState, InferenceCredentialAuthType,
        InferenceCredentialStatus, ResourceScope,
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
    pub etag: Vec<u8>,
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
    pub credentials: Vec<Phase3ResourceSummary>,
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
    let scope = resource_scope(&input.space_id, &input.domain_id);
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
                    etag: value.etag,
                }
            })
            .collect(),
        credentials: credentials
            .into_iter()
            .map(|value| {
                let scope = value.scope.unwrap_or_default();
                Phase3ResourceSummary {
                    resource_id: value.inference_credential_id,
                    key: value.key,
                    display_name: value.display_name,
                    active_version_id: value.current_secret_version.to_string(),
                    state: enum_suffix::<InferenceCredentialStatus>(
                        value.status,
                        "INFERENCE_CREDENTIAL_STATUS_",
                    ),
                    space_id: scope.space_id,
                    domain_id: scope.domain_id,
                    etag: value.etag,
                }
            })
            .collect(),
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
                    etag: value.etag,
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
                    etag: value.etag,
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
    pub etag: Vec<u8>,
    pub secret_value: Vec<u8>,
    pub idempotency_key: String,
}

#[tauri::command]
pub async fn admin_create_phase3_credential(
    input: CreatePhase3CredentialInput,
    state: State<'_, AppState>,
) -> Result<Phase3ResourceSummary, String> {
    let mut secret = input.secret_value;
    let mut guard = state.admin.write().await;
    let session = guard
        .as_mut()
        .ok_or_else(|| "Not authenticated".to_string())?;
    let response = session
        ._client
        .create_managed_inference_credential(
            CreateInferenceCredentialRequest {
                scope: Some(resource_scope(&input.space_id, &input.domain_id)),
                inference_credential_id: input.inference_credential_id,
                key: input.key,
                display_name: input.display_name,
                endpoint_id: input.endpoint_id,
                auth_type: parse_credential_auth_type(&input.auth_type)?.into(),
                secret_value: Vec::new(),
                labels: Default::default(),
                idempotency_key: input.idempotency_key,
            },
            &mut secret,
        )
        .await
        .map_err(|error| error.to_string())?;
    Ok(credential_summary(response.credential.unwrap_or_default()))
}

#[tauri::command]
pub async fn admin_rotate_phase3_credential(
    input: RotatePhase3CredentialInput,
    state: State<'_, AppState>,
) -> Result<Phase3ResourceSummary, String> {
    let mut secret = input.secret_value;
    let mut guard = state.admin.write().await;
    let session = guard
        .as_mut()
        .ok_or_else(|| "Not authenticated".to_string())?;
    let response = session
        ._client
        .rotate_managed_inference_credential(
            RotateInferenceCredentialRequest {
                scope: Some(resource_scope(&input.space_id, &input.domain_id)),
                inference_credential_id: input.inference_credential_id,
                secret_value: Vec::new(),
                precondition: Some(EtagPrecondition { etag: input.etag }),
                idempotency_key: input.idempotency_key,
            },
            &mut secret,
        )
        .await
        .map_err(|error| error.to_string())?;
    Ok(credential_summary(response.credential.unwrap_or_default()))
}

fn resource_scope(space_id: &str, domain_id: &str) -> ResourceScope {
    ResourceScope {
        space_id: space_id.trim().to_owned(),
        domain_id: domain_id.trim().to_owned(),
    }
}

fn credential_summary(
    value: mycel_sdk::proto::admin::v1::InferenceCredentialMetadata,
) -> Phase3ResourceSummary {
    let scope = value.scope.unwrap_or_default();
    Phase3ResourceSummary {
        resource_id: value.inference_credential_id,
        key: value.key,
        display_name: value.display_name,
        active_version_id: value.current_secret_version.to_string(),
        state: enum_suffix::<InferenceCredentialStatus>(
            value.status,
            "INFERENCE_CREDENTIAL_STATUS_",
        ),
        space_id: scope.space_id,
        domain_id: scope.domain_id,
        etag: value.etag,
    }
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
            enum_suffix::<InferenceCredentialStatus>(
                InferenceCredentialStatus::Revoked.into(),
                "INFERENCE_CREDENTIAL_STATUS_"
            ),
            "revoked"
        );
    }

    #[test]
    fn authorization_overview_does_not_expose_etags() {
        let value = serde_json::to_value(Phase3AuthorizationSummary {
            resource_id: "grant-1".into(),
            credential_id: "credential-1".into(),
            state: "active".into(),
            priority: 1,
        })
        .unwrap();
        assert!(value.get("etag").is_none());
    }
}
