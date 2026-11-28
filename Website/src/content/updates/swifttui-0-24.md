---
title: "0.24 tests animation on a clock you control"
description: "RunLoopTestHarness steps the real run loop frame by frame, and apps with transitions sleep when nothing is animating."
published: 2026-11-22
kind: Release
---

0.24 adds `RunLoopTestHarness`. It tests what a one-shot render cannot show: an animation in flight, a transition from its first frame to its last, or what a key press does to state.

## Step the run loop from a test

The harness builds a view on the real run loop and gives the test its frame clock. A frame renders when the test asks for one, at the instant the test names. Nothing sleeps, and nothing reads the wall clock.

This test drives a `Meter` view that starts an 800 ms linear animation when it receives the `g` key. The view's `Bar` conforms to `Animatable`, and `Bar.text(at:)` is the row the test expects at a given progress:

```swift
@MainActor
@Test func theBarFillsAlongALine() throws {
  let harness = try RunLoopTestHarness(size: CellSize(width: 40, height: 4)) {
    Meter()
  }
  defer { harness.shutdown() }

  try harness.press(KeyPress(.character("g")))
  let start = harness.now

  while try harness.advanceToNextWake() {
    let elapsed = start.duration(to: harness.now)
    let progress = min(1, elapsed / .milliseconds(800))
    #expect(harness.lines[1] == Bar.text(at: progress))
  }
}
```

`advanceToNextWake()` and `advance(by:)` move the clock. Keys, mouse events, pastes, and resizes go through the run loop's own input dispatch, and `render()` presents a change made through a binding or an observable model. Each presented frame can be read as a `RasterSurface` or as lines of text.

`RunLoopTestHarness` ships in the `SwiftTUITestSupport` product as ratified Testing SPI, so a package outside the framework can use it with `@_spi(Testing) import SwiftTUITestSupport`. It drives the synchronous frame path. The asynchronous render modes and `.task` work are outside it. [Driving the Run Loop](https://github.com/SwiftTUI/swift-tui/blob/0.24.0/Sources/SwiftTUITestSupport/SwiftTUITestSupport.docc/Driving-The-Run-Loop.md) is the guide.

## Transitions on several views

A custom `Transition` on content that emits several views, such as a `Group` or a `ForEach`, now applies to each view, as in SwiftUI. The views used to draw on top of each other. Each view takes the place in its container that it takes without the transition, and is inserted and removed by itself.

A view under a custom transition also keeps its layout role. Its container reads the view's layout priority, fixed size, spacing, and alignment guides through the transition body, and a `Spacer` expands.

When a view with a transition sits inside another view with a transition, one removal now plays for each view that leaves. A shape that conforms to `Animatable` draws a change to a field outside its `animatableData` while the data animates.

## An idle app stays idle

An app with a view under `.transition(_:)` no longer wakes about 30 times a second while nothing animates. A transition that was only registered kept a frame armed every 33 ms for as long as its view was in the scene. The run loop now sleeps until an input, a state change, a signal, or a timer asks for a frame.

The run loop also no longer goes to sleep with a frame deadline that is already due. A deadline that came due in the few microseconds before the loop decided to wait got no wake, and its frame waited for the next input, state change, or signal.

See the [framework release notes](https://github.com/SwiftTUI/swift-tui/releases/tag/0.24.0) and [changelog](https://github.com/SwiftTUI/swift-tui/blob/0.24.0/CHANGELOG.md#0240---2026-11-22) for the full changes.
