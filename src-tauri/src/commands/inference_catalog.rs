use std::collections::{HashMap, HashSet};

use mycel_sdk::proto::{
    admin::v1::{
        create_inference_catalog_version_request, inference_catalog_version,
        CreateInferenceCapabilityRequest, CreateInferenceCatalogVersionRequest,
        CreateInferenceEndpointRequest, CreateInferenceModelRequest,
        CreateInferencePriceDefinitionRequest, InferenceCapability, InferenceCapabilityVersion,
        InferenceCatalogModel, InferenceCatalogResourceKind, InferenceCatalogVersion,
        InferenceEndpoint, InferenceEndpointVersion, InferenceModelVersion,
        InferencePriceDefinition, InferencePriceDefinitionVersion,
        ListInferenceCapabilitiesRequest, ListInferenceCatalogVersionsRequest,
        ListInferenceEndpointsRequest, ListInferenceModelsRequest,
        ListInferencePriceDefinitionsRequest,
    },
    common::v1::{
        parameter_value, DiagnosticSeverity, InferenceBatchingMode, InferenceCredentialAuthType,
        InferenceModelKind, InferenceNetworkClass, InferenceOperation, InferencePrivacyClass,
        LongRunningOperation, OperationState, ParameterValue, ParameterValueType,
        ResourceLifecycle, ResourceReadiness, ResourceScope, StringList, TypedParameterDefinition,
        ValidationDiagnostic,
    },
};
use tauri::State;

