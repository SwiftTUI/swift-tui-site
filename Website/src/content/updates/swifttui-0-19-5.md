---
title: "0.19.5 settles centering and prompt dismissal"
description: "Three patch releases round centering one way everywhere, dismiss prompts after every action, and bound extreme numeric input."
published: 2026-10-26
kind: Release
---

0.19.3, 0.19.4, and 0.19.5 are fix releases that also make a few deliberate behavior changes. This update covers all three.

## Behavior changes to check

- Every action of an `alert` or `confirmationDialog` dismisses the prompt after it runs, as in SwiftUI. An action that changes the presentation itself keeps that outcome, so an action that presents a different item still works. Sheets, covers, popovers, and menus are unchanged.
- Centering rounds the same way everywhere. When a view cannot be centered exactly, the odd cell falls after it on both axes. Stacks, `ZStack`, lazy stacks, center alignment guides, `.position(x:y:)`, and the `.center` anchor of `scrollTo(_:anchor:)` now agree with `frame` and `overlay` alignment. Some views move one cell toward the leading or top edge: a one-row view at `y: 5` now draws on row 4.
- An interactive host's frames never exceed the host's size. Content beyond it clips instead of growing the surface. One-shot renders keep their natural extent, up to 65,536 cells per axis.
- The first value that `.animation(_:value:)` or `.transaction(value:_:)` sees is never treated as a change.
- A `ScrollViewProxy` command whose target is added by the same action returns `false` and resolves after the next layout.
- A presentation requested during a view update is refused in every build configuration and reported as a `presentation.mutationDuringViewUpdate` runtime warning. It used to trap in debug builds and replay a frame late in release builds.

## Extreme values no longer end the process

Far, non-finite, and extreme arguments are now bounded in places where they used to trap. This covers custom shape strokes, dashes, and trims, `Canvas` and `BrailleCanvas` primitives, pointer coordinates, wheel and programmatic scroll deltas, and mesh gradients with far control points.

Layout arguments at `Int.min` or `Int.max` saturate instead of overflowing, including `padding`, stack spacing, frames, `offset`, `position`, and `TableColumn` widths. Lazy stacks, `List`, and `Table` handle the same extremes under keyboard, wheel, and `scrollTo` input. `Spring` no longer traps on negative or NaN stiffness, and `Animation` no longer traps on extreme durations, speeds, delays, or repeat counts.

## Scrolling and collections

`scrollTo(edge:)` and the End key reveal content that the same action appends, and `scrollTo(_:anchor:)` reaches a row that the same action inserts. Several scroll commands in one action all take effect. End scrolls only the bottom edge of a two-axis `ScrollView` and reaches the last row of an estimated lazy stack.

Tables skip disabled rows in keyboard, pointer, and assistive selection. Data-driven tables honor `listRowSeparator(.hidden)` and widen an automatic column when a wider row scrolls into view. A `List` with a selection takes initial and Tab focus at its selected row.

## State and lifecycle

A navigation destination inside a tab keeps its `@State` across tab round trips, and returning to a tab restores focus to its focused field. A `@State` write from a removed view's closure is discarded instead of seeding the next mount. A departing view's tasks are cancelled at the commit that removes it.

`_printChanges()` and `_logChanges()` now name the property behind a projected binding, such as `$model.count` or a `ForEach($items)` row.

## Terminals and hosts

Terminals with a `*-direct` terminfo name get 24-bit color. OSC 8 hyperlinks are detected in VTE, VS Code, and Windows Terminal under WSL. True-color output converts non-sRGB colors to sRGB first, as the 256-color path already did. A session whose raw-mode entry fails now ends instead of continuing.

The coordinated packages moved with each patch. SwiftTUICharts draws consecutive samples in one plot cell as one sample and places at most one axis tick per plot cell. SwiftTUITerminalView highlights selected reverse-video cells and publishes the mouse encoding its emulator applies. The SwiftUI host gives every VoiceOver element a distinct identifier and presents disabled controls as disabled. The browser host sends proportional wheel deltas, bounded to 16 cells per axis.

See the changelog for [0.19.3](https://github.com/SwiftTUI/swift-tui/blob/0.19.3/CHANGELOG.md#0193---2026-10-25), [0.19.4](https://github.com/SwiftTUI/swift-tui/blob/0.19.4/CHANGELOG.md#0194---2026-10-25), and [0.19.5](https://github.com/SwiftTUI/swift-tui/blob/0.19.5/CHANGELOG.md#0195---2026-10-26) for the full changes.
