mod commands;
#[cfg(test)]
mod phase13_live_contract;
mod state;

use commands::activity::{admin_get_activity_event, admin_list_activity_events};
use commands::analyzers::{
    admin_create_managed_analyzer, admin_create_managed_analyzer_version,
    admin_delete_managed_analyzer, admin_list_managed_analyzer_usage,
    admin_list_managed_analyzer_versions, admin_list_managed_analyzers,
    admin_manage_analyzer_version_lifecycle,
};
use commands::auth::{
    admin_connection_diagnostics, admin_get_my_access, admin_login, admin_logout, admin_whoami,
};
use commands::automations::{
    admin_create_automation, admin_delete_automation, admin_disable_automation,
    admin_disable_graph_automation_binding, admin_disable_graph_procedure, admin_enable_automation,
    admin_enable_graph_automation_binding, admin_enable_graph_procedure, admin_get_automation,
    admin_get_automation_run, admin_get_graph_automation_binding, admin_get_graph_procedure,
    admin_list_automation_invocations, admin_list_automations,
    admin_list_graph_automation_bindings, admin_list_graph_procedures, admin_update_automation,
    admin_validate_automation,
};
use commands::backups::{
    admin_apply_repository_retention, admin_cancel_backup_operation,
    admin_create_backup_repository, admin_delete_backup_repository, admin_delete_backup_set,
    admin_get_backup_observability, admin_get_backup_operation, admin_get_backup_policy,
    admin_list_backup_operations, admin_list_backup_repositories, admin_list_backup_sets,
    admin_plan_repository_retention, admin_plan_restore, admin_start_backup,
    admin_update_backup_policy, admin_update_backup_repository, admin_validate_backup_repository,
    admin_validate_backup_set,
};
use commands::client_query::{
    admin_console_client_query_login, admin_console_client_query_logout,
    admin_console_client_query_session, admin_console_create_blob_attachment,
    admin_console_execute_gql, admin_console_execute_gql_script, admin_console_execute_graph_query,
    admin_console_explain_gql,
};
use commands::cluster::{
    admin_get_cluster_health, admin_get_cluster_runtime_status, admin_get_cluster_status,
    admin_get_graph_consistency_report, admin_get_local_graph_consistency,
    admin_get_local_graph_forensic_export, admin_list_cluster_members, admin_list_raft_groups,
    admin_lookup_space_route,
};
use commands::domains::admin_list_domains;
use commands::embedding_definitions::{
    admin_create_managed_embedding_definition, admin_create_managed_embedding_definition_version,
    admin_delete_managed_embedding_definition, admin_list_managed_embedding_definition_usage,
    admin_list_managed_embedding_definition_versions, admin_list_managed_embedding_definitions,
    admin_manage_embedding_definition_version_lifecycle,
};
use commands::embedding_sets::{
    client_abort_embedding_set, client_delete_embedding_set, client_export_embedding_set,
    client_finalize_embedding_set, client_list_derived_data_work, client_list_embedding_sets,
    client_publish_embedding_set, client_start_derived_embedding_upload,
    client_upload_embedding_batch,
};
use commands::embedding_types::{
    admin_create_managed_embedding_type, admin_list_managed_embedding_type_claims,
    admin_list_managed_embedding_types, admin_manage_embedding_type_lifecycle,
    admin_reconcile_managed_embedding_type_claims, admin_update_managed_embedding_type,
};
use commands::indexes::{
    admin_cancel_retrieval_maintenance_operation, admin_delete_index,
    admin_get_retrieval_maintenance_operation, admin_inspect_retrieval_maintenance,
    admin_list_index_generations, admin_list_index_versions, admin_list_indexes,
    admin_list_retrieval_maintenance_operations, admin_manage_index_version,
    admin_retry_retrieval_maintenance_operation, admin_start_embedding_backfill,
    admin_start_managed_embedding_generation, admin_start_retrieval_compaction,
    admin_start_retrieval_rebuild, admin_start_retrieval_reconciliation,
    admin_validate_retrieval_maintenance,
};
use commands::inference::{
    admin_apply_inference_package, admin_list_inference_packages,
    admin_list_model_endpoint_capabilities, admin_list_model_endpoints, admin_list_models,
    admin_list_vector_stores,
};
use commands::inference_attempts::admin_list_managed_inference_attempts;
use commands::inference_authorization::{
    admin_create_managed_inference_authorization_policy,
    admin_create_managed_inference_credential_grant,
    admin_expire_managed_inference_authorization_policy,
    admin_list_managed_inference_authorization_policies,
    admin_list_managed_inference_credential_grants,
    admin_revoke_managed_inference_credential_grant,
};
use commands::inference_budgets::{
    admin_activate_managed_inference_budget_version, admin_create_managed_inference_budget,
    admin_create_managed_inference_budget_version, admin_get_managed_inference_budget_usage,
    admin_list_managed_inference_budget_versions, admin_list_managed_inference_budgets,
};
use commands::inference_catalog::{
    admin_create_managed_inference_catalog_resource,
    admin_create_managed_inference_catalog_version, admin_list_managed_inference_catalog_resources,
    admin_list_managed_inference_catalog_versions, admin_manage_inference_catalog_version,
};
use commands::inference_profiles::{
    admin_create_managed_inference_profile, admin_create_managed_inference_profile_version,
    admin_delete_managed_inference_profile, admin_list_managed_inference_profile_usage,
    admin_list_managed_inference_profile_versions, admin_list_managed_inference_profiles,
    admin_manage_inference_profile_version_lifecycle,
};
use commands::phase3_control_plane::{
    admin_create_phase3_credential, admin_delete_phase3_credential, admin_get_phase3_control_plane,
    admin_rotate_phase3_credential, admin_set_phase3_credential_status,
};
use commands::procedure_inference::{
    admin_get_procedure_inference_attempt, admin_list_procedure_inference_attempt_changes,
    admin_list_procedure_inference_attempts,
};
use commands::retrieval::{
    client_cancel_exact_retrieval, client_cancel_search_profile, client_continue_exact_retrieval,
    client_continue_search_profile, client_execute_exact_retrieval, client_execute_search_profile,
    client_explain_exact_retrieval, client_explain_search_profile,
};
use commands::retrieval_storage::{
    admin_apply_retrieval_storage_action, admin_cancel_retrieval_storage_operation,
    admin_get_retrieval_storage_operation, admin_inspect_retrieval_storage,
    admin_list_retrieval_storage_operations, admin_plan_retrieval_storage_action,
};
use commands::schemas::{
    admin_apply_domain_schema_plan, admin_delete_domain_schema, admin_get_domain_schema,
    admin_plan_domain_schema, admin_validate_domain_schema,
};
use commands::search_profiles::{
    admin_create_search_profile, admin_create_search_profile_version, admin_delete_search_profile,
    admin_list_search_profile_versions, admin_list_search_profiles,
    admin_manage_search_profile_version, admin_validate_search_profile_version,
};
use commands::spaces::{
    admin_create_space, admin_delete_space, admin_get_space, admin_list_spaces,
};
use commands::usage::{
    admin_batch_get_usage, admin_get_usage, admin_get_usage_accounting_health, admin_list_usage,
};
use commands::users::{
    admin_create_principal, admin_delete_principal, admin_disable_principal,
    admin_enable_principal, admin_get_principal, admin_grant_principal_capability,
    admin_grant_principal_role, admin_list_principal_capabilities, admin_list_principal_roles,
    admin_list_principal_sessions, admin_list_principals, admin_revoke_principal_capability,
    admin_revoke_principal_role, admin_revoke_principal_session, admin_revoke_principal_sessions,
    admin_set_principal_capabilities_for_scope, admin_set_principal_password,
    admin_set_principal_roles_for_scope,
};
use state::AppState;

