use std::path::Path;

use mycel_sdk::proto::{
    client::v1::{
        export_embedding_set_response, CreateEmbeddingSetRequest, DerivedDataCardinality,
        DerivedDataGenerationMode, DerivedDataWork, EmbeddingOwner, EmbeddingSet,
        EmbeddingSetOrigin, EmbeddingSetState, EmbeddingVectorInput, ExportEmbeddingSetRequest,
        GetDerivedSourceSnapshotRequest, GetEmbeddingSetRequest, ListDerivedDataWorkRequest,
        ListEmbeddingSetsRequest,
    },
    common::v1::{EntityKind, ResourceScope, SourcePrecondition},
};
use mycel_sdk::{
    abort_embedding_set_request, delete_embedding_set_request, encode_float64_le,
    finalize_embedding_set_request, prepare_upload_batches, publish_derived_request,
    DerivedSourceSnapshotHandle, EmbeddingSetHandle,
};
use tauri::State;
use tokio::io::AsyncWriteExt;

use crate::state::{AdminSession, AppState, EmbeddingUploadSession};

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EmbeddingScopeInput {
    pub space_id: String,
    pub domain_id: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ListEmbeddingSetsInput {
    pub space_id: String,
    pub domain_id: String,
    #[serde(default)]
    pub embedding_definition_version_id: String,
    #[serde(default)]
    pub include_deleted: bool,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StartDerivedEmbeddingUploadInput {
    pub space_id: String,
    pub domain_id: String,
    pub work_epoch_id: String,
    pub embedding_set_id: String,
    pub idempotency_key: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EmbeddingVectorDraftInput {
    pub embedding_id: String,
    pub instance_key: String,
    pub values: Vec<f64>,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UploadEmbeddingBatchInput {
    pub space_id: String,
    pub domain_id: String,
    pub embedding_set_id: String,
    pub batch_identity: String,
    pub vectors: Vec<EmbeddingVectorDraftInput>,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EmbeddingSetActionInput {
    pub space_id: String,
    pub domain_id: String,
    pub embedding_set_id: String,
    pub idempotency_key: String,
    #[serde(default)]
    pub reason: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportEmbeddingSetInput {
    pub space_id: String,
    pub domain_id: String,
    pub embedding_set_id: String,
    pub destination_path: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EmbeddingOwnerInfo {
    pub entity_kind: String,
    pub entity_id: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EmbeddingSetInfo {
    pub embedding_set_id: String,
    pub space_id: String,
    pub domain_id: String,
    pub owner: EmbeddingOwnerInfo,
    pub embedding_definition_version_id: String,
    pub embedding_type_id: String,
    pub generation: String,
    pub state: String,
    pub origin: String,
    pub source_count: String,
    pub expected_count: String,
    pub embedding_count: String,
    pub vector_bytes: String,
    pub committed_batch_count: String,
    pub work_epoch_id: String,
    pub revision: String,
    pub create_time: String,
    pub update_time: String,
    pub finalize_time: String,
    pub publish_time: String,
    pub abort_time: String,
    pub delete_time: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DerivedDataWorkInfo {
    pub work_epoch_id: String,
    pub space_id: String,
    pub domain_id: String,
    pub owner: EmbeddingOwnerInfo,
    pub embedding_definition_version_id: String,
    pub embedding_type_id: String,
    pub generation_mode: String,
    pub cardinality: String,
    pub required: bool,
    pub freshness: String,
    pub source_count: String,
    pub current_embedding_set_id: String,
    pub next_generation: String,
    pub expected_count: String,
    pub work_revision: String,
    pub create_time: String,
    pub update_time: String,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EmbeddingExportInfo {
    pub embedding_set_id: String,
    pub destination_path: String,
    pub vector_count: String,
    pub chunk_count: String,
    pub byte_count: String,
}

#[tauri::command]
pub async fn client_list_embedding_sets(
    input: ListEmbeddingSetsInput,
    state: State<'_, AppState>,
) -> Result<Vec<EmbeddingSetInfo>, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let sets = session
        ._data_client
        .list_all_embedding_sets(Some(ListEmbeddingSetsRequest {
            scope: Some(scope),
            embedding_definition_version_id: input
                .embedding_definition_version_id
                .trim()
                .to_owned(),
            include_deleted: input.include_deleted,
            page_size: 200,
            ..Default::default()
        }))
        .await
        .map_err(|error| error.to_string())?;
    Ok(sets.into_iter().map(embedding_set_info).collect())
}

#[tauri::command]
pub async fn client_list_derived_data_work(
    input: EmbeddingScopeInput,
    state: State<'_, AppState>,
) -> Result<Vec<DerivedDataWorkInfo>, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let work = session
        ._data_client
        .list_all_derived_data_work(Some(ListDerivedDataWorkRequest {
            scope: Some(scope),
            page_size: 200,
            ..Default::default()
        }))
        .await
        .map_err(|error| error.to_string())?;
    Ok(work.into_iter().map(derived_work_info).collect())
}

#[tauri::command]
pub async fn client_start_derived_embedding_upload(
    input: StartDerivedEmbeddingUploadInput,
    state: State<'_, AppState>,
) -> Result<EmbeddingSetInfo, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let work_epoch_id = required(&input.work_epoch_id, "Work epoch ID")?;
    let embedding_set_id = required(&input.embedding_set_id, "Embedding set ID")?;
    let idempotency_key = required(&input.idempotency_key, "Idempotency key")?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let snapshot = session
        ._data_client
        .get_derived_source_snapshot(GetDerivedSourceSnapshotRequest {
            scope: Some(scope.clone()),
            work_epoch_id,
            read_context: None,
        })
        .await
        .map_err(|error| error.to_string())?
        .source_snapshot
        .ok_or_else(|| "Derived source response did not include a snapshot".to_string())?;
    let work = snapshot
        .work
        .as_ref()
        .ok_or_else(|| "Derived source snapshot did not include work".to_string())?;
    let source_preconditions = work
        .sources
        .iter()
        .map(|source| SourcePrecondition {
            source: source.r#ref.clone(),
            expected_revision: source.revision.clone(),
            require_current: true,
        })
        .collect();
    let response = session
        ._data_client
        .create_embedding_set(CreateEmbeddingSetRequest {
            scope: Some(scope),
            embedding_set_id: embedding_set_id.clone(),
            owner: work.owner.clone(),
            embedding_definition_version_id: work.embedding_definition_version_id.clone(),
            origin: EmbeddingSetOrigin::ExternalWorker as i32,
            sources: work.sources.clone(),
            source_preconditions,
            work_epoch_id: work.work_epoch_id.clone(),
            expected_count: work.expected_count,
            maximum_vector_bytes: None,
            idempotency_key,
        })
        .await
        .map_err(|error| error.to_string())?;
    let set = response
        .embedding_set
        .ok_or_else(|| "Create embedding set response did not include a set".to_string())?;
    state.embedding_uploads.write().await.insert(
        embedding_set_id,
        EmbeddingUploadSession {
            vectors: Vec::new(),
        },
    );
    Ok(embedding_set_info(set))
}

#[tauri::command]
pub async fn client_upload_embedding_batch(
    input: UploadEmbeddingBatchInput,
    state: State<'_, AppState>,
) -> Result<EmbeddingSetInfo, String> {
    if input.vectors.is_empty() {
        return Err("At least one vector is required".to_string());
    }
    let scope = scope(&input.space_id, &input.domain_id)?;
    let set_id = required(&input.embedding_set_id, "Embedding set ID")?;
    let batch_identity = required(&input.batch_identity, "Stable batch identity")?;
    let vectors = input
        .vectors
        .into_iter()
        .map(|value| {
            Ok(EmbeddingVectorInput {
                embedding_id: required(&value.embedding_id, "Embedding ID")?,
                instance_key: required(&value.instance_key, "Instance key")?,
                vector_float32_le: encode_float64_le(&value.values)
                    .map_err(|error| error.to_string())?,
                source_segment: None,
                represented_sources: Vec::new(),
            })
        })
        .collect::<Result<Vec<_>, String>>()?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let current = get_embedding_set(session, scope.clone(), &set_id).await?;
    let represented_sources = current
        .sources
        .iter()
        .filter_map(|source| source.r#ref.clone())
        .collect::<Vec<_>>();
    let vectors = vectors
        .into_iter()
        .map(|mut vector| {
            vector.represented_sources = represented_sources.clone();
            vector
        })
        .collect::<Vec<_>>();
    let handle = EmbeddingSetHandle::from_set(&current).map_err(|error| error.to_string())?;
    let batches = prepare_upload_batches(&set_id, &batch_identity, &vectors, 256)
        .map_err(|error| error.to_string())?;
    session
        ._data_client
        .upload_embedding_batches(&handle, &batches, 0)
        .await
        .map_err(|error| error.to_string())?;
    drop(guard);
    let mut uploads = state.embedding_uploads.write().await;
    let upload = uploads.get_mut(&set_id).ok_or_else(|| {
        "This Console session did not start the upload; abort or restart it".to_string()
    })?;
    for vector in vectors {
        if let Some(existing) = upload
            .vectors
            .iter()
            .find(|existing| existing.embedding_id == vector.embedding_id)
        {
            if existing != &vector {
                return Err(
                    "Embedding identity conflicts with the current Console upload".to_string(),
                );
            }
        } else {
            upload.vectors.push(vector);
        }
    }
    drop(uploads);
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    Ok(embedding_set_info(
        get_embedding_set(session, scope, &set_id).await?,
    ))
}

#[tauri::command]
pub async fn client_finalize_embedding_set(
    input: EmbeddingSetActionInput,
    state: State<'_, AppState>,
) -> Result<EmbeddingSetInfo, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let set_id = required(&input.embedding_set_id, "Embedding set ID")?;
    let vectors = state
        .embedding_uploads
        .read()
        .await
        .get(&set_id)
        .map(|upload| upload.vectors.clone())
        .ok_or_else(|| "This Console session does not retain the upload bytes; abort the set or resume with the original client".to_string())?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let current = get_embedding_set(session, scope, &set_id).await?;
    let handle = EmbeddingSetHandle::from_set(&current).map_err(|error| error.to_string())?;
    let request = finalize_embedding_set_request(
        &handle,
        &vectors,
        current.expected_count,
        required(&input.idempotency_key, "Idempotency key")?,
    )
    .map_err(|error| error.to_string())?;
    let set = session
        ._data_client
        .finalize_embedding_set(request)
        .await
        .map_err(|error| error.to_string())?
        .embedding_set
        .ok_or_else(|| "Finalize response did not include a set".to_string())?;
    Ok(embedding_set_info(set))
}

#[tauri::command]
pub async fn client_publish_embedding_set(
    input: EmbeddingSetActionInput,
    state: State<'_, AppState>,
) -> Result<EmbeddingSetInfo, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let set_id = required(&input.embedding_set_id, "Embedding set ID")?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let current = get_embedding_set(session, scope.clone(), &set_id).await?;
    if current.work_epoch_id.trim().is_empty() {
        return Err("Console publication requires a derived-data work epoch".to_string());
    }
    let snapshot = session
        ._data_client
        .get_derived_source_snapshot(GetDerivedSourceSnapshotRequest {
            scope: Some(scope),
            work_epoch_id: current.work_epoch_id.clone(),
            read_context: None,
        })
        .await
        .map_err(|error| error.to_string())?
        .source_snapshot
        .ok_or_else(|| "Derived source response did not include a snapshot".to_string())?;
    let handle = EmbeddingSetHandle::from_set(&current).map_err(|error| error.to_string())?;
    let source =
        DerivedSourceSnapshotHandle::from_snapshot(&snapshot).map_err(|error| error.to_string())?;
    let request = publish_derived_request(
        &handle,
        &source,
        required(&input.idempotency_key, "Idempotency key")?,
    )
    .map_err(|error| error.to_string())?;
    let set = session
        ._data_client
        .publish_derived_data(request)
        .await
        .map_err(|error| error.to_string())?
        .embedding_set
        .ok_or_else(|| "Publish response did not include a set".to_string())?;
    state.embedding_uploads.write().await.remove(&set_id);
    Ok(embedding_set_info(set))
}

#[tauri::command]
pub async fn client_abort_embedding_set(
    input: EmbeddingSetActionInput,
    state: State<'_, AppState>,
) -> Result<EmbeddingSetInfo, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let set_id = required(&input.embedding_set_id, "Embedding set ID")?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let current = get_embedding_set(session, scope, &set_id).await?;
    let handle = EmbeddingSetHandle::from_set(&current).map_err(|error| error.to_string())?;
    let request = abort_embedding_set_request(
        &handle,
        required(&input.reason, "Abort reason")?,
        required(&input.idempotency_key, "Idempotency key")?,
    )
    .map_err(|error| error.to_string())?;
    let set = session
        ._data_client
        .abort_embedding_set(request)
        .await
        .map_err(|error| error.to_string())?
        .embedding_set
        .ok_or_else(|| "Abort response did not include a set".to_string())?;
    state.embedding_uploads.write().await.remove(&set_id);
    Ok(embedding_set_info(set))
}

#[tauri::command]
pub async fn client_delete_embedding_set(
    input: EmbeddingSetActionInput,
    state: State<'_, AppState>,
) -> Result<EmbeddingSetInfo, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let set_id = required(&input.embedding_set_id, "Embedding set ID")?;
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let current = get_embedding_set(session, scope.clone(), &set_id).await?;
    let handle = EmbeddingSetHandle::from_set(&current).map_err(|error| error.to_string())?;
    let request = delete_embedding_set_request(
        &handle,
        required(&input.idempotency_key, "Idempotency key")?,
    )
    .map_err(|error| error.to_string())?;
    session
        ._data_client
        .delete_embedding_set(request)
        .await
        .map_err(|error| error.to_string())?;
    state.embedding_uploads.write().await.remove(&set_id);
    let deleted = get_embedding_set(session, scope, &set_id).await?;
    Ok(embedding_set_info(deleted))
}

#[tauri::command]
pub async fn client_export_embedding_set(
    input: ExportEmbeddingSetInput,
    state: State<'_, AppState>,
) -> Result<EmbeddingExportInfo, String> {
    let scope = scope(&input.space_id, &input.domain_id)?;
    let set_id = required(&input.embedding_set_id, "Embedding set ID")?;
    let destination = required(&input.destination_path, "Destination path")?;
    if Path::new(&destination).exists() {
        return Err("Export destination already exists; choose a new file".to_string());
    }
    let mut guard = state.admin.write().await;
    let session = authenticated_session(&mut guard)?;
    let mut stream = session
        ._data_client
        .open_embedding_set_export(ExportEmbeddingSetRequest {
            scope: Some(scope),
            embedding_set_id: set_id.clone(),
            read_context: None,
            start_after_instance_key: String::new(),
            maximum_vectors_per_chunk: 256,
        })
        .await
        .map_err(|error| error.to_string())?;
    let mut file = tokio::fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(&destination)
        .await
        .map_err(|error| format!("Open export destination: {error}"))?;
    let mut vector_count = 0u64;
    let mut chunk_count = 0u64;
    let mut byte_count = 0u64;
    while let Some(response) = stream.message().await.map_err(|error| error.to_string())? {
        match response.part {
            Some(export_embedding_set_response::Part::Header(header)) => {
                let set = header
                    .embedding_set
                    .ok_or_else(|| "Export header did not include a set".to_string())?;
                write_json_line(
                    &mut file,
                    serde_json::json!({"type":"header","embeddingSet":embedding_set_info(set)}),
                )
                .await?;
            }
            Some(export_embedding_set_response::Part::Chunk(chunk)) => {
                chunk_count += 1;
                vector_count += chunk.vectors.len() as u64;
                let vectors = chunk
                    .vectors
                    .into_iter()
                    .map(|vector| {
                        byte_count += vector.vector_float32_le.len() as u64;
                        serde_json::json!({
                            "embeddingId": vector.embedding_id,
                            "instanceKey": vector.instance_key,
                            "vectorFloat32LeHex": hex(&vector.vector_float32_le),
                            "representedSourceCount": vector.represented_sources.len().to_string(),
                            "sourceSegmentKey": vector.source_segment.map(|value| value.segment_key).unwrap_or_default(),
                        })
                    })
                    .collect::<Vec<_>>();
                write_json_line(
                    &mut file,
                    serde_json::json!({
                        "type":"chunk",
                        "sequence":chunk.sequence.to_string(),
                        "lastInstanceKey":chunk.last_instance_key,
                        "finalChunk":chunk.final_chunk,
                        "vectors":vectors,
                    }),
                )
                .await?;
            }
            None => return Err("Export stream returned an unknown part".to_string()),
        }
    }
    file.flush()
        .await
        .map_err(|error| format!("Flush export: {error}"))?;
    Ok(EmbeddingExportInfo {
        embedding_set_id: set_id,
        destination_path: destination,
        vector_count: vector_count.to_string(),
        chunk_count: chunk_count.to_string(),
        byte_count: byte_count.to_string(),
    })
}

async fn get_embedding_set(
    session: &mut AdminSession,
    scope: ResourceScope,
    set_id: &str,
) -> Result<EmbeddingSet, String> {
    session
        ._data_client
        .get_embedding_set(GetEmbeddingSetRequest {
            scope: Some(scope),
            embedding_set_id: set_id.to_owned(),
            read_context: None,
        })
        .await
        .map_err(|error| error.to_string())?
        .embedding_set
        .ok_or_else(|| "Get embedding set response did not include a set".to_string())
}

fn embedding_set_info(value: EmbeddingSet) -> EmbeddingSetInfo {
    let scope = value.scope.unwrap_or_default();
    EmbeddingSetInfo {
        embedding_set_id: value.embedding_set_id,
        space_id: scope.space_id,
        domain_id: scope.domain_id,
        owner: owner_info(value.owner),
        embedding_definition_version_id: value.embedding_definition_version_id,
        embedding_type_id: value.embedding_type_id,
        generation: value.generation.to_string(),
        state: enum_name::<EmbeddingSetState>(value.state, "EMBEDDING_SET_STATE_"),
        origin: enum_name::<EmbeddingSetOrigin>(value.origin, "EMBEDDING_SET_ORIGIN_"),
        source_count: value.sources.len().to_string(),
        expected_count: value
            .expected_count
            .map(|count| count.to_string())
            .unwrap_or_default(),
        embedding_count: value.embedding_count.to_string(),
        vector_bytes: value.vector_bytes.to_string(),
        committed_batch_count: value.committed_batch_count.to_string(),
        work_epoch_id: value.work_epoch_id,
        revision: value
            .revision
            .map(|revision| revision.revision.to_string())
            .unwrap_or_default(),
        create_time: timestamp_string(value.create_time),
        update_time: timestamp_string(value.update_time),
        finalize_time: timestamp_string(value.finalize_time),
        publish_time: timestamp_string(value.publish_time),
        abort_time: timestamp_string(value.abort_time),
        delete_time: timestamp_string(value.delete_time),
    }
}

fn derived_work_info(value: DerivedDataWork) -> DerivedDataWorkInfo {
    let scope = value.scope.unwrap_or_default();
    DerivedDataWorkInfo {
        work_epoch_id: value.work_epoch_id,
        space_id: scope.space_id,
        domain_id: scope.domain_id,
        owner: owner_info(value.owner),
        embedding_definition_version_id: value.embedding_definition_version_id,
        embedding_type_id: value.embedding_type_id,
        generation_mode: enum_name::<DerivedDataGenerationMode>(
            value.generation_mode,
            "DERIVED_DATA_GENERATION_MODE_",
        ),
        cardinality: enum_name::<DerivedDataCardinality>(
            value.cardinality,
            "DERIVED_DATA_CARDINALITY_",
        ),
        required: value.required,
        freshness: mycel_sdk::proto::common::v1::Freshness::try_from(value.freshness)
            .map(|freshness| {
                freshness
                    .as_str_name()
                    .trim_start_matches("FRESHNESS_")
                    .to_ascii_lowercase()
            })
            .unwrap_or_default(),
        source_count: value.sources.len().to_string(),
        current_embedding_set_id: value.current_embedding_set_id,
        next_generation: value.next_generation.to_string(),
        expected_count: value
            .expected_count
            .map(|count| count.to_string())
            .unwrap_or_default(),
        work_revision: value
            .work_revision
            .map(|revision| revision.revision.to_string())
            .unwrap_or_default(),
        create_time: timestamp_string(value.create_time),
        update_time: timestamp_string(value.update_time),
    }
}

fn owner_info(value: Option<EmbeddingOwner>) -> EmbeddingOwnerInfo {
    let value = value.unwrap_or_default();
    EmbeddingOwnerInfo {
        entity_kind: EntityKind::try_from(value.entity_kind)
            .map(|kind| {
                kind.as_str_name()
                    .trim_start_matches("ENTITY_KIND_")
                    .to_ascii_lowercase()
            })
            .unwrap_or_default(),
        entity_id: value.entity_id,
    }
}

trait ProtoEnumName: TryFrom<i32> {
    fn name(&self) -> &'static str;
}

impl ProtoEnumName for EmbeddingSetState {
    fn name(&self) -> &'static str {
        self.as_str_name()
    }
}
impl ProtoEnumName for EmbeddingSetOrigin {
    fn name(&self) -> &'static str {
        self.as_str_name()
    }
}
impl ProtoEnumName for DerivedDataGenerationMode {
    fn name(&self) -> &'static str {
        self.as_str_name()
    }
}
impl ProtoEnumName for DerivedDataCardinality {
    fn name(&self) -> &'static str {
        self.as_str_name()
    }
}

