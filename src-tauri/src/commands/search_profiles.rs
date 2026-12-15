use std::collections::HashMap;

use mycel_sdk::proto::{
    admin::v1::{
        search_profile_retrieval_path, search_profile_vector_path,
        ActivateSearchProfileVersionRequest, CreateSearchProfileRequest,
        CreateSearchProfileVersionRequest, DeleteSearchProfileRequest,
        DeprecateSearchProfileVersionRequest, GetSearchProfileRequest,
        GetSearchProfileVersionRequest, ListSearchProfileVersionsRequest,
        ListSearchProfilesRequest, ReactivateSearchProfileVersionRequest,
        RetireSearchProfileVersionRequest, SearchProfileFusion, SearchProfileFusionAlgorithm,
        SearchProfileFusionInput, SearchProfileGraphDirection, SearchProfileGraphRole,
        SearchProfileGraphTraversal, SearchProfileLexicalPath, SearchProfilePathFailurePolicy,
        SearchProfilePathStage, SearchProfileProjection, SearchProfileProjectionTarget,
        SearchProfileRetrievalPath, SearchProfileVectorPath, SearchProfileVersionLifecycle,
        ValidateSearchProfileVersionRequest,
    },
    common::v1::{
        parameter_value, AccuracyPolicy, EtagPrecondition, FreshnessPolicy, IndexCoveragePolicy,
        ParameterValue, ParameterValueType, PartialResultPolicy, ResourceScope, RetrievalPolicy,
        StringList, TypedParameterDefinition,
    },
};
use tauri::State;

