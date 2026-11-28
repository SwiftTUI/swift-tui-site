---
title: "0.22 shrinks frames and speeds up long lists"
description: "Compact raster cells, lazy rows realized only when visible, and a compatibility promise that now runs to 1.0."
published: 2026-11-10
kind: Release
---

0.22 makes terminal frames cheaper to build and to send. The output is unchanged.

## Smaller cells, faster frames

A raster cell is now 32 bytes, down from 656, and shares its resolved style and hyperlink with the rest of its run. A `Color` is 40 bytes, down from 137. On a full-screen text repaint, rasterization and terminal encoding each take less than a fifth of the time they did.

Frames also spend less time outside layout and drawing. Tab switches, selection changes, sheet presentation, and text input reach the screen 9–17% sooner.

## Lazy rows wait until they are visible

Scrolling a lazy stack, `List`, or `Table` no longer resolves every row on every frame. A source with more elements than the terminal's smaller dimension now realizes only its visible band during layout. For a 300-block document in a 120 × 40 terminal, the time from a wheel notch to its frame drops from 173 ms to about 30 ms.

This changes when `onAppear` runs. Rows of such a source that are out of view are no longer realized, so their `onAppear` runs when they scroll into view.

## Compatibility through 0.x

This is the first release under the stronger compatibility promise. Supported public APIs and ratified Host, Testing, and StyleFixtures SPI stay compatible from 0.21.0 until 1.0.0, and a breaking change requires a major release. Experimental tooling remains outside the promise. The [compatibility policy](https://github.com/SwiftTUI/swift-tui/blob/0.22.0/docs/COMPATIBILITY.md) has the full terms.

0.22.0 is also the last deliberately synchronized release of all nine SwiftTUI packages. From here, each package ships compatible patches and minors on its own schedule. Charts, TerminalView, and SwiftUIHost accept any framework release from 0.21.0 up to the next major.

## Fixes

Sequential keyboard focus visits every descendant of an authored focus section while keeping List rows grouped. Duplicate accessibility containers keep distinct identities, and oversized accessibility metadata no longer drops an otherwise valid frame. Deep styled composites no longer overflow the frame worker's stack. New WASI consumers avoid Swift Collections 1.7.6, whose empty-deque initialization traps with the supported Swift 6.4 WASI runtime.

## Patch releases

0.22.1 fixes toolbar items in the asynchronous render modes, which are the default. After a tab switch changed the strip's items, a click could run a neighboring item's action, or an action the view had since replaced.

0.22.2 gives each control its own state. Two controls with the same style, or with labels of the same view type, shared the `@State`, `@FocusState`, and `@GestureState` those views declared, so the second control read and wrote the first one's value. That state now also ends with its control.

See the release notes for [0.22.0](https://github.com/SwiftTUI/swift-tui/releases/tag/0.22.0), [0.22.1](https://github.com/SwiftTUI/swift-tui/releases/tag/0.22.1), and [0.22.2](https://github.com/SwiftTUI/swift-tui/releases/tag/0.22.2), or the [changelog](https://github.com/SwiftTUI/swift-tui/blob/0.22.2/CHANGELOG.md#0222---2026-11-12), for the full changes.
