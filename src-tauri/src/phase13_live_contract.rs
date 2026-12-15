use std::{collections::BTreeMap, env, fs, path::PathBuf};

use serde_json::{json, Value};
use tauri::{ipc::CallbackFn, test, webview::InvokeRequest, WebviewWindowBuilder};

use crate::phase13_live_test_app;

const SCENARIO_ID: &str = "SR-PHASE13-CONSOLE-LIVE-001";

#[test]
#[ignore = "requires an explicitly provisioned disposable daemon"]
fn phase13_live_tauri_contract() {
    let addr = required_env("MYCEL_CONSOLE_LIVE_ADDR");
    let username = required_env("MYCEL_CONSOLE_LIVE_USERNAME");
    let password = required_env("MYCEL_CONSOLE_LIVE_PASSWORD");
    let report_path = PathBuf::from(required_env("MYCEL_CONSOLE_LIVE_REPORT"));

    let app = phase13_live_test_app();
    let webview = WebviewWindowBuilder::new(&app, "phase13-live", Default::default())
        .build()
        .expect("build mock Tauri webview");

    let run_suffix = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .expect("system time after Unix epoch")
        .as_nanos()
        .to_string();
    let mut checks = BTreeMap::new();
    let mut observed = Vec::new();

    let diagnostics = invoke_ok(
        &webview,
        "admin_connection_diagnostics",
        json!({ "input": { "addr": addr } }),
    );
    assert_eq!(diagnostics["checks"][1]["status"], "pass");
    observed.push(diagnostics);
    pass(&mut checks, "numeric_loopback_connection_diagnostics");

    let failed_login = invoke_err(
        &webview,
        "admin_login",
        json!({
            "input": {
                "addr": addr,
                "username": username,
                "password": format!("{password}-incorrect")
            }
        }),
    );
    assert_safe_error(&failed_login, &password);
    observed.push(failed_login);
    pass(&mut checks, "authentication_failure_is_safe");

    let login = invoke_ok(
        &webview,
        "admin_login",
        json!({
            "input": {
                "addr": addr,
                "username": username,
                "password": password
            }
        }),
    );
    assert_eq!(login["username"], username);
    assert_eq!(
        login["compatibility"]["apiContractId"],
        "myceldb-semantic-refactoring-2.0"
    );
    let principal_id = required_json_string(&login, "/principalId");
    observed.push(login);
    pass(&mut checks, "admin_authentication_and_compatibility");

    let space = invoke_ok(
        &webview,
        "admin_create_space",
        json!({
            "input": {
                "name": format!("phase13-console-live-{run_suffix}"),
                "ownerUsername": username,
                "defaultDomainKey": format!("live-{run_suffix}"),
                "defaultDomainName": "Live contract"
            }
        }),
    );
    let space_id = required_json_string(&space, "/space/spaceId");
    let domain_id = required_json_string(&space, "/defaultDomainId");
    observed.push(space);
    pass(&mut checks, "temporary_scope_created");

    for capability in [
        "search.profile.read",
        "search.profile.execute",
        "retrieval.execute",
        "retrieval.maintenance.read",
        "retrieval.maintenance.manage",
        "retrieval.storage.inspect",
        "retrieval.storage.apply",
    ] {
        let grant = invoke_ok(
            &webview,
            "admin_grant_principal_capability",
            json!({
                "input": {
                    "principalId": principal_id,
                    "capability": capability,
                    "scope": {
                        "type": "domain",
                        "spaceId": space_id,
                        "domainId": domain_id
                    },
                    "reason": "phase 13 disposable live Console qualification"
                }
            }),
        );
        observed.push(grant);
    }
    invoke_ok(&webview, "admin_logout", json!({}));
    let relogin_after_grants = invoke_ok(
        &webview,
        "admin_login",
        json!({
            "input": {
                "addr": addr,
                "username": username,
                "password": password
            }
        }),
    );
    observed.push(relogin_after_grants);
    pass(&mut checks, "temporary_scope_capabilities_granted");

    let client_login = invoke_ok(
        &webview,
        "admin_console_client_query_login",
        json!({
            "input": {
                "addr": addr,
                "username": username,
                "password": password
            }
        }),
    );
    observed.push(client_login);

    let insert = invoke_ok(
        &webview,
        "admin_console_execute_gql",
        json!({
            "input": {
                "spaceId": space_id,
                "domainId": domain_id,
                "query": "INSERT (:ConsoleLive {title: 'contract-marker'})",
                "parameters": {},
                "pageSize": 10,
                "readWrite": true
            }
        }),
    );
    observed.push(insert);
    let read = invoke_ok(
        &webview,
        "admin_console_execute_gql",
        json!({
            "input": {
                "spaceId": space_id,
                "domainId": domain_id,
                "query": "MATCH (n:ConsoleLive) RETURN COUNT(*) AS total",
                "parameters": {},
                "pageSize": 10,
                "readWrite": false
            }
        }),
    );
    assert_eq!(read["result"]["rows"][0]["total"]["scalar"], 1.0);
    observed.push(read);
    pass(&mut checks, "gql_write_and_read_mapping");

    let profiles = invoke(
        &webview,
        "admin_list_search_profiles",
        json!({ "input": { "spaceId": space_id, "domainId": domain_id } }),
    );
    match &profiles {
        Ok(value) => assert!(value.is_array()),
        Err(value) => assert_structured_console_error(value),
    }
    observed.push(outcome_value(profiles));
    let profile_error = invoke_err(
        &webview,
        "client_execute_search_profile",
        json!({
            "input": {
                "spaceId": space_id,
                "domainId": domain_id,
                "searchProfileId": "00000000-0000-4000-8000-000000000404",
                "parameters": {},
                "retrievalRequestId": "phase13-console-profile-missing",
                "pageSize": 2
            }
        }),
    );
    assert_structured_console_error(&profile_error);
    observed.push(profile_error);
    pass(&mut checks, "search_profile_mapping_and_fail_closed_error");

    let retrieval = invoke(
        &webview,
        "client_execute_exact_retrieval",
        json!({
            "input": {
                "spaceId": space_id,
                "domainId": domain_id,
                "queryMode": "lexical",
                "queryText": null,
                "vectorComponents": null,
                "embeddingTypeId": null,
                "embeddingDefinitionVersionId": null,
                "inferenceProfileVersionId": null,
                "lexicalExpression": { "kind": "term", "value": "contract" },
                "projectionIds": [],
                "indexId": null,
                "indexVersionId": null,
                "limit": 10,
                "minimumScore": null,
                "pageSize": 2,
                "freshness": "currentOnly",
                "coverage": "snapshotComplete",
                "accuracy": "exact",
                "partialResults": "disallow",
                "budget": {
                    "maximumPendingRevisionSpan": "100",
                    "maximumPendingExactVectors": "100",
                    "maximumFullFallbackPopulation": "100",
                    "maximumAuthoritativeVectorBytes": "1048576",
                    "maximumWorkingMemoryBytes": "1048576",
                    "maximumQueryLocalLexicalDocuments": "100",
                    "maximumLexicalSourceBytes": "1048576",
                    "maximumLexicalFallbackDocuments": "100",
                    "maximumWaitMilliseconds": 1000
                },
                "exactRevision": null,
                "retrievalRequestId": "phase13-console-live-retrieval"
            }
        }),
    );
    match &retrieval {
        Ok(value) => assert!(value["results"].is_array()),
        Err(value) => assert_structured_console_error(value),
    }
    observed.push(outcome_value(retrieval));
    invoke_ok(
        &webview,
        "client_cancel_exact_retrieval",
        json!({ "input": { "retrievalSessionId": "local-session-not-present" } }),
    );
    invoke_ok(
        &webview,
        "client_cancel_search_profile",
        json!({ "input": { "searchProfileSessionId": "local-profile-session-not-present" } }),
    );
    pass(&mut checks, "retrieval_mapping_and_local_cancellation");

    let maintenance_input = json!({
        "spaceId": space_id,
        "domainId": domain_id,
        "target": {
            "indexId": null,
            "indexVersionId": null,
            "indexGenerationId": null,
            "partitionKey": null,
            "nodeId": null,
            "embeddingDefinitionVersionId": null
        },
        "idempotencyKey": "phase13-console-maintenance"
    });
    let maintenance = invoke(
        &webview,
        "admin_inspect_retrieval_maintenance",
        json!({ "input": maintenance_input.clone() }),
    );
    if let Err(value) = &maintenance {
        assert_structured_console_error(value);
    }
    observed.push(outcome_value(maintenance));
    let maintenance_validation = invoke(
        &webview,
        "admin_validate_retrieval_maintenance",
        json!({ "input": maintenance_input }),
    );
    if let Err(value) = &maintenance_validation {
        assert_structured_console_error(value);
    }
    observed.push(outcome_value(maintenance_validation));
    pass(&mut checks, "maintenance_inspection_and_validation_mapping");

    let inspection = invoke_ok(
        &webview,
        "admin_inspect_retrieval_storage",
        json!({ "input": { "spaceId": space_id, "domainId": domain_id } }),
    );
    let inspection_handle = required_json_string(&inspection, "/inspectionHandle");
    assert_storage_response_is_redacted(&inspection);
    observed.push(inspection);
    let plan = invoke_ok(
        &webview,
        "admin_plan_retrieval_storage_action",
        json!({
            "input": {
                "inspectionHandle": inspection_handle,
                "action": "validate",
                "selectedItemIds": []
            }
        }),
    );
    let plan_handle = required_json_string(&plan, "/planHandle");
    assert_storage_response_is_redacted(&plan);
    assert_eq!(plan["requiredConfirmation"], "VALIDATE");
    observed.push(plan);
    let confirmation_error = invoke_err(
        &webview,
        "admin_apply_retrieval_storage_action",
        json!({
            "input": {
                "planHandle": plan_handle,
                "confirmation": "WRONG",
                "idempotencyKey": "phase13-console-no-apply",
                "verifiedBackupSetId": null,
                "acknowledgeExternalDataCannotBeRegenerated": false
            }
        }),
    );
    assert_eq!(confirmation_error["kind"], "validation");
    assert_storage_response_is_redacted(&confirmation_error);
    observed.push(confirmation_error);
    let validation = invoke_ok(
        &webview,
        "admin_apply_retrieval_storage_action",
        json!({
            "input": {
                "planHandle": plan_handle,
                "confirmation": "VALIDATE",
                "idempotencyKey": "phase13-console-validate-apply",
                "verifiedBackupSetId": null,
                "acknowledgeExternalDataCannotBeRegenerated": false
            }
        }),
    );
    assert_eq!(validation["state"], "Succeeded");
    observed.push(validation);
    pass(&mut checks, "storage_inspection_plan_and_confirmation_gate");
    pass(&mut checks, "storage_validate_apply_live");

    let data_dir = PathBuf::from(required_env("MYCEL_CONSOLE_LIVE_DATA_DIR"));
    fs::create_dir_all(
        data_dir
            .join("search")
            .join("lexical")
            .join(&space_id)
            .join(&domain_id),
    )
    .expect("create disposable derived lexical fixture");
    let derived_inspection = invoke_ok(
        &webview,
        "admin_inspect_retrieval_storage",
        json!({ "input": { "spaceId": space_id, "domainId": domain_id } }),
    );
    let derived_item_id = derived_inspection["items"]
        .as_array()
        .and_then(|items| {
            items
                .iter()
                .find(|item| item["classification"] == "RebuildableDerived")
        })
        .and_then(|item| item["itemId"].as_str())
        .expect("rebuildable derived fixture item")
        .to_string();
    let rebuild_plan = invoke_ok(
        &webview,
        "admin_plan_retrieval_storage_action",
        json!({
            "input": {
                "inspectionHandle": required_json_string(&derived_inspection, "/inspectionHandle"),
                "action": "rebuildDerived",
                "selectedItemIds": [derived_item_id]
            }
        }),
    );
    assert_eq!(rebuild_plan["applicable"], true);
    assert_eq!(
        rebuild_plan["requirements"]["requiresDomainQuiescence"],
        false
    );
    assert_eq!(
        rebuild_plan["requirements"]["requiresVerifiedBackup"],
        false
    );
    let mut rebuild_operation = invoke_ok(
        &webview,
        "admin_apply_retrieval_storage_action",
        json!({
            "input": {
                "planHandle": required_json_string(&rebuild_plan, "/planHandle"),
                "confirmation": "REBUILD DERIVED",
                "idempotencyKey": "phase13-console-rebuild-derived",
                "verifiedBackupSetId": null,
                "acknowledgeExternalDataCannotBeRegenerated": false
            }
        }),
    );
    for _ in 0..100 {
        if rebuild_operation["state"] == "Succeeded" || rebuild_operation["state"] == "Failed" {
            break;
        }
        std::thread::sleep(std::time::Duration::from_millis(50));
        rebuild_operation = invoke_ok(
            &webview,
            "admin_get_retrieval_storage_operation",
            json!({
                "input": {
                    "spaceId": space_id,
                    "domainId": domain_id,
                    "operationId": required_json_string(&rebuild_operation, "/operationId")
                }
            }),
        );
    }
    assert_eq!(rebuild_operation["state"], "Succeeded");
    observed.push(derived_inspection);
    observed.push(rebuild_plan);
    observed.push(rebuild_operation);
    pass(&mut checks, "storage_qualified_derived_rebuild_live");

    let stale_inspection = invoke_ok(
        &webview,
        "admin_inspect_retrieval_storage",
        json!({ "input": { "spaceId": space_id, "domainId": domain_id } }),
    );
    let stale_plan = invoke_ok(
        &webview,
        "admin_plan_retrieval_storage_action",
        json!({
            "input": {
                "inspectionHandle": required_json_string(&stale_inspection, "/inspectionHandle"),
                "action": "rebuildDerived",
                "selectedItemIds": []
            }
        }),
    );
    let vector_fixture = data_dir
        .join("graphs")
        .join(&space_id)
        .join("domains")
        .join(&domain_id)
        .join("vectors");
    let ambiguous_fixture = data_dir.join("graphs").join(&space_id).join("semantic");
    let stale_items = stale_inspection["items"]
        .as_array()
        .expect("stale inspection items");
    if !stale_items
        .iter()
        .any(|item| item["kind"] == "AuthoritativeVectorSegment")
    {
        fs::create_dir_all(&vector_fixture)
            .expect("create disposable authoritative vector fixture");
    } else if !stale_items
        .iter()
        .any(|item| item["classification"] == "AmbiguousLegacy")
    {
        fs::create_dir_all(&ambiguous_fixture).expect("create disposable ambiguous legacy fixture");
    } else {
        fs::remove_dir_all(
            data_dir
                .join("search")
                .join("lexical")
                .join(&space_id)
                .join(&domain_id),
        )
        .expect("remove disposable derived fixture for stale-plan injection");
    }
    let stale_error = invoke_err(
        &webview,
        "admin_apply_retrieval_storage_action",
        json!({
            "input": {
                "planHandle": required_json_string(&stale_plan, "/planHandle"),
                "confirmation": "REBUILD DERIVED",
                "idempotencyKey": "phase13-console-stale-inventory",
                "verifiedBackupSetId": null,
                "acknowledgeExternalDataCannotBeRegenerated": false
            }
        }),
    );
    assert_eq!(stale_error["reason"], "STORAGE_PLAN_STALE");
    assert_storage_response_is_redacted(&stale_error);
    observed.push(stale_error);
    pass(
        &mut checks,
        "storage_post_plan_inventory_change_fails_closed_live",
    );

    let ambiguous_inspection = invoke_ok(
        &webview,
        "admin_inspect_retrieval_storage",
        json!({ "input": { "spaceId": space_id, "domainId": domain_id } }),
    );
    let ambiguous_item_id = ambiguous_inspection["items"]
        .as_array()
        .and_then(|items| {
            items
                .iter()
                .find(|item| item["classification"] == "AmbiguousLegacy")
        })
        .and_then(|item| item["itemId"].as_str())
        .expect("ambiguous legacy fixture item")
        .to_string();
    let archive_plan = invoke_ok(
        &webview,
        "admin_plan_retrieval_storage_action",
        json!({
            "input": {
                "inspectionHandle": required_json_string(&ambiguous_inspection, "/inspectionHandle"),
                "action": "archiveAmbiguousLegacy",
                "selectedItemIds": [ambiguous_item_id]
            }
        }),
    );
    assert_eq!(archive_plan["applicable"], false);
    assert_eq!(
        archive_plan["requirements"]["requiresDomainQuiescence"],
        true
    );
    let archive_error = invoke_err(
        &webview,
        "admin_apply_retrieval_storage_action",
        json!({
            "input": {
                "planHandle": required_json_string(&archive_plan, "/planHandle"),
                "confirmation": "ARCHIVE AMBIGUOUS LEGACY",
                "idempotencyKey": "phase13-console-archive-unsupported",
                "verifiedBackupSetId": null,
                "acknowledgeExternalDataCannotBeRegenerated": false
            }
        }),
    );
    assert_structured_console_error(&archive_error);
    assert!(
        archive_error["message"]
            .as_str()
            .unwrap_or_default()
            .contains("not safely applicable"),
        "unexpected archive error: {archive_error}"
    );
    observed.push(ambiguous_inspection);
    observed.push(archive_plan);
    observed.push(archive_error);
    pass(
        &mut checks,
        "storage_ambiguous_archive_remains_unsupported_live",
    );

    fs::create_dir_all(&vector_fixture).expect("create disposable authoritative vector fixture");
    let authoritative_inspection = invoke_ok(
        &webview,
        "admin_inspect_retrieval_storage",
        json!({ "input": { "spaceId": space_id, "domainId": domain_id } }),
    );
    let vector_item_id = authoritative_inspection["items"]
        .as_array()
        .and_then(|items| {
            items
                .iter()
                .find(|item| item["kind"] == "AuthoritativeVectorSegment")
        })
        .and_then(|item| item["itemId"].as_str())
        .expect("authoritative vector fixture item")
        .to_string();
    let reset_plan = invoke_ok(
        &webview,
        "admin_plan_retrieval_storage_action",
        json!({
            "input": {
                "inspectionHandle": required_json_string(&authoritative_inspection, "/inspectionHandle"),
                "action": "resetAuthoritativeEmbeddings",
                "selectedItemIds": [vector_item_id]
            }
        }),
    );
    assert_eq!(reset_plan["applicable"], false);
    assert_eq!(reset_plan["requirements"]["requiresDomainQuiescence"], true);
    assert_eq!(reset_plan["requirements"]["requiresVerifiedBackup"], true);
    let reset_error = invoke_err(
        &webview,
        "admin_apply_retrieval_storage_action",
        json!({
            "input": {
                "planHandle": required_json_string(&reset_plan, "/planHandle"),
                "confirmation": "RESET AUTHORITATIVE EMBEDDINGS",
                "idempotencyKey": "phase13-console-reset-unsupported",
                "verifiedBackupSetId": "backup-set-not-present",
                "acknowledgeExternalDataCannotBeRegenerated": false
            }
        }),
    );
    assert_structured_console_error(&reset_error);
    assert!(
        reset_error["message"]
            .as_str()
            .unwrap_or_default()
            .contains("not safely applicable"),
        "unexpected reset error: {reset_error}"
    );
    observed.push(authoritative_inspection);
    observed.push(reset_plan);
    observed.push(reset_error);
    pass(
        &mut checks,
        "storage_authoritative_reset_remains_unsupported_live",
    );

    invoke_ok(&webview, "admin_logout", json!({}));
    assert_eq!(invoke_ok(&webview, "admin_whoami", json!({})), Value::Null);
    let stale_plan = invoke_err(
        &webview,
        "admin_apply_retrieval_storage_action",
        json!({
            "input": {
                "planHandle": plan_handle,
                "confirmation": "VALIDATE",
                "idempotencyKey": "phase13-console-stale-plan",
                "verifiedBackupSetId": null,
                "acknowledgeExternalDataCannotBeRegenerated": false
            }
        }),
    );
    assert_eq!(stale_plan["kind"], "validation");
    assert!(stale_plan["message"]
        .as_str()
        .unwrap_or_default()
        .contains("Plan evidence is unavailable"));
    observed.push(stale_plan);
    pass(&mut checks, "logout_clears_sensitive_and_opaque_state");

    let relogin = invoke_ok(
        &webview,
        "admin_login",
        json!({
            "input": {
                "addr": addr,
                "username": username,
                "password": password
            }
        }),
    );
    observed.push(relogin);
    assert!(invoke_ok(&webview, "admin_whoami", json!({})).is_object());
    pass(&mut checks, "reconnect_after_logout");

    assert!(invoke_ok(&webview, "admin_console_client_query_session", json!({})).is_object());
    invoke_ok(&webview, "admin_console_client_query_logout", json!({}));
    assert_eq!(
        invoke_ok(&webview, "admin_console_client_query_session", json!({})),
        Value::Null
    );
    invoke_ok(&webview, "admin_logout", json!({}));
    pass(&mut checks, "client_query_session_boundary");

    assert_observations_are_redacted(&observed, &password);
    pass(&mut checks, "ipc_redaction_and_browser_storage_boundary");

    let report = json!({
        "schemaVersion": "myceldb.phase13.console-live.v1",
        "scenarioId": SCENARIO_ID,
        "status": "passed",
        "transport": "tauri-mock-runtime-real-ipc-to-disposable-daemon",
        "claims": {
            "correctnessOnly": true,
            "performance": false,
            "productionOperability": false
        },
        "checks": checks,
    });
    if let Some(parent) = report_path.parent() {
        fs::create_dir_all(parent).expect("create report directory");
    }
    fs::write(
        &report_path,
        serde_json::to_vec_pretty(&report).expect("serialize live contract report"),
    )
    .expect("write live contract report");
}

