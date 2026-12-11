# Semantic refactoring Phase 0 Console inventory

Status: baseline inventory for `refactor_semantic` at Console revision
`ee12ff98872472765282a68e82fecc64a25f30bd`.

This document records current ownership and replacement obligations. It does not
make the existing semantic UI part of the target architecture.

## Compatibility baseline

- Console package and Tauri crate version: `0.26.0`.
- `src-tauri/Cargo.toml` pins `mycel-sdk = "=0.26.0"` through the local Rust SDK
  checkout.
- `.release/mycel-compatibility.json` accepts API/daemon line `0.26` and has no
  runtime feature-contract discovery.
- `scripts/validate-mycel-compatibility.mjs` validates release-file and Cargo
  version alignment, not the connected daemon's exact contract.
- The compatibility metadata's `source_revision` predates this baseline source
  revision and must be replaced during target cutover.

The target Console must compare the authenticated runtime compatibility response
before exposing mutations. Successful login, health and method probing are not
compatibility evidence.

## Tauri command ownership

The current bridge contains the following directly relevant command counts:

| File | Commands | Current ownership |
|---|---:|---|
| `src-tauri/src/commands/semantic.rs` | 8 | Semantic rule CRUD/validation and direct semantic search |
| `src-tauri/src/commands/semantic_maintenance.rs` | 9 | Dirty work, backfill, retry/cancel, status and rebuild |
| `src-tauri/src/commands/lexical.rs` | 3 | Lexical search, index status and rebuild |
| `src-tauri/src/commands/inference.rs` | 25 | Catalog, profiles, credentials, grants, policies and usage |
| `src-tauri/src/commands/schemas.rs` | 2 | Get/delete schema; no validate/plan/apply workflow |
| `src-tauri/src/commands/client_query.rs` | 7 | Session, GQL/script/graph query and blob attachment |

`client_query.rs` currently sends default/empty GQL parameters, so typed scalar,
structured and vector parameters are unavailable. `command_error.rs` reduces SDK
errors to `kind`, `severity`, `message` and optional `detail`; it does not retain
the full gRPC code, `ErrorInfo`, typed Mycel details or retry disposition.

The target Tauri layer remains a narrow Rust SDK adapter. It must not own daemon
validation, lifecycle, retry, migration, authorization or storage decisions.

## React and service ownership

Current feature/navigation ownership includes:

- `/intelligence/models`
- `/intelligence/access`
- `/intelligence/vector-stores`
- `/intelligence/semantic-rules`
- `/search`

The search feature contains separate direct-semantic and lexical panels. Semantic
rules and vector stores remain legacy concepts. Capability logic contains
`semantic.search`, `semantic.manage`, `semantic.admin` and
`semantic.maintenance` aliases/bundles.

Most semantic, lexical, inference and schema calls are centralized in
`src/services/adminService.ts`. Target work must use feature-owned API, model and
controller modules as required by the React guidelines; the monolithic service
must not become the replacement retrieval client.

Relevant legacy types are currently owned by:

- `src/types/semantic.ts`
- `src/types/semanticMaintenance.ts`
- `src/types/lexical.ts`
- `src/types/inference.ts`
- `src/types/clientQuery.ts`
- `src/types/schemas.ts`

Some existing revision fields are JavaScript `number`; target `DomainRevision`
components must remain opaque decimal strings.

## Persistence and sensitive data

The browser currently persists theme, login address/username hints and one GQL
confirmation preference. Login tests prove the password is not persisted.
Semantic query text, vectors, provider bodies and credential drafts must never be
added to local/session storage, telemetry, diagnostics, operation metadata or
compatibility artifacts.

The checked-in fixture at
`src/features/semantic-refactoring/model/phase0TargetFixtures.ts` establishes the
initial target shapes for:

- exact compatibility fields;
- opaque revisions greater than JavaScript's safe integer range;
- unknown structured error reasons and retry disposition;
- reconnectable operation identity/progress/cursor state;
- write-only or memory-only sensitive-input policy.

Its test rejects serialized raw secret/query/vector field names and sentinel
values. This is a fixture invariant, not the Phase 2 production implementation.

## Replacement mapping

| Legacy owner | Target owner | Planned phase |
|---|---|---:|
| Semantic Rules | Embedding types/definitions plus inference profile/version resources | 3 |
| Vector Stores page | Embedding sets and index definitions/generations | 3–6 |
| Direct semantic search | `RetrievalService` vector execution/explain | 5 |
| Separate lexical search model | `RetrievalService` lexical execution/explain | 8 |
| Empty GQL parameter map | Typed GQL parameters and structural `SEARCH` | 9 |
| Hybrid request types | Search Profiles and composed retrieval | 10 |
| Semantic maintenance commands | Common retrieval maintenance operations | 11 |
| No storage action UI | Retrieval storage inspect/plan/apply | 11 |
| Legacy semantic routes/types/capabilities | Removed after target qualification | 12 |
| Jest-only browser coverage | Playwright plus live Tauri/daemon contract lane | 13 |

## Phase 0 follow-up

1. Freeze the API-owned compatibility, capability and error registries.
2. Add target fixtures for versioned resource introspection and per-path
   retrieval evidence after the corresponding API golden is checked in.
3. Inventory every `adminService.ts` semantic/inference export against a target
   feature owner before implementation.
4. Add Playwright only in Phase 13; current Jest/Tauri tests remain the baseline.
5. Do not commit `node_modules`, `dist`, generated bindings or
   `src-tauri/target`.
