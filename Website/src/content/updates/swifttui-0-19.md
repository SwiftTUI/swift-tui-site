---
title: "0.19 explains why a view updated"
description: "SwiftUI-style change diagnostics, runtime issues streamed to a second terminal, and focus fixes for palettes and scroll views."
published: 2026-10-21
kind: Release
---

0.19 adds `_printChanges()` and `_logChanges()` to `View` and `ViewModifier`. Call either one at the top of a body, before any property read, to learn what caused that evaluation.

```swift
struct DebugCounter: View {
  @State private var count = 0

  var body: some View {
    let _ = Self._printChanges()
    VStack {
      Text("Count: \(count)")
      Button("Increment") { count += 1 }
    }
  }
}
```

The first evaluation reports `@identity`. Activating the button then names `_count` with a `state` cause. Environment reads can be reported exactly, and an observed model reports its owner. No application values are printed. The helpers need a debug build of the framework; in a release build they stay callable and silent.

## Diagnostics beside a running app

A terminal app owns its screen, so diagnostics need another destination. `_printChanges()` writes readable lines to a debug bundle when one is active, and to stderr otherwise. `_logChanges()` records the same causes as JSONL in a bundle. Without one, Apple hosts send them to the unified log.

Framework runtime issues now stream to a redirected stderr as they occur, without writing into a terminal that presents the app. A viewer that disconnects or stalls no longer blocks writes or raises SIGPIPE.

[Logging and Diagnostics](https://github.com/SwiftTUI/swift-tui/blob/0.19.0/Sources/SwiftTUIRuntime/SwiftTUIRuntime.docc/Logging-And-Diagnostics.md) walks through watching an app from a second terminal, following a debug bundle, and inspecting a compiled browser app.

## Focus and lifecycle fixes

Thanks to [@echoz](https://github.com/echoz) for three contributions in 0.19.0. Short terminals keep the active command visible in a palette ([#58](https://github.com/SwiftTUI/swift-tui/pull/58)). Focus is preserved when a scroll view's viewport or content geometry changes ([#59](https://github.com/SwiftTUI/swift-tui/pull/59)). `onChange` callbacks keep their scope and their observation baselines in deferred readers and stacked modifiers ([#60](https://github.com/SwiftTUI/swift-tui/pull/60)).

Captured focus and gesture properties now follow the lifetime of the view that owns them. In browser apps, a live paragraph-spacing change is applied before focus scrolling, so controls stay visible after a narrow layout reflows.

## Patch releases

0.19.1 includes two more fixes from @echoz. Stream input keeps arriving while rendering is busy, and queued input is served once the first presentation settles ([#62](https://github.com/SwiftTUI/swift-tui/pull/62)). Borrowed Darwin output descriptors keep their SIGPIPE policy across runtime, diagnostic, and exit-reset writes ([#63](https://github.com/SwiftTUI/swift-tui/pull/63)). The patch also completes `.removed` callbacks for transitions removed under `withAnimation(nil)`, aligns painted scroll indicators with the scrollable extent, and restores terminal output modes when raw-mode entry fails.

0.19.2 adds seeded generation and bounded shrinking helpers to the `SwiftTUITestSupport` testing SPI. It also releases wheel and hover callbacks once their view and active gesture are gone.

The [0.19.5 update](/updates/swifttui-0-19-5/) covers the later patches.

See the changelog for [0.19.0](https://github.com/SwiftTUI/swift-tui/blob/0.19.0/CHANGELOG.md#0190---2026-10-21), [0.19.1](https://github.com/SwiftTUI/swift-tui/blob/0.19.1/CHANGELOG.md#0191---2026-10-23), and [0.19.2](https://github.com/SwiftTUI/swift-tui/blob/0.19.2/CHANGELOG.md#0192---2026-10-24) for the full changes.