#[cfg(test)]
fn phase13_live_test_app() -> tauri::App<tauri::test::MockRuntime> {
    tauri::test::mock_builder()
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![
            admin_connection_diagnostics,
            admin_login,
            admin_logout,
            admin_whoami,
            admin_create_space,
            admin_grant_principal_capability,
            admin_console_client_query_login,
            admin_console_client_query_session,
            admin_console_client_query_logout,
            admin_console_execute_gql,
            admin_list_search_profiles,
            client_execute_search_profile,
            client_execute_exact_retrieval,
            client_cancel_exact_retrieval,
            client_cancel_search_profile,
            admin_inspect_retrieval_maintenance,
            admin_validate_retrieval_maintenance,
            admin_inspect_retrieval_storage,
            admin_plan_retrieval_storage_action,
            admin_apply_retrieval_storage_action,
            admin_get_retrieval_storage_operation,
        ])
        .build(tauri::test::mock_context(tauri::test::noop_assets()))
        .expect("build phase 13 live-contract test application")
}

pub fn run() {
    tauri::Builder::default()
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![
            admin_login,
            admin_connection_diagnostics,
            admin_logout,
            admin_whoami,
            admin_get_my_access,
            admin_list_activity_events,
            admin_get_activity_event,
            admin_console_client_query_login,
            admin_console_client_query_logout,
            admin_console_client_query_session,
            admin_console_create_blob_attachment,
            admin_console_execute_graph_query,
            admin_console_execute_gql,
            admin_console_execute_gql_script,
            admin_console_explain_gql,
            admin_list_principals,
            admin_get_principal,
            admin_list_principal_roles,
            admin_list_principal_capabilities,
            admin_grant_principal_role,
            admin_revoke_principal_role,
            admin_set_principal_roles_for_scope,
            admin_grant_principal_capability,
            admin_revoke_principal_capability,
            admin_set_principal_capabilities_for_scope,
            admin_list_principal_sessions,
            admin_revoke_principal_session,
            admin_revoke_principal_sessions,
            admin_list_spaces,
            admin_get_space,
            admin_create_space,
            admin_delete_space,
            admin_get_usage,
            admin_batch_get_usage,
            admin_list_usage,
            admin_get_usage_accounting_health,
            admin_get_domain_schema,
            admin_validate_domain_schema,
            admin_plan_domain_schema,
            admin_apply_domain_schema_plan,
            admin_delete_domain_schema,
            admin_list_automations,
            admin_get_automation,
            admin_validate_automation,
            admin_create_automation,
            admin_update_automation,
            admin_delete_automation,
            admin_enable_automation,
            admin_disable_automation,
            admin_list_automation_invocations,
            admin_get_automation_run,
            admin_list_graph_procedures,
            admin_get_graph_procedure,
            admin_enable_graph_procedure,
            admin_disable_graph_procedure,
            admin_list_graph_automation_bindings,
            admin_get_graph_automation_binding,
            admin_enable_graph_automation_binding,
            admin_disable_graph_automation_binding,
            admin_get_procedure_inference_attempt,
            admin_list_procedure_inference_attempts,
            admin_list_procedure_inference_attempt_changes,
            admin_list_domains,
            admin_create_principal,
            admin_disable_principal,
            admin_enable_principal,
            admin_delete_principal,
            admin_set_principal_password,
            admin_get_backup_policy,
            admin_update_backup_policy,
            admin_list_backup_repositories,
            admin_create_backup_repository,
            admin_update_backup_repository,
            admin_validate_backup_repository,
            admin_delete_backup_repository,
            admin_plan_repository_retention,
            admin_apply_repository_retention,
            admin_get_backup_observability,
            admin_plan_restore,
            admin_start_backup,
            admin_get_backup_operation,
            admin_cancel_backup_operation,
            admin_list_backup_operations,
            admin_list_backup_sets,
            admin_validate_backup_set,
            admin_delete_backup_set,
            admin_get_cluster_status,
            admin_get_cluster_health,
            admin_get_cluster_runtime_status,
            admin_list_raft_groups,
            admin_lookup_space_route,
            admin_get_local_graph_consistency,
            admin_get_graph_consistency_report,
            admin_get_local_graph_forensic_export,
            admin_list_cluster_members,
            admin_list_inference_packages,
            admin_get_phase3_control_plane,
            admin_list_managed_analyzers,
            admin_create_managed_analyzer,
            admin_list_managed_analyzer_versions,
            admin_create_managed_analyzer_version,
            admin_manage_analyzer_version_lifecycle,
            admin_delete_managed_analyzer,
            admin_list_managed_analyzer_usage,
            admin_list_managed_embedding_definitions,
            admin_create_managed_embedding_definition,
            admin_list_managed_embedding_definition_versions,
            admin_create_managed_embedding_definition_version,
            admin_manage_embedding_definition_version_lifecycle,
            admin_delete_managed_embedding_definition,
            admin_list_managed_embedding_definition_usage,
            client_list_embedding_sets,
            client_list_derived_data_work,
            client_start_derived_embedding_upload,
            client_upload_embedding_batch,
            client_finalize_embedding_set,
            client_publish_embedding_set,
            client_abort_embedding_set,
            client_delete_embedding_set,
            client_export_embedding_set,
            admin_list_managed_embedding_types,
            admin_create_managed_embedding_type,
            admin_update_managed_embedding_type,
            admin_manage_embedding_type_lifecycle,
            admin_list_managed_embedding_type_claims,
            admin_reconcile_managed_embedding_type_claims,
            admin_create_phase3_credential,
            admin_rotate_phase3_credential,
            admin_set_phase3_credential_status,
            admin_delete_phase3_credential,
            admin_list_managed_inference_attempts,
            admin_list_managed_inference_credential_grants,
            admin_create_managed_inference_credential_grant,
            admin_revoke_managed_inference_credential_grant,
            admin_list_managed_inference_authorization_policies,
            admin_create_managed_inference_authorization_policy,
            admin_expire_managed_inference_authorization_policy,
            admin_list_managed_inference_budgets,
            admin_create_managed_inference_budget,
            admin_list_managed_inference_budget_versions,
            admin_create_managed_inference_budget_version,
            admin_activate_managed_inference_budget_version,
            admin_get_managed_inference_budget_usage,
            admin_list_managed_inference_catalog_resources,
            admin_create_managed_inference_catalog_resource,
            admin_list_managed_inference_catalog_versions,
            admin_create_managed_inference_catalog_version,
            admin_manage_inference_catalog_version,
            admin_list_managed_inference_profiles,
            admin_create_managed_inference_profile,
            admin_list_managed_inference_profile_versions,
            admin_create_managed_inference_profile_version,
            admin_manage_inference_profile_version_lifecycle,
            admin_delete_managed_inference_profile,
            admin_list_managed_inference_profile_usage,
            admin_list_model_endpoints,
            admin_list_models,
            admin_list_vector_stores,
            admin_list_model_endpoint_capabilities,
            admin_apply_inference_package,
            admin_list_indexes,
            admin_list_index_versions,
            admin_list_index_generations,
            admin_manage_index_version,
            admin_delete_index,
            admin_inspect_retrieval_maintenance,
            admin_validate_retrieval_maintenance,
            admin_start_retrieval_rebuild,
            admin_start_retrieval_compaction,
            admin_start_managed_embedding_generation,
            admin_start_embedding_backfill,
            admin_start_retrieval_reconciliation,
            admin_list_retrieval_maintenance_operations,
            admin_retry_retrieval_maintenance_operation,
            admin_get_retrieval_maintenance_operation,
            admin_cancel_retrieval_maintenance_operation,
            admin_inspect_retrieval_storage,
            admin_plan_retrieval_storage_action,
            admin_apply_retrieval_storage_action,
            admin_list_retrieval_storage_operations,
            admin_get_retrieval_storage_operation,
            admin_cancel_retrieval_storage_operation,
            client_execute_exact_retrieval,
            client_continue_exact_retrieval,
            client_cancel_exact_retrieval,
            client_explain_exact_retrieval,
            client_execute_search_profile,
            client_continue_search_profile,
            client_cancel_search_profile,
            client_explain_search_profile,
            admin_list_search_profiles,
            admin_list_search_profile_versions,
            admin_create_search_profile,
            admin_create_search_profile_version,
            admin_validate_search_profile_version,
            admin_manage_search_profile_version,
            admin_delete_search_profile
        ])
        .run(tauri::generate_context!())
        .expect("error while running Mycel Console");
}
