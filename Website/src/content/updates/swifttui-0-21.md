---
title: "0.21 sets a compatibility baseline"
description: "Supported public API and ratified SPI are protected from 0.21.0, with a migration guide for the source changes that get there."
published: 2026-11-05
kind: Release
---

0.21 starts SwiftTUI's compatibility policy. Supported public APIs and the documented Host, Testing, and StyleFixtures SPI are protected from this release. Compatible fixes ship as patches, and compatible features ship as minors.

The policy began as a promise for the 0.21.x line. [0.22](/updates/swifttui-0-22/) extended it: 0.21.0 remains the floor, and a breaking change now requires 1.0.0. Declare the dependency up to the next major version:

```swift
.package(
  url: "https://github.com/SwiftTUI/swift-tui.git",
  .upToNextMajor(from: "0.21.0")
)
```

## Source changes from 0.20.1

Reaching a surface worth protecting took a few source-breaking changes. The [0.21 migration guide](https://github.com/SwiftTUI/swift-tui/blob/0.21.0/docs/MIGRATION-0.21.md) covers each one:

- Matched geometry IDs require `Hashable & Sendable`. Add the `Sendable` constraint to generic callers.
- `Shape.kindName` is no longer a requirement or a customization point. Express rendering through the shape's path.
- `Identity.lastComponent` returns `IdentityComponent?`. Read `lastComponent?.rawValue` for the former string.
- `RasterReuseDiagnostics` uses typed values in place of strings.
- New typed overloads can make an unapplied reference such as `RuntimeIssue.init` ambiguous. Annotate the function type to select one.
- `WASIRunnerError` adds `sceneNotFound(WindowIdentifier)`. Handle it in exhaustive switches.

`WindowIdentifier` stays importable from the runtime. Legacy signal and scheduling conformers keep working through default adapters, and the existing string projections for issue codes and accessibility targets remain readable and writable.

## What the promise covers

The promise applies to source rebuilt with the supported toolchain and platforms, not to a precompiled ABI across toolchains. The wire, WASM, and Android C/JNI profiles are separately named contracts. Unratified implementation SPI and experimental tooling remain outside it.

This release also separates the packages' versions. A new framework release no longer requires a matching Charts, host, or site release.

See the [framework release notes](https://github.com/SwiftTUI/swift-tui/releases/tag/0.21.0) and the [compatibility policy](https://github.com/SwiftTUI/swift-tui/blob/0.22.0/docs/COMPATIBILITY.md) for the full terms.
