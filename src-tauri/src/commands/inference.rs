use std::collections::HashMap;

use mycel_sdk::proto::admin::v1::{
    AdminInferenceCatalogServiceApplyInferencePackageRequest,
    AdminInferenceCatalogServiceListInferencePackagesRequest,
    AdminInferenceCatalogServiceListModelEndpointCapabilitiesRequest,
    AdminInferenceCatalogServiceListModelEndpointsRequest,
    AdminInferenceCatalogServiceListModelsRequest,
    AdminInferenceCatalogServiceListVectorStoresRequest, InferenceModel, InferencePackage,
    ModelEndpoint, ModelEndpointCapability, ModelEndpointCapabilityDefinition, VectorStore,
    VectorStoreCatalogConflict, VectorStoreCatalogConflictReason,
};

use prost::Message;
use prost_types::{value::Kind, Any, ListValue, Struct, Timestamp, Value};
use serde_json::Map;
use tauri::State;

use crate::commands::command_error::{
    authenticated_rpc, sdk_error, validation_error, ConsoleCommandError,
};
use crate::state::AppState;

#[derive(Clone, PartialEq, Message)]
struct RpcStatusDetails {
    #[prost(int32, tag = "1")]
    code: i32,
    #[prost(string, tag = "2")]
    message: String,
    #[prost(message, repeated, tag = "3")]
    details: Vec<Any>,
}

#[derive(Debug, Clone, Default, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ListInferencePackagesInput {
    #[serde(default)]
    pub page_size: Option<i32>,
    #[serde(default)]
    pub page_token: Option<String>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferencePackageInfo {
    pub inference_package_id: String,
    pub name: String,
    pub version: String,
    pub source: String,
    pub checksum: String,
    pub definition_counts: HashMap<String, i32>,
    pub installed_at: String,
    pub installed_by: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ListInferencePackagesResponse {
    pub packages: Vec<InferencePackageInfo>,
    pub next_page_token: String,
}

#[derive(Debug, Clone, Default, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ListModelEndpointsInput {
    #[serde(default)]
    pub page_size: Option<i32>,
    #[serde(default)]
    pub page_token: Option<String>,
    #[serde(default)]
    pub include_disabled: bool,
}

#[derive(Debug, Clone, Default, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ListModelsInput {
    #[serde(default)]
    pub page_size: Option<i32>,
    #[serde(default)]
    pub page_token: Option<String>,
    #[serde(default)]
    pub kind: Option<String>,
}

#[derive(Debug, Clone, Default, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ListVectorStoresInput {
    #[serde(default)]
    pub page_size: Option<i32>,
    #[serde(default)]
    pub page_token: Option<String>,
    #[serde(default)]
    pub include_disabled: bool,
}

