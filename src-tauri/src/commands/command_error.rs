#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ConsoleRetrievalErrorDetail {
    pub requested_coverage: String,
    pub requested_accuracy: String,
    pub index_id: String,
    pub index_version_id: String,
    pub requested_revision: Option<String>,
    pub searchable_revision: Option<String>,
    pub durable_revision: Option<String>,
    pub attempted_fallback: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ConsoleLimitErrorDetail {
    pub limit_name: String,
    pub requested: String,
    pub effective_limit: String,
    pub unit: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ConsoleInferenceErrorDetail {
    pub inference_profile_version_id: String,
    pub inference_attempt_id: String,
    pub endpoint_version_id: String,
    pub model_version_id: String,
    pub provider_effect_may_have_started: bool,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ConsoleStorageCompatibilityErrorDetail {
    pub classification: String,
    pub plan_id: String,
    pub action: String,
    pub requires_domain_quiescence: bool,
    pub requires_verified_backup: bool,
    pub requires_external_data_acknowledgement: bool,
}

#[derive(Debug, Clone, Default, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ConsoleCommandError {
    pub kind: String,
    pub severity: String,
    pub message: String,
    pub detail: Option<String>,
    pub reason: Option<String>,
    pub domain: Option<String>,
    pub retry_disposition: Option<String>,
    pub metadata: Option<std::collections::HashMap<String, String>>,
    pub resource_type: Option<String>,
    pub resource_id: Option<String>,
    pub revision: Option<String>,
    pub retrieval: Option<ConsoleRetrievalErrorDetail>,
    pub limit: Option<ConsoleLimitErrorDetail>,
    pub inference: Option<ConsoleInferenceErrorDetail>,
    pub storage_compatibility: Option<ConsoleStorageCompatibilityErrorDetail>,
}

impl From<mycel_sdk::ClassifiedError> for ConsoleCommandError {
    fn from(classified: mycel_sdk::ClassifiedError) -> Self {
        Self {
            kind: classified.kind.as_str().to_string(),
            severity: classified.severity.as_str().to_string(),
            message: classified.message,
            detail: classified.detail,
            reason: None,
            domain: None,
            retry_disposition: None,
            metadata: None,
            resource_type: None,
            resource_id: None,
            revision: None,
            retrieval: None,
            limit: None,
            inference: None,
            storage_compatibility: None,
        }
    }
}

pub fn sdk_error(err: mycel_sdk::Error) -> ConsoleCommandError {
    let structured = mycel_sdk::structured_error(&err);
    let mut out: ConsoleCommandError = mycel_sdk::classify_error(&err).into();
    if let Some(structured) = structured {
        out.reason = Some(structured.reason);
        out.domain = Some(structured.domain);
        out.retry_disposition = Some(retry_disposition_name(structured.retry_disposition));
        out.metadata = Some(structured.metadata);
        out.resource_type =
            (!structured.resource_type.is_empty()).then_some(structured.resource_type);
        out.resource_id = (!structured.resource_id.is_empty()).then_some(structured.resource_id);
        out.revision = structured.revision.map(|value| value.revision);
        out.retrieval = structured
            .retrieval
            .map(|value| ConsoleRetrievalErrorDetail {
                requested_coverage: format!("{:?}", value.requested_coverage),
                requested_accuracy: format!("{:?}", value.requested_accuracy),
                index_id: value.index_id,
                index_version_id: value.index_version_id,
                requested_revision: value.requested_revision.map(|revision| revision.revision),
                searchable_revision: value.searchable_revision.map(|revision| revision.revision),
                durable_revision: value.durable_revision.map(|revision| revision.revision),
                attempted_fallback: format!("{:?}", value.attempted_fallback),
            });
        out.limit = structured.limit.map(|value| ConsoleLimitErrorDetail {
            limit_name: value.limit_name,
            requested: value.requested,
            effective_limit: value.effective_limit,
            unit: value.unit,
        });
        out.inference = structured
            .inference
            .map(|value| ConsoleInferenceErrorDetail {
                inference_profile_version_id: value.inference_profile_version_id,
                inference_attempt_id: value.inference_attempt_id,
                endpoint_version_id: value.endpoint_version_id,
                model_version_id: value.model_version_id,
                provider_effect_may_have_started: value.provider_effect_may_have_started,
            });
        out.storage_compatibility =
            structured
                .storage_compatibility
                .map(|value| ConsoleStorageCompatibilityErrorDetail {
                    classification: format!("{:?}", value.classification),
                    plan_id: value.plan_id,
                    action: value.action,
                    requires_domain_quiescence: value.requires_domain_quiescence,
                    requires_verified_backup: value.requires_verified_backup,
                    requires_external_data_acknowledgement: value
                        .requires_external_data_acknowledgement,
                });
    }
    out
}

fn retry_disposition_name(value: mycel_sdk::proto::common::v1::RetryDisposition) -> String {
    use mycel_sdk::proto::common::v1::RetryDisposition;
    match value {
        RetryDisposition::SameIdentity => "sameIdentity",
        RetryDisposition::NewIdentity => "newIdentity",
        RetryDisposition::AfterStateChange => "afterStateChange",
        RetryDisposition::OperatorAction => "operatorAction",
        RetryDisposition::NoRetry => "noRetry",
        RetryDisposition::Unspecified => "unspecified",
    }
    .to_string()
}

pub fn sdk_error_code(err: &mycel_sdk::Error) -> Option<tonic::Code> {
    match err {
        mycel_sdk::Error::Status(status) => Some(status.code()),
        _ => None,
    }
}

pub fn validation_error(message: impl Into<String>) -> ConsoleCommandError {
    ConsoleCommandError {
        kind: mycel_sdk::ErrorKind::Validation.as_str().to_string(),
        severity: mycel_sdk::ErrorSeverity::Warning.as_str().to_string(),
        message: message.into(),
        detail: None,
        reason: None,
        domain: None,
        retry_disposition: None,
        metadata: None,
        resource_type: None,
        resource_id: None,
        revision: None,
        retrieval: None,
        limit: None,
        inference: None,
        storage_compatibility: None,
    }
}

macro_rules! authenticated_rpc {
    ($client:expr, $service:ident.$method:ident($request:expr $(,)?)) => {{
        let request = $request;
        $client
            .authenticated_call(|client| {
                let request = request.clone();
                Box::pin(client.$service.$method(tonic::Request::new(request)))
            })
            .await
    }};
}

pub(crate) use authenticated_rpc;

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn maps_sdk_authentication_errors() {
        let err = sdk_error(mycel_sdk::Error::from(tonic::Status::unauthenticated(
            "invalid credentials",
        )));
        assert_eq!(err.kind, "authentication");
        assert_eq!(err.severity, "warning");
        assert_eq!(err.message, "invalid credentials");
    }

    #[test]
    fn maps_sdk_authorization_errors() {
        let err = sdk_error(mycel_sdk::Error::from(tonic::Status::permission_denied(
            "principal management capability is required",
        )));
        assert_eq!(err.kind, "authorization");
        assert_eq!(err.severity, "warning");
        assert_eq!(err.message, "principal management capability is required");
    }

    #[test]
    fn validation_errors_are_warnings() {
        let err = validation_error("Cluster gRPC address is required");
        assert_eq!(err.kind, "validation");
        assert_eq!(err.severity, "warning");
        assert_eq!(err.message, "Cluster gRPC address is required");
    }

    #[test]
    fn console_login_shares_one_auth_coordinator() {
        let source = include_str!("auth.rs");
        assert!(source.contains("client.data_client()"));
        assert!(!source.contains("access_token: client.access_token()"));
        assert!(!source.contains("refresh_token: client.refresh_token()"));
    }

    #[test]
    fn authenticated_commands_do_not_invoke_generated_clients_directly() {
        let guarded_sources = [
            include_str!("activity.rs"),
            include_str!("auth.rs"),
            include_str!("automations.rs"),
            include_str!("backups.rs"),
            include_str!("cluster.rs"),
            include_str!("domains.rs"),
            include_str!("inference.rs"),
            include_str!("lexical.rs"),
            include_str!("procedure_inference.rs"),
            include_str!("retrieval_storage.rs"),
            include_str!("schemas.rs"),
            include_str!("semantic.rs"),
            include_str!("semantic_maintenance.rs"),
            include_str!("spaces.rs"),
            include_str!("usage.rs"),
            include_str!("users.rs"),
        ];
        for source in guarded_sources {
            assert!(!source.contains("Request::new("));
        }

        let client_query = include_str!("client_query.rs");
        assert_eq!(client_query.matches("Request::new(").count(), 1);
        assert!(client_query.contains(".authenticated_call(|client|"));
        assert!(!include_str!("cluster.rs").contains(".cluster.clone()"));
    }
}
