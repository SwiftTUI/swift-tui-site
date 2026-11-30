---
title: "0.23 lets you write your own transitions"
description: "A Transition protocol, per-frame evaluation for Animatable views, modifiers, and shapes, and link, clipboard, and input-method support in the Android host."
published: 2026-11-20
kind: Release
---

0.23 opens two parts of the animation system that only built-in types could use. A package can declare its own `Transition`, and any view, view modifier, or shape that conforms to `Animatable` is evaluated on every frame of an animation.

## Write a transition

`Transition` is the protocol behind the built-in transitions. A conforming type returns a view from `body(content:phase:)`, where `content` stands for the view the transition is attached to.

```swift
struct Spotlight: Transition {
  func body(content: Content, phase: TransitionPhase) -> some View {
    content
      .padding(.horizontal, 1)
      .background(phase.isIdentity ? Color.blue : Color.gray)
      .opacity(phase.isIdentity ? 1 : 0)
  }
}

Text("Saved!").transition(Spotlight())
```

Inserted inside an animation scope, the view appears through the `willAppear` body and moves to the identity body. Removed, it leaves through the `didDisappear` body. These modifier values interpolate between phases: opacity, foreground style and tint, fill, stroke, and border styles, padding, offset, position, frame, shape and `clipShape` paths, a stroke's dash phase and trim, and a `Text` string under a content transition. A removal that interrupts an insertion continues every value from what is on screen, and a spring keeps its velocity.

A package needs only `SwiftTUIViews` to declare a transition. The built-in transitions are now types as well, such as `OpacityTransition`, `MoveTransition`, and `ScaleTransition`, and they compose with `combined(with:)`. `animation(_:)` gives a transition its own animation, which replaces the animation of the surrounding scope for that transition. `AnyTransition.modifier(active:identity:)` builds a transition from two values of one view modifier. Existing `.transition(…)` calls select the same overload as before.

## Animate your own values

A view or view modifier that conforms to `Animatable` now has its body run with interpolated `animatableData` on each frame, under `withAnimation` or `animation(_:value:)`. A conforming shape has `path(in:)` evaluated the same way in `fill`, `stroke`, `strokeBorder`, and `clipShape`. A new target in flight continues from the current sample, and a spring can deliver values beyond its two ends.

This changes existing conformers. A view or modifier that conforms to `Animatable` used to be evaluated once, with its new data. A conforming shape used to morph its path point by point. Both now receive every interpolated sample. Remove the conformance from a type that should not be evaluated per frame. A change with no animation, and every change under Reduce Motion, still evaluates the conformer once.

[Animating Views](https://github.com/SwiftTUI/swift-tui/blob/0.23.0/Sources/SwiftTUIViews/SwiftTUIViews.docc/Animating-Views.md) covers both features, including the values a transition body can interpolate.

## Android host

The Android host's native ABI gains three optional operations. Link activations reach the Kotlin host, so a tap, a key activation, or an authored call can open a destination. A client can take clipboard text, including an empty write. Input-method edits arrive with their composing range, and `TextField` and `TextEditor` draw composing text underlined until it is committed. Clients of ABI 1.0 are unaffected.

## Also in this release

A view with state of its own keeps the transition declared for it together with other views. After that view's own state changed, its next removal used the default fade in place of the declared transition.

New runtime issues under `RuntimeIssue.Code.Transition` report a transition body that cannot animate as written, such as a view that exists only in the `willAppear` phase.

See the [framework release notes](https://github.com/SwiftTUI/swift-tui/releases/tag/0.23.0) and [changelog](https://github.com/SwiftTUI/swift-tui/blob/0.23.0/CHANGELOG.md#0230---2026-11-20) for the full changes.
