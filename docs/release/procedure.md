# Mycel Console release procedure

This is the Console-specific procedure. Use the [canonical Mycel component runbook](https://github.com/MycelDB/mycel/blob/develop/docs/operations/releasing-components.md) for shared policy; [Mycel #442](https://github.com/MycelDB/mycel/issues/442) tracks extending that runbook beyond its current SDK coverage. If a shared approval or policy is not yet defined there, or these documents conflict, stop and resolve it through that review rather than infer an exception or duplicate policy here. This document is not authorization to release or deploy.

## Outputs and when to release

A Console release is needed when maintainers intend to distribute a Console product change: UI or Tauri behavior, dependencies, the embedded Rust SDK, a supported daemon/API compatibility declaration, or the DMG packaging/signing workflow. A daemon, API, or SDK release alone does **not** automatically require a Console release. Release Console only when its source, embedded SDK, compatibility claim, or package output must change for users. A docs-only change normally needs no product tag.

The current outputs are an immutable `vX.Y.Z` Git tag and a GitHub Release containing two architecture-specific DMGs and their SHA-256 files. The tag-triggered workflow creates/publishes the GitHub Release; there is no separate release-button approval in the current workflow. The repository does not publish an npm package, updater feed, or macOS universal binary. Homebrew is a separate distribution handoff in `MycelDB/homebrew-tap`.

Never move, delete, reuse, or overwrite any existing stable Console tag or its release assets. This includes `v0.27.0` and all earlier tags, their GitHub Release records, and the four assets/checksum files for each release. Each new version uses a previously unused tag and new versioned asset names.

## 1. Scope and freeze the compatibility inputs

The Console maintainer and compatibility owner agree on the proposed version, change scope, release notes, intended users, and exact product inputs. Confirm that a tag is warranted and that the candidate is based on a clean, reviewed source tree.

Keep these values consistent in the candidate:

- `package.json`, the root package entry in `package-lock.json`, `src-tauri/tauri.conf.json`, and the `src-tauri/Cargo.toml` package version all equal `X.Y.Z`.
- `src-tauri/Cargo.toml` pins `mycel-sdk` with an exact Cargo version. Both `.github/workflows/ci.yml` and `.github/workflows/release-macos-dmg.yml` pin `MYCEL_RUST_SDK_REF` to the same full, immutable 40-character commit for that compatible published SDK source. Do not use a branch or moving tag as the workflow pin.
- `.release/mycel-compatibility.json` identifies `vX.Y.Z`, the intended Mycel API line, and the supported/incompatible daemon API lines. Update `scripts/validate-mycel-compatibility.mjs` for the reviewed candidate; do not weaken or skip the validator.
- Console does not have a direct API commit pin. The exact API source is inherited through the pinned Rust SDK release (its API tag and `third_party/mycel-api` gitlink) and must be recorded with the exact daemon source/image in the canonical coordinated release record. With `sdk_sha` set to the same immutable 40-character commit as `MYCEL_RUST_SDK_REF`, verify the SDK API gitlink using `git -C ../mycel-rust-sdk rev-parse "$sdk_sha^{commit}:third_party/mycel-api"`. Version-line equality or a health check alone is not compatibility evidence.

The compatibility manifest's `source_revision` is the reviewed product-source commit **before release-only version/manifest edits**, not the final commit that contains that manifest or the final tag target. A manifest cannot contain the hash of its own containing commit. Record the final promoted commit separately in the release record and verify that the tag peels to that commit. For example, v0.27.0 records a pre-release source revision while its tag points to the later promoted main commit.

Before editing, read back the existing latest tag and Release with authenticated access and verify the proposed version is unused. A transport or permission failure is not proof that a tag or draft Release is absent. Do not infer compatible daemon lines from SDK or Console version numbers; use the published SDK/API source pins and an exact daemon candidate.

## 2. Prepare and qualify the candidate

For an ordinary release, first confirm `develop` contains the intended `main` fixes; if not, sync them through a reviewed PR. Then prepare a same-repository `release/vX.Y.Z` branch from current `develop`. A hotfix may use `hotfix/*`; the `main` source guard permits only `develop` or `hotfix/*`, and a hotfix must be reconciled back to `develop` through a reviewed PR. Keep release metadata/changelog changes reviewable and separate from unrelated work. Update `CHANGELOG.md`, the compatibility table in `README.md` when needed, all synchronized versions/pins above, and the validator's expected values. Preserve the existing public tag and asset names.

Run the applicable product checks in the clean candidate checkout:

```sh
npm ci
npm run validate:mycel-compatibility
npm test -- --runInBand
npm run test:e2e
npm run build
cargo test --locked --manifest-path src-tauri/Cargo.toml
```

`npm run build` includes the Phase 12 removed-surface check. Run the disposable-daemon/Tauri IPC contract when Tauri commands, the SDK pin, API/daemon compatibility, or the supported contract changes:

```sh
scripts/run-phase13-live-contract.sh
```

That contract requires the participating API, daemon, SDK, Console, and Lab checkouts to be clean and records their revisions. Use the exact approved compatible daemon/API/SDK inputs; keep evidence sanitized and do not use a production daemon. A source, dependency, SDK/API pin, compatibility declaration, or packaging/signing change requires fresh affected product tests. If a narrow UI/copy-only change is proposed, record why the affected tests are sufficient. Publication-only readback or a Homebrew checksum edit does not, by itself, require rerunning product tests when all tested source, dependencies, workflow, and compatibility inputs are unchanged.

Open the candidate PR to `develop`. The Console maintainer reviews and approves the candidate source/pins; require the `CI` workflow (`.github/workflows/ci.yml`) and the `Release macOS DMGs` workflow (`.github/workflows/release-macos-dmg.yml`) to pass. For a same-repository `release/*` or `hotfix/*` PR, the latter must build both `x86_64` and `aarch64` DMGs; these are CI artifacts only and are not public release assets. Record the tested commit/tree, exact pins, test results, workflow run IDs, and both build results. Stop on a failed check, missing architecture, unreviewed compatibility line, changed tested input, or unavailable evidence. A passing workflow is not publication approval.

## 3. Promote the exact candidate to `main`

After the candidate PR is merged to `develop`, open the protected promotion PR from `develop` to `main` (or the approved hotfix PR). A Console release maintainer reviews/approves this distinct promotion write. The `validate-pr-source` workflow (`.github/workflows/validate-pr-source.yml`) enforces the allowed source; also require `CI` and all repository-required checks. Promotion is not permission to publish.

Read back the promoted `main` commit and compare its tree with the qualified candidate tree. Record both SHAs. If any tested source, dependency, SDK/API pin, compatibility field, or build input changed, stop and rerun the affected product checks and architecture builds. Do not rely on an old PR result after the tree changed.

## 4. Approve and publish one new tag

The release maintainer reviews the exact version, main commit/tree, compatibility and SDK/API/daemon pins, notes, test evidence, and intended assets. The release operator obtains the separate publication approval required by the canonical runbook. The tag push is the external write that starts both tag CI and public DMG publication; that approval must explicitly cover the automatic GitHub Release and its assets. PR approval or green CI is not tag approval.

Immediately before the write, use authenticated read-only checks to reconfirm the canonical `origin`, clean checkout, exact approved `main` SHA, matching package version, and absence of both the tag and any Release/draft for it. A useful tag-ref check is:

```sh
tag="vX.Y.Z"
git ls-remote --tags origin "refs/tags/$tag" "refs/tags/$tag^{}"
```

No output is expected for an unused tag. Stop if any ref/Release is present or absence cannot be established. After the approval, create an annotated tag at the approved `main` commit and push only that ref, without force:

```sh
git tag -a "$tag" "$release_sha" -m "Mycel Console $tag"
git push origin "refs/tags/$tag:refs/tags/$tag"
```

The tag must equal `v` plus the package/Tauri/Cargo version and must peel to `$release_sha`. A tag push starts the `CI` workflow and `Release macOS DMGs`; the latter rebuilds both architectures and its `publish-release` job uses `contents: write` to attach assets and generated release notes. Pushing a tag is therefore publication, not a dry run.

## 5. Read back and validate the GitHub Release

Wait for the exact tag runs to finish. Read the Actions run and Release; do not infer success from the tag push response:

```sh
git ls-remote --tags origin "refs/tags/$tag" "refs/tags/$tag^{}"
gh run list --repo MycelDB/mycel-console --workflow release-macos-dmg.yml \
  --branch "$tag" --limit 10
gh run view RUN_ID --repo MycelDB/mycel-console
gh release view "$tag" --repo MycelDB/mycel-console --json \
  tagName,name,isDraft,isPrerelease,assets,url
```

Require the tag to peel to the approved commit, tag CI and both macOS build jobs to pass for that ref, a public non-draft stable Release with the reviewed notes, and exactly these four expected outputs:

```text
mycel-console_X.Y.Z_aarch64.dmg
mycel-console_X.Y.Z_aarch64.dmg.sha256
mycel-console_X.Y.Z_x86_64.dmg
mycel-console_X.Y.Z_x86_64.dmg.sha256
```

Download the published DMGs and checksum files, compare each checksum file's digest with a fresh local `shasum -a 256`, and verify the DMGs with `hdiutil verify`:

```sh
set -euo pipefail
release_dir=$(mktemp -d "${TMPDIR:-/tmp}/mycel-console-${tag}.XXXXXXXX")
gh release download "$tag" --repo MycelDB/mycel-console \
  --pattern 'mycel-console_*' --dir "$release_dir"
test "$(find "$release_dir" -maxdepth 1 -type f | wc -l | tr -d ' ')" = 4
for dmg in "$release_dir"/*.dmg; do
  name=$(basename "$dmg")
  expected=$(awk 'NR == 1 {print $1}' "$release_dir/$name.sha256")
  actual=$(shasum -a 256 "$dmg" | awk '{print $1}')
  test "$expected" = "$actual"
  hdiutil verify "$dmg"
done
```

Mount each DMG read-only and confirm the app name, version, and executable architecture (`arm64` Mach-O for the `aarch64-apple-darwin` build; `x86_64` for Intel). For example, with each downloaded DMG path in `dmg`:

```sh
mount=$(mktemp -d "${TMPDIR:-/tmp}/mycel-console-mount.XXXXXXXX")
hdiutil attach -readonly -nobrowse -mountpoint "$mount" "$dmg"
app="$mount/Mycel Console.app"
test -d "$app"
plutil -extract CFBundleShortVersionString raw -o - "$app/Contents/Info.plist"
file "$app/Contents/MacOS/"*
hdiutil detach "$mount"
```

Do not update Homebrew from CI artifacts or unverified Release assets.

### Signing and notarization status

The current `Release macOS DMGs` workflow has no Developer ID signing, notarization, or stapling steps. Current DMGs are intentionally unsigned and unnotarized; record that limitation and do not describe the assets as signed, notarized, or Gatekeeper-approved. For the current workflow, confirm the staged app has not unexpectedly acquired a signature or notarization claim. Gatekeeper may block first launch; do not remove quarantine or silently bypass the warning.

If signing/notarization is added, treat it as a packaging-channel change: stop until the protected identity/secrets, responsible operator, and shared policy are reviewed and the workflow/docs are updated. On both architectures, verify the expected Developer ID/team and bundle identifier, then require valid code-signature, Gatekeeper, and stapling checks, for example:

```sh
codesign --verify --deep --strict --verbose=2 "/path/to/Mycel Console.app"
spctl --assess --type execute --verbose=2 "/path/to/Mycel Console.app"
xcrun stapler validate "/path/to/Mycel Console.app"
```

Never put signing credentials in source, logs, command history, or release notes. A successful build or checksum is not a signature/notarization check.

### Install and smoke test

Before calling the Console release verified, install the published DMG on a clean supported macOS environment for each architecture. Verify the installed app reports `X.Y.Z`, launches, and connects to a disposable daemon on the declared compatible API line; exercise login and representative read-only Console views. Keep the fixture and evidence non-production and sanitized. Record OS/architecture, asset digest, outcome, and any Gatekeeper warning. With the current unsigned build, use only an explicit Finder user-approved open for the smoke test; a blocked launch or an untested architecture is a stop requiring release-owner review, not a reason to bypass Gatekeeper or claim success.

## 6. Hand off to Homebrew separately

Only after the GitHub Release and both DMGs are read back and verified, the Console release operator opens a separate PR in `MycelDB/homebrew-tap` changing `Casks/mycel-console.rb`. Update only the Cask version and the arm/intel SHA-256 values to the verified published assets. Preserve the existing URL template, app name, bundle, and other Cask behavior unless separately reviewed. The tap maintainer reviews/approves the tap PR; Console tag approval does not authorize this second repository write.

Run the tap's checks and, after merge, verify the public Cask path:

```sh
brew audit --cask --online myceldb/tap/mycel-console
brew install --cask myceldb/tap/mycel-console
```

On the selected supported Mac, confirm Homebrew resolved the new version and the installed app launches under the same signing/Gatekeeper expectations above. Record the tap PR/commit and install result. If the Cask is not updated, report the Console GitHub Release and Homebrew state separately; do not imply the tap is current.

## First release or first use of a channel

Console already has stable GitHub tags/Releases and an established Homebrew tap, so an ordinary version does not need first-channel setup. Before adding any new distribution channel (including signed/notarized DMGs), separately review ownership, branch/tag protections, Actions permissions, secret handling, output names, artifact retention, consumer install procedure, and the approver/operator path. Rehearse through a non-publishing PR build or isolated repository; do not test by pushing a `v*` tag in this repository because that trigger publishes.

## Ambiguous or partial publication

On a timeout or unclear result, perform read-only readback first: remote tag object and peeled commit, exact workflow runs, GitHub Release state (including drafts), asset names/digests, and any Homebrew PR/merge state. A transport/auth failure is not evidence of absence. Do not retry a tag push, rerun an uploader, force-push, delete a Release, or overwrite an asset until state is known and an explicitly approved recovery is recorded.

- If the tag exists at the approved commit and all four assets match the approved build outputs, continue with read-only verification; do not push the tag again.
- If the tag exists at a different commit, stop. Never move or reuse it; preserve the evidence and obtain maintainer direction. A source correction requires a new version/tag.
- If the Release or assets are partial, preserve every existing asset. Do not blindly rerun the all-assets publisher because it may collide with or replace existing files. A missing-only repair requires explicit approval, retained artifact identity, and verification that existing assets remain unchanged. If that cannot be guaranteed, stop and plan a new version rather than overwrite a stable output.
- If the tap update is ambiguous, read back the tap branch/PR and Cask before making another write. Correct a merged Cask through a new reviewed PR; do not rewrite shared history.

Keep product qualification distinct from publication verification. If the tested product inputs are unchanged, publication recovery should verify refs, workflow results, asset bytes/checksums, and Cask installation rather than automatically rerunning the product suite. If any product or packaging input changed, return to candidate qualification before publishing.