use crate::state::{AdminSession, AppState};

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedInferenceCatalogScopeInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    pub resource_kind: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedInferenceCatalogVersionsInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    pub resource_kind: String,
    pub resource_id: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateManagedInferenceCatalogResourceInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    pub resource_kind: String,
    pub resource_id: String,
    pub key: String,
    pub display_name: String,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub labels: HashMap<String, String>,
    pub contract: ManagedInferenceCatalogContractInput,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateManagedInferenceCatalogVersionInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    pub resource_kind: String,
    pub resource_id: String,
    pub inference_catalog_version_id: String,
    pub contract: ManagedInferenceCatalogContractInput,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ManageInferenceCatalogVersionInput {
    #[serde(default)]
    pub space_id: String,
    #[serde(default)]
    pub domain_id: String,
    pub inference_catalog_version_id: String,
    pub action: String,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, Default, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedInferenceCatalogContractInput {
    pub endpoint: Option<InferenceEndpointVersionInput>,
    pub model: Option<InferenceModelVersionInput>,
    pub capability: Option<InferenceCapabilityVersionInput>,
    pub price_definition: Option<InferencePriceDefinitionVersionInput>,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceEndpointVersionInput {
    pub connector_type: String,
    pub endpoint_url: String,
    pub network_class: String,
    pub privacy_class: String,
    #[serde(default)]
    pub credential_auth_types: Vec<String>,
    #[serde(default)]
    pub parameter_definitions: Vec<CatalogParameterDefinitionInput>,
    #[serde(default)]
    pub resolved_parameters: HashMap<String, serde_json::Value>,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceModelVersionInput {
    pub contract_source_version_id: String,
    pub provider_model_name: String,
    #[serde(default)]
    pub input_modalities: Vec<String>,
    #[serde(default)]
    pub output_modalities: Vec<String>,
    #[serde(default)]
    pub context_tokens: String,
    #[serde(default)]
    pub maximum_output_tokens: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceCapabilityVersionInput {
    pub endpoint_version_id: String,
    pub model_version_id: String,
    pub operation: String,
    #[serde(default)]
    pub supports_json_mode: bool,
    #[serde(default)]
    pub supports_tool_calls: bool,
    pub batching_mode: String,
    #[serde(default)]
    pub maximum_batch_items: String,
    #[serde(default)]
    pub maximum_input_tokens: String,
    #[serde(default)]
    pub maximum_output_tokens: String,
    #[serde(default)]
    pub parameter_definitions: Vec<CatalogParameterDefinitionInput>,
    #[serde(default)]
    pub default_parameters: HashMap<String, serde_json::Value>,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InferencePriceDefinitionVersionInput {
    pub currency: String,
    pub capability_version_ids: Vec<String>,
    #[serde(default)]
    pub fixed_request_micros: String,
    #[serde(default)]
    pub batch_item_micros: String,
    #[serde(default)]
    pub input_micros_per_million_tokens: String,
    #[serde(default)]
    pub output_micros_per_million_tokens: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CatalogParameterDefinitionInput {
    pub name: String,
    #[serde(default)]
    pub display_name: String,
    #[serde(default)]
    pub description: String,
    pub value_type: String,
    #[serde(default)]
    pub required: bool,
    #[serde(default)]
    pub sensitive: bool,
    pub default_value: Option<serde_json::Value>,
    #[serde(default)]
    pub allowed_values: Vec<serde_json::Value>,
    #[serde(default)]
    pub minimum_number: String,
    #[serde(default)]
    pub maximum_number: String,
    #[serde(default)]
    pub maximum_length: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedInferenceCatalogResourceInfo {
    pub resource_kind: String,
    pub resource_id: String,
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
pub struct ManagedInferenceCatalogVersionInfo {
    pub inference_catalog_version_id: String,
    pub resource_kind: String,
    pub resource_id: String,
    pub version: String,
    pub space_id: String,
    pub domain_id: String,
    pub endpoint: Option<InferenceEndpointVersionInfo>,
    pub model: Option<InferenceModelVersionInfo>,
    pub capability: Option<InferenceCapabilityVersionInfo>,
    pub price_definition: Option<InferencePriceDefinitionVersionInfo>,
    pub resolved_dependencies: Vec<InferenceCatalogDependencyInfo>,
    pub lifecycle: String,
    pub readiness: String,
    pub diagnostics: Vec<InferenceCatalogDiagnosticInfo>,
    pub create_time: String,
    pub update_time: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceEndpointVersionInfo {
    pub connector_type: String,
    pub endpoint_url: String,
    pub network_class: String,
    pub privacy_class: String,
    pub credential_auth_types: Vec<String>,
    pub parameter_definitions: Vec<CatalogParameterDefinitionInfo>,
    pub resolved_parameters: HashMap<String, serde_json::Value>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceModelVersionInfo {
    pub kind: String,
    pub provider_model_name: String,
    pub input_modalities: Vec<String>,
    pub output_modalities: Vec<String>,
    pub context_tokens: String,
    pub maximum_output_tokens: String,
    pub embedding_type_id: String,
    pub preprocessing_contract_id: String,
    pub preprocessing_contract_version: String,
    pub preprocessing_ordered_steps: Vec<String>,
    pub preprocessing_parameters: HashMap<String, serde_json::Value>,
    pub output_embedding_type_id: String,
    pub output_schema_id: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceCapabilityVersionInfo {
    pub endpoint_version_id: String,
    pub model_version_id: String,
    pub operation: String,
    pub supports_json_mode: bool,
    pub supports_tool_calls: bool,
    pub batching_mode: String,
    pub maximum_batch_items: String,
    pub maximum_input_tokens: String,
    pub maximum_output_tokens: String,
    pub parameter_definitions: Vec<CatalogParameterDefinitionInfo>,
    pub default_parameters: HashMap<String, serde_json::Value>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferencePriceDefinitionVersionInfo {
    pub currency: String,
    pub capability_version_ids: Vec<String>,
    pub fixed_request_micros: String,
    pub batch_item_micros: String,
    pub input_micros_per_million_tokens: String,
    pub output_micros_per_million_tokens: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CatalogParameterDefinitionInfo {
    pub name: String,
    pub display_name: String,
    pub description: String,
    pub value_type: String,
    pub required: bool,
    pub sensitive: bool,
    pub default_value: Option<serde_json::Value>,
    pub allowed_values: Vec<serde_json::Value>,
    pub minimum_number: String,
    pub maximum_number: String,
    pub maximum_length: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceCatalogDependencyInfo {
    pub resource_type: String,
    pub resource_id: String,
    pub version_id: String,
    pub space_id: String,
    pub domain_id: String,
    pub dependency_kind: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceCatalogDiagnosticInfo {
    pub code: String,
    pub severity: String,
    pub path: String,
    pub message: String,
    pub metadata: HashMap<String, String>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ManagedInferenceCatalogMutationResponse {
    pub resource: Option<ManagedInferenceCatalogResourceInfo>,
    pub catalog_version: Option<ManagedInferenceCatalogVersionInfo>,
    pub operation: Option<InferenceCatalogOperationInfo>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceCatalogOperationInfo {
    pub operation_id: String,
    pub operation_type: String,
    pub state: String,
    pub logical_intent_revision: String,
}

#[tauri::command]
pub async fn admin_list_managed_inference_catalog_resources(
    input: ManagedInferenceCatalogScopeInput,
    state: State<'_, AppState>,
) -> Result<Vec<ManagedInferenceCatalogResourceInfo>, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let kind = parse_resource_kind(&input.resource_kind)?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    match kind {
        InferenceCatalogResourceKind::Endpoint => session
            ._client
            .list_all_inference_endpoints(Some(ListInferenceEndpointsRequest {
                scope: Some(scope),
                page_size: 100,
                ..Default::default()
            }))
            .await
            .map_err(|error| error.to_string())?
            .into_iter()
            .map(endpoint_resource_info)
            .collect(),
        InferenceCatalogResourceKind::Model => session
            ._client
            .list_all_inference_models(Some(ListInferenceModelsRequest {
                scope: Some(scope),
                page_size: 100,
                ..Default::default()
            }))
            .await
            .map_err(|error| error.to_string())?
            .into_iter()
            .map(model_resource_info)
            .collect(),
        InferenceCatalogResourceKind::Capability => session
            ._client
            .list_all_inference_capabilities(Some(ListInferenceCapabilitiesRequest {
                scope: Some(scope),
                page_size: 100,
                ..Default::default()
            }))
            .await
            .map_err(|error| error.to_string())?
            .into_iter()
            .map(capability_resource_info)
            .collect(),
        InferenceCatalogResourceKind::PriceDefinition => session
            ._client
            .list_all_inference_price_definitions(Some(ListInferencePriceDefinitionsRequest {
                scope: Some(scope),
                page_size: 100,
                ..Default::default()
            }))
            .await
            .map_err(|error| error.to_string())?
            .into_iter()
            .map(price_resource_info)
            .collect(),
        InferenceCatalogResourceKind::Unspecified => {
            Err("Inference catalog resource kind is required".to_string())
        }
    }
}

#[tauri::command]
pub async fn admin_create_managed_inference_catalog_resource(
    input: CreateManagedInferenceCatalogResourceInput,
    state: State<'_, AppState>,
) -> Result<ManagedInferenceCatalogMutationResponse, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let kind = parse_resource_kind(&input.resource_kind)?;
    let resource_id = required(&input.resource_id, "Inference catalog resource ID")?;
    let key = required(&input.key, "Inference catalog key")?;
    let display_name = required(&input.display_name, "Inference catalog display name")?;
    let idempotency_key = required(&input.idempotency_key, "Idempotency key")?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    match kind {
        InferenceCatalogResourceKind::Endpoint => {
            let response = session
                ._client
                .create_managed_inference_endpoint(CreateInferenceEndpointRequest {
                    scope: Some(scope),
                    inference_endpoint_id: resource_id,
                    key,
                    display_name,
                    description: input.description.trim().to_owned(),
                    initial_version: Some(endpoint_contract(input.contract)?),
                    labels: input.labels,
                    idempotency_key,
                })
                .await
                .map_err(|error| error.to_string())?;
            Ok(ManagedInferenceCatalogMutationResponse {
                resource: Some(endpoint_resource_info(
                    response.inference_endpoint.ok_or_else(|| {
                        "Create endpoint response did not include a resource".to_string()
                    })?,
                )?),
                catalog_version: Some(catalog_version_info(response.initial_version.ok_or_else(
                    || "Create endpoint response did not include an initial version".to_string(),
                )?)?),
                operation: None,
            })
        }
        InferenceCatalogResourceKind::Model => {
            let (model, source_id) = model_contract(input.contract)?;
            let response = session
                ._client
                .create_managed_inference_model(
                    CreateInferenceModelRequest {
                        scope: Some(scope),
                        inference_model_id: resource_id,
                        key,
                        display_name,
                        description: input.description.trim().to_owned(),
                        initial_version: Some(model),
                        labels: input.labels,
                        idempotency_key,
                    },
                    source_id,
                )
                .await
                .map_err(|error| error.to_string())?;
            Ok(ManagedInferenceCatalogMutationResponse {
                resource: Some(model_resource_info(response.inference_model.ok_or_else(
                    || "Create model response did not include a resource".to_string(),
                )?)?),
                catalog_version: Some(catalog_version_info(response.initial_version.ok_or_else(
                    || "Create model response did not include an initial version".to_string(),
                )?)?),
                operation: None,
            })
        }
        InferenceCatalogResourceKind::Capability => {
            let response = session
                ._client
                .create_managed_inference_capability(CreateInferenceCapabilityRequest {
                    scope: Some(scope),
                    inference_capability_id: resource_id,
                    key,
                    display_name,
                    description: input.description.trim().to_owned(),
                    initial_version: Some(capability_contract(input.contract)?),
                    labels: input.labels,
                    idempotency_key,
                })
                .await
                .map_err(|error| error.to_string())?;
            Ok(ManagedInferenceCatalogMutationResponse {
                resource: Some(capability_resource_info(
                    response.inference_capability.ok_or_else(|| {
                        "Create capability response did not include a resource".to_string()
                    })?,
                )?),
                catalog_version: Some(catalog_version_info(response.initial_version.ok_or_else(
                    || "Create capability response did not include an initial version".to_string(),
                )?)?),
                operation: None,
            })
        }
        InferenceCatalogResourceKind::PriceDefinition => {
            let response = session
                ._client
                .create_managed_inference_price_definition(CreateInferencePriceDefinitionRequest {
                    scope: Some(scope),
                    inference_price_definition_id: resource_id,
                    key,
                    display_name,
                    description: input.description.trim().to_owned(),
                    initial_version: Some(price_contract(input.contract)?),
                    labels: input.labels,
                    idempotency_key,
                })
                .await
                .map_err(|error| error.to_string())?;
            Ok(ManagedInferenceCatalogMutationResponse {
                resource: Some(price_resource_info(
                    response.inference_price_definition.ok_or_else(|| {
                        "Create price definition response did not include a resource".to_string()
                    })?,
                )?),
                catalog_version: Some(catalog_version_info(response.initial_version.ok_or_else(
                    || {
                        "Create price definition response did not include an initial version"
                            .to_string()
                    },
                )?)?),
                operation: None,
            })
        }
        InferenceCatalogResourceKind::Unspecified => {
            Err("Inference catalog resource kind is required".to_string())
        }
    }
}

#[tauri::command]
pub async fn admin_list_managed_inference_catalog_versions(
    input: ManagedInferenceCatalogVersionsInput,
    state: State<'_, AppState>,
) -> Result<Vec<ManagedInferenceCatalogVersionInfo>, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let kind = parse_resource_kind(&input.resource_kind)?;
    let resource_id = required(&input.resource_id, "Inference catalog resource ID")?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    session
        ._client
        .list_all_inference_catalog_versions(Some(ListInferenceCatalogVersionsRequest {
            scope: Some(scope),
            resource_kind: kind.into(),
            resource_id,
            page_size: 100,
            ..Default::default()
        }))
        .await
        .map_err(|error| error.to_string())?
        .into_iter()
        .map(catalog_version_info)
        .collect()
}

#[tauri::command]
pub async fn admin_create_managed_inference_catalog_version(
    input: CreateManagedInferenceCatalogVersionInput,
    state: State<'_, AppState>,
) -> Result<ManagedInferenceCatalogVersionInfo, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let kind = parse_resource_kind(&input.resource_kind)?;
    let resource_id = required(&input.resource_id, "Inference catalog resource ID")?;
    let version_id = required(
        &input.inference_catalog_version_id,
        "Inference catalog version ID",
    )?;
    let idempotency_key = required(&input.idempotency_key, "Idempotency key")?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let response = match kind {
        InferenceCatalogResourceKind::Endpoint => {
            let current = session
                ._client
                .get_managed_inference_endpoint(scope.clone(), resource_id)
                .await
                .map_err(|error| error.to_string())?;
            session
                ._client
                .create_managed_inference_endpoint_version(
                    &current,
                    CreateInferenceCatalogVersionRequest {
                        scope: Some(scope),
                        resource_kind: kind.into(),
                        resource_id: String::new(),
                        inference_catalog_version_id: version_id,
                        contract: Some(
                            create_inference_catalog_version_request::Contract::Endpoint(
                                endpoint_contract(input.contract)?,
                            ),
                        ),
                        resource_precondition: None,
                        idempotency_key,
                    },
                )
                .await
        }
        InferenceCatalogResourceKind::Model => {
            let current = session
                ._client
                .get_managed_inference_model(scope.clone(), resource_id)
                .await
                .map_err(|error| error.to_string())?;
            let (model, source_id) = model_contract(input.contract)?;
            session
                ._client
                .create_managed_inference_model_version(
                    &current,
                    CreateInferenceCatalogVersionRequest {
                        scope: Some(scope),
                        resource_kind: kind.into(),
                        resource_id: String::new(),
                        inference_catalog_version_id: version_id,
                        contract: Some(create_inference_catalog_version_request::Contract::Model(
                            model,
                        )),
                        resource_precondition: None,
                        idempotency_key,
                    },
                    source_id,
                )
                .await
        }
        InferenceCatalogResourceKind::Capability => {
            let current = session
                ._client
                .get_managed_inference_capability(scope.clone(), resource_id)
                .await
                .map_err(|error| error.to_string())?;
            session
                ._client
                .create_managed_inference_capability_version(
                    &current,
                    CreateInferenceCatalogVersionRequest {
                        scope: Some(scope),
                        resource_kind: kind.into(),
                        resource_id: String::new(),
                        inference_catalog_version_id: version_id,
                        contract: Some(
                            create_inference_catalog_version_request::Contract::Capability(
                                capability_contract(input.contract)?,
                            ),
                        ),
                        resource_precondition: None,
                        idempotency_key,
                    },
                )
                .await
        }
        InferenceCatalogResourceKind::PriceDefinition => {
            let current = session
                ._client
                .get_managed_inference_price_definition(scope.clone(), resource_id)
                .await
                .map_err(|error| error.to_string())?;
            session
                ._client
                .create_managed_inference_price_definition_version(
                    &current,
                    CreateInferenceCatalogVersionRequest {
                        scope: Some(scope),
                        resource_kind: kind.into(),
                        resource_id: String::new(),
                        inference_catalog_version_id: version_id,
                        contract: Some(
                            create_inference_catalog_version_request::Contract::PriceDefinition(
                                price_contract(input.contract)?,
                            ),
                        ),
                        resource_precondition: None,
                        idempotency_key,
                    },
                )
                .await
        }
        InferenceCatalogResourceKind::Unspecified => {
            return Err("Inference catalog resource kind is required".to_string())
        }
    }
    .map_err(|error| error.to_string())?;
    catalog_version_info(response.inference_catalog_version.ok_or_else(|| {
        "Create inference catalog version response did not include a version".to_string()
    })?)
}

#[tauri::command]
pub async fn admin_manage_inference_catalog_version(
    input: ManageInferenceCatalogVersionInput,
    state: State<'_, AppState>,
) -> Result<ManagedInferenceCatalogMutationResponse, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let version_id = required(
        &input.inference_catalog_version_id,
        "Inference catalog version ID",
    )?;
    let idempotency_key = required(&input.idempotency_key, "Idempotency key")?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let current = session
        ._client
        .get_managed_inference_catalog_version(scope, version_id)
        .await
        .map_err(|error| error.to_string())?;
    match normalize_enum(&input.action).as_str() {
        "activate" => {
            let response = session
                ._client
                .activate_managed_inference_catalog_version(&current, idempotency_key)
                .await
                .map_err(|error| error.to_string())?;
            Ok(ManagedInferenceCatalogMutationResponse {
                resource: None,
                catalog_version: Some(catalog_version_info(
                    response.inference_catalog_version.ok_or_else(|| {
                        "Activate inference catalog response did not include a version".to_string()
                    })?,
                )?),
                operation: None,
            })
        }
        "retire" => {
            let response = session
                ._client
                .retire_managed_inference_catalog_version(&current, idempotency_key)
                .await
                .map_err(|error| error.to_string())?;
            Ok(ManagedInferenceCatalogMutationResponse {
                resource: None,
                catalog_version: None,
                operation: Some(operation_info(response.operation.ok_or_else(|| {
                    "Retire inference catalog response did not include an operation".to_string()
                })?)?),
            })
        }
        _ => Err("Inference catalog version action must be activate or retire".to_string()),
    }
}

fn endpoint_contract(
    contract: ManagedInferenceCatalogContractInput,
) -> Result<InferenceEndpointVersion, String> {
    let input = exact_contract(contract, "endpoint")?
        .endpoint
        .ok_or_else(|| "Endpoint contract is required".to_string())?;
    let definitions = parameter_definitions(input.parameter_definitions)?;
    let sensitive = sensitive_parameter_names(&definitions);
    let mut resolved_parameters = HashMap::with_capacity(input.resolved_parameters.len());
    for (name, value) in input.resolved_parameters {
        let name = required(&name, "Endpoint parameter name")?;
        if sensitive.contains(&name) {
            return Err("Sensitive endpoint parameters cannot be persisted".to_string());
        }
        resolved_parameters.insert(name, parameter_value(value)?);
    }
    Ok(InferenceEndpointVersion {
        connector_type: required(&input.connector_type, "Endpoint connector type")?,
        endpoint_url: required(&input.endpoint_url, "Endpoint URL")?,
        network_class: parse_network_class(&input.network_class)?.into(),
        privacy_class: parse_privacy_class(&input.privacy_class)?.into(),
        credential_auth_types: input
            .credential_auth_types
            .iter()
            .map(|value| parse_auth_type(value).map(Into::into))
            .collect::<Result<Vec<_>, _>>()?,
        parameter_definitions: definitions,
        resolved_parameters,
    })
}

fn model_contract(
    contract: ManagedInferenceCatalogContractInput,
) -> Result<(InferenceModelVersion, String), String> {
    let input = exact_contract(contract, "model")?
        .model
        .ok_or_else(|| "Model contract is required".to_string())?;
    let source_id = required(
        &input.contract_source_version_id,
        "Model contract source version ID",
    )?;
    Ok((
        InferenceModelVersion {
            provider_model_name: required(&input.provider_model_name, "Provider model name")?,
            input_modalities: normalized_strings(input.input_modalities),
            output_modalities: normalized_strings(input.output_modalities),
            context_tokens: parse_u32(&input.context_tokens, "Model context tokens")?,
            maximum_output_tokens: parse_u32(
                &input.maximum_output_tokens,
                "Model maximum output tokens",
            )?,
            // Rust installs the kind, embedding type evidence, preprocessing,
            // output contract, and all fingerprints from the exact server version.
            ..Default::default()
        },
        source_id,
    ))
}

fn capability_contract(
    contract: ManagedInferenceCatalogContractInput,
) -> Result<InferenceCapabilityVersion, String> {
    let input = exact_contract(contract, "capability")?
        .capability
        .ok_or_else(|| "Capability contract is required".to_string())?;
    let definitions = parameter_definitions(input.parameter_definitions)?;
    let sensitive = sensitive_parameter_names(&definitions);
    let mut default_parameters = HashMap::with_capacity(input.default_parameters.len());
    for (name, value) in input.default_parameters {
        let name = required(&name, "Capability parameter name")?;
        if sensitive.contains(&name) {
            return Err(
                "Sensitive capability parameters cannot have persisted defaults".to_string(),
            );
        }
        default_parameters.insert(name, parameter_value(value)?);
    }
    Ok(InferenceCapabilityVersion {
        endpoint_version_id: required(&input.endpoint_version_id, "Endpoint version ID")?,
        model_version_id: required(&input.model_version_id, "Model version ID")?,
        operation: parse_operation(&input.operation)?.into(),
        supports_json_mode: input.supports_json_mode,
        supports_tool_calls: input.supports_tool_calls,
        batching_mode: parse_batching_mode(&input.batching_mode)?.into(),
        maximum_batch_items: parse_u32(
            &input.maximum_batch_items,
            "Capability maximum batch items",
        )?,
        maximum_input_tokens: parse_u32(
            &input.maximum_input_tokens,
            "Capability maximum input tokens",
        )?,
        maximum_output_tokens: parse_u32(
            &input.maximum_output_tokens,
            "Capability maximum output tokens",
        )?,
        parameter_definitions: definitions,
        default_parameters,
    })
}

fn price_contract(
    contract: ManagedInferenceCatalogContractInput,
) -> Result<InferencePriceDefinitionVersion, String> {
    let input = exact_contract(contract, "price_definition")?
        .price_definition
        .ok_or_else(|| "Price definition contract is required".to_string())?;
    let currency = required(&input.currency, "Price definition currency")?.to_ascii_uppercase();
    if currency.len() != 3 || !currency.chars().all(|value| value.is_ascii_alphabetic()) {
        return Err("Price definition currency must be a three-letter code".to_string());
    }
    let capability_version_ids = normalized_strings(input.capability_version_ids);
    if capability_version_ids.is_empty() {
        return Err("Price definition requires capability version IDs".to_string());
    }
    Ok(InferencePriceDefinitionVersion {
        currency,
        capability_version_ids,
        fixed_request_micros: parse_nonnegative_i64(
            &input.fixed_request_micros,
            "Fixed request micros",
        )?,
        batch_item_micros: parse_nonnegative_i64(&input.batch_item_micros, "Batch item micros")?,
        input_micros_per_million_tokens: parse_nonnegative_i64(
            &input.input_micros_per_million_tokens,
            "Input micros per million tokens",
        )?,
        output_micros_per_million_tokens: parse_nonnegative_i64(
            &input.output_micros_per_million_tokens,
            "Output micros per million tokens",
        )?,
    })
}

fn exact_contract(
    contract: ManagedInferenceCatalogContractInput,
    expected: &str,
) -> Result<ManagedInferenceCatalogContractInput, String> {
    let populated = [
        contract.endpoint.is_some(),
        contract.model.is_some(),
        contract.capability.is_some(),
        contract.price_definition.is_some(),
    ]
    .into_iter()
    .filter(|value| *value)
    .count();
    let expected_present = match expected {
        "endpoint" => contract.endpoint.is_some(),
        "model" => contract.model.is_some(),
        "capability" => contract.capability.is_some(),
        "price_definition" => contract.price_definition.is_some(),
        _ => false,
    };
    if populated != 1 || !expected_present {
        return Err("Exactly one matching inference catalog contract is required".to_string());
    }
    Ok(contract)
}

fn parameter_definitions(
    inputs: Vec<CatalogParameterDefinitionInput>,
) -> Result<Vec<TypedParameterDefinition>, String> {
    let mut seen = HashSet::new();
    inputs
        .into_iter()
        .map(|input| {
            let name = required(&input.name, "Parameter definition name")?;
            if !seen.insert(name.clone()) {
                return Err(format!("Duplicate inference parameter definition {name}"));
            }
            if input.sensitive
                && (input.default_value.is_some() || !input.allowed_values.is_empty())
            {
                return Err(
                    "Sensitive parameter definitions cannot expose defaults or allowed values"
                        .to_string(),
                );
            }
            Ok(TypedParameterDefinition {
                name,
                display_name: input.display_name.trim().to_owned(),
                description: input.description.trim().to_owned(),
                value_type: parse_parameter_value_type(&input.value_type)?.into(),
                required: input.required,
                sensitive: input.sensitive,
                default_value: input.default_value.map(parameter_value).transpose()?,
                allowed_values: input
                    .allowed_values
                    .into_iter()
                    .map(parameter_value)
                    .collect::<Result<Vec<_>, _>>()?,
                minimum_number: parse_f64(&input.minimum_number, "Parameter minimum number")?,
                maximum_number: parse_f64(&input.maximum_number, "Parameter maximum number")?,
                maximum_length: parse_u32(&input.maximum_length, "Parameter maximum length")?,
                embedding_type_id: String::new(),
                embedding_type_fingerprint: Vec::new(),
            })
        })
        .collect()
}

fn sensitive_parameter_names(definitions: &[TypedParameterDefinition]) -> HashSet<String> {
    definitions
        .iter()
        .filter(|value| value.sensitive)
        .map(|value| value.name.clone())
        .collect()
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

fn catalog_version_info(
    value: InferenceCatalogVersion,
) -> Result<ManagedInferenceCatalogVersionInfo, String> {
    if value.inference_catalog_version_id.trim().is_empty()
        || value.resource_id.trim().is_empty()
        || value.scope.is_none()
    {
        return Err("Inference catalog version omitted scope or identity".to_string());
    }
    let scope = value.scope.unwrap_or_default();
    let kind = resource_kind_name(value.resource_kind)?;
    let mut endpoint = None;
    let mut model = None;
    let mut capability = None;
    let mut price_definition = None;
    match value.contract {
        Some(inference_catalog_version::Contract::Endpoint(contract)) => {
            if kind != "endpoint" {
                return Err("Inference catalog endpoint contract kind changed".to_string());
            }
            endpoint = Some(endpoint_info(contract)?);
        }
        Some(inference_catalog_version::Contract::Model(contract)) => {
            if kind != "model" {
                return Err("Inference catalog model contract kind changed".to_string());
            }
            model = Some(model_info(contract)?);
        }
        Some(inference_catalog_version::Contract::Capability(contract)) => {
            if kind != "capability" {
                return Err("Inference catalog capability contract kind changed".to_string());
            }
            capability = Some(capability_info(contract)?);
        }
        Some(inference_catalog_version::Contract::PriceDefinition(contract)) => {
            if kind != "price_definition" {
                return Err("Inference catalog price contract kind changed".to_string());
            }
            price_definition = Some(price_info(contract));
        }
        None => return Err("Inference catalog version omitted its immutable contract".to_string()),
    }
    Ok(ManagedInferenceCatalogVersionInfo {
        inference_catalog_version_id: value.inference_catalog_version_id,
        resource_kind: kind,
        resource_id: value.resource_id,
        version: value.version.to_string(),
        space_id: scope.space_id,
        domain_id: scope.domain_id,
        endpoint,
        model,
        capability,
        price_definition,
        resolved_dependencies: value
            .resolved_dependencies
            .into_iter()
            .map(|dependency| {
                let identity = dependency.identity.unwrap_or_default();
                let scope = identity.scope.unwrap_or_default();
                InferenceCatalogDependencyInfo {
                    resource_type: identity.resource_type,
                    resource_id: identity.resource_id,
                    version_id: identity.version_id,
                    space_id: scope.space_id,
                    domain_id: scope.domain_id,
                    dependency_kind: dependency.dependency_kind,
                }
            })
            .collect(),
        lifecycle: lifecycle_name(value.lifecycle)?,
        readiness: readiness_name(value.readiness)?,
        diagnostics: value
            .diagnostics
            .into_iter()
            .map(diagnostic_info)
            .collect::<Result<Vec<_>, _>>()?,
        create_time: timestamp_string(value.create_time),
        update_time: timestamp_string(value.update_time),
    })
}

fn endpoint_info(value: InferenceEndpointVersion) -> Result<InferenceEndpointVersionInfo, String> {
    let definitions = value
        .parameter_definitions
        .into_iter()
        .map(parameter_definition_info)
        .collect::<Result<Vec<_>, _>>()?;
    let sensitive = definitions
        .iter()
        .filter(|definition| definition.sensitive)
        .map(|definition| definition.name.clone())
        .collect::<HashSet<_>>();
    Ok(InferenceEndpointVersionInfo {
        connector_type: value.connector_type,
        endpoint_url: value.endpoint_url,
        network_class: network_class_name(value.network_class)?,
        privacy_class: privacy_class_name(value.privacy_class)?,
        credential_auth_types: value
            .credential_auth_types
            .into_iter()
            .map(auth_type_name)
            .collect::<Result<Vec<_>, _>>()?,
        parameter_definitions: definitions,
        resolved_parameters: value
            .resolved_parameters
            .into_iter()
            .filter(|(name, _)| !sensitive.contains(name))
            .filter_map(|(name, value)| parameter_json(value).map(|value| (name, value)))
            .collect(),
    })
}

fn model_info(value: InferenceModelVersion) -> Result<InferenceModelVersionInfo, String> {
    let preprocessing = value
        .preprocessing_contract
        .ok_or_else(|| "Inference model version omitted its preprocessing contract".to_string())?;
    let output = value
        .output_contract
        .ok_or_else(|| "Inference model version omitted its output contract".to_string())?;
    Ok(InferenceModelVersionInfo {
        kind: model_kind_name(value.kind)?,
        provider_model_name: value.provider_model_name,
        input_modalities: value.input_modalities,
        output_modalities: value.output_modalities,
        context_tokens: value.context_tokens.to_string(),
        maximum_output_tokens: value.maximum_output_tokens.to_string(),
        embedding_type_id: value.embedding_type_id,
        preprocessing_contract_id: preprocessing.contract_id,
        preprocessing_contract_version: preprocessing.contract_version.to_string(),
        preprocessing_ordered_steps: preprocessing.ordered_steps,
        preprocessing_parameters: preprocessing
            .parameters
            .into_iter()
            .filter_map(|(name, value)| parameter_json(value).map(|value| (name, value)))
            .collect(),
        output_embedding_type_id: output.embedding_type_id,
        output_schema_id: output.output_schema_id,
    })
}

fn capability_info(
    value: InferenceCapabilityVersion,
) -> Result<InferenceCapabilityVersionInfo, String> {
    let definitions = value
        .parameter_definitions
        .into_iter()
        .map(parameter_definition_info)
        .collect::<Result<Vec<_>, _>>()?;
    let sensitive = definitions
        .iter()
        .filter(|definition| definition.sensitive)
        .map(|definition| definition.name.clone())
        .collect::<HashSet<_>>();
    Ok(InferenceCapabilityVersionInfo {
        endpoint_version_id: value.endpoint_version_id,
        model_version_id: value.model_version_id,
        operation: operation_name(value.operation)?,
        supports_json_mode: value.supports_json_mode,
        supports_tool_calls: value.supports_tool_calls,
        batching_mode: batching_mode_name(value.batching_mode)?,
        maximum_batch_items: value.maximum_batch_items.to_string(),
        maximum_input_tokens: value.maximum_input_tokens.to_string(),
        maximum_output_tokens: value.maximum_output_tokens.to_string(),
        parameter_definitions: definitions,
        default_parameters: value
            .default_parameters
            .into_iter()
            .filter(|(name, _)| !sensitive.contains(name))
            .filter_map(|(name, value)| parameter_json(value).map(|value| (name, value)))
            .collect(),
    })
}

fn price_info(value: InferencePriceDefinitionVersion) -> InferencePriceDefinitionVersionInfo {
    InferencePriceDefinitionVersionInfo {
        currency: value.currency,
        capability_version_ids: value.capability_version_ids,
        fixed_request_micros: value.fixed_request_micros.to_string(),
        batch_item_micros: value.batch_item_micros.to_string(),
        input_micros_per_million_tokens: value.input_micros_per_million_tokens.to_string(),
        output_micros_per_million_tokens: value.output_micros_per_million_tokens.to_string(),
    }
}

fn parameter_definition_info(
    value: TypedParameterDefinition,
) -> Result<CatalogParameterDefinitionInfo, String> {
    let sensitive = value.sensitive;
    Ok(CatalogParameterDefinitionInfo {
        name: value.name,
        display_name: value.display_name,
        description: value.description,
        value_type: parameter_value_type_name(value.value_type)?,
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
        minimum_number: value.minimum_number.to_string(),
        maximum_number: value.maximum_number.to_string(),
        maximum_length: value.maximum_length.to_string(),
    })
}

fn endpoint_resource_info(
    value: InferenceEndpoint,
) -> Result<ManagedInferenceCatalogResourceInfo, String> {
    catalog_resource_info(
        "endpoint",
        value.inference_endpoint_id,
        value.scope,
        value.key,
        value.display_name,
        value.description,
        value.active_version_id,
        value.labels,
        value.create_time,
        value.update_time,
    )
}

fn model_resource_info(
    value: InferenceCatalogModel,
) -> Result<ManagedInferenceCatalogResourceInfo, String> {
    catalog_resource_info(
        "model",
        value.inference_model_id,
        value.scope,
        value.key,
        value.display_name,
        value.description,
        value.active_version_id,
        value.labels,
        value.create_time,
        value.update_time,
    )
}

fn capability_resource_info(
    value: InferenceCapability,
) -> Result<ManagedInferenceCatalogResourceInfo, String> {
    catalog_resource_info(
        "capability",
        value.inference_capability_id,
        value.scope,
        value.key,
        value.display_name,
        value.description,
        value.active_version_id,
        value.labels,
        value.create_time,
        value.update_time,
    )
}

fn price_resource_info(
    value: InferencePriceDefinition,
) -> Result<ManagedInferenceCatalogResourceInfo, String> {
    catalog_resource_info(
        "price_definition",
        value.inference_price_definition_id,
        value.scope,
        value.key,
        value.display_name,
        value.description,
        value.active_version_id,
        value.labels,
        value.create_time,
        value.update_time,
    )
}

#[allow(clippy::too_many_arguments)]
fn catalog_resource_info(
    kind: &str,
    resource_id: String,
    scope: Option<ResourceScope>,
    key: String,
    display_name: String,
    description: String,
    active_version_id: String,
    labels: HashMap<String, String>,
    create_time: Option<prost_types::Timestamp>,
    update_time: Option<prost_types::Timestamp>,
) -> Result<ManagedInferenceCatalogResourceInfo, String> {
    if resource_id.trim().is_empty() || scope.is_none() {
        return Err("Inference catalog resource omitted scope or identity".to_string());
    }
    let scope = scope.unwrap_or_default();
    Ok(ManagedInferenceCatalogResourceInfo {
        resource_kind: kind.to_string(),
        resource_id,
        space_id: scope.space_id,
        domain_id: scope.domain_id,
        key,
        display_name,
        description,
        active_version_id,
        labels,
        create_time: timestamp_string(create_time),
        update_time: timestamp_string(update_time),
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
        return Err("Domain-scoped inference catalog resources require a space ID".to_string());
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

fn normalized_strings(values: Vec<String>) -> Vec<String> {
    let mut values = values
        .into_iter()
        .map(|value| value.trim().to_owned())
        .filter(|value| !value.is_empty())
        .collect::<Vec<_>>();
    values.sort();
    values.dedup();
    values
}

fn parse_resource_kind(value: &str) -> Result<InferenceCatalogResourceKind, String> {
    match normalize_enum(value).as_str() {
        "endpoint" => Ok(InferenceCatalogResourceKind::Endpoint),
        "model" => Ok(InferenceCatalogResourceKind::Model),
        "capability" => Ok(InferenceCatalogResourceKind::Capability),
        "price_definition" => Ok(InferenceCatalogResourceKind::PriceDefinition),
        _ => Err("Inference catalog resource kind is unsupported".to_string()),
    }
}

fn parse_network_class(value: &str) -> Result<InferenceNetworkClass, String> {
    match normalize_enum(value).as_str() {
        "local" => Ok(InferenceNetworkClass::Local),
        "private_network" => Ok(InferenceNetworkClass::PrivateNetwork),
        "public_internet" => Ok(InferenceNetworkClass::PublicInternet),
        _ => Err("Inference endpoint network class is unsupported".to_string()),
    }
}

fn parse_privacy_class(value: &str) -> Result<InferencePrivacyClass, String> {
    match normalize_enum(value).as_str() {
        "local_only" => Ok(InferencePrivacyClass::LocalOnly),
        "private" => Ok(InferencePrivacyClass::Private),
        "third_party" => Ok(InferencePrivacyClass::ThirdParty),
        _ => Err("Inference endpoint privacy class is unsupported".to_string()),
    }
}

fn parse_auth_type(value: &str) -> Result<InferenceCredentialAuthType, String> {
    match normalize_enum(value).as_str() {
        "none" => Ok(InferenceCredentialAuthType::None),
        "api_key" => Ok(InferenceCredentialAuthType::ApiKey),
        "bearer" => Ok(InferenceCredentialAuthType::Bearer),
        "basic" => Ok(InferenceCredentialAuthType::Basic),
        _ => Err("Inference endpoint credential authentication type is unsupported".to_string()),
    }
}

fn parse_operation(value: &str) -> Result<InferenceOperation, String> {
    match normalize_enum(value).as_str() {
        "embeddings" => Ok(InferenceOperation::Embeddings),
        "chat" => Ok(InferenceOperation::Chat),
        "rerank" => Ok(InferenceOperation::Rerank),
        "summarize" => Ok(InferenceOperation::Summarize),
        "classify" => Ok(InferenceOperation::Classify),
        "image_analysis" => Ok(InferenceOperation::ImageAnalysis),
        _ => Err("Inference capability operation is unsupported".to_string()),
    }
}

fn parse_batching_mode(value: &str) -> Result<InferenceBatchingMode, String> {
    match normalize_enum(value).as_str() {
        "single" => Ok(InferenceBatchingMode::Single),
        "batch" => Ok(InferenceBatchingMode::Batch),
        _ => Err("Inference capability batching mode is unsupported".to_string()),
    }
}

fn parse_parameter_value_type(value: &str) -> Result<ParameterValueType, String> {
    match normalize_enum(value).as_str() {
        "string" => Ok(ParameterValueType::String),
        "integer" => Ok(ParameterValueType::Integer),
        "number" => Ok(ParameterValueType::Number),
        "boolean" => Ok(ParameterValueType::Boolean),
        "string_list" => Ok(ParameterValueType::StringList),
        _ => Err("Inference parameter value type is unsupported".to_string()),
    }
}

fn parse_u32(value: &str, label: &str) -> Result<u32, String> {
    let value = value.trim();
    if value.is_empty() {
        return Ok(0);
    }
    value
        .parse::<u32>()
        .map_err(|_| format!("{label} must be an unsigned decimal integer"))
}

fn parse_f64(value: &str, label: &str) -> Result<f64, String> {
    let value = value.trim();
    if value.is_empty() {
        return Ok(0.0);
    }
    let parsed = value
        .parse::<f64>()
        .map_err(|_| format!("{label} must be a decimal number"))?;
    if !parsed.is_finite() {
        return Err(format!("{label} must be finite"));
    }
    Ok(parsed)
}

fn parse_nonnegative_i64(value: &str, label: &str) -> Result<i64, String> {
    let value = value.trim();
    if value.is_empty() {
        return Ok(0);
    }
    let parsed = value
        .parse::<i64>()
        .map_err(|_| format!("{label} must be a decimal integer"))?;
    if parsed < 0 {
        return Err(format!("{label} must not be negative"));
    }
    Ok(parsed)
}

fn resource_kind_name(value: i32) -> Result<String, String> {
    enum_name::<InferenceCatalogResourceKind>(
        value,
        InferenceCatalogResourceKind::Unspecified,
        "INFERENCE_CATALOG_RESOURCE_KIND_",
        "inference catalog resource kind",
    )
}

fn network_class_name(value: i32) -> Result<String, String> {
    enum_name::<InferenceNetworkClass>(
        value,
        InferenceNetworkClass::Unspecified,
        "INFERENCE_NETWORK_CLASS_",
        "inference endpoint network class",
    )
}

fn privacy_class_name(value: i32) -> Result<String, String> {
    enum_name::<InferencePrivacyClass>(
        value,
        InferencePrivacyClass::Unspecified,
        "INFERENCE_PRIVACY_CLASS_",
        "inference endpoint privacy class",
    )
}

fn auth_type_name(value: i32) -> Result<String, String> {
    enum_name::<InferenceCredentialAuthType>(
        value,
        InferenceCredentialAuthType::Unspecified,
        "INFERENCE_CREDENTIAL_AUTH_TYPE_",
        "inference endpoint credential authentication type",
    )
}

fn model_kind_name(value: i32) -> Result<String, String> {
    enum_name::<InferenceModelKind>(
        value,
        InferenceModelKind::Unspecified,
        "INFERENCE_MODEL_KIND_",
        "inference model kind",
    )
}

fn operation_name(value: i32) -> Result<String, String> {
    enum_name::<InferenceOperation>(
        value,
        InferenceOperation::Unspecified,
        "INFERENCE_OPERATION_",
        "inference capability operation",
    )
}

fn batching_mode_name(value: i32) -> Result<String, String> {
    enum_name::<InferenceBatchingMode>(
        value,
        InferenceBatchingMode::Unspecified,
        "INFERENCE_BATCHING_MODE_",
        "inference capability batching mode",
    )
}

fn parameter_value_type_name(value: i32) -> Result<String, String> {
    enum_name::<ParameterValueType>(
        value,
        ParameterValueType::Unspecified,
        "PARAMETER_VALUE_TYPE_",
        "inference parameter value type",
    )
}

fn lifecycle_name(value: i32) -> Result<String, String> {
    enum_name::<ResourceLifecycle>(
        value,
        ResourceLifecycle::Unspecified,
        "RESOURCE_LIFECYCLE_",
        "inference catalog lifecycle",
    )
}

fn readiness_name(value: i32) -> Result<String, String> {
    enum_name::<ResourceReadiness>(
        value,
        ResourceReadiness::Unspecified,
        "RESOURCE_READINESS_",
        "inference catalog readiness",
    )
}

trait CatalogEnum: Copy + PartialEq {
    fn from_i32(value: i32) -> Option<Self>;
    fn name(&self) -> &'static str;
}

macro_rules! impl_catalog_enum {
    ($kind:ty) => {
        impl CatalogEnum for $kind {
            fn from_i32(value: i32) -> Option<Self> {
                Self::try_from(value).ok()
            }
            fn name(&self) -> &'static str {
                self.as_str_name()
            }
        }
    };
}

impl_catalog_enum!(InferenceCatalogResourceKind);
impl_catalog_enum!(InferenceNetworkClass);
impl_catalog_enum!(InferencePrivacyClass);
impl_catalog_enum!(InferenceCredentialAuthType);
impl_catalog_enum!(InferenceModelKind);
impl_catalog_enum!(InferenceOperation);
impl_catalog_enum!(InferenceBatchingMode);
impl_catalog_enum!(ParameterValueType);
impl_catalog_enum!(ResourceLifecycle);
impl_catalog_enum!(ResourceReadiness);

fn enum_name<T: CatalogEnum>(
    value: i32,
    unspecified: T,
    prefix: &str,
    label: &str,
) -> Result<String, String> {
    T::from_i32(value)
        .filter(|value| *value != unspecified)
        .map(|value| value.name().trim_start_matches(prefix).to_ascii_lowercase())
        .ok_or_else(|| format!("Unsupported {label}"))
}

fn diagnostic_info(value: ValidationDiagnostic) -> Result<InferenceCatalogDiagnosticInfo, String> {
    Ok(InferenceCatalogDiagnosticInfo {
        code: value.code,
        severity: enum_name::<DiagnosticSeverity>(
            value.severity,
            DiagnosticSeverity::Unspecified,
            "DIAGNOSTIC_SEVERITY_",
            "inference catalog diagnostic severity",
        )?,
        path: value.path,
        message: value.message,
        metadata: value.metadata,
    })
}

impl_catalog_enum!(DiagnosticSeverity);
impl_catalog_enum!(OperationState);

fn operation_info(value: LongRunningOperation) -> Result<InferenceCatalogOperationInfo, String> {
    Ok(InferenceCatalogOperationInfo {
        operation_id: value.operation_id,
        operation_type: value.operation_type,
        state: enum_name::<OperationState>(
            value.state,
            OperationState::Unspecified,
            "OPERATION_STATE_",
            "inference catalog operation state",
        )?,
        logical_intent_revision: value
            .logical_intent_revision
            .map(|revision| revision.revision.to_string())
            .unwrap_or_default(),
    })
}

fn parameter_json(value: ParameterValue) -> Option<serde_json::Value> {
    match value.value? {
        parameter_value::Value::StringValue(value) => Some(value.into()),
        parameter_value::Value::IntegerValue(value) => Some(value.to_string().into()),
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

fn timestamp_string(value: Option<prost_types::Timestamp>) -> String {
    value
        .map(|timestamp| {
            if timestamp.nanos == 0 {
                timestamp.seconds.to_string()
            } else {
                format!(
                    "{}.{:09}",
                    timestamp.seconds,
                    timestamp.nanos.unsigned_abs()
                )
            }
        })
        .unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn catalog_inputs_are_typed_and_string_safe() {
        assert_eq!(
            parse_resource_kind("price-definition").unwrap(),
            InferenceCatalogResourceKind::PriceDefinition
        );
        assert_eq!(
            parse_network_class("public internet").unwrap(),
            InferenceNetworkClass::PublicInternet
        );
        assert!(parse_resource_kind("vector_store").is_err());
        assert!(scope("", "domain-1").is_err());
        assert!(parse_nonnegative_i64("-1", "price").is_err());
        assert_eq!(
            parse_nonnegative_i64("9007199254740993", "price").unwrap(),
            9_007_199_254_740_993
        );
    }

    #[test]
    fn catalog_mapping_excludes_etags_fingerprints_and_sensitive_values() {
        let mapped = catalog_version_info(InferenceCatalogVersion {
            inference_catalog_version_id: "version-1".into(),
            resource_kind: InferenceCatalogResourceKind::Endpoint.into(),
            resource_id: "endpoint-1".into(),
            version: u64::MAX,
            scope: Some(Default::default()),
            contract: Some(inference_catalog_version::Contract::Endpoint(
                InferenceEndpointVersion {
                    connector_type: "openai-compatible".into(),
                    endpoint_url: "https://inference.example.test/v1".into(),
                    network_class: InferenceNetworkClass::PublicInternet.into(),
                    privacy_class: InferencePrivacyClass::ThirdParty.into(),
                    parameter_definitions: vec![TypedParameterDefinition {
                        name: "secret_hint".into(),
                        value_type: ParameterValueType::String.into(),
                        sensitive: true,
                        default_value: Some(ParameterValue {
                            value: Some(parameter_value::Value::StringValue("secret".into())),
                        }),
                        allowed_values: vec![ParameterValue {
                            value: Some(parameter_value::Value::StringValue("secret".into())),
                        }],
                        ..Default::default()
                    }],
                    resolved_parameters: HashMap::from([(
                        "secret_hint".into(),
                        ParameterValue {
                            value: Some(parameter_value::Value::StringValue("secret".into())),
                        },
                    )]),
                    ..Default::default()
                },
            )),
            lifecycle: ResourceLifecycle::Active.into(),
            readiness: ResourceReadiness::Ready.into(),
            structural_fingerprint: vec![1],
            etag: vec![2],
            ..Default::default()
        })
        .unwrap();
        assert_eq!(mapped.version, u64::MAX.to_string());
        let endpoint = mapped.endpoint.unwrap();
        assert!(endpoint.parameter_definitions[0].default_value.is_none());
        assert!(endpoint.parameter_definitions[0].allowed_values.is_empty());
        assert!(endpoint.resolved_parameters.is_empty());
        let serialized = serde_json::to_value(endpoint).unwrap();
        assert!(serialized.get("etag").is_none());
        assert!(serialized.get("structuralFingerprint").is_none());
    }

    #[test]
    fn model_input_has_no_client_contract_or_fingerprint_channel() {
        let value = serde_json::json!({
            "contractSourceVersionId": "version-1",
            "providerModelName": "provider-model",
            "contextTokens": "128000",
            "maximumOutputTokens": "4096"
        });
        let parsed: InferenceModelVersionInput = serde_json::from_value(value).unwrap();
        assert_eq!(parsed.contract_source_version_id, "version-1");
        assert_eq!(parsed.context_tokens, "128000");
    }
}