fn invoke(
    webview: &tauri::WebviewWindow<test::MockRuntime>,
    command: &str,
    body: Value,
) -> Result<Value, Value> {
    test::get_ipc_response(
        webview,
        InvokeRequest {
            cmd: command.into(),
            callback: CallbackFn(0),
            error: CallbackFn(1),
            url: if cfg!(any(windows, target_os = "android")) {
                "http://tauri.localhost"
            } else {
                "tauri://localhost"
            }
            .parse()
            .expect("parse Tauri test URL"),
            body: tauri::ipc::InvokeBody::Json(body),
            headers: Default::default(),
            invoke_key: test::INVOKE_KEY.to_string(),
        },
    )
    .map(|body| {
        body.deserialize::<Value>()
            .expect("deserialize IPC response")
    })
}

fn invoke_ok(
    webview: &tauri::WebviewWindow<test::MockRuntime>,
    command: &str,
    body: Value,
) -> Value {
    invoke(webview, command, body)
        .unwrap_or_else(|error| panic!("{command} returned an error: {error}"))
}

fn invoke_err(
    webview: &tauri::WebviewWindow<test::MockRuntime>,
    command: &str,
    body: Value,
) -> Value {
    invoke(webview, command, body)
        .err()
        .unwrap_or_else(|| panic!("{command} unexpectedly succeeded"))
}

