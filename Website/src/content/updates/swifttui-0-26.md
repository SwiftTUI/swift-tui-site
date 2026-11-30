---
title: "0.26 tightens WebHost access and fixes scrolling lists"
description: "A fix release for transitions, lists inside scroll views, and prompts. Custom WebHost clients must now send the launch token with their scene requests."
published: 2026-11-28
kind: Release
---

0.26 is a fix release with one breaking change. A custom client of the browser companion must send the launch token with its scene requests. An app that uses the packaged browser client needs no change.

## A breaking change for custom WebHost clients

WebHost serves a running app to a browser, either as the [browser companion](https://github.com/SwiftTUI/swift-tui/blob/0.26.0/Platforms/WebHost/Sources/SwiftTUIWebHostCLI/SwiftTUIWebHostCLI.docc/Browser-Companion.md) of a terminal session or alone with `--web`. Its launch URL carries a token that grants operation of the app.

Before 0.26, opening the launch URL set a cookie that also authorized the scene manifest and the scene socket. 0.26 keeps the token out of cookies. A request to either endpoint that carries only a cookie gets HTTP 403.

If you maintain a custom companion client, keep the `token` query parameter from the launch URL. Send it when the client fetches the scene manifest, and when it opens or reconnects a scene socket on the same server:

```text
GET /scene-manifest.json?token=…
GET /ws/scene/<id>?token=…
```

The browser client bundled with SwiftTUI already does this. When an app serves its own asset directory, WebHost sets a separate cookie that authorizes only static files.

This change is a security exception to the [compatibility policy](https://github.com/SwiftTUI/swift-tui/blob/0.26.0/docs/COMPATIBILITY.md) for the `swifttui.companion/1` profile. [Request and resource boundaries](https://github.com/SwiftTUI/swift-tui/blob/0.26.0/Platforms/WebHost/Sources/SwiftTUIWebHost/SwiftTUIWebHost.docc/SwiftTUIWebHost.md#request-and-resource-boundaries) has the rules a client must meet.

WebHost also bounds its listener. It holds at most 32 pending HTTP connections, and a request has ten seconds to finish sending its headers.

## Transitions on identified views

A custom `Transition` whose body adds a background or an overlay now renders and animates content that has an `.id`. The `.id` can be on either side of `.transition`.

```swift
struct SlidingMark: Transition {
  func body(content: Content, phase: TransitionPhase) -> some View {
    content
      .overlay { Text("*") }
      .offset(x: phase.isIdentity ? 0 : 6, y: 0)
  }
}

Text("item").id(generation).transition(SlidingMark())
```

Before 0.26, this combination made a view its own ancestor in the view graph.

## Lists and lazy stacks

A `List` or `Table` below a header in a `ScrollView` now realizes its visible rows. Scrolling to a row also works after the row is appended.

A lazy stack that follows an empty lazy stack stays windowed. A horizontal lazy stack whose children vary in width keeps its estimated extent from frame to frame. Realized rows in lazy stacks and lists animate opacity and offset, and offscreen rows stay unrealized.

## Layout and animation

A stack recomputes its allocation when a child's layout priority changes. Layout and drawing modifiers on a `Group` of several views apply to each view. A geometry preference observer receives the resized value during an active transition.

A write to an observable model inside `withAnimation` carries its animation into the rendered frame. A `PhaseAnimator` with one phase stays idle, and consecutive equal phases start no animation.

## State, prompts, and focus

A navigation destination presented from a `ForEach($rows)` binding keeps its local state when the user returns to its tab. An `alert` or `confirmationDialog` dismisses after an action writes another property of the same model, and an action can explicitly present the prompt again.

Siblings with the same explicit ID get distinct identities in the view graph, and a tie for default focus resolves in document order. A sheet keeps an explicit request to clear focus while it is open. Reading a custom `EnvironmentValues` key from a detached task is safe.

## Rendering and input

The asynchronous renderer can present its first frame with a safe-area inset. Switching a retained renderer to a different root releases the departing view graph, and child IDs that the new root reuses start with fresh state.

Animated GIF decoding enforces limits on input size and decoded pixels, and composites the frames in one pass. Curved shapes rasterize Braille only inside the visible clip, which bounds memory for large offscreen shapes.

The terminal run loop services queued signals between frames and presents accepted input before it exits.

See the [framework release notes](https://github.com/SwiftTUI/swift-tui/releases/tag/0.26.0) and [changelog](https://github.com/SwiftTUI/swift-tui/blob/0.26.0/CHANGELOG.md#0260---2026-11-28) for the full changes.
