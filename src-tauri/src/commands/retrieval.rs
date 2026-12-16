use mycel_sdk::proto::{
    client::v1::{
        ExecuteRetrievalResponse, ExplainRetrievalRequest, RetrievalPlanOperator, RetrievalResult,
    },
    common::v1::{
        AccuracyPolicy, FreshnessPolicy, IndexCoveragePolicy, PartialResultPolicy, ResourceScope,
        RetrievalFallback, RetrievalPathEvidence,
    },
};
use mycel_sdk::{
    exact_read_context, latest_read_context, lexical_and, lexical_field, lexical_keyword,
    lexical_not, lexical_or, lexical_phrase, lexical_request, lexical_term,
    natural_language_request, typed_vector_request, CoverageBudgetOptions, DomainRevision,
    LexicalPopulationOptions, LexicalRankingOptions, LexicalRetrievalOptions,
    RetrievalExecutionLimitOptions, RetrievalPager, RetrievalPolicyOptions,
    SearchProfileExecutionOptions, SearchProfilePager, VectorPopulationOptions,
    VectorRetrievalOptions,
};
use tauri::State;

use crate::state::AppState;

use super::command_error::{sdk_error, validation_error, ConsoleCommandError};

const MAXIMUM_LOCAL_RETRIEVAL_SESSIONS: usize = 4096;

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RetrievalBudgetInput {
    pub maximum_pending_revision_span: Option<String>,
    pub maximum_pending_exact_vectors: Option<String>,
    pub maximum_full_fallback_population: Option<String>,
    pub maximum_authoritative_vector_bytes: Option<String>,
    pub maximum_working_memory_bytes: Option<String>,
    pub maximum_query_local_lexical_documents: Option<String>,
    pub maximum_lexical_source_bytes: Option<String>,
    pub maximum_lexical_fallback_documents: Option<String>,
    pub maximum_wait_milliseconds: Option<u64>,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExecuteExactRetrievalInput {
    pub space_id: String,
    pub domain_id: String,
    pub query_mode: String,
    pub query_text: Option<String>,
    pub vector_components: Option<Vec<f32>>,
    pub embedding_type_id: Option<String>,
    pub embedding_definition_version_id: Option<String>,
    pub inference_profile_version_id: Option<String>,
    pub lexical_expression: Option<LexicalExpressionInput>,
    #[serde(default)]
    pub projection_ids: Vec<String>,
    pub index_id: Option<String>,
    pub index_version_id: Option<String>,
    pub limit: u32,
    pub minimum_score: Option<f64>,
    pub page_size: u32,
    pub freshness: String,
    pub coverage: String,
    pub accuracy: String,
    pub partial_results: String,
    pub budget: Option<RetrievalBudgetInput>,
    pub exact_revision: Option<String>,
    pub retrieval_request_id: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum LexicalExpressionInput {
    Term {
        value: String,
    },
    Phrase {
        value: String,
    },
    And {
        children: Vec<LexicalExpressionInput>,
    },
    Or {
        children: Vec<LexicalExpressionInput>,
    },
    Not {
        child: Box<LexicalExpressionInput>,
    },
    Field {
        lexical_field_id: String,
        child: Box<LexicalExpressionInput>,
    },
    Keyword {
        lexical_field_id: String,
        value: String,
    },
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ContinueExactRetrievalInput {
    pub retrieval_session_id: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum SearchProfileParameterInput {
    Scalar {
        value: serde_json::Value,
    },
    TypedVector {
        embedding_type_id: String,
        vector_components: Vec<f32>,
    },
}

#[derive(Debug, Clone, Default, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RetrievalExecutionLimitsInput {
    pub maximum_candidates_examined: Option<String>,
    pub maximum_vectors_scored: Option<String>,
    pub maximum_graph_start_nodes: Option<String>,
    pub maximum_nodes_loaded: Option<String>,
    pub maximum_edges_loaded: Option<String>,
    pub maximum_output_rows: Option<String>,
    pub maximum_retained_memory_bytes: Option<String>,
    pub maximum_traversal_depth: Option<u32>,
    pub maximum_execution_milliseconds: Option<u64>,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExecuteSearchProfileInput {
    pub space_id: String,
    pub domain_id: String,
    pub search_profile_id: String,
    pub search_profile_version_id: Option<String>,
    #[serde(default)]
    pub parameters: std::collections::HashMap<String, SearchProfileParameterInput>,
    pub exact_revision: Option<String>,
    pub retrieval_request_id: String,
    pub page_size: u32,
    pub execution_limits: Option<RetrievalExecutionLimitsInput>,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ContinueSearchProfileInput {
    pub search_profile_session_id: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RetrievalGraphEvidenceInfo {
    pub traversal_id: String,
    pub role: String,
    pub edge_type_id: String,
    pub depth: u32,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RetrievalResultPathEvidenceInfo {
    pub path_id: String,
    pub original_rank: u32,
    pub raw_score: f64,
    pub reciprocal_rank_contribution: f64,
    pub source_entity_id: String,
    pub graph_evidence: Vec<RetrievalGraphEvidenceInfo>,
    pub degraded: bool,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RetrievalFusionEvidenceInfo {
    pub algorithm: String,
    pub reciprocal_rank_constant: u32,
    pub contributing_path_ids: Vec<String>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RetrievalResultInfo {
    pub entity_kind: String,
    pub entity_id: String,
    pub score: f64,
    pub rank: u32,
    pub freshness: String,
    pub embedding_id: String,
    pub embedding_set_id: String,
    pub embedding_definition_version_id: String,
    pub index_id: String,
    pub index_version_id: String,
    pub index_generation_id: String,
    pub metric: String,
    pub raw_metric_value: f64,
    pub raw_metric_orientation: String,
    pub lexical_document_id: String,
    pub projection_id: String,
    pub ranking_algorithm: String,
    pub matched_lexical_field_ids: Vec<String>,
    pub path_evidence: Vec<RetrievalResultPathEvidenceInfo>,
    pub fusion_evidence: Option<RetrievalFusionEvidenceInfo>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RetrievalPathEvidenceInfo {
    pub path_id: String,
    pub kind: String,
    pub index_id: String,
    pub index_version_id: String,
    pub index_generation_id: String,
    pub base_revision: Option<String>,
    pub searchable_revision: Option<String>,
    pub durable_revision: Option<String>,
    pub statistics_revision: Option<String>,
    pub fallback: String,
    pub missing_derived_data: String,
    pub outstanding_work: String,
    pub partial: bool,
    pub truncated: bool,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RetrievalPageInfo {
    pub results: Vec<RetrievalResultInfo>,
    pub requested_revision: Option<String>,
    pub served_revision: Option<String>,
    pub visible_revision: Option<String>,
    pub requested_coverage: String,
    pub achieved_coverage: String,
    pub requested_accuracy: String,
    pub achieved_accuracy: String,
    pub fallback: String,
    pub paths: Vec<RetrievalPathEvidenceInfo>,
    pub partial: bool,
    pub truncated: bool,
    pub candidates_examined: String,
    pub vectors_scored: String,
    pub authoritative_vector_bytes_read: String,
    pub pending_revisions_processed: String,
    pub lexical_documents_analyzed: String,
    pub lexical_source_bytes_read: String,
    pub postings_decoded: String,
    pub retained_memory_bytes: String,
    pub elapsed_milliseconds: String,
    pub has_more: bool,
    pub retrieval_session_id: Option<String>,
    pub search_profile_id: String,
    pub search_profile_version_id: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExplainRetrievalOperatorInfo {
    pub operator_id: String,
    pub kind: String,
    pub estimated_items: String,
    pub estimated_bytes: String,
    pub properties: std::collections::HashMap<String, String>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExplainRetrievalInfo {
    pub operators: Vec<ExplainRetrievalOperatorInfo>,
    pub preconditions: Vec<ExplainRetrievalPreconditionInfo>,
    pub requested_coverage: String,
    pub requested_accuracy: String,
    pub planned_fallback: String,
    pub resolved_index_id: String,
    pub resolved_index_version_id: String,
    pub resolved_embedding_definition_version_id: String,
    pub resolved_inference_profile_version_id: String,
    pub provider_invocation_required_at_execution: bool,
    pub executable_in_selected_transaction: bool,
    pub resolved_search_profile_id: String,
    pub resolved_search_profile_version_id: String,
    pub resolved_search_profile_structural_fingerprint_hex: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExplainRetrievalPreconditionInfo {
    pub code: String,
    pub description: String,
    pub satisfied: bool,
}

#[tauri::command]
pub async fn client_execute_exact_retrieval(
    state: State<'_, AppState>,
    input: ExecuteExactRetrievalInput,
) -> Result<RetrievalPageInfo, ConsoleCommandError> {
    let request = build_request(input)?;
    let mut pager = RetrievalPager::new(request).map_err(sdk_error)?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let session_id = mycel_sdk::new_operation_id();
    {
        let mut pages = state.retrieval_pages.write().await;
        if pages.len() >= MAXIMUM_LOCAL_RETRIEVAL_SESSIONS {
            return Err(validation_error(
                "Local retrieval session capacity is exhausted",
            ));
        }
        pages.insert(session_id.clone(), None);
    }
    let response = match pager.next(&mut session._data_client).await {
        Ok(response) => response,
        Err(err) => {
            state.retrieval_pages.write().await.remove(&session_id);
            return Err(sdk_error(err));
        }
    };
    let retained_session_id = if pager.done() {
        state.retrieval_pages.write().await.remove(&session_id);
        None
    } else {
        state
            .retrieval_pages
            .write()
            .await
            .insert(session_id.clone(), Some(pager));
        Some(session_id)
    };
    Ok(page_info(response, retained_session_id))
}

#[tauri::command]
pub async fn client_continue_exact_retrieval(
    state: State<'_, AppState>,
    input: ContinueExactRetrievalInput,
) -> Result<RetrievalPageInfo, ConsoleCommandError> {
    let session_id = required(&input.retrieval_session_id, "retrieval session id")?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let mut pager = {
        let mut pages = state.retrieval_pages.write().await;
        pages
            .get_mut(&session_id)
            .and_then(Option::take)
            .ok_or_else(|| validation_error("Retrieval continuation is unavailable or expired"))?
    };
    match pager.next(&mut session._data_client).await {
        Ok(response) => {
            let next_session_id = if pager.done() {
                state.retrieval_pages.write().await.remove(&session_id);
                None
            } else {
                state
                    .retrieval_pages
                    .write()
                    .await
                    .insert(session_id.clone(), Some(pager));
                Some(session_id)
            };
            Ok(page_info(response, next_session_id))
        }
        Err(err) => {
            state
                .retrieval_pages
                .write()
                .await
                .insert(session_id, Some(pager));
            Err(sdk_error(err))
        }
    }
}

#[tauri::command]
pub async fn client_cancel_exact_retrieval(
    state: State<'_, AppState>,
    input: ContinueExactRetrievalInput,
) -> Result<(), ConsoleCommandError> {
    let session_id = required(&input.retrieval_session_id, "retrieval session id")?;
    state.retrieval_pages.write().await.remove(&session_id);
    Ok(())
}

#[tauri::command]
pub async fn client_explain_exact_retrieval(
    state: State<'_, AppState>,
    input: ExecuteExactRetrievalInput,
) -> Result<ExplainRetrievalInfo, ConsoleCommandError> {
    let request = build_request(input)?;
    let explain = ExplainRetrievalRequest {
        scope: request.scope,
        read_context: request.read_context,
        retrieval: request.retrieval,
    };
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let response = session
        ._data_client
        .explain_retrieval(explain)
        .await
        .map_err(sdk_error)?;
    let requested_policy = response.requested_policy.unwrap_or_default();
    Ok(ExplainRetrievalInfo {
        operators: response.operators.into_iter().map(operator_info).collect(),
        preconditions: response
            .preconditions
            .into_iter()
            .map(|value| ExplainRetrievalPreconditionInfo {
                code: value.code,
                description: value.description,
                satisfied: value.satisfied,
            })
            .collect(),
        requested_coverage: enum_name::<IndexCoveragePolicy>(requested_policy.coverage),
        requested_accuracy: enum_name::<AccuracyPolicy>(requested_policy.accuracy),
        planned_fallback: enum_name::<RetrievalFallback>(response.planned_fallback),
        resolved_index_id: response.resolved_index_id,
        resolved_index_version_id: response.resolved_index_version_id,
        resolved_embedding_definition_version_id: response.resolved_embedding_definition_version_id,
        resolved_inference_profile_version_id: response.resolved_inference_profile_version_id,
        provider_invocation_required_at_execution: response
            .provider_invocation_required_at_execution,
        executable_in_selected_transaction: response.executable_in_selected_transaction,
        resolved_search_profile_id: response.resolved_search_profile_id,
        resolved_search_profile_version_id: response.resolved_search_profile_version_id,
        resolved_search_profile_structural_fingerprint_hex: hex_bytes(
            &response.resolved_search_profile_structural_fingerprint,
        ),
    })
}

#[tauri::command]
pub async fn client_execute_search_profile(
    state: State<'_, AppState>,
    input: ExecuteSearchProfileInput,
) -> Result<RetrievalPageInfo, ConsoleCommandError> {
    let request = build_profile_request(input)?;
    let mut pager = SearchProfilePager::new(request).map_err(sdk_error)?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let session_id = mycel_sdk::new_operation_id();
    {
        let mut pages = state.search_profile_pages.write().await;
        if pages.len() >= MAXIMUM_LOCAL_RETRIEVAL_SESSIONS {
            return Err(validation_error(
                "Local search profile session capacity is exhausted",
            ));
        }
        pages.insert(session_id.clone(), None);
    }
    let response = match pager.next(&mut session._data_client).await {
        Ok(value) => value,
        Err(err) => {
            state.search_profile_pages.write().await.remove(&session_id);
            return Err(sdk_error(err));
        }
    };
    let retained = if pager.done() {
        state.search_profile_pages.write().await.remove(&session_id);
        None
    } else {
        state
            .search_profile_pages
            .write()
            .await
            .insert(session_id.clone(), Some(pager));
        Some(session_id)
    };
    Ok(profile_page_info(response, retained))
}

#[tauri::command]
pub async fn client_continue_search_profile(
    state: State<'_, AppState>,
    input: ContinueSearchProfileInput,
) -> Result<RetrievalPageInfo, ConsoleCommandError> {
    let session_id = required(
        &input.search_profile_session_id,
        "search profile session id",
    )?;
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let mut pager = {
        let mut pages = state.search_profile_pages.write().await;
        pages
            .get_mut(&session_id)
            .and_then(Option::take)
            .ok_or_else(|| {
                validation_error("Search profile continuation is unavailable or expired")
            })?
    };
    match pager.next(&mut session._data_client).await {
        Ok(response) => {
            let retained = if pager.done() {
                state.search_profile_pages.write().await.remove(&session_id);
                None
            } else {
                state
                    .search_profile_pages
                    .write()
                    .await
                    .insert(session_id.clone(), Some(pager));
                Some(session_id)
            };
            Ok(profile_page_info(response, retained))
        }
        Err(err) => {
            state.search_profile_pages.write().await.remove(&session_id);
            Err(sdk_error(err))
        }
    }
}

#[tauri::command]
pub async fn client_cancel_search_profile(
    state: State<'_, AppState>,
    input: ContinueSearchProfileInput,
) -> Result<(), ConsoleCommandError> {
    let session_id = required(
        &input.search_profile_session_id,
        "search profile session id",
    )?;
    state.search_profile_pages.write().await.remove(&session_id);
    Ok(())
}

#[tauri::command]
pub async fn client_explain_search_profile(
    state: State<'_, AppState>,
    input: ExecuteSearchProfileInput,
) -> Result<ExplainRetrievalInfo, ConsoleCommandError> {
    let request = build_profile_request(input)?;
    let explain = mycel_sdk::proto::client::v1::ExplainSearchProfileRequest {
        scope: request.scope,
        read_context: request.read_context,
        search_profile_id: request.search_profile_id,
        search_profile_version_id: request.search_profile_version_id,
        parameters: request.parameters,
        execution_limits: request.execution_limits,
    };
    let mut admin = state.admin.write().await;
    let session = admin
        .as_mut()
        .ok_or_else(|| validation_error("Not authenticated"))?;
    let response = session
        ._data_client
        .explain_search_profile(explain)
        .await
        .map_err(sdk_error)?;
    let policy = response.requested_policy.unwrap_or_default();
    Ok(ExplainRetrievalInfo {
        operators: response.operators.into_iter().map(operator_info).collect(),
        preconditions: response
            .preconditions
            .into_iter()
            .map(|value| ExplainRetrievalPreconditionInfo {
                code: value.code,
                description: value.description,
                satisfied: value.satisfied,
            })
            .collect(),
        requested_coverage: enum_name::<IndexCoveragePolicy>(policy.coverage),
        requested_accuracy: enum_name::<AccuracyPolicy>(policy.accuracy),
        planned_fallback: enum_name::<RetrievalFallback>(response.planned_fallback),
        resolved_index_id: String::new(),
        resolved_index_version_id: String::new(),
        resolved_embedding_definition_version_id: String::new(),
        resolved_inference_profile_version_id: String::new(),
        provider_invocation_required_at_execution: response
            .provider_invocation_required_at_execution,
        executable_in_selected_transaction: response.executable_in_selected_transaction,
        resolved_search_profile_id: response.resolved_search_profile_id,
        resolved_search_profile_version_id: response.resolved_search_profile_version_id,
        resolved_search_profile_structural_fingerprint_hex: hex_bytes(
            &response.resolved_search_profile_structural_fingerprint,
        ),
    })
}

fn build_profile_request(
    input: ExecuteSearchProfileInput,
) -> Result<mycel_sdk::proto::client::v1::ExecuteSearchProfileRequest, ConsoleCommandError> {
    let space_id = required(&input.space_id, "space id")?;
    let domain_id = required(&input.domain_id, "domain id")?;
    let read_context = match input.exact_revision.as_deref().map(str::trim) {
        Some(value) if !value.is_empty() => {
            let revision = DomainRevision::new(domain_id.clone(), value).map_err(sdk_error)?;
            Some(exact_read_context(&revision).map_err(sdk_error)?)
        }
        _ => Some(latest_read_context()),
    };
    let mut parameters = std::collections::HashMap::new();
    for (name, value) in input.parameters {
        let name = required(&name, "profile parameter name")?;
        let value = match value {
            SearchProfileParameterInput::Scalar { value } => {
                mycel_sdk::search_profile_parameter(json_value(value)?)
            }
            SearchProfileParameterInput::TypedVector {
                embedding_type_id,
                vector_components,
            } => mycel_sdk::search_profile_vector_parameter(embedding_type_id, &vector_components)
                .map_err(sdk_error)?,
        };
        parameters.insert(name, value);
    }
    let limits = input.execution_limits.map(execution_limits).transpose()?;
    mycel_sdk::search_profile_request(SearchProfileExecutionOptions {
        scope: ResourceScope {
            space_id,
            domain_id,
        },
        read_context,
        search_profile_id: required(&input.search_profile_id, "search profile id")?,
        search_profile_version_id: input.search_profile_version_id.unwrap_or_default(),
        parameters,
        retrieval_request_id: required(&input.retrieval_request_id, "retrieval request id")?,
        page_size: input.page_size,
        execution_limits: limits,
    })
    .map_err(sdk_error)
}

pub(super) fn execution_limits(
    input: RetrievalExecutionLimitsInput,
) -> Result<mycel_sdk::proto::common::v1::RetrievalExecutionLimits, ConsoleCommandError> {
    RetrievalExecutionLimitOptions {
        maximum_candidates_examined: parse_labeled_optional_u64(
            input.maximum_candidates_examined,
            "maximum candidates examined",
        )?,
        maximum_vectors_scored: parse_labeled_optional_u64(
            input.maximum_vectors_scored,
            "maximum vectors scored",
        )?,
        maximum_graph_start_nodes: parse_labeled_optional_u64(
            input.maximum_graph_start_nodes,
            "maximum graph start nodes",
        )?,
        maximum_nodes_loaded: parse_labeled_optional_u64(
            input.maximum_nodes_loaded,
            "maximum nodes loaded",
        )?,
        maximum_edges_loaded: parse_labeled_optional_u64(
            input.maximum_edges_loaded,
            "maximum edges loaded",
        )?,
        maximum_output_rows: parse_labeled_optional_u64(
            input.maximum_output_rows,
            "maximum output rows",
        )?,
        maximum_retained_memory_bytes: parse_labeled_optional_u64(
            input.maximum_retained_memory_bytes,
            "maximum retained memory bytes",
        )?,
        maximum_traversal_depth: input.maximum_traversal_depth,
        maximum_execution_time: input
            .maximum_execution_milliseconds
            .map(std::time::Duration::from_millis),
        ..Default::default()
    }
    .to_proto()
    .map_err(sdk_error)
}

fn parse_labeled_optional_u64(
    value: Option<String>,
    label: &str,
) -> Result<Option<u64>, ConsoleCommandError> {
    value
        .map(|value| {
            value
                .trim()
                .parse::<u64>()
                .map_err(|_| validation_error(format!("{label} must be an unsigned integer")))
        })
        .transpose()
}

pub(super) fn json_value(
    value: serde_json::Value,
) -> Result<prost_types::Value, ConsoleCommandError> {
    use prost_types::value::Kind;
    let kind = match value {
        serde_json::Value::Null => Kind::NullValue(0),
        serde_json::Value::Bool(value) => Kind::BoolValue(value),
        serde_json::Value::Number(value) => Kind::NumberValue(
            value
                .as_f64()
                .ok_or_else(|| validation_error("Profile numeric parameter is out of range"))?,
        ),
        serde_json::Value::String(value) => Kind::StringValue(value),
        serde_json::Value::Array(values) => Kind::ListValue(prost_types::ListValue {
            values: values
                .into_iter()
                .map(json_value)
                .collect::<Result<Vec<_>, _>>()?,
        }),
        serde_json::Value::Object(values) => Kind::StructValue(prost_types::Struct {
            fields: values
                .into_iter()
                .map(|(key, value)| Ok((key, json_value(value)?)))
                .collect::<Result<_, ConsoleCommandError>>()?,
        }),
    };
    Ok(prost_types::Value { kind: Some(kind) })
}

fn profile_page_info(
    response: mycel_sdk::proto::client::v1::ExecuteSearchProfileResponse,
    session_id: Option<String>,
) -> RetrievalPageInfo {
    let profile_id = response.search_profile_id.clone();
    let version_id = response.search_profile_version_id.clone();
    let mut page = page_info(
        ExecuteRetrievalResponse {
            results: response.results,
            read_evidence: response.read_evidence,
            execution_statistics: response.execution_statistics,
            next_page: response.next_page,
        },
        session_id,
    );
    page.search_profile_id = profile_id;
    page.search_profile_version_id = version_id;
    page
}

fn build_request(
    input: ExecuteExactRetrievalInput,
) -> Result<mycel_sdk::proto::client::v1::ExecuteRetrievalRequest, ConsoleCommandError> {
    let space_id = required(&input.space_id, "space id")?;
    let domain_id = required(&input.domain_id, "domain id")?;
    let definition_id = input
        .embedding_definition_version_id
        .unwrap_or_default()
        .trim()
        .to_owned();
    let read_context = match input.exact_revision.as_deref().map(str::trim) {
        Some(value) if !value.is_empty() => {
            let revision = DomainRevision::new(domain_id.clone(), value).map_err(sdk_error)?;
            Some(exact_read_context(&revision).map_err(sdk_error)?)
        }
        _ => Some(latest_read_context()),
    };
    let policy = RetrievalPolicyOptions {
        freshness: parse_freshness(&input.freshness)?,
        coverage: parse_coverage(&input.coverage)?,
        accuracy: parse_accuracy(&input.accuracy)?,
        partial_results: parse_partial(&input.partial_results)?,
        budget: input.budget.map(parse_budget).transpose()?,
    };
    if input.query_mode == "lexical" {
        let expression = input
            .lexical_expression
            .ok_or_else(|| validation_error("Typed lexical expression is required"))?;
        return lexical_request(LexicalRetrievalOptions {
            scope: ResourceScope {
                space_id,
                domain_id,
            },
            read_context,
            population: LexicalPopulationOptions {
                index_id: input.index_id.unwrap_or_default(),
                index_version_id: input.index_version_id.unwrap_or_default(),
                projection_ids: input.projection_ids,
                eligible_entities: Vec::new(),
            },
            expression: build_lexical_expression(expression)?,
            ranking: LexicalRankingOptions::default(),
            limit: input.limit,
            minimum_score: input.minimum_score,
            policy,
            retrieval_request_id: required(&input.retrieval_request_id, "retrieval request id")?,
            page_size: input.page_size,
        })
        .map_err(sdk_error);
    }
    let options = VectorRetrievalOptions {
        scope: ResourceScope {
            space_id,
            domain_id,
        },
        read_context,
        population: VectorPopulationOptions {
            index_id: input.index_id.unwrap_or_default(),
            index_version_id: input.index_version_id.unwrap_or_default(),
            embedding_definition_version_ids: if definition_id.is_empty() {
                Vec::new()
            } else {
                vec![definition_id.clone()]
            },
            eligible_entities: Vec::new(),
        },
        limit: input.limit,
        minimum_score: input.minimum_score,
        policy,
        retrieval_request_id: required(&input.retrieval_request_id, "retrieval request id")?,
        page_size: input.page_size,
    };
    match input.query_mode.as_str() {
        "typedVector" => {
            let components = input
                .vector_components
                .ok_or_else(|| validation_error("Typed vector components are required"))?;
            let raw = mycel_sdk::encode_float32_le(&components).map_err(sdk_error)?;
            typed_vector_request(
                options,
                required(
                    input.embedding_type_id.as_deref().unwrap_or_default(),
                    "embedding type id",
                )?,
                raw,
            )
            .map_err(sdk_error)
        }
        "naturalLanguage" => natural_language_request(
            options,
            required(
                input.query_text.as_deref().unwrap_or_default(),
                "query text",
            )?,
            required(&definition_id, "embedding definition version id")?,
            required(
                input
                    .inference_profile_version_id
                    .as_deref()
                    .unwrap_or_default(),
                "inference profile version id",
            )?,
        )
        .map_err(sdk_error),
        _ => Err(validation_error("Query mode is invalid")),
    }
}

fn build_lexical_expression(
    input: LexicalExpressionInput,
) -> Result<mycel_sdk::proto::common::v1::LexicalExpression, ConsoleCommandError> {
    match input {
        LexicalExpressionInput::Term { value } => lexical_term(value).map_err(sdk_error),
        LexicalExpressionInput::Phrase { value } => lexical_phrase(value).map_err(sdk_error),
        LexicalExpressionInput::And { children } => lexical_and(
            children
                .into_iter()
                .map(build_lexical_expression)
                .collect::<Result<Vec<_>, _>>()?,
        )
        .map_err(sdk_error),
        LexicalExpressionInput::Or { children } => lexical_or(
            children
                .into_iter()
                .map(build_lexical_expression)
                .collect::<Result<Vec<_>, _>>()?,
        )
        .map_err(sdk_error),
        LexicalExpressionInput::Not { child } => {
            lexical_not(build_lexical_expression(*child)?).map_err(sdk_error)
        }
        LexicalExpressionInput::Field {
            lexical_field_id,
            child,
        } => lexical_field(lexical_field_id, build_lexical_expression(*child)?).map_err(sdk_error),
        LexicalExpressionInput::Keyword {
            lexical_field_id,
            value,
        } => lexical_keyword(lexical_field_id, value).map_err(sdk_error),
    }
}

fn parse_budget(input: RetrievalBudgetInput) -> Result<CoverageBudgetOptions, ConsoleCommandError> {
    Ok(CoverageBudgetOptions {
        maximum_pending_revision_span: parse_optional_u64(input.maximum_pending_revision_span)?,
        maximum_pending_exact_vectors: parse_optional_u64(input.maximum_pending_exact_vectors)?,
        maximum_full_fallback_population: parse_optional_u64(
            input.maximum_full_fallback_population,
        )?,
        maximum_authoritative_vector_bytes: parse_optional_u64(
            input.maximum_authoritative_vector_bytes,
        )?,
        maximum_working_memory_bytes: parse_optional_u64(input.maximum_working_memory_bytes)?,
        maximum_query_local_lexical_documents: parse_optional_u64(
            input.maximum_query_local_lexical_documents,
        )?,
        maximum_lexical_source_bytes: parse_optional_u64(input.maximum_lexical_source_bytes)?,
        maximum_lexical_fallback_documents: parse_optional_u64(
            input.maximum_lexical_fallback_documents,
        )?,
        maximum_wait: input
            .maximum_wait_milliseconds
            .map(std::time::Duration::from_millis),
    })
}

fn parse_optional_u64(value: Option<String>) -> Result<Option<u64>, ConsoleCommandError> {
    value
        .map(|value| {
            value
                .trim()
                .parse::<u64>()
                .map_err(|_| validation_error("Retrieval budget must be an unsigned decimal"))
        })
        .transpose()
}

fn parse_freshness(value: &str) -> Result<FreshnessPolicy, ConsoleCommandError> {
    match value {
        "currentOnly" => Ok(FreshnessPolicy::CurrentOnly),
        "allowStale" => Ok(FreshnessPolicy::AllowStale),
        _ => Err(validation_error("Freshness policy is invalid")),
    }
}

fn parse_coverage(value: &str) -> Result<IndexCoveragePolicy, ConsoleCommandError> {
    match value {
        "indexOnly" => Ok(IndexCoveragePolicy::IndexOnly),
        "snapshotComplete" => Ok(IndexCoveragePolicy::SnapshotComplete),
        "waitForIndex" => Ok(IndexCoveragePolicy::WaitForIndex),
        _ => Err(validation_error("Coverage policy is invalid")),
    }
}

fn parse_accuracy(value: &str) -> Result<AccuracyPolicy, ConsoleCommandError> {
    match value {
        "exact" => Ok(AccuracyPolicy::Exact),
        "approximate" => Ok(AccuracyPolicy::Approximate),
        "auto" => Ok(AccuracyPolicy::Auto),
        _ => Err(validation_error("Accuracy policy is invalid")),
    }
}

fn parse_partial(value: &str) -> Result<PartialResultPolicy, ConsoleCommandError> {
    match value {
        "disallow" => Ok(PartialResultPolicy::Disallow),
        "allow" => Ok(PartialResultPolicy::Allow),
        _ => Err(validation_error("Partial-result policy is invalid")),
    }
}

fn page_info(
    response: mycel_sdk::proto::client::v1::ExecuteRetrievalResponse,
    retrieval_session_id: Option<String>,
) -> RetrievalPageInfo {
    let evidence = response.read_evidence.unwrap_or_default();
    let paths: Vec<_> = evidence.access_paths.into_iter().map(path_info).collect();
    let fallback = paths
        .iter()
        .find(|path| path.fallback != "None" && path.fallback != "Unspecified")
        .map(|path| path.fallback.clone())
        .unwrap_or_else(|| "None".into());
    let statistics = response.execution_statistics.unwrap_or_default();
    let requested_policy = evidence.requested_policy.unwrap_or_default();
    let achieved_policy = evidence.achieved_policy.unwrap_or_default();
    RetrievalPageInfo {
        results: response.results.into_iter().map(result_info).collect(),
        requested_revision: revision_string(evidence.requested_revision),
        served_revision: revision_string(evidence.served_revision),
        visible_revision: revision_string(evidence.visible_revision),
        requested_coverage: enum_name::<IndexCoveragePolicy>(requested_policy.coverage),
        achieved_coverage: enum_name::<IndexCoveragePolicy>(achieved_policy.coverage),
        requested_accuracy: enum_name::<AccuracyPolicy>(requested_policy.accuracy),
        achieved_accuracy: enum_name::<AccuracyPolicy>(achieved_policy.accuracy),
        fallback,
        paths,
        partial: evidence.partial,
        truncated: evidence.truncated,
        candidates_examined: statistics.candidates_examined.to_string(),
        vectors_scored: statistics.vectors_scored.to_string(),
        authoritative_vector_bytes_read: statistics.authoritative_vector_bytes_read.to_string(),
        pending_revisions_processed: statistics.pending_revisions_processed.to_string(),
        lexical_documents_analyzed: statistics.lexical_documents_analyzed.to_string(),
        lexical_source_bytes_read: statistics.lexical_source_bytes_read.to_string(),
        postings_decoded: statistics.postings_decoded.to_string(),
        retained_memory_bytes: statistics.retained_memory_bytes.to_string(),
        elapsed_milliseconds: duration_millis(statistics.elapsed),
        has_more: retrieval_session_id.is_some(),
        retrieval_session_id,
        search_profile_id: String::new(),
        search_profile_version_id: String::new(),
    }
}

fn result_info(value: RetrievalResult) -> RetrievalResultInfo {
    let entity = value.entity.unwrap_or_default();
    let vector = value.vector_evidence.unwrap_or_default();
    let lexical = value.lexical_evidence.unwrap_or_default();
    RetrievalResultInfo {
        entity_kind: enum_name::<mycel_sdk::proto::common::v1::EntityKind>(entity.entity_kind),
        entity_id: entity.entity_id,
        score: value.score,
        rank: value.rank,
        freshness: enum_name::<mycel_sdk::proto::common::v1::Freshness>(value.freshness),
        embedding_id: vector.embedding_id,
        embedding_set_id: vector.embedding_set_id,
        embedding_definition_version_id: vector.embedding_definition_version_id,
        index_id: vector.index_id,
        index_version_id: vector.index_version_id,
        index_generation_id: vector.index_generation_id,
        metric: enum_name::<mycel_sdk::proto::common::v1::VectorMetric>(vector.metric),
        raw_metric_value: vector.raw_metric_value,
        raw_metric_orientation: enum_name::<mycel_sdk::proto::common::v1::MetricOrientation>(
            vector.raw_metric_orientation,
        ),
        lexical_document_id: lexical.lexical_document_id,
        projection_id: lexical.projection_id,
        ranking_algorithm: enum_name::<mycel_sdk::proto::common::v1::LexicalRankingAlgorithm>(
            lexical.ranking_algorithm,
        ),
        matched_lexical_field_ids: lexical.matched_lexical_field_ids,
        path_evidence: value
            .path_evidence
            .into_iter()
            .map(|path| {
                let source = path.source_entity.unwrap_or_default();
                RetrievalResultPathEvidenceInfo {
                    path_id: path.path_id,
                    original_rank: path.original_rank,
                    raw_score: path.raw_score,
                    reciprocal_rank_contribution: path.reciprocal_rank_contribution,
                    source_entity_id: source.entity_id,
                    graph_evidence: path
                        .graph_evidence
                        .into_iter()
                        .map(|graph| RetrievalGraphEvidenceInfo {
                            traversal_id: graph.traversal_id,
                            role: enum_name::<
                                mycel_sdk::proto::client::v1::ComposedRetrievalGraphRole,
                            >(graph.role),
                            edge_type_id: graph.edge_type_id,
                            depth: graph.depth,
                        })
                        .collect(),
                    degraded: path.degraded,
                }
            })
            .collect(),
        fusion_evidence: value
            .fusion_evidence
            .map(|fusion| RetrievalFusionEvidenceInfo {
                algorithm: enum_name::<
                    mycel_sdk::proto::client::v1::ComposedRetrievalFusionAlgorithm,
                >(fusion.algorithm),
                reciprocal_rank_constant: fusion.reciprocal_rank_constant,
                contributing_path_ids: fusion.contributing_path_ids,
            }),
    }
}

fn path_info(value: RetrievalPathEvidence) -> RetrievalPathEvidenceInfo {
    RetrievalPathEvidenceInfo {
        path_id: value.path_id,
        kind: enum_name::<mycel_sdk::proto::common::v1::RetrievalAccessPathKind>(value.kind),
        index_id: value.index_id,
        index_version_id: value.index_version_id,
        index_generation_id: value.index_generation_id,
        base_revision: revision_string(value.base_revision),
        searchable_revision: revision_string(value.searchable_revision),
        durable_revision: revision_string(value.durable_revision),
        statistics_revision: revision_string(value.statistics_revision),
        fallback: enum_name::<RetrievalFallback>(value.fallback),
        missing_derived_data: value.missing_derived_data.to_string(),
        outstanding_work: value.outstanding_work.to_string(),
        partial: value.partial,
        truncated: value.truncated,
    }
}

fn operator_info(value: RetrievalPlanOperator) -> ExplainRetrievalOperatorInfo {
    ExplainRetrievalOperatorInfo {
        operator_id: value.operator_id,
        kind: enum_name::<mycel_sdk::proto::client::v1::RetrievalPlanOperatorKind>(value.kind),
        estimated_items: value.estimated_items.to_string(),
        estimated_bytes: value.estimated_bytes.to_string(),
        properties: value.properties,
    }
}

fn revision_string(value: Option<mycel_sdk::proto::common::v1::DomainRevision>) -> Option<String> {
    value.map(|value| value.revision.to_string())
}

fn hex_bytes(value: &[u8]) -> String {
    value.iter().map(|value| format!("{value:02x}")).collect()
}

fn duration_millis(value: Option<prost_types::Duration>) -> String {
    value
        .map(|value| {
            let millis = i128::from(value.seconds) * 1000 + i128::from(value.nanos) / 1_000_000;
            millis.to_string()
        })
        .unwrap_or_default()
}

fn enum_name<T>(value: i32) -> String
where
    T: TryFrom<i32> + std::fmt::Debug,
{
    T::try_from(value)
        .map(|value| format!("{value:?}"))
        .unwrap_or_else(|_| format!("Unknown({value})"))
}

fn required(value: &str, label: &str) -> Result<String, ConsoleCommandError> {
    let value = value.trim();
    if value.is_empty() {
        Err(validation_error(format!("{label} is required")))
    } else {
        Ok(value.to_owned())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use mycel_sdk::proto::client::v1::{retrieval_spec, vector_query_input};

    fn input() -> ExecuteExactRetrievalInput {
        ExecuteExactRetrievalInput {
            space_id: "space-1".into(),
            domain_id: "domain-1".into(),
            query_mode: "typedVector".into(),
            query_text: None,
            vector_components: Some(vec![1.0, -0.0]),
            embedding_type_id: Some("type-1".into()),
            embedding_definition_version_id: None,
            inference_profile_version_id: None,
            lexical_expression: None,
            projection_ids: Vec::new(),
            index_id: Some("index-1".into()),
            index_version_id: None,
            limit: 10,
            minimum_score: None,
            page_size: 5,
            freshness: "currentOnly".into(),
            coverage: "indexOnly".into(),
            accuracy: "exact".into(),
            partial_results: "disallow".into(),
            budget: None,
            exact_revision: None,
            retrieval_request_id: "request-1".into(),
        }
    }

    #[test]
    fn accuracy_inputs_are_typed_and_fail_closed() {
        assert_eq!(parse_accuracy("exact").unwrap(), AccuracyPolicy::Exact);
        assert_eq!(
            parse_accuracy("approximate").unwrap(),
            AccuracyPolicy::Approximate
        );
        assert_eq!(parse_accuracy("auto").unwrap(), AccuracyPolicy::Auto);
        assert!(parse_accuracy("caller-effort").is_err());
    }

    #[test]
    fn typed_vector_input_is_encoded_inside_tauri_as_exact_float32() {
        let request = build_request(input()).unwrap();
        let retrieval_spec::Retrieval::Vector(vector) =
            request.retrieval.unwrap().retrieval.unwrap()
        else {
            panic!("expected vector input")
        };
        let vector_query_input::QueryInput::TypedVector(query) =
            vector.query.unwrap().query_input.unwrap()
        else {
            panic!("expected typed vector input")
        };
        let mut expected = Vec::new();
        expected.extend_from_slice(&1.0f32.to_le_bytes());
        expected.extend_from_slice(&(-0.0f32).to_le_bytes());
        assert_eq!(query.vector_float32_le, expected);
    }

    #[test]
    fn typed_lexical_input_builds_without_inference_payloads() {
        let mut value = input();
        value.query_mode = "lexical".into();
        value.vector_components = None;
        value.embedding_type_id = None;
        value.projection_ids = vec!["projection-1".into()];
        value.lexical_expression = Some(LexicalExpressionInput::Field {
            lexical_field_id: "title".into(),
            child: Box::new(LexicalExpressionInput::Term {
                value: "graph".into(),
            }),
        });
        let request = build_request(value).unwrap();
        let retrieval_spec::Retrieval::Lexical(lexical) =
            request.retrieval.unwrap().retrieval.unwrap()
        else {
            panic!("expected lexical input")
        };
        assert_eq!(
            lexical.population.unwrap().projection_ids,
            vec!["projection-1"]
        );
        assert!(lexical.expression.is_some());
    }

    #[test]
    fn profile_request_keeps_typed_values_execution_only() {
        let input = ExecuteSearchProfileInput {
            space_id: "space-1".into(),
            domain_id: "domain-1".into(),
            search_profile_id: "profile-1".into(),
            search_profile_version_id: Some("version-1".into()),
            parameters: std::collections::HashMap::from([(
                "query".into(),
                SearchProfileParameterInput::Scalar {
                    value: serde_json::Value::String("private query".into()),
                },
            )]),
            exact_revision: Some("7".into()),
            retrieval_request_id: "request-1".into(),
            page_size: 5,
            execution_limits: Some(RetrievalExecutionLimitsInput {
                maximum_candidates_examined: Some("100".into()),
                ..Default::default()
            }),
        };
        let request = build_profile_request(input).unwrap();
        assert_eq!(request.search_profile_id, "profile-1");
        assert_eq!(request.search_profile_version_id, "version-1");
        assert_eq!(request.parameters.len(), 1);
        assert_eq!(
            request
                .execution_limits
                .unwrap()
                .maximum_candidates_examined,
            Some(100)
        );
        assert_eq!(
            request.read_context.unwrap().selector.unwrap(),
            mycel_sdk::proto::common::v1::read_context::Selector::ExactRevision(
                mycel_sdk::proto::common::v1::DomainRevision {
                    consistency_domain_id: "domain-1".into(),
                    revision: 7
                }
            )
        );
    }

    #[test]
    fn public_page_projection_contains_no_cursor_or_authorization_payload() {
        let page = page_info(Default::default(), Some("local-session".into()));
        let encoded = serde_json::to_string(&page).unwrap();
        assert!(!encoded.contains("pageToken"));
        assert!(!encoded.contains("authorizationRevision"));
        assert!(!encoded.contains("rawVector"));
        assert!(encoded.contains("retrievalSessionId"));
    }
}