use super::{
    command_error::{sdk_error, validation_error, ConsoleCommandError},
    retrieval::{execution_limits, RetrievalExecutionLimitsInput},
};
use crate::state::AppState;

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SearchProfileScopeInput {
    pub space_id: String,
    pub domain_id: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateSearchProfileInput {
    pub space_id: String,
    pub domain_id: String,
    pub search_profile_id: Option<String>,
    pub key: String,
    pub display_name: String,
    pub description: Option<String>,
    #[serde(default)]
    pub labels: HashMap<String, String>,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProfileParameterDefinitionInput {
    pub name: String,
    pub display_name: Option<String>,
    pub description: Option<String>,
    pub value_type: String,
    pub required: bool,
    pub sensitive: bool,
    pub default_value: Option<serde_json::Value>,
    #[serde(default)]
    pub allowed_values: Vec<serde_json::Value>,
    pub minimum_number: Option<f64>,
    pub maximum_number: Option<f64>,
    pub maximum_length: Option<u32>,
    pub embedding_type_id: Option<String>,
    pub embedding_type_fingerprint_hex: Option<String>,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum ProfileRetrievalPathInput {
    Lexical {
        path_id: String,
        display_name: Option<String>,
        stage: String,
        #[serde(default)]
        input_path_ids: Vec<String>,
        failure_policy: String,
        index_id: String,
        index_version_id: String,
        query_text_parameter: String,
        #[serde(default)]
        projection_ids: Vec<String>,
        candidate_limit: u32,
        minimum_score: Option<f64>,
    },
    Vector {
        path_id: String,
        display_name: Option<String>,
        stage: String,
        #[serde(default)]
        input_path_ids: Vec<String>,
        failure_policy: String,
        index_id: String,
        index_version_id: String,
        query_text_parameter: Option<String>,
        query_vector_parameter: Option<String>,
        embedding_definition_version_id: Option<String>,
        inference_profile_version_id: Option<String>,
        embedding_type_id: String,
        embedding_type_fingerprint_hex: String,
        candidate_limit: u32,
        minimum_score: Option<f64>,
    },
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProfileGraphTraversalInput {
    pub traversal_id: String,
    pub role: String,
    #[serde(default)]
    pub input_path_ids: Vec<String>,
    pub edge_type_id: String,
    pub direction: String,
    pub minimum_depth: u32,
    pub maximum_depth: u32,
    pub target_node_type_id: Option<String>,
    pub maximum_expanded_entities: u32,
}

#[derive(Debug, Clone, serde::Deserialize, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProfileFusionInput {
    pub path_id: String,
    pub weight: f64,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateSearchProfileVersionInput {
    pub space_id: String,
    pub domain_id: String,
    pub search_profile_id: String,
    pub search_profile_version_id: Option<String>,
    #[serde(default)]
    pub parameters: Vec<ProfileParameterDefinitionInput>,
    pub retrieval_paths: Vec<ProfileRetrievalPathInput>,
    #[serde(default)]
    pub graph_traversals: Vec<ProfileGraphTraversalInput>,
    pub projection_target: String,
    pub projection_traversal_id: Option<String>,
    pub reciprocal_rank_constant: Option<u32>,
    pub fusion_inputs: Vec<ProfileFusionInput>,
    pub result_limit: u32,
    pub freshness: String,
    pub coverage: String,
    pub accuracy: String,
    pub partial_results: String,
    pub execution_limits: Option<RetrievalExecutionLimitsInput>,
    pub inference_budget_policy_version_id: Option<String>,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SearchProfileVersionActionInput {
    pub space_id: String,
    pub domain_id: String,
    pub search_profile_version_id: String,
    pub action: String,
    pub reason: Option<String>,
    pub validation_plan_id: Option<String>,
    pub validation_digest_hex: Option<String>,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DeleteSearchProfileInput {
    pub space_id: String,
    pub domain_id: String,
    pub search_profile_id: String,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SearchProfileInfo {
    pub search_profile_id: String,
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
pub struct ProfileDependencyInfo {
    pub kind: String,
    pub resource_id: String,
    pub version_id: String,
    pub fingerprint_hex: String,
}
#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SearchProfileVersionInfo {
    pub search_profile_version_id: String,
    pub search_profile_id: String,
    pub version: String,
    pub parameter_names: Vec<String>,
    pub path_ids: Vec<String>,
    pub graph_traversal_ids: Vec<String>,
    pub projection_target: String,
    pub fusion_inputs: Vec<ProfileFusionInput>,
    pub result_limit: u32,
    pub lifecycle: String,
    pub readiness: String,
    pub structural_fingerprint_hex: String,
    pub dependencies: Vec<ProfileDependencyInfo>,
    pub diagnostics: Vec<String>,
    pub create_time: String,
    pub update_time: String,
}
#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SearchProfileValidationInfo {
    pub validation_plan_id: String,
    pub search_profile_version_id: String,
    pub base_revision: Option<String>,
    pub valid: bool,
    pub validation_digest_hex: String,
    pub diagnostics: Vec<String>,
    pub dependencies: Vec<ProfileDependencyInfo>,
    pub expire_time: String,
}

#[tauri::command]
pub async fn admin_list_search_profiles(
    state: State<'_, AppState>,
    input: SearchProfileScopeInput,
) -> Result<Vec<SearchProfileInfo>, ConsoleCommandError> {
    let scope = scope(input.space_id, input.domain_id)?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let values = session
        ._client
        .list_all_search_profiles(Some(ListSearchProfilesRequest {
            scope: Some(scope),
            include_deleted: false,
            page_size: 100,
            page_token: String::new(),
        }))
        .await
        .map_err(sdk_error)?;
    Ok(values.into_iter().map(profile_info).collect())
}

#[tauri::command]
pub async fn admin_list_search_profile_versions(
    state: State<'_, AppState>,
    input: SearchProfileScopeInput,
    search_profile_id: String,
) -> Result<Vec<SearchProfileVersionInfo>, ConsoleCommandError> {
    let scope = scope(input.space_id, input.domain_id)?;
    let profile_id = required(&search_profile_id, "search profile id")?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let values = session
        ._client
        .list_all_search_profile_versions(Some(ListSearchProfileVersionsRequest {
            scope: Some(scope),
            search_profile_id: profile_id,
            lifecycle: Vec::new(),
            page_size: 100,
            page_token: String::new(),
        }))
        .await
        .map_err(sdk_error)?;
    Ok(values.into_iter().map(version_info).collect())
}

#[tauri::command]
pub async fn admin_create_search_profile(
    state: State<'_, AppState>,
    input: CreateSearchProfileInput,
) -> Result<SearchProfileInfo, ConsoleCommandError> {
    let request = CreateSearchProfileRequest {
        scope: Some(scope(input.space_id, input.domain_id)?),
        search_profile_id: input.search_profile_id.unwrap_or_default(),
        key: required(&input.key, "profile key")?,
        display_name: required(&input.display_name, "display name")?,
        description: input.description.unwrap_or_default(),
        labels: input.labels,
        idempotency_key: required(&input.idempotency_key, "idempotency key")?,
    };
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let value = session
        ._client
        .create_search_profile(request)
        .await
        .map_err(sdk_error)?
        .search_profile
        .ok_or_else(|| validation_error("Search Profile response is missing"))?;
    Ok(profile_info(value))
}

#[tauri::command]
pub async fn admin_create_search_profile_version(
    state: State<'_, AppState>,
    input: CreateSearchProfileVersionInput,
) -> Result<SearchProfileVersionInfo, ConsoleCommandError> {
    let scope = scope(input.space_id, input.domain_id)?;
    let profile_id = required(&input.search_profile_id, "search profile id")?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let parent = session
        ._client
        .get_search_profile(GetSearchProfileRequest {
            scope: Some(scope.clone()),
            search_profile_id: profile_id.clone(),
        })
        .await
        .map_err(sdk_error)?
        .search_profile
        .ok_or_else(|| validation_error("Search Profile response is missing"))?;
    let request = CreateSearchProfileVersionRequest {
        scope: Some(scope),
        search_profile_id: profile_id,
        search_profile_version_id: input.search_profile_version_id.unwrap_or_default(),
        parameters: input
            .parameters
            .into_iter()
            .map(parameter)
            .collect::<Result<_, _>>()?,
        retrieval_paths: input
            .retrieval_paths
            .into_iter()
            .map(path)
            .collect::<Result<_, _>>()?,
        graph_traversals: input
            .graph_traversals
            .into_iter()
            .map(traversal)
            .collect::<Result<_, _>>()?,
        projection: Some(SearchProfileProjection {
            target: projection_target(&input.projection_target)? as i32,
            traversal_id: input.projection_traversal_id.unwrap_or_default(),
            deduplicate: true,
        }),
        fusion: Some(SearchProfileFusion {
            algorithm: SearchProfileFusionAlgorithm::WeightedReciprocalRank as i32,
            reciprocal_rank_constant: input.reciprocal_rank_constant.unwrap_or(60),
            inputs: input
                .fusion_inputs
                .into_iter()
                .map(|value| SearchProfileFusionInput {
                    path_id: value.path_id,
                    weight: value.weight,
                })
                .collect(),
            result_limit: input.result_limit,
        }),
        policy: Some(policy(
            &input.freshness,
            &input.coverage,
            &input.accuracy,
            &input.partial_results,
        )?),
        execution_limits: input.execution_limits.map(execution_limits).transpose()?,
        inference_budget_policy_version_id: input
            .inference_budget_policy_version_id
            .unwrap_or_default(),
        profile_precondition: Some(EtagPrecondition { etag: parent.etag }),
        idempotency_key: required(&input.idempotency_key, "idempotency key")?,
    };
    let value = session
        ._client
        .create_search_profile_version(request)
        .await
        .map_err(sdk_error)?
        .search_profile_version
        .ok_or_else(|| validation_error("Search Profile version response is missing"))?;
    Ok(version_info(value))
}

#[tauri::command]
pub async fn admin_validate_search_profile_version(
    state: State<'_, AppState>,
    input: SearchProfileScopeInput,
    search_profile_version_id: String,
) -> Result<SearchProfileValidationInfo, ConsoleCommandError> {
    let scope = scope(input.space_id, input.domain_id)?;
    let version_id = required(&search_profile_version_id, "search profile version id")?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let version = session
        ._client
        .get_search_profile_version(GetSearchProfileVersionRequest {
            scope: Some(scope.clone()),
            search_profile_version_id: version_id.clone(),
        })
        .await
        .map_err(sdk_error)?
        .search_profile_version
        .ok_or_else(|| validation_error("Search Profile version response is missing"))?;
    let plan = session
        ._client
        .validate_search_profile_version(ValidateSearchProfileVersionRequest {
            scope: Some(scope),
            search_profile_version_id: version_id,
            precondition: Some(EtagPrecondition { etag: version.etag }),
        })
        .await
        .map_err(sdk_error)?
        .validation_plan
        .ok_or_else(|| validation_error("Validation plan response is missing"))?;
    Ok(validation_info(plan))
}

#[tauri::command]
pub async fn admin_manage_search_profile_version(
    state: State<'_, AppState>,
    input: SearchProfileVersionActionInput,
) -> Result<SearchProfileVersionInfo, ConsoleCommandError> {
    let scope = scope(input.space_id, input.domain_id)?;
    let version_id = required(
        &input.search_profile_version_id,
        "search profile version id",
    )?;
    let idempotency = required(&input.idempotency_key, "idempotency key")?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let version = session
        ._client
        .get_search_profile_version(GetSearchProfileVersionRequest {
            scope: Some(scope.clone()),
            search_profile_version_id: version_id.clone(),
        })
        .await
        .map_err(sdk_error)?
        .search_profile_version
        .ok_or_else(|| validation_error("Search Profile version response is missing"))?;
    let precondition = Some(EtagPrecondition { etag: version.etag });
    let value = match input.action.as_str() {
        "activate" => {
            session
                ._client
                .activate_search_profile_version(ActivateSearchProfileVersionRequest {
                    scope: Some(scope),
                    search_profile_version_id: version_id,
                    precondition,
                    validation_plan_id: required(
                        input.validation_plan_id.as_deref().unwrap_or_default(),
                        "validation plan id",
                    )?,
                    validation_digest: decode_hex(
                        input.validation_digest_hex.as_deref().unwrap_or_default(),
                    )?,
                    idempotency_key: idempotency,
                })
                .await
                .map_err(sdk_error)?
                .search_profile_version
        }
        "reactivate" => {
            session
                ._client
                .reactivate_search_profile_version(ReactivateSearchProfileVersionRequest {
                    scope: Some(scope),
                    search_profile_version_id: version_id,
                    precondition,
                    validation_plan_id: required(
                        input.validation_plan_id.as_deref().unwrap_or_default(),
                        "validation plan id",
                    )?,
                    validation_digest: decode_hex(
                        input.validation_digest_hex.as_deref().unwrap_or_default(),
                    )?,
                    idempotency_key: idempotency,
                })
                .await
                .map_err(sdk_error)?
                .search_profile_version
        }
        "deprecate" => {
            session
                ._client
                .deprecate_search_profile_version(DeprecateSearchProfileVersionRequest {
                    scope: Some(scope),
                    search_profile_version_id: version_id,
                    reason: input.reason.unwrap_or_default(),
                    precondition,
                    idempotency_key: idempotency,
                })
                .await
                .map_err(sdk_error)?
                .search_profile_version
        }
        "retire" => {
            session
                ._client
                .retire_search_profile_version(RetireSearchProfileVersionRequest {
                    scope: Some(scope),
                    search_profile_version_id: version_id,
                    precondition,
                    idempotency_key: idempotency,
                })
                .await
                .map_err(sdk_error)?
                .search_profile_version
        }
        _ => return Err(validation_error("Search Profile version action is invalid")),
    }
    .ok_or_else(|| validation_error("Search Profile version response is missing"))?;
    Ok(version_info(value))
}

#[tauri::command]
pub async fn admin_delete_search_profile(
    state: State<'_, AppState>,
    input: DeleteSearchProfileInput,
) -> Result<SearchProfileInfo, ConsoleCommandError> {
    let scope = scope(input.space_id, input.domain_id)?;
    let profile_id = required(&input.search_profile_id, "search profile id")?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let profile = session
        ._client
        .get_search_profile(GetSearchProfileRequest {
            scope: Some(scope.clone()),
            search_profile_id: profile_id.clone(),
        })
        .await
        .map_err(sdk_error)?
        .search_profile
        .ok_or_else(|| validation_error("Search Profile response is missing"))?;
    let value = session
        ._client
        .delete_search_profile(DeleteSearchProfileRequest {
            scope: Some(scope),
            search_profile_id: profile_id,
            precondition: Some(EtagPrecondition { etag: profile.etag }),
            idempotency_key: required(&input.idempotency_key, "idempotency key")?,
        })
        .await
        .map_err(sdk_error)?
        .search_profile
        .ok_or_else(|| validation_error("Search Profile response is missing"))?;
    Ok(profile_info(value))
}

fn parameter(
    input: ProfileParameterDefinitionInput,
) -> Result<TypedParameterDefinition, ConsoleCommandError> {
    Ok(TypedParameterDefinition {
        name: required(&input.name, "parameter name")?,
        display_name: input.display_name.unwrap_or_default(),
        description: input.description.unwrap_or_default(),
        value_type: parameter_type(&input.value_type)? as i32,
        required: input.required,
        sensitive: input.sensitive,
        default_value: input.default_value.map(parameter_value).transpose()?,
        allowed_values: input
            .allowed_values
            .into_iter()
            .map(parameter_value)
            .collect::<Result<_, _>>()?,
        minimum_number: input.minimum_number.unwrap_or_default(),
        maximum_number: input.maximum_number.unwrap_or_default(),
        maximum_length: input.maximum_length.unwrap_or_default(),
        embedding_type_id: input.embedding_type_id.unwrap_or_default(),
        embedding_type_fingerprint: decode_optional_hex(input.embedding_type_fingerprint_hex)?,
    })
}
fn path(
    input: ProfileRetrievalPathInput,
) -> Result<SearchProfileRetrievalPath, ConsoleCommandError> {
    match input {
        ProfileRetrievalPathInput::Lexical {
            path_id,
            display_name,
            stage,
            input_path_ids,
            failure_policy,
            index_id,
            index_version_id,
            query_text_parameter,
            projection_ids,
            candidate_limit,
            minimum_score,
        } => Ok(SearchProfileRetrievalPath {
            path_id: required(&path_id, "path id")?,
            display_name: display_name.unwrap_or_default(),
            stage: path_stage(&stage)? as i32,
            input_path_ids,
            failure_policy: path_failure(&failure_policy)? as i32,
            retrieval: Some(search_profile_retrieval_path::Retrieval::Lexical(
                SearchProfileLexicalPath {
                    index_id: required(&index_id, "index id")?,
                    index_version_id: required(&index_version_id, "index version id")?,
                    query_text_parameter: required(&query_text_parameter, "query text parameter")?,
                    projection_ids,
                    ranking: None,
                    candidate_limit,
                    minimum_score,
                },
            )),
        }),
        ProfileRetrievalPathInput::Vector {
            path_id,
            display_name,
            stage,
            input_path_ids,
            failure_policy,
            index_id,
            index_version_id,
            query_text_parameter,
            query_vector_parameter,
            embedding_definition_version_id,
            inference_profile_version_id,
            embedding_type_id,
            embedding_type_fingerprint_hex,
            candidate_limit,
            minimum_score,
        } => {
            let binding = match (query_text_parameter, query_vector_parameter) {
                (Some(value), None) => {
                    search_profile_vector_path::QueryBinding::QueryTextParameter(required(
                        &value,
                        "query text parameter",
                    )?)
                }
                (None, Some(value)) => {
                    search_profile_vector_path::QueryBinding::QueryVectorParameter(required(
                        &value,
                        "query vector parameter",
                    )?)
                }
                _ => {
                    return Err(validation_error(
                        "Vector path requires exactly one query binding",
                    ))
                }
            };
            Ok(SearchProfileRetrievalPath {
                path_id: required(&path_id, "path id")?,
                display_name: display_name.unwrap_or_default(),
                stage: path_stage(&stage)? as i32,
                input_path_ids,
                failure_policy: path_failure(&failure_policy)? as i32,
                retrieval: Some(search_profile_retrieval_path::Retrieval::Vector(
                    SearchProfileVectorPath {
                        index_id: required(&index_id, "index id")?,
                        index_version_id: required(&index_version_id, "index version id")?,
                        query_binding: Some(binding),
                        embedding_definition_version_id: embedding_definition_version_id
                            .unwrap_or_default(),
                        inference_profile_version_id: inference_profile_version_id
                            .unwrap_or_default(),
                        embedding_type_id: required(&embedding_type_id, "embedding type id")?,
                        embedding_type_fingerprint: decode_hex(&embedding_type_fingerprint_hex)?,
                        candidate_limit,
                        minimum_score,
                    },
                )),
            })
        }
    }
}
fn traversal(
    input: ProfileGraphTraversalInput,
) -> Result<SearchProfileGraphTraversal, ConsoleCommandError> {
    Ok(SearchProfileGraphTraversal {
        traversal_id: required(&input.traversal_id, "traversal id")?,
        role: graph_role(&input.role)? as i32,
        input_path_ids: input.input_path_ids,
        edge_type_id: required(&input.edge_type_id, "edge type id")?,
        direction: graph_direction(&input.direction)? as i32,
        minimum_depth: input.minimum_depth,
        maximum_depth: input.maximum_depth,
        target_node_type_id: input.target_node_type_id.unwrap_or_default(),
        maximum_expanded_entities: input.maximum_expanded_entities,
    })
}
fn policy(
    freshness: &str,
    coverage: &str,
    accuracy: &str,
    partial: &str,
) -> Result<RetrievalPolicy, ConsoleCommandError> {
    Ok(RetrievalPolicy {
        freshness: match freshness {
            "currentOnly" => FreshnessPolicy::CurrentOnly,
            "allowStale" => FreshnessPolicy::AllowStale,
            _ => return Err(validation_error("Freshness policy is invalid")),
        } as i32,
        coverage: match coverage {
            "indexOnly" => IndexCoveragePolicy::IndexOnly,
            "snapshotComplete" => IndexCoveragePolicy::SnapshotComplete,
            "waitForIndex" => IndexCoveragePolicy::WaitForIndex,
            _ => return Err(validation_error("Coverage policy is invalid")),
        } as i32,
        accuracy: match accuracy {
            "exact" => AccuracyPolicy::Exact,
            "auto" => AccuracyPolicy::Auto,
            "approximate" => {
                return Err(validation_error(
                    "Search Profiles do not support approximate accuracy",
                ))
            }
            _ => return Err(validation_error("Accuracy policy is invalid")),
        } as i32,
        partial_results: match partial {
            "disallow" => PartialResultPolicy::Disallow,
            "allow" => PartialResultPolicy::Allow,
            _ => return Err(validation_error("Partial-result policy is invalid")),
        } as i32,
        coverage_budget: None,
    })
}
fn scope(space_id: String, domain_id: String) -> Result<ResourceScope, ConsoleCommandError> {
    Ok(ResourceScope {
        space_id: required(&space_id, "space id")?,
        domain_id: required(&domain_id, "domain id")?,
    })
}
fn required(value: &str, label: &str) -> Result<String, ConsoleCommandError> {
    let value = value.trim();
    if value.is_empty() {
        Err(validation_error(format!("{label} is required")))
    } else {
        Ok(value.into())
    }
}
fn parameter_value(value: serde_json::Value) -> Result<ParameterValue, ConsoleCommandError> {
    let value = match value {
        serde_json::Value::String(value) => parameter_value::Value::StringValue(value),
        serde_json::Value::Number(value) if value.is_i64() => {
            parameter_value::Value::IntegerValue(value.as_i64().unwrap_or_default())
        }
        serde_json::Value::Number(value) => parameter_value::Value::NumberValue(
            value
                .as_f64()
                .ok_or_else(|| validation_error("Parameter number is out of range"))?,
        ),
        serde_json::Value::Bool(value) => parameter_value::Value::BooleanValue(value),
        serde_json::Value::Array(values) => {
            let values = values
                .into_iter()
                .map(|value| {
                    value.as_str().map(str::to_owned).ok_or_else(|| {
                        validation_error("String-list parameters require string values")
                    })
                })
                .collect::<Result<Vec<_>, _>>()?;
            parameter_value::Value::StringListValue(StringList { values })
        }
        _ => return Err(validation_error("Parameter value type is unsupported")),
    };
    Ok(ParameterValue { value: Some(value) })
}

fn parameter_type(value: &str) -> Result<ParameterValueType, ConsoleCommandError> {
    match value {
        "string" => Ok(ParameterValueType::String),
        "number" => Ok(ParameterValueType::Number),
        "boolean" => Ok(ParameterValueType::Boolean),
        "integer" => Ok(ParameterValueType::Integer),
        "stringList" => Ok(ParameterValueType::StringList),
        "typedVector" => Ok(ParameterValueType::TypedVector),
        _ => Err(validation_error("Parameter value type is invalid")),
    }
}
fn path_stage(value: &str) -> Result<SearchProfilePathStage, ConsoleCommandError> {
    match value {
        "discovery" => Ok(SearchProfilePathStage::Discovery),
        "refinement" => Ok(SearchProfilePathStage::Refinement),
        _ => Err(validation_error("Path stage is invalid")),
    }
}
fn path_failure(value: &str) -> Result<SearchProfilePathFailurePolicy, ConsoleCommandError> {
    match value {
        "required" => Ok(SearchProfilePathFailurePolicy::Required),
        "allowDegradation" => Ok(SearchProfilePathFailurePolicy::AllowDegradation),
        _ => Err(validation_error("Path failure policy is invalid")),
    }
}
fn graph_role(value: &str) -> Result<SearchProfileGraphRole, ConsoleCommandError> {
    match value {
        "constraint" => Ok(SearchProfileGraphRole::Constraint),
        "discovery" => Ok(SearchProfileGraphRole::Discovery),
        "expansion" => Ok(SearchProfileGraphRole::Expansion),
        "refinement" => Ok(SearchProfileGraphRole::Refinement),
        _ => Err(validation_error("Graph role is invalid")),
    }
}
fn graph_direction(value: &str) -> Result<SearchProfileGraphDirection, ConsoleCommandError> {
    match value {
        "outgoing" => Ok(SearchProfileGraphDirection::Outgoing),
        "incoming" => Ok(SearchProfileGraphDirection::Incoming),
        "undirected" => Ok(SearchProfileGraphDirection::Undirected),
        _ => Err(validation_error("Graph direction is invalid")),
    }
}
fn projection_target(value: &str) -> Result<SearchProfileProjectionTarget, ConsoleCommandError> {
    match value {
        "matchedEntity" => Ok(SearchProfileProjectionTarget::MatchedEntity),
        "traversalTarget" => Ok(SearchProfileProjectionTarget::TraversalTarget),
        _ => Err(validation_error("Projection target is invalid")),
    }
}
fn decode_optional_hex(value: Option<String>) -> Result<Vec<u8>, ConsoleCommandError> {
    value
        .map(|value| decode_hex(&value))
        .transpose()
        .map(Option::unwrap_or_default)
}
fn decode_hex(value: &str) -> Result<Vec<u8>, ConsoleCommandError> {
    let value = value.trim();
    if value.len() % 2 != 0 {
        return Err(validation_error("Hex evidence must contain complete bytes"));
    }
    let mut out = Vec::with_capacity(value.len() / 2);
    for offset in (0..value.len()).step_by(2) {
        out.push(
            u8::from_str_radix(&value[offset..offset + 2], 16)
                .map_err(|_| validation_error("Hex evidence is invalid"))?,
        )
    }
    Ok(out)
}
fn hex(value: &[u8]) -> String {
    value.iter().map(|value| format!("{value:02x}")).collect()
}
fn timestamp(value: Option<prost_types::Timestamp>) -> String {
    value
        .map(|value| format!("{}.{:09}Z", value.seconds, value.nanos.max(0)))
        .unwrap_or_default()
}
fn dependency(value: mycel_sdk::proto::common::v1::ResolvedDependency) -> ProfileDependencyInfo {
    let identity = value.identity.unwrap_or_default();
    ProfileDependencyInfo {
        kind: value.dependency_kind,
        resource_id: identity.resource_id,
        version_id: identity.version_id,
        fingerprint_hex: hex(&value.structural_fingerprint),
    }
}
fn profile_info(value: mycel_sdk::proto::admin::v1::SearchProfile) -> SearchProfileInfo {
    SearchProfileInfo {
        search_profile_id: value.search_profile_id,
        key: value.key,
        display_name: value.display_name,
        description: value.description,
        active_version_id: value.active_version_id,
        labels: value.labels,
        create_time: timestamp(value.create_time),
        update_time: timestamp(value.update_time),
    }
}
fn version_info(
    value: mycel_sdk::proto::admin::v1::SearchProfileVersion,
) -> SearchProfileVersionInfo {
    let fusion = value.fusion.unwrap_or_default();
    SearchProfileVersionInfo {
        search_profile_version_id: value.search_profile_version_id,
        search_profile_id: value.search_profile_id,
        version: value.version.to_string(),
        parameter_names: value
            .parameters
            .into_iter()
            .map(|value| value.name)
            .collect(),
        path_ids: value
            .retrieval_paths
            .into_iter()
            .map(|value| value.path_id)
            .collect(),
        graph_traversal_ids: value
            .graph_traversals
            .into_iter()
            .map(|value| value.traversal_id)
            .collect(),
        projection_target: value
            .projection
            .map(|value| {
                format!(
                    "{:?}",
                    SearchProfileProjectionTarget::try_from(value.target)
                        .unwrap_or(SearchProfileProjectionTarget::Unspecified)
                )
            })
            .unwrap_or_default(),
        fusion_inputs: fusion
            .inputs
            .into_iter()
            .map(|value| ProfileFusionInput {
                path_id: value.path_id,
                weight: value.weight,
            })
            .collect(),
        result_limit: fusion.result_limit,
        lifecycle: format!(
            "{:?}",
            SearchProfileVersionLifecycle::try_from(value.lifecycle)
                .unwrap_or(SearchProfileVersionLifecycle::Unspecified)
        ),
        readiness: format!(
            "{:?}",
            mycel_sdk::proto::common::v1::ResourceReadiness::try_from(value.readiness)
                .unwrap_or(mycel_sdk::proto::common::v1::ResourceReadiness::Unspecified)
        ),
        structural_fingerprint_hex: hex(&value.structural_fingerprint),
        dependencies: value
            .resolved_dependencies
            .into_iter()
            .map(dependency)
            .collect(),
        diagnostics: value
            .diagnostics
            .into_iter()
            .map(|value| format!("{}: {}", value.code, value.message))
            .collect(),
        create_time: timestamp(value.create_time),
        update_time: timestamp(value.update_time),
    }
}
fn validation_info(
    value: mycel_sdk::proto::admin::v1::SearchProfileValidationPlan,
) -> SearchProfileValidationInfo {
    SearchProfileValidationInfo {
        validation_plan_id: value.validation_plan_id,
        search_profile_version_id: value.search_profile_version_id,
        base_revision: value.base_revision.map(|value| value.revision.to_string()),
        valid: value.valid,
        validation_digest_hex: hex(&value.validation_digest),
        diagnostics: value
            .diagnostics
            .into_iter()
            .map(|value| format!("{}: {}", value.code, value.message))
            .collect(),
        dependencies: value
            .resolved_dependencies
            .into_iter()
            .map(dependency)
            .collect(),
        expire_time: timestamp(value.expire_time),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn approximate_profile_policy_fails_closed() {
        assert!(policy("currentOnly", "snapshotComplete", "approximate", "disallow").is_err())
    }
    #[test]
    fn version_projection_excludes_etags_and_runtime_values() {
        let info = version_info(Default::default());
        let encoded = serde_json::to_string(&info).unwrap();
        assert!(!encoded.contains("etag"));
        assert!(!encoded.contains("queryText"));
        assert!(!encoded.contains("vector"));
    }
    #[test]
    fn validation_projection_preserves_only_bounded_evidence() {
        let info = validation_info(Default::default());
        let encoded = serde_json::to_string(&info).unwrap();
        assert!(encoded.contains("validationDigestHex"));
        assert!(!encoded.contains("etag"));
    }
}
