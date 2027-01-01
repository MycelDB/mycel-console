# Homebrew Cask distribution

Install Mycel Console from the MycelDB tap:

```sh
brew install --cask myceldb/tap/mycel-console
```

Homebrew maps `myceldb/tap` to `MycelDB/homebrew-tap`. The Cask selects an
architecture-specific DMG from the Console GitHub Release and pins its SHA-256
checksum. Updating the Cask is a separate reviewed change in that repository;
a Console tag or GitHub Release does not update Homebrew automatically.

For maintainers, follow the [Console release procedure](procedure.md). It
covers the published DMG names, checksum and install verification, signing and
notarization status, and the separately approved Homebrew handoff.

The current macOS release workflow does not sign or notarize DMGs. Gatekeeper
may warn users before the app is first opened. Do not remove quarantine or
represent the current artifacts as signed, notarized, or Gatekeeper-approved.
