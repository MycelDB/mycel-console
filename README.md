# Mycel Console

[![CI](https://github.com/MycelDB/mycel-console/actions/workflows/ci.yml/badge.svg?branch=develop)](https://github.com/MycelDB/mycel-console/actions/workflows/ci.yml)
[![License](https://img.shields.io/github/license/MycelDB/mycel-console)](LICENSE)

Desktop and web console UI for MycelDB daemon and cluster operations.

Mycel Console is a React/Vite application packaged with Tauri. It connects to `myceld` through the Rust SDK and provides operator-facing views for authentication, spaces/domains, graph/query workflows, replacement retrieval and inference setup, usage accounting visibility, backups, activity, and raft/cluster reliability.

## Compatibility

Console release lines are certified with one exact Rust SDK contract and matching Mycel API/daemon line. A successful connection or health check is not compatibility evidence.

| Console line | Rust SDK contract                                                       | Supported daemon/API line | Notes                                                                                                                                                                                                        |
| ------------ | ----------------------------------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `v0.20.x`    | `v0.20.x`                                                               | `v0.20.x`                 | Does not support the v0.21 enum-only semantic trigger contract.                                                                                                                                              |
| `v0.21.1`    | exact `mycel-sdk v0.21.1` at `f8c9b1d95d976f8b12b0acba22cba4a1f81d44a7` | `v0.21.x`                 | Uses channel-owned Search queries and enum-only semantic trigger events. Older daemon lines are not certified.                                                                                               |
| `v0.22.x`    | exact `mycel-sdk v0.22.0` at `87de6c921dbc175bf6b2dc20213855b58e2912c2` | `v0.22.x`                 | Adds provider-budget configuration and certifies the v0.22 API/daemon contract.                                                                                                                              |
| `v0.23.x`    | exact `mycel-sdk v0.23.0` at `ab54de0ad8c17819a0ad67bd39cffc46a3c85454` | `v0.23.x`                 | Adds hybrid semantic projection consistency controls and per-channel search diagnostics. Older daemon lines are not certified.                                                                               |
| `v0.24.x`    | exact `mycel-sdk v0.24.0` at `7030f0e0d6cef6309be87fd21cbbf5455018ebe6` | `v0.24.x`                 | Adds backup validation, quiesce admission, and restored-derived readiness evidence for the v0.24 production backup/restore contract. Older daemon lines are not certified.                                   |
| `v0.25.x`    | exact `mycel-sdk v0.25.0` at `e0499e4aa11fc36cee4a2e34063ea762893ed1ef` | `v0.25.x`                 | Uses the repository-only, deployment-wide backup API. Local backup files/trigger/list/delete and cluster-specific backup helper names are not part of this Console line.                                     |
| `v0.26.x`    | exact `mycel-sdk v0.26.0` at `f1ded3169da4ff73014fdaaa9355706c15a7b4d1` | `v0.26.x`                 | Last line exposing direct semantic, legacy search, semantic-maintenance, lexical-maintenance, and intelligence-access Console surfaces. |
| Phase 12 target | exact Phase 12 Rust SDK implementation at `af9f85c` | Phase 12 only | Removes obsolete surfaces and retains Retrieval, Search Profiles, managed inference, retrieval maintenance, and guarded retrieval-storage workflows. |

Phase 12 does not provide compatibility routes or Tauri request translation for the removed services. Operators must migrate to Retrieval, Search Profiles, Query/GQL `SEARCH`, managed inference, and retrieval-maintenance workflows before upgrading. Machine-readable compatibility metadata remains on the last qualified release until coordinated Console and Lab qualification completes.

Machine-readable compatibility metadata is published at [`.release/mycel-compatibility.json`](.release/mycel-compatibility.json). The exact SDK version is pinned in `src-tauri/Cargo.toml`, and CI pins the immutable SDK source revision. Validate the synchronized contract with:

```sh
npm run validate:mycel-compatibility
```

Missing metadata, unknown schema/API lines, mismatched Console or SDK versions, mutable SDK refs, and contradictory compatibility declarations fail closed.

## Exact retrieval and index UX

The Exact Retrieval page provides typed Float32 and managed natural-language
execution with independent freshness, coverage, exact-accuracy, partial-result,
and bounded-wait controls. Retained pagination uses a local session handle;
query vectors and daemon continuation tokens remain inside the Tauri/Rust
boundary. Structured coverage, limit, inference, revision, and retry evidence is
rendered without provider bodies or internal causes. Explain is clearly marked
as read-only and side-effect free.

The Search Profiles catalog page provides generic root/version drafts, immutable
dependency and fingerprint display, side-effect-free validation review, and
explicit lifecycle confirmations. The Profile Retrieval page accepts typed
scalar/vector parameters, keeps query values ephemeral inside the Tauri/Rust
boundary, supports bounded opaque continuations, and renders weighted-RRF path,
graph, fusion, and degradation evidence. Profile execution remains exact-only.

The Indexes page separates authoritative logical indexes and immutable versions
from node-local rebuildable generations. Exact `index.*` and
`retrieval.maintenance.*` capabilities gate controls. Maintenance inspection and
validation are read-only; lifecycle, rebuild, compaction, reconciliation,
delete, and cancellation actions require explicit review. Operation status
remains visible without exposing etags, fingerprints, manifest
digests, raw vectors, authorization revisions, or local paths.

The Retrieval Storage page provides redacted inventory inspection, selection and
review of daemon-issued digest-bound plans, explicit typed confirmation, backup
and external-data safeguards, and resumable operation status/cancellation. Plan
digests and confirmation tokens remain inside the Tauri process and never enter
the renderer.

## Backup UX model

Console v0.25 makes repository-backed backup sets the only operator-facing backup artifact. The Backups page supports repository catalog CRUD/validation, deployment-wide backup start/cancel/operation history, repository backup-set inventory, validation, explicit-confirmation retention actions, observability, and read-only restore planning. It intentionally does not expose daemon-local backup files, local output directories, local backup trigger/status/list/delete calls, or destructive restore execution.

Credential handling is reference-only: Console may collect environment variable names, Kubernetes Secret names, external secret references, KMS key references, and TLS CA references, but it must not collect, render, persist, or log raw object-store credentials.

## Repository layout

- `src/` — React application, feature modules, reusable components, and UI tests.
- `src-tauri/` — Tauri shell and Rust command bridge to `mycel-sdk`.
- `docs/design/` — current console design notes.
- `docs/implementation_plans/` — implementation plans and migration notes.
- `tests/e2e/` — Phase 13 Playwright browser contracts and sanitized fixtures.
- `dist/` — generated frontend build output; ignored by git.

## Prerequisites

- Node.js and npm compatible with the checked-in `package-lock.json`.
- Rust stable toolchain for Tauri/Rust bridge tests.
- A sibling checkout of `mycel-rust-sdk` at `../mycel-rust-sdk`, or an adjusted local dependency path in `src-tauri/Cargo.toml`.
- Platform-specific Tauri prerequisites when building desktop bundles. See the Tauri setup guide for OS-specific packages.
- Chromium installed through `npx playwright install chromium` for deterministic browser contracts.

## Install

```sh
npm ci
```

## Develop

Run the Vite dev server:

```sh
npm run dev
```

Run the Tauri desktop app in development mode:

```sh
npm run tauri dev
```

## Validate

Frontend tests:

```sh
npm test -- --runInBand
```

Phase 13 deterministic browser contract (loopback Vite server and sanitized
fixture transport only; it does not qualify live Tauri/daemon mappings):

```sh
npm run test:e2e:list
npm run test:e2e
```

The fixture transport activates only on `127.0.0.1` or `localhost` when the
explicit `?e2e=phase13` marker and Playwright-injected transport are both
present. Fixtures contain no credentials, source/query text, provider bodies,
raw vectors, local paths, confirmation evidence or unrestricted IDs.

Phase 12 removed-surface audit and frontend production build:

```sh
npm run check:phase12
npm run build
```

Tauri/Rust bridge tests:

```sh
cargo fmt --manifest-path src-tauri/Cargo.toml --check
cargo test --manifest-path src-tauri/Cargo.toml
```

## Build

Build the frontend assets:

```sh
npm run build
```

Build a Tauri desktop bundle:

```sh
npm run tauri build
```

## macOS distribution

Tagged `v*` releases build Intel and Apple Silicon DMGs and attach them to the matching GitHub Release. The Homebrew Cask install path is:

```sh
brew install --cask myceldb/tap/mycel-console
```

See [`docs/release/homebrew-cask.md`](docs/release/homebrew-cask.md) for release asset names, cask update steps, and the current unsigned/notarization status.

## Security

Please report suspected vulnerabilities privately through GitHub Security Advisories / private vulnerability reporting. See [`SECURITY.md`](SECURITY.md).

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md) for contribution guidelines, repository boundaries, validation expectations, and AI-assisted contribution guidance. See [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) for community standards and [`CHANGELOG.md`](CHANGELOG.md) for release notes.

## License

Licensed under the Apache License, Version 2.0. See [`LICENSE`](LICENSE).
