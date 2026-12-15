use tokio::sync::RwLock;

pub const REQUIRED_API_CONTRACT_ID: &str = "myceldb-semantic-refactoring-2.0";

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ServerCompatibilityInfo {
    pub daemon_build_version: String,
    pub api_contract_id: String,
    pub feature_contract_versions: std::collections::HashMap<String, String>,
    pub enabled_services: Vec<String>,
}

impl From<mycel_sdk::proto::common::v1::ServerCompatibility> for ServerCompatibilityInfo {
    fn from(value: mycel_sdk::proto::common::v1::ServerCompatibility) -> Self {
        Self {
            daemon_build_version: value.daemon_build_version,
            api_contract_id: value.api_contract_id,
            feature_contract_versions: value.feature_contract_versions,
            enabled_services: value.enabled_services,
        }
    }
}

pub struct AppState {
    pub admin: RwLock<Option<AdminSession>>,
    pub client_query: RwLock<Option<ClientQuerySession>>,
    pub schema_plans: RwLock<std::collections::HashMap<String, mycel_sdk::SchemaPlanHandle>>,
    pub embedding_uploads: RwLock<std::collections::HashMap<String, EmbeddingUploadSession>>,
    pub retrieval_pages:
        RwLock<std::collections::HashMap<String, Option<mycel_sdk::RetrievalPager>>>,
    pub search_profile_pages:
        RwLock<std::collections::HashMap<String, Option<mycel_sdk::SearchProfilePager>>>,
    pub retrieval_storage_inspections: RwLock<
        std::collections::HashMap<String, mycel_sdk::proto::admin::v1::RetrievalStorageInspection>,
    >,
    pub retrieval_storage_plans: RwLock<
        std::collections::HashMap<String, mycel_sdk::proto::admin::v1::RetrievalStorageActionPlan>,
    >,
}

pub struct EmbeddingUploadSession {
    pub vectors: Vec<mycel_sdk::proto::client::v1::EmbeddingVectorInput>,
}

impl Default for AppState {
    fn default() -> Self {
        Self {
            admin: RwLock::new(None),
            client_query: RwLock::new(None),
            schema_plans: RwLock::new(std::collections::HashMap::new()),
            embedding_uploads: RwLock::new(std::collections::HashMap::new()),
            retrieval_pages: RwLock::new(std::collections::HashMap::new()),
            search_profile_pages: RwLock::new(std::collections::HashMap::new()),
            retrieval_storage_inspections: RwLock::new(std::collections::HashMap::new()),
            retrieval_storage_plans: RwLock::new(std::collections::HashMap::new()),
        }
    }
}

pub struct ClientQuerySession {
    pub addr: String,
    pub username: String,
    pub compatibility: ServerCompatibilityInfo,
    pub _client: mycel_sdk::Client,
}

impl ClientQuerySession {
    pub fn summary(&self) -> ClientQuerySessionInfo {
        ClientQuerySessionInfo {
            addr: self.addr.clone(),
            username: self.username.clone(),
            compatibility: self.compatibility.clone(),
        }
    }
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ClientQuerySessionInfo {
    pub addr: String,
    pub username: String,
    pub compatibility: ServerCompatibilityInfo,
}

pub struct AdminSession {
    pub addr: String,
    pub principal_id: String,
    pub username: String,
    pub compatibility: ServerCompatibilityInfo,
    pub _client: mycel_sdk::AdminClient,
    pub _data_client: mycel_sdk::Client,
}

impl AdminSession {
    pub fn summary(&self) -> PrincipalSession {
        PrincipalSession {
            addr: self.addr.clone(),
            principal_id: self.principal_id.clone(),
            username: self.username.clone(),
            compatibility: self.compatibility.clone(),
        }
    }
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PrincipalSession {
    pub addr: String,
    pub principal_id: String,
    pub username: String,
    pub compatibility: ServerCompatibilityInfo,
}