fn enum_name<T>(value: i32, prefix: &str) -> String
where
    T: ProtoEnumName,
{
    T::try_from(value)
        .ok()
        .map(|value| value.name().trim_start_matches(prefix).to_ascii_lowercase())
        .unwrap_or_default()
}

fn authenticated_session<'a>(
    guard: &'a mut Option<AdminSession>,
) -> Result<&'a mut AdminSession, String> {
    guard
        .as_mut()
        .ok_or_else(|| "Not authenticated".to_string())
}

fn scope(space_id: &str, domain_id: &str) -> Result<ResourceScope, String> {
    Ok(ResourceScope {
        space_id: required(space_id, "Space ID")?,
        domain_id: required(domain_id, "Domain ID")?,
    })
}

fn required(value: &str, label: &str) -> Result<String, String> {
    let value = value.trim();
    if value.is_empty() {
        Err(format!("{label} is required"))
    } else {
        Ok(value.to_owned())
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

fn hex(value: &[u8]) -> String {
    value.iter().map(|byte| format!("{byte:02x}")).collect()
}

async fn write_json_line(
    file: &mut tokio::fs::File,
    value: serde_json::Value,
) -> Result<(), String> {
    let mut raw = serde_json::to_vec(&value).map_err(|error| error.to_string())?;
    raw.push(b'\n');
    file.write_all(&raw)
        .await
        .map_err(|error| format!("Write export: {error}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn set_mapping_exposes_decimal_strings_without_opaque_evidence() {
        let info = embedding_set_info(EmbeddingSet {
            embedding_set_id: "set-1".into(),
            generation: u64::MAX,
            embedding_count: u64::MAX,
            vector_bytes: u64::MAX,
            committed_batch_count: u64::MAX,
            revision_token: vec![1, 2, 3],
            publication_token: vec![4, 5, 6],
            embedding_type_fingerprint: vec![7, 8, 9],
            source_fingerprint: vec![10, 11, 12],
            revision: Some(mycel_sdk::proto::common::v1::DomainRevision {
                consistency_domain_id: "domain".into(),
                revision: u64::MAX,
            }),
            ..Default::default()
        });
        let serialized = serde_json::to_string(&info).unwrap();
        assert_eq!(info.generation, u64::MAX.to_string());
        assert_eq!(info.revision, u64::MAX.to_string());
        assert!(!serialized.contains("revisionToken"));
        assert!(!serialized.contains("publicationToken"));
        assert!(!serialized.contains("fingerprint"));
        assert!(!serialized.contains("vectorFloat32"));
    }
}
