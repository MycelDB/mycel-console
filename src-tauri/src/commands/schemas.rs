use mycel_sdk::proto::{
    admin::v1::{DeleteDomainSchemaRequest, GetDomainSchemaRequest},
    common::v1::{DomainRevision, ValidationDiagnostic},
};
use tauri::State;

use crate::commands::command_error::authenticated_rpc;
use crate::state::AppState;

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GetDomainSchemaInput {
    pub domain_id: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DomainSchemaInfo {
    pub domain_id: String,
    pub gwl: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DeleteDomainSchemaInput {
    pub domain_id: String,
}

#[tauri::command]
pub async fn admin_get_domain_schema(
    input: GetDomainSchemaInput,
    state: State<'_, AppState>,
) -> Result<DomainSchemaInfo, String> {
    let domain_id = input.domain_id.trim().to_string();
    if domain_id.is_empty() {
        return Err("Domain ID is required".to_string());
    }

    let mut guard = state.admin.write().await;
    let session = guard
        .as_mut()
        .ok_or_else(|| "Not authenticated".to_string())?;

    let response = authenticated_rpc!(
        session._client,
        schema.get_domain_schema(GetDomainSchemaRequest {
            domain_id: domain_id.clone(),
        })
    )
    .map_err(|err| err.to_string())?
    .into_inner();

    Ok(DomainSchemaInfo {
        domain_id,
        gwl: response.gwl,
    })
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SchemaDraftInput {
    pub domain_id: String,
    pub gwl: String,
    #[serde(default)]
    pub base_revision: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SchemaDiagnosticInfo {
    pub code: String,
    pub severity: String,
    pub path: String,
    pub message: String,
    pub metadata: std::collections::HashMap<String, String>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SchemaValidationIssueInfo {
    pub severity: String,
    pub path: String,
    pub message: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ValidateDomainSchemaResponseInfo {
    pub valid: bool,
    pub validated_revision: String,
    pub issues: Vec<SchemaValidationIssueInfo>,
    pub diagnostics: Vec<SchemaDiagnosticInfo>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SchemaPlanActionInfo {
    pub kind: String,
    pub path: String,
    pub resource_type: String,
    pub resource_id: String,
    pub version_id: String,
    pub previous_name: String,
    pub next_name: String,
    pub dynamic_path: String,
    pub destructive: bool,
    pub diagnostics: Vec<SchemaDiagnosticInfo>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlanDomainSchemaResponseInfo {
    pub plan_token: String,
    pub schema_plan_id: String,
    pub domain_id: String,
    pub base_revision: String,
    pub applicable: bool,
    pub create_time: String,
    pub expire_time: String,
    pub actions: Vec<SchemaPlanActionInfo>,
    pub dependency_diagnostics: Vec<SchemaDiagnosticInfo>,
    pub ambiguity_diagnostics: Vec<SchemaDiagnosticInfo>,
    pub destructive_change_diagnostics: Vec<SchemaDiagnosticInfo>,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ApplyDomainSchemaPlanInput {
    pub plan_token: String,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ResourceIdentityInfo {
    pub resource_type: String,
    pub resource_id: String,
    pub version_id: String,
    pub space_id: String,
    pub domain_id: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ApplyDomainSchemaPlanResponseInfo {
    pub schema_plan_id: String,
    pub schema_revision: String,
    pub created_resources: Vec<ResourceIdentityInfo>,
}

#[tauri::command]
pub async fn admin_validate_domain_schema(
    input: SchemaDraftInput,
    state: State<'_, AppState>,
) -> Result<ValidateDomainSchemaResponseInfo, String> {
    let base_revision = parse_base_revision(&input.base_revision, &input.domain_id)?;
    let request = mycel_sdk::validate_schema_request(input.domain_id, input.gwl, base_revision)
        .map_err(|error| error.to_string())?;
    let mut guard = state.admin.write().await;
    let session = guard
        .as_mut()
        .ok_or_else(|| "Not authenticated".to_string())?;
    let response = session
        ._client
        .validate_domain_schema(request)
        .await
        .map_err(|error| error.to_string())?;
    Ok(ValidateDomainSchemaResponseInfo {
        valid: response.valid,
        validated_revision: revision_string(response.validated_revision),
        issues: response
            .issues
            .into_iter()
            .map(|issue| SchemaValidationIssueInfo {
                severity: issue.severity,
                path: issue.path,
                message: issue.message,
            })
            .collect(),
        diagnostics: response
            .diagnostics
            .into_iter()
            .map(diagnostic_info)
            .collect(),
    })
}

#[tauri::command]
pub async fn admin_plan_domain_schema(
    input: SchemaDraftInput,
    state: State<'_, AppState>,
) -> Result<PlanDomainSchemaResponseInfo, String> {
    let base_revision = parse_base_revision(&input.base_revision, &input.domain_id)?;
    let request = mycel_sdk::plan_schema_request(input.domain_id, input.gwl, base_revision)
        .map_err(|error| error.to_string())?;
    let mut guard = state.admin.write().await;
    let session = guard
        .as_mut()
        .ok_or_else(|| "Not authenticated".to_string())?;
    let (response, handle) = session
        ._client
        .plan_domain_schema(request)
        .await
        .map_err(|error| error.to_string())?;
    let plan = response
        .plan
        .ok_or_else(|| "Schema plan response did not include a plan".to_string())?;
    let plan_token = plan.schema_plan_id.clone();
    let mut plans = state.schema_plans.write().await;
    plans.clear();
    plans.insert(plan_token.clone(), handle);
    drop(plans);
    Ok(PlanDomainSchemaResponseInfo {
        plan_token,
        schema_plan_id: plan.schema_plan_id,
        domain_id: plan.domain_id,
        base_revision: revision_string(plan.base_revision),
        applicable: plan.applicable,
        create_time: timestamp_string(plan.create_time),
        expire_time: timestamp_string(plan.expire_time),
        actions: plan
            .actions
            .into_iter()
            .map(|action| {
                let target = action.target.unwrap_or_default();
                SchemaPlanActionInfo {
                    kind: mycel_sdk::proto::admin::v1::SchemaPlanActionKind::try_from(action.kind)
                        .map(|value| {
                            value
                                .as_str_name()
                                .trim_start_matches("SCHEMA_PLAN_ACTION_KIND_")
                                .to_ascii_lowercase()
                        })
                        .unwrap_or_default(),
                    path: action.path,
                    resource_type: target.resource_type,
                    resource_id: target.resource_id,
                    version_id: target.version_id,
                    previous_name: action.previous_name,
                    next_name: action.next_name,
                    dynamic_path: action.dynamic_path,
                    destructive: action.destructive,
                    diagnostics: action
                        .diagnostics
                        .into_iter()
                        .map(diagnostic_info)
                        .collect(),
                }
            })
            .collect(),
        dependency_diagnostics: plan
            .dependency_diagnostics
            .into_iter()
            .map(diagnostic_info)
            .collect(),
        ambiguity_diagnostics: plan
            .ambiguity_diagnostics
            .into_iter()
            .map(diagnostic_info)
            .collect(),
        destructive_change_diagnostics: plan
            .destructive_change_diagnostics
            .into_iter()
            .map(diagnostic_info)
            .collect(),
    })
}

#[tauri::command]
pub async fn admin_apply_domain_schema_plan(
    input: ApplyDomainSchemaPlanInput,
    state: State<'_, AppState>,
) -> Result<ApplyDomainSchemaPlanResponseInfo, String> {
    let plan_token = input.plan_token.trim().to_owned();
    let idempotency_key = input.idempotency_key.trim().to_owned();
    if plan_token.is_empty() || idempotency_key.is_empty() {
        return Err("Schema plan token and idempotency key are required".to_string());
    }
    let handle = state
        .schema_plans
        .read()
        .await
        .get(&plan_token)
        .cloned()
        .ok_or_else(|| "Schema plan token is unknown or expired; create a new plan".to_string())?;
    let mut guard = state.admin.write().await;
    let session = guard
        .as_mut()
        .ok_or_else(|| "Not authenticated".to_string())?;
    let response = session
        ._client
        .apply_domain_schema_plan(&handle, idempotency_key)
        .await
        .map_err(|error| error.to_string())?;
    state.schema_plans.write().await.remove(&plan_token);
    Ok(ApplyDomainSchemaPlanResponseInfo {
        schema_plan_id: response.schema_plan_id,
        schema_revision: revision_string(response.schema_revision),
        created_resources: response
            .created_resources
            .into_iter()
            .map(|resource| {
                let scope = resource.scope.unwrap_or_default();
                ResourceIdentityInfo {
                    resource_type: resource.resource_type,
                    resource_id: resource.resource_id,
                    version_id: resource.version_id,
                    space_id: scope.space_id,
                    domain_id: scope.domain_id,
                }
            })
            .collect(),
    })
}

#[tauri::command]
pub async fn admin_delete_domain_schema(
    input: DeleteDomainSchemaInput,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let domain_id = input.domain_id.trim().to_string();
    if domain_id.is_empty() {
        return Err("Domain ID is required".to_string());
    }

    let mut guard = state.admin.write().await;
    let session = guard
        .as_mut()
        .ok_or_else(|| "Not authenticated".to_string())?;

    authenticated_rpc!(
        session._client,
        schema.delete_domain_schema(DeleteDomainSchemaRequest { domain_id })
    )
    .map_err(|err| err.to_string())?;
    Ok(())
}

fn parse_base_revision(value: &str, domain_id: &str) -> Result<Option<DomainRevision>, String> {
    let value = value.trim();
    if value.is_empty() {
        return Ok(None);
    }
    let revision = value
        .parse::<u64>()
        .map_err(|_| "Base revision must be an unsigned decimal".to_string())?;
    if revision == 0 {
        return Err("Base revision must be greater than zero".to_string());
    }
    let domain_id = domain_id.trim();
    if domain_id.is_empty() {
        return Err("Domain ID is required when a base revision is provided".to_string());
    }
    Ok(Some(DomainRevision {
        consistency_domain_id: domain_id.to_owned(),
        revision,
    }))
}

fn revision_string(value: Option<DomainRevision>) -> String {
    value
        .filter(|value| value.revision != 0)
        .map(|value| value.revision.to_string())
        .unwrap_or_default()
}

fn diagnostic_info(value: ValidationDiagnostic) -> SchemaDiagnosticInfo {
    SchemaDiagnosticInfo {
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

fn timestamp_string(value: Option<prost_types::Timestamp>) -> String {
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

    #[test]
    fn base_revision_is_string_safe_and_fails_closed() {
        assert_eq!(
            parse_base_revision("18446744073709551615", "domain-1")
                .unwrap()
                .unwrap()
                .revision,
            u64::MAX
        );
        assert!(parse_base_revision("0", "domain-1").is_err());
        assert!(parse_base_revision("not-a-number", "domain-1").is_err());
    }

    #[test]
    fn schema_diagnostics_are_explicit_allowlists() {
        let mapped = diagnostic_info(ValidationDiagnostic {
            code: "DEPENDENCY_BLOCKED".into(),
            severity: mycel_sdk::proto::common::v1::DiagnosticSeverity::Error.into(),
            path: "node.Article.embedding".into(),
            message: "blocked".into(),
            metadata: std::collections::HashMap::from([("resource_id".into(), "type-1".into())]),
        });
        assert_eq!(mapped.severity, "error");
        assert_eq!(mapped.metadata["resource_id"], "type-1");
    }
}