#[derive(Debug, Clone, Default, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ListModelEndpointCapabilitiesInput {
    #[serde(default)]
    pub page_size: Option<i32>,
    #[serde(default)]
    pub page_token: Option<String>,
    #[serde(default)]
    pub model_endpoint_id: Option<String>,
    #[serde(default)]
    pub model_id: Option<String>,
    #[serde(default)]
    pub operation: Option<String>,
    #[serde(default)]
    pub include_disabled: bool,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ModelEndpointInfo {
    pub model_endpoint_id: String,
    pub key: String,
    pub name: String,
    pub connector_type: String,
    pub endpoint_url: String,
    pub network_class: String,
    pub privacy_class: String,
    pub auth_modes: Vec<String>,
    pub operations: Vec<String>,
    pub enabled: bool,
    pub metadata: Option<serde_json::Value>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InferenceModelInfo {
    pub model_id: String,
    pub key: String,
    pub kind: String,
    pub model_name: String,
    pub connector_types: Vec<String>,
    pub dimensions: i32,
    pub input_modalities: Vec<String>,
    pub output_modalities: Vec<String>,
    pub vector_space_key: String,
    pub context_tokens: i32,
    pub max_output_tokens: i32,
    pub enabled: bool,
    pub metadata: Option<serde_json::Value>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct VectorStoreInfo {
    pub vector_store_id: String,
    pub key: String,
    pub name: String,
    pub r#type: String,
    pub privacy_class: String,
    pub enabled: bool,
    pub config: Option<serde_json::Value>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ModelEndpointCapabilityInfo {
    pub model_endpoint_capability_id: String,
    pub model_endpoint_id: String,
    pub model_endpoint_key: String,
    pub model_id: String,
    pub model_key: String,
    pub operation: String,
    pub enabled: bool,
    pub metadata: Option<serde_json::Value>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ListModelEndpointsResponse {
    pub model_endpoints: Vec<ModelEndpointInfo>,
    pub next_page_token: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ListModelsResponse {
    pub models: Vec<InferenceModelInfo>,
    pub next_page_token: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ListVectorStoresResponse {
    pub vector_stores: Vec<VectorStoreInfo>,
    pub next_page_token: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ListModelEndpointCapabilitiesResponse {
    pub model_endpoint_capabilities: Vec<ModelEndpointCapabilityInfo>,
    pub next_page_token: String,
}

#[derive(Debug, Clone, Default, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ApplyInferencePackageInput {
    pub name: String,
    pub version: String,
    #[serde(default)]
    pub source: Option<String>,
    #[serde(default)]
    pub checksum: Option<String>,
    #[serde(default, alias = "model_endpoints")]
    pub model_endpoints: Vec<ModelEndpointInput>,
    #[serde(default)]
    pub models: Vec<InferenceModelInput>,
    #[serde(default, alias = "vector_stores")]
    pub vector_stores: Vec<VectorStoreInput>,
    #[serde(default, alias = "model_endpoint_capabilities")]
    pub model_endpoint_capabilities: Vec<ModelEndpointCapabilityDefinitionInput>,
}

#[derive(Debug, Clone, Default, serde::Deserialize)]
pub struct ModelEndpointInput {
    #[serde(default)]
    pub key: String,
    #[serde(default)]
    pub name: String,
    #[serde(default)]
    pub connector_type: String,
    #[serde(default)]
    pub endpoint_url: String,
    #[serde(default)]
    pub network_class: String,
    #[serde(default)]
    pub privacy_class: String,
    #[serde(default)]
    pub auth_modes: Vec<String>,
    #[serde(default)]
    pub operations: Vec<String>,
    #[serde(default)]
    pub enabled: bool,
    #[serde(default)]
    pub metadata: Option<Map<String, serde_json::Value>>,
}

#[derive(Debug, Clone, Default, serde::Deserialize)]
pub struct InferenceModelInput {
    #[serde(default)]
    pub key: String,
    #[serde(default)]
    pub kind: String,
    #[serde(default)]
    pub model_name: String,
    #[serde(default)]
    pub connector_types: Vec<String>,
    #[serde(default)]
    pub dimensions: i32,
    #[serde(default)]
    pub input_modalities: Vec<String>,
    #[serde(default)]
    pub output_modalities: Vec<String>,
    #[serde(default)]
    pub vector_space_key: String,
    #[serde(default)]
    pub context_tokens: i32,
    #[serde(default)]
    pub max_output_tokens: i32,
    #[serde(default = "default_true")]
    pub enabled: bool,
    #[serde(default)]
    pub metadata: Option<Map<String, serde_json::Value>>,
}

#[derive(Debug, Clone, Default, serde::Deserialize)]
pub struct VectorStoreInput {
    #[serde(default)]
    pub vector_store_id: String,
    #[serde(default)]
    pub key: String,
    #[serde(default)]
    pub name: String,
    #[serde(default)]
    pub r#type: String,
    #[serde(default)]
    pub privacy_class: String,
    #[serde(default)]
    pub enabled: bool,
    #[serde(default)]
    pub config: Option<Map<String, serde_json::Value>>,
}

#[derive(Debug, Clone, Default, serde::Deserialize)]
pub struct ModelEndpointCapabilityDefinitionInput {
    #[serde(default)]
    pub model_endpoint: String,
    #[serde(default)]
    pub model_endpoint_id: String,
    #[serde(default)]
    pub model: String,
    #[serde(default)]
    pub model_id: String,
    #[serde(default)]
    pub operation: String,
    #[serde(default)]
    pub enabled: Option<bool>,
    #[serde(default)]
    pub metadata: Option<Map<String, serde_json::Value>>,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ApplyInferencePackageResponseInfo {
    pub package: Option<InferencePackageInfo>,
    pub model_endpoint_count: usize,
    pub model_count: usize,
    pub vector_store_count: usize,
    pub capability_count: usize,
}

#[tauri::command]
pub async fn admin_list_inference_packages(
    input: ListInferencePackagesInput,
    state: State<'_, AppState>,
) -> Result<ListInferencePackagesResponse, String> {
    let mut guard = state.admin.write().await;
    let session = guard
        .as_mut()
        .ok_or_else(|| "Not authenticated".to_string())?;

    let response = authenticated_rpc!(
        session._client,
        inference_catalog.list_inference_packages(
            AdminInferenceCatalogServiceListInferencePackagesRequest {
                page_size: input.page_size.unwrap_or(100),
                page_token: input.page_token.unwrap_or_default(),
            },
        )
    )
    .map_err(|err| err.to_string())?
    .into_inner();

    Ok(ListInferencePackagesResponse {
        packages: response.packages.into_iter().map(package_info).collect(),
        next_page_token: response.next_page_token,
    })
}

#[tauri::command]
pub async fn admin_list_model_endpoints(
    input: ListModelEndpointsInput,
    state: State<'_, AppState>,
) -> Result<ListModelEndpointsResponse, String> {
    let mut guard = state.admin.write().await;
    let session = guard
        .as_mut()
        .ok_or_else(|| "Not authenticated".to_string())?;

    let response = authenticated_rpc!(
        session._client,
        inference_catalog.list_model_endpoints(
            AdminInferenceCatalogServiceListModelEndpointsRequest {
                page_size: input.page_size.unwrap_or(100),
                page_token: input.page_token.unwrap_or_default(),
                include_disabled: input.include_disabled,
            },
        )
    )
    .map_err(|err| err.to_string())?
    .into_inner();

    Ok(ListModelEndpointsResponse {
        model_endpoints: response
            .model_endpoints
            .into_iter()
            .map(model_endpoint_info)
            .collect(),
        next_page_token: response.next_page_token,
    })
}

#[tauri::command]
pub async fn admin_list_models(
    input: ListModelsInput,
    state: State<'_, AppState>,
) -> Result<ListModelsResponse, String> {
    let mut guard = state.admin.write().await;
    let session = guard
        .as_mut()
        .ok_or_else(|| "Not authenticated".to_string())?;

    let response = authenticated_rpc!(
        session._client,
        inference_catalog.list_models(AdminInferenceCatalogServiceListModelsRequest {
            page_size: input.page_size.unwrap_or(100),
            page_token: input.page_token.unwrap_or_default(),
            kind: input.kind.unwrap_or_default(),
        },)
    )
    .map_err(|err| err.to_string())?
    .into_inner();

    Ok(ListModelsResponse {
        models: response
            .models
            .into_iter()
            .map(inference_model_info)
            .collect(),
        next_page_token: response.next_page_token,
    })
}

#[tauri::command]
pub async fn admin_list_vector_stores(
    input: ListVectorStoresInput,
    state: State<'_, AppState>,
) -> Result<ListVectorStoresResponse, String> {
    let mut guard = state.admin.write().await;
    let session = guard
        .as_mut()
        .ok_or_else(|| "Not authenticated".to_string())?;

    let response = authenticated_rpc!(
        session._client,
        inference_catalog.list_vector_stores(AdminInferenceCatalogServiceListVectorStoresRequest {
            page_size: input.page_size.unwrap_or(100),
            page_token: input.page_token.unwrap_or_default(),
            include_disabled: input.include_disabled,
        },)
    )
    .map_err(|err| err.to_string())?
    .into_inner();

    Ok(ListVectorStoresResponse {
        vector_stores: response
            .vector_stores
            .into_iter()
            .map(vector_store_info)
            .collect(),
        next_page_token: response.next_page_token,
    })
}

#[tauri::command]
pub async fn admin_list_model_endpoint_capabilities(
    input: ListModelEndpointCapabilitiesInput,
    state: State<'_, AppState>,
) -> Result<ListModelEndpointCapabilitiesResponse, String> {
    let mut guard = state.admin.write().await;
    let session = guard
        .as_mut()
        .ok_or_else(|| "Not authenticated".to_string())?;

    let response = authenticated_rpc!(
        session._client,
        inference_catalog.list_model_endpoint_capabilities(
            AdminInferenceCatalogServiceListModelEndpointCapabilitiesRequest {
                page_size: input.page_size.unwrap_or(100),
                page_token: input.page_token.unwrap_or_default(),
                model_endpoint_id: input.model_endpoint_id,
                model_id: input.model_id,
                operation: input.operation.unwrap_or_default(),
                include_disabled: input.include_disabled,
            },
        )
    )
    .map_err(|err| err.to_string())?
    .into_inner();

    let endpoint_keys = endpoint_key_map(
        authenticated_rpc!(
            session._client,
            inference_catalog.list_model_endpoints(
                AdminInferenceCatalogServiceListModelEndpointsRequest {
                    page_size: 1000,
                    page_token: String::new(),
                    include_disabled: true,
                },
            )
        )
        .map_err(|err| err.to_string())?
        .into_inner()
        .model_endpoints,
    );
    let model_keys = model_key_map(
        authenticated_rpc!(
            session._client,
            inference_catalog.list_models(AdminInferenceCatalogServiceListModelsRequest {
                page_size: 1000,
                page_token: String::new(),
                kind: String::new(),
            },)
        )
        .map_err(|err| err.to_string())?
        .into_inner()
        .models,
    );

    Ok(ListModelEndpointCapabilitiesResponse {
        model_endpoint_capabilities: response
            .model_endpoint_capabilities
            .into_iter()
            .map(|capability| {
                model_endpoint_capability_info(capability, &endpoint_keys, &model_keys)
            })
            .collect(),
        next_page_token: response.next_page_token,
    })
}

#[tauri::command]
pub async fn admin_apply_inference_package(
    input: ApplyInferencePackageInput,
    state: State<'_, AppState>,
) -> Result<ApplyInferencePackageResponseInfo, ConsoleCommandError> {
    let name = input.name.trim().to_string();
    let version = input.version.trim().to_string();
    if name.is_empty() {
        return Err(validation_error("Package name is required"));
    }
    if version.is_empty() {
        return Err(validation_error("Package version is required"));
    }

    let mut guard = state.admin.write().await;
    let session = guard
        .as_mut()
        .ok_or_else(|| sdk_error(mycel_sdk::Error::Message("Not authenticated".to_string())))?;

    let response = authenticated_rpc!(
        session._client,
        inference_catalog.apply_inference_package(
            AdminInferenceCatalogServiceApplyInferencePackageRequest {
                name,
                version,
                source: input.source.unwrap_or_default(),
                checksum: input.checksum.unwrap_or_default(),
                model_endpoints: input
                    .model_endpoints
                    .into_iter()
                    .map(model_endpoint)
                    .collect(),
                models: input.models.into_iter().map(inference_model).collect(),
                vector_stores: input.vector_stores.into_iter().map(vector_store).collect(),
                model_endpoint_capabilities: input
                    .model_endpoint_capabilities
                    .into_iter()
                    .map(model_endpoint_capability_definition)
                    .collect(),
            },
        )
    )
    .map_err(inference_catalog_error)?
    .into_inner();

    Ok(ApplyInferencePackageResponseInfo {
        package: response.package.map(package_info),
        model_endpoint_count: response.model_endpoints.len(),
        model_count: response.models.len(),
        vector_store_count: response.vector_stores.len(),
        capability_count: response.model_endpoint_capabilities.len(),
    })
}

fn default_true() -> bool {
    true
}

fn endpoint_key_map(endpoints: Vec<ModelEndpoint>) -> HashMap<String, String> {
    endpoints
        .into_iter()
        .map(|endpoint| (endpoint.model_endpoint_id, endpoint.key))
        .collect()
}

fn model_key_map(models: Vec<InferenceModel>) -> HashMap<String, String> {
    models
        .into_iter()
        .map(|model| (model.model_id, model.key))
        .collect()
}

fn model_endpoint_info(endpoint: ModelEndpoint) -> ModelEndpointInfo {
    ModelEndpointInfo {
        model_endpoint_id: endpoint.model_endpoint_id,
        key: endpoint.key,
        name: endpoint.name,
        connector_type: endpoint.connector_type,
        endpoint_url: endpoint.endpoint_url,
        network_class: endpoint.network_class,
        privacy_class: endpoint.privacy_class,
        auth_modes: endpoint.auth_modes,
        operations: endpoint.operations,
        enabled: endpoint.enabled,
        metadata: endpoint.metadata.map(json_from_struct),
    }
}

fn inference_model_info(model: InferenceModel) -> InferenceModelInfo {
    InferenceModelInfo {
        model_id: model.model_id,
        key: model.key,
        kind: model.kind,
        model_name: model.model_name,
        connector_types: model.connector_types,
        dimensions: model.dimensions,
        input_modalities: model.input_modalities,
        output_modalities: model.output_modalities,
        vector_space_key: model.vector_space_key,
        context_tokens: model.context_tokens,
        max_output_tokens: model.max_output_tokens,
        enabled: model.enabled,
        metadata: model.metadata.map(json_from_struct),
    }
}

fn vector_store_info(store: VectorStore) -> VectorStoreInfo {
    VectorStoreInfo {
        vector_store_id: store.vector_store_id,
        key: store.key,
        name: store.name,
        r#type: store.r#type,
        privacy_class: store.privacy_class,
        enabled: store.enabled,
        config: store.config.map(json_from_struct),
    }
}

fn model_endpoint_capability_info(
    capability: ModelEndpointCapability,
    endpoint_keys: &HashMap<String, String>,
    model_keys: &HashMap<String, String>,
) -> ModelEndpointCapabilityInfo {
    let model_endpoint_key = endpoint_keys
        .get(&capability.model_endpoint_id)
        .cloned()
        .unwrap_or_default();
    let model_key = model_keys
        .get(&capability.model_id)
        .cloned()
        .unwrap_or_default();
    ModelEndpointCapabilityInfo {
        model_endpoint_capability_id: capability.model_endpoint_capability_id,
        model_endpoint_id: capability.model_endpoint_id,
        model_endpoint_key,
        model_id: capability.model_id,
        model_key,
        operation: capability.operation,
        enabled: capability.enabled,
        metadata: capability.metadata.map(json_from_struct),
    }
}

fn package_info(package: InferencePackage) -> InferencePackageInfo {
    InferencePackageInfo {
        inference_package_id: package.inference_package_id,
        name: package.name,
        version: package.version,
        source: package.source,
        checksum: package.checksum,
        definition_counts: package.definition_counts,
        installed_at: timestamp_string(package.installed_at),
        installed_by: package.installed_by,
    }
}

fn model_endpoint(input: ModelEndpointInput) -> ModelEndpoint {
    ModelEndpoint {
        model_endpoint_id: String::new(),
        key: input.key,
        name: input.name,
        connector_type: input.connector_type,
        endpoint_url: input.endpoint_url,
        network_class: input.network_class,
        privacy_class: input.privacy_class,
        auth_modes: input.auth_modes,
        operations: input.operations,
        enabled: input.enabled,
        metadata: input.metadata.map(struct_from_map),
        network_class_value: 0,
        privacy_class_value: 0,
        auth_type_values: Vec::new(),
        operation_values: Vec::new(),
    }
}

fn inference_model(input: InferenceModelInput) -> InferenceModel {
    InferenceModel {
        model_id: String::new(),
        key: input.key,
        kind: input.kind,
        model_name: input.model_name,
        connector_types: input.connector_types,
        dimensions: input.dimensions,
        input_modalities: input.input_modalities,
        output_modalities: input.output_modalities,
        vector_space_key: input.vector_space_key,
        metadata: input.metadata.map(struct_from_map),
        kind_value: 0,
        context_tokens: input.context_tokens,
        max_output_tokens: input.max_output_tokens,
        enabled: input.enabled,
    }
}

fn vector_store(input: VectorStoreInput) -> VectorStore {
    VectorStore {
        vector_store_id: input.vector_store_id,
        key: input.key,
        name: input.name,
        r#type: input.r#type,
        privacy_class: input.privacy_class,
        enabled: input.enabled,
        config: input.config.map(struct_from_map),
        privacy_class_value: 0,
    }
}

fn model_endpoint_capability_definition(
    input: ModelEndpointCapabilityDefinitionInput,
) -> ModelEndpointCapabilityDefinition {
    ModelEndpointCapabilityDefinition {
        model_endpoint: input.model_endpoint,
        model_endpoint_id: input.model_endpoint_id,
        model: input.model,
        model_id: input.model_id,
        operation: input.operation,
        enabled: input.enabled,
        model_name_override: String::new(),
        metadata: input.metadata.map(struct_from_map),
    }
}

fn inference_catalog_error(err: mycel_sdk::Error) -> ConsoleCommandError {
    let conflict = match &err {
        mycel_sdk::Error::Status(status) => decode_vector_store_conflict(status),
        _ => None,
    };
    let mut error = sdk_error(err);
    if let Some(conflict) = conflict {
        let reason = VectorStoreCatalogConflictReason::try_from(conflict.reason)
            .map(|value| value.as_str_name().to_string())
            .unwrap_or_else(|_| format!("unsupported:{}", conflict.reason));
        error.detail = Some(
            serde_json::json!({
                "type": "vector_store_catalog_conflict",
                "reason": reason,
                "normalizedValue": conflict.normalized_value,
                "conflictingVectorStoreIds": conflict.conflicting_vector_store_ids,
            })
            .to_string(),
        );
    }
    error
}

fn decode_vector_store_conflict(status: &tonic::Status) -> Option<VectorStoreCatalogConflict> {
    let rpc_status = RpcStatusDetails::decode(status.details()).ok()?;
    rpc_status.details.into_iter().find_map(|detail| {
        if !detail
            .type_url
            .ends_with("/mycel.admin.v1.VectorStoreCatalogConflict")
        {
            return None;
        }
        VectorStoreCatalogConflict::decode(detail.value.as_slice()).ok()
    })
}

fn struct_from_map(map: Map<String, serde_json::Value>) -> Struct {
    Struct {
        fields: map
            .into_iter()
            .map(|(key, value)| (key, prost_value(value)))
            .collect(),
    }
}

fn json_from_struct(value: Struct) -> serde_json::Value {
    serde_json::Value::Object(
        value
            .fields
            .into_iter()
            .map(|(key, value)| (key, json_from_prost_value(value)))
            .collect(),
    )
}

fn json_from_prost_value(value: Value) -> serde_json::Value {
    match value.kind {
        Some(Kind::NullValue(_)) | None => serde_json::Value::Null,
        Some(Kind::BoolValue(value)) => serde_json::Value::Bool(value),
        Some(Kind::NumberValue(value)) => serde_json::Number::from_f64(value)
            .map(serde_json::Value::Number)
            .unwrap_or(serde_json::Value::Null),
        Some(Kind::StringValue(value)) => serde_json::Value::String(value),
        Some(Kind::ListValue(value)) => serde_json::Value::Array(
            value
                .values
                .into_iter()
                .map(json_from_prost_value)
                .collect(),
        ),
        Some(Kind::StructValue(value)) => json_from_struct(value),
    }
}

fn prost_value(value: serde_json::Value) -> Value {
    let kind = match value {
        serde_json::Value::Null => Kind::NullValue(0),
        serde_json::Value::Bool(value) => Kind::BoolValue(value),
        serde_json::Value::Number(value) => Kind::NumberValue(value.as_f64().unwrap_or(0.0)),
        serde_json::Value::String(value) => Kind::StringValue(value),
        serde_json::Value::Array(values) => Kind::ListValue(ListValue {
            values: values.into_iter().map(prost_value).collect(),
        }),
        serde_json::Value::Object(map) => Kind::StructValue(struct_from_map(map)),
    };
    Value { kind: Some(kind) }
}

fn timestamp_string(timestamp: Option<Timestamp>) -> String {
    timestamp
        .map(|timestamp| {
            if timestamp.nanos == 0 {
                format!("{}", timestamp.seconds)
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
    fn inference_model_info_exposes_canonical_limits_and_enabled_state() {
        let info = inference_model_info(InferenceModel {
            model_id: "model-1".to_string(),
            key: "provider/model".to_string(),
            context_tokens: 262_144,
            max_output_tokens: 32_768,
            enabled: false,
            ..Default::default()
        });

        assert_eq!(info.context_tokens, 262_144);
        assert_eq!(info.max_output_tokens, 32_768);
        assert!(!info.enabled);
    }

    #[test]
    fn preserves_vector_store_conflict_status_detail() {
        let conflict = VectorStoreCatalogConflict {
            reason: VectorStoreCatalogConflictReason::NameAlreadyExists as i32,
            normalized_value: "primary search".to_string(),
            conflicting_vector_store_ids: vec!["store-1".to_string()],
        };
        let detail = Any {
            type_url: "type.googleapis.com/mycel.admin.v1.VectorStoreCatalogConflict".to_string(),
            value: conflict.encode_to_vec(),
        };
        let rpc_status = RpcStatusDetails {
            code: tonic::Code::AlreadyExists as i32,
            message: "vector store name already exists".to_string(),
            details: vec![detail],
        };
        let status = tonic::Status::with_details(
            tonic::Code::AlreadyExists,
            "vector store name already exists",
            rpc_status.encode_to_vec().into(),
        );

        let error = inference_catalog_error(status.into());
        assert_eq!(error.kind, "conflict");
        let detail = error.detail.expect("structured conflict detail");
        assert!(detail.contains("vector_store_catalog_conflict"));
        assert!(detail.contains("primary search"));
        assert!(detail.contains("store-1"));
    }
}