fn outcome_value(value: Result<Value, Value>) -> Value {
    match value {
        Ok(value) => json!({ "outcome": "ok", "value": value }),
        Err(value) => json!({ "outcome": "error", "value": value }),
    }
}

fn required_env(name: &str) -> String {
    env::var(name).unwrap_or_else(|_| panic!("{name} must be set"))
}

fn required_json_string(value: &Value, pointer: &str) -> String {
    value
        .pointer(pointer)
        .and_then(Value::as_str)
        .filter(|value| !value.is_empty())
        .unwrap_or_else(|| panic!("missing non-empty {pointer} in {value}"))
        .to_string()
}

fn pass(checks: &mut BTreeMap<String, String>, name: &str) {
    checks.insert(name.to_string(), "passed".to_string());
}

fn assert_structured_console_error(value: &Value) {
    assert!(value["kind"].is_string(), "missing error kind: {value}");
    assert!(
        value["severity"].is_string(),
        "missing error severity: {value}"
    );
    assert!(
        value["message"].is_string(),
        "missing error message: {value}"
    );
}

fn assert_safe_error(value: &Value, password: &str) {
    assert_structured_console_error(value);
    let encoded = serde_json::to_string(value).expect("serialize error");
    assert!(!encoded.contains(password));
    assert!(!encoded.to_ascii_lowercase().contains("access_token"));
    assert!(!encoded.to_ascii_lowercase().contains("refresh_token"));
}

fn assert_storage_response_is_redacted(value: &Value) {
    let encoded = serde_json::to_string(value).expect("serialize storage response");
    for forbidden in [
        "confirmationToken",
        "inventoryDigest",
        "planDigest",
        "sourceText",
        "queryText",
        "providerBody",
        "rawVector",
        "filesystemPath",
    ] {
        assert!(
            !encoded.contains(forbidden),
            "storage response exposed {forbidden}"
        );
    }
}

fn assert_observations_are_redacted(values: &[Value], password: &str) {
    let encoded = serde_json::to_string(values).expect("serialize observations");
    for forbidden in [
        password,
        "accessToken",
        "refreshToken",
        "confirmationToken",
        "inventoryDigest",
        "planDigest",
        "contract-marker",
    ] {
        assert!(
            !encoded.contains(forbidden),
            "IPC observations exposed protected content"
        );
    }
}
