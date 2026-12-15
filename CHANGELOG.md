# Changelog

All notable changes to Mycel Console should be documented in this file.

This project follows the spirit of [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Before `1.0.0`, UI behavior, Tauri command surfaces, and packaging may still evolve, but user/operator-impacting and compatibility-affecting changes should be called out clearly.

## [Unreleased]

## [v0.27.0] - 2026-12-15

### Added

- Added managed analyzer, embedding type/definition/set, index, inference catalog/profile/credential/authorization/budget/attempt, schema-plan, and Search Profile lifecycle workflows with typed validation and explicit confirmations.
- Added exact lexical, vector, composed, and Search Profile retrieval pages with typed policies, bounded local continuation handling, Explain evidence, graph/RRF diagnostics, and sanitized structured errors.
- Added read-only retrieval-storage inventory and planning plus validation apply, qualified lexical derived rebuild, operation status, cancellation, and fail-closed confirmation flows.
- Added deterministic Phase 13 replacement-surface E2E coverage and real disposable-daemon Tauri `MockRuntime` IPC qualification.

### Changed

- Access uses only the authoritative managed inference control plane and durable inference attempts.
- Automation profile selection reads authoritative managed inference profiles; retired intelligence-access usage summaries are no longer presented.
- Updated Console package, Tauri bundle, and Rust bridge versions to 0.27.0 and pinned exact `mycel-sdk` source `f35b3b2bb4d4858dccf53c9ac545139095e7b2c8` in CI and macOS release builds.
- Opaque cursors, digests, plan confirmations, revisions, preconditions, and provider-sensitive evidence remain inside the Rust/Tauri boundary unless explicitly projected through sanitized allowlists.

### Removed

- Removed direct semantic and legacy lexical search pages, Semantic Rules routes, space semantic-maintenance panels, and their local types/tests.
- Removed obsolete semantic, lexical-maintenance, semantic-maintenance, and intelligence-access Tauri commands without compatibility adapters.

### Compatibility

- This is the coordinated pre-v1 breaking UI line for Mycel daemon/API v0.27. v0.25 and v0.26 daemon lines are incompatible.
- Operators must migrate to Retrieval, Search Profiles, Query/GQL `SEARCH`, managed inference, and retrieval-maintenance workflows before upgrading.
- Ambiguous archive and authoritative embedding reset remain unsupported and are not exposed as executable Console operations.

### Validation

- Candidate validation must cover Jest, the production TypeScript/Vite build, Rust/Tauri tests, removed-surface checks, compatibility validation, deterministic Playwright replacement surfaces, and the bounded disposable-daemon live IPC contract. Packaged DMG publication and the Homebrew update remain separate release actions.

## [v0.26.0] - 2026-11-27

### Added

- Added a read-only Usage operations page backed by the usage-accounting APIs introduced in v0.24 and present in the v0.25 contract. Operators can inspect space/domain usage snapshots, accounting health, quota-safe logical metrics, diagnostic-only observations, explicit reconciliation health checks, and evidence exports without adding usage-limit management UI.

### Changed

- Clarified `graph.logical_bytes` in the Usage page as quota-safe logical graph payload bytes and visually separated it from diagnostic physical graph store byte observations. These metrics do not represent billing or hard limits.

### Compatibility

- Targets Mycel daemon/API v0.26.x and pins the published Rust SDK `v0.26.0` at `f1ded3169da4ff73014fdaaa9355706c15a7b4d1` for both CI and macOS builds.

## [v0.25.1] - 2026-11-24

### Fixed

- Added an explicit development-only repository checkbox so Console can configure local HTTP/MinIO repositories without requiring CLI repair.
- Preserved `devOnly`, path-style S3, and TLS-disabled repository flags when editing S3-compatible repositories.
- Surfaced string backend repository-save failures directly instead of replacing them with a generic save error.

## [v0.25.0] - 2026-11-24

### Changed

- Aligned the Tauri bridge and UI with `mycel-sdk v0.25.0` / Mycel API v0.25 repository-only backup contracts.
- Replaced cluster-specific backup/restore service names with deployment-wide repository-backed operations (`StartBackup`, `GetBackupOperation`, `ListBackupSets`, `ValidateBackupSet`, `PlanRestore`, etc.).
- Made repository-backed backup sets the only Console backup artifact: the Backups page now centers repository CRUD/validation, deployment backup start/cancel/history, repository backup-set inventory, retention preview/apply, observability, and safe read-only restore planning.

### Removed

- Removed daemon-local backup files, local backup trigger/status/list/delete services, local output-directory fallback, and local backup-set path validation/restore guidance from the Console UI and Tauri command surface.
- Removed local backup schedule/archive policy fields from Console policy editing; policy editing now exposes repository defaults, retention, capture provider, quiesce read profile, and validation options only.

### Compatibility

- Console v0.25 requires Mycel daemon/API v0.25.x and exact `mycel-sdk v0.25.0` source revision `e0499e4aa11fc36cee4a2e34063ea762893ed1ef`.
- v0.24 daemons are incompatible with this Console line because public backup RPCs were renamed to deployment-wide repository-only names and local backup RPCs were removed.

## [v0.24.0] - 2026-11-23

### Added

- Added read-only backup/restore validation evidence presentation for v0.24 backup sets, including manifest artifact counts, compatibility state, validation blockers, warnings, and artifact byte totals.
- Added quiesce participant admission evidence in the backup status view, including active read/write counts, read allowlist profile, deadline, and accepting-read/write state.
- Added restored-derived subsystem readiness display in cluster readiness views so operators can see rebuild-required lexical/search/checkpoint artifacts after repository restore.

### Changed

- Updated Console package and Tauri versions to v0.24.0 and pinned the Tauri bridge to exact `mycel-sdk v0.24.0`.
- Updated machine-readable compatibility metadata and CI validation for the coordinated Mycel v0.24 daemon/API and Rust SDK release line.

### Compatibility

- Console v0.24.0 is paired with exact `mycel-sdk v0.24.0` source revision `7030f0e0d6cef6309be87fd21cbbf5455018ebe6` and Mycel daemon/API v0.24.x. Older daemon lines are not certified.
- This release consumes v0.24 backup/restore and quiesce evidence. Usage accounting and admission administration remain available through the daemon CLI and SDKs; Console does not add usage-limit management UI in this release.

## [v0.23.0] - 2026-11-17

### Added

- Added hybrid search controls for v0.23 semantic projection consistency policies, including strict default, read-your-writes, bounded-stale, and best-effort modes with explicit stale-projection behavior and revision/staleness bounds (#126).
- Added v0.23 per-channel search diagnostics in the Search results view so operators can see lexical and semantic channel usage, freshness state, revision evidence, retryability, and safe readiness reasons (#126).

### Changed

- Updated Console package and Tauri versions to v0.23.0 and pinned the Tauri bridge to exact `mycel-sdk v0.23.0`.
- Updated machine-readable compatibility metadata and CI validation for the coordinated Mycel v0.23 daemon/API and Rust SDK release line.

### Compatibility

- Console v0.23.0 is paired with exact `mycel-sdk v0.23.0` source revision `ab54de0ad8c17819a0ad67bd39cffc46a3c85454` and Mycel daemon/API v0.23.x. Older daemon lines are not certified.
- Hybrid search keeps strict semantic projection consistency by default. Relaxed bounded-stale and best-effort policies are opt-in per request and affect semantic retrieval freshness only; graph authorization, visibility, and policy enforcement remain strict.

## [v0.22.0] - 2026-11-09

### Added

- Added daemon-owned semantic provider-budget configuration controls for semantic bindings, with explicit validation and no unlimited/account-only mode (#72).
- Added machine-readable Console/Mycel compatibility metadata and a fail-closed CI validator for the exact Rust SDK release/source pin.
- Added explicit release certification guidance for enum-only semantic trigger create/edit behavior and unknown-value handling.

### Compatibility

- Console v0.22.0 is paired with exact `mycel-sdk v0.22.0` source revision `87de6c921dbc175bf6b2dc20213855b58e2912c2` and Mycel daemon/API v0.22.x. Older daemon lines are not certified.

## [v0.21.1] - 2026-11-01

### Added

- Added direct semantic search with typed label, node-ID, and property eligibility filters, explicit null-versus-missing values, opaque continuation pagination, and daemon-provided candidate diagnostics (#65).
- Added expandable semantic result provenance showing exact generation, graph revision, vector-space, configured-route, and actual-route evidence with safe copy support (#66).
- Added daemon-authoritative semantic reliability diagnostics for observed, analyzed, and fresh frontiers, unresolved gaps, bounded capacity, generation, degradation, and rebuild state (#67).
- Added an explicitly confirmed semantic rebuild workflow that disables incompatible concurrent actions, preserves failure categories, reconciles every failed or ambiguous mutation through daemon reliability status, and never automatically retries the non-idempotent rebuild RPC (#68).
- Added an authorization-safe procedure-inference attempt explorer with typed filters, snapshot-bound pagination, cursor-based polling, history-gap rebuilds, sanitized detail views, and exact decimal-string revision handling (#69).
- Added explicitly confirmed procedure enable/disable controls that report success only after validating completed cross-partition barrier evidence, including exact control epochs and completion revisions (#70).
- Added typed automation run projections with fail-closed lifecycle states, exact token evidence, definition versions, attribution, configured-route evidence, bounded attempt references, and sanitized raw diagnostics (#71).

### Compatibility

- Direct semantic search filters, continuation pagination, and result provenance require Mycel API/daemon v0.21.0 or later and Mycel Rust SDK v0.21.1 or later. Results from older daemons remain usable when provenance is absent.
- Semantic reliability diagnostics require the additive v0.21 reliability RPC. Older daemons continue to show existing semantic maintenance data with an explicit diagnostics-unavailable state.
- Guarded semantic rebuilds require the additive v0.21 rebuild RPC and reliability status contract; the action remains unavailable when those diagnostics are unsupported.
- Procedure-inference attempt evidence requires the additive v0.21 attempt RPCs plus scoped `automation.read` and `inference.audit.read`; older daemons show an explicit unavailable state.
- Procedure controls require the additive v0.21 enable/disable RPCs, `automation.manage`, and a daemon that returns completed cross-partition barrier evidence; older daemons report the controls as unavailable.
- Typed automation run projections require the additive v0.21 `AutomationRun` response. Older daemons retain run inventory but show an explicit typed-projection-unavailable state instead of exposing unverified legacy JSON.

## [v0.21.0] - 2026-10-29

### Added

- Added an accessible Show/Hide control to the login password field so operators can verify entered credentials without changing login behavior (#96).
- Added list-first Semantic Rules routes for rule inventory, dedicated creation, and identity-backed editing, with editor-only catalog loading and in-app unsaved-change protection (#78).
- Added an accessible semantic trigger-event checkbox group backed by the enum-only API field, with fail-closed handling of unknown projections (#75).
- Added catalog-backed semantic-rule vector-store selection using authoritative UUID values and unique display-name labels, including search, disabled/empty states, legacy-name disambiguation, and unavailable-reference preservation (#76).

### Changed

- Replaced the shared Models catalog tab with URL-addressable counted Generative, Embedding, and conditional Other tabs, each with kind-specific filters, columns, loading, and empty states (#89).
- Aligned the Search page header with the Data navigation section while retaining Search as the page title and sidebar label (#95).
- Coordinated Admin and data RPC authentication through one rotating-token source and refresh lock, routed generated-client calls through guarded refresh/retry handling, and made terminal refresh-session failures return operators to login (#82, #83).
- Replaced free-text space-owner entry with a capability-aware, paginated active-principal selector showing name-only options backed by authoritative principal IDs, while retaining an explicit manual username fallback (#80).
- Renamed the Intelligence navigation entry from Semantic to Semantic Rules and removed semantic search controls from rule administration; search remains under the Search feature. The retired `/intelligence/semantic` route is not redirected (#78).
- Made Semantic Rules scope cells name-first while preserving UUID-backed links, accessible exact-ID context, safe ID fallbacks, and concise collision disambiguation (#84).
- Split the inference model catalog into type-aware generative, embedding, and fallback tables with relevant limits, vector metadata, and defensive missing-value presentation (#88).
- Updated OpenAI profile and setup-wizard defaults to the concrete supported `openai/gpt-5.6-terra` catalog key instead of the removed `openai/gpt-5.6-mini` example (#261 in `mycel`).
- Search now provides separate lexical-syntax and semantic-natural-language inputs in hybrid mode, places text only in the corresponding channel options, and carries bound continuation tokens without populating the removed top-level fallback (#64).

### Fixed

- Refresh package history and authoritative model catalog data after successful inference package imports, including explicit retry handling when a follow-up read fails (#81).

### Compatibility

- Search requires a daemon and Rust SDK implementing channel-specific queries; older top-level-query-only Search contracts are not supported.
- Semantic rule requests and responses require the enum-only `trigger.events` contract. The Console no longer reads or dual-writes legacy trigger strings and requires matching regenerated SDK and daemon versions.
- Older, unauthorized, or temporarily unavailable vector-store catalogs are surfaced explicitly. Existing UUID or legacy key references remain unchanged during unrelated edits; new rules require selection of an enabled UUID-backed store.
- Semantic-rule edits preserve opaque embedding metadata and daemon-owned provider-budget policy fields even though this Console release does not expose budget configuration controls.

## [v0.20.0] - 2026-10-20

### Changed

- Aligned package and Tauri versions with the coordinated MycelDB v0.20.0 release train.
- Updated macOS DMG builds to use the GitHub-source-only `mycel-rust-sdk v0.20.1` correction release.
- Updated the Rust command bridge for the v0.20 commit request fields while preserving the existing non-idempotent Console commit behavior.

### Compatibility

- Best used with Mycel daemon v0.20.0 and API/SDK v0.20.1 for matching repeatable-read contract documentation and durable graph transaction commit idempotency.
- macOS DMGs remain unsigned and unnotarized; Gatekeeper may require explicit operator approval.

## [v0.19.0] - 2026-10-09

### Changed

- Aligned package, Tauri, and Rust bridge versions with the coordinated MycelDB v0.19.0 release train.
- Aligned space access UI with daemon identity scoped grants: actual space ownership is shown separately from delegated roles/capabilities, `space.owner` is no longer offered as a grantable role, and the graph query console identifies the effective query principal (#55).
- Constrained long signed-in usernames in the sidebar session card with truncation and a full-value tooltip (#54).
- Added vertical scrolling to the left sidebar so navigation and session actions remain reachable in short windows (#53).

### Compatibility

- Best used with Mycel daemon/API/SDK v0.19.0 for matching identity scoped space access semantics.

## [v0.18.0] - 2026-10-07

### Added

- Added Console support for asynchronous cluster backup operations, including start/status/cancel flow, readiness blockers, operation state display, and backup-set validation (#47).
- Added a guided cluster backup restore workflow that validates backup-set plans and generates explicit offline restore commands without executing destructive restore actions from the UI (#49).

### Changed

- Aligned package, Tauri, and Rust bridge versions with the coordinated MycelDB v0.18.0 release train.

### Compatibility

- Best used with Mycel daemon/API/SDK v0.18.0 for matching async cluster backup and guided restore semantics.
- Restore remains an offline operator workflow; Console guides validation and command generation but does not perform live-cluster restore.

## [v0.17.0] - 2026-09-30

### Changed

- Consolidated GQL query result tabs into `Result` and `Raw JSON`; `Result` now automatically renders graph visualizations, row tables, or statement status based on the response payload (#41).
- Rendered GQL row results as a table with returned columns instead of formatted JSON (#39).
- Updated generated app icon assets with a padded rounded source icon for macOS visual polish (#28).

### Fixed

- Fixed GQL script row extraction so Rows/Result displays returned data instead of statement execution metadata (#35).
- Fixed direct Tauri GQL row object rendering so scalar cell values no longer appear as empty objects (#37).

### Compatibility

- Best used with Mycel daemon/API/SDK v0.17.0 for matching graph checkpoint/index status and query-result behavior.

## [v0.15.2] - 2026-09-19

### Fixed

- Pinned the macOS DMG release workflow to the coordinated `mycel-rust-sdk` `v0.15.0` tag instead of requiring a matching Console patch tag in the SDK repository.

## [v0.15.1] - 2026-09-18

### Fixed

- Updated Console cluster readiness test fixtures for the v0.15.0 Rust SDK dimensioned readiness fields so tag CI passes.

## [v0.15.0] - 2026-09-18

### Added

- Added a searchable node-picker flow for attaching blobs to existing graph nodes (#19).
- Added a shared in-app confirmation dialog component and migrated initial destructive confirmation flows (#26).

### Fixed

- Replaced the inference credential revoke `window.confirm` prompt with a reliable in-app confirmation modal and verified daemon revoke responses before showing success (#21).

## [v0.13.0] - 2026-09-12

### Changed

- Added the improved Mycel Console app icon and refreshed brand styling (#4).

## [v0.12.0] - 2026-09-09

### Added

- Added hybrid lexical + semantic search controls to the Search UI and Tauri command bridge, including weights, candidate counts, metadata filters, and source diagnostics.

## [v0.11.0] - 2026-09-07

### Added

- Tag-triggered macOS DMG release workflow for Intel and Apple Silicon builds, plus Homebrew Cask distribution documentation.
- Added lexical search UI, Tauri command bindings, freshness/status display, and index rebuild controls backed by the Rust SDK lexical Search/Admin APIs.

## [v0.9.0] - 2026-08-31

### Added

- First public-release baseline for Mycel Console.
- Open-source project documentation: README, contributing guide, agent guidance, security policy, code of conduct, changelog, CI workflow, pull request template, issue templates, and gitleaks false-positive baseline.
- Operator-facing UI coverage for authentication, spaces/domains, graph/query workflows, semantic/inference setup, backups, activity, and raft/cluster reliability.

### Changed

- Aligned package, Tauri, and Rust bridge versions for the coordinated MycelDB public-release baseline.
- Updated the Rust bridge lockfile for the `mycel-rust-sdk` low-level crate rename from `mycel-proto` to `mycel`.

## Release notes policy

For each release, add a dated section such as:

```md
## [v0.9.0] - YYYY-MM-DD

### Added

### Changed

### Deprecated

### Removed

### Fixed

### Security
```

Include notes for user-visible UI changes, Tauri command behavior, configuration, auth/token handling, TLS behavior, backup/restore workflows, raft/cluster workflows, dependency updates, packaging/signing changes, and matching daemon/API/SDK versions.
