---
title: "Transitions and Effects"
description: "Two new libraries add 32 view transitions and 17 feedback and ambient effects to SwiftTUI apps. They use only public framework API, so you can write your own the same way."
published: 2026-11-30
kind: Highlight
---

SwiftTUI's visual effect libraries are now public, and they are pretty fancy. [SwiftTUI Transitions](https://github.com/SwiftTUI/swift-tui-transitions) animates views as they appear and disappear. [SwiftTUI Effects](https://github.com/SwiftTUI/swift-tui-effects) animates views that stay on screen. Each README has a recording of every transition and effect.

## Add them to an app

The libraries are separate packages, both at 0.1.0. Transitions needs SwiftTUI 0.25.2 or later, and Effects needs 0.26.0 or later.

```swift
// Package dependencies
.package(
  url: "https://github.com/SwiftTUI/swift-tui-transitions.git",
  from: "0.1.0"
),
.package(
  url: "https://github.com/SwiftTUI/swift-tui-effects.git",
  from: "0.1.0"
),

// Target dependencies
.product(name: "SwiftTUITransitions", package: "swift-tui-transitions"),
.product(name: "SwiftTUIEffects", package: "swift-tui-effects"),
```

A library transition goes where a built-in transition goes. `feedbackEffect` plays an effect once when a value changes.

```swift
import SwiftTUI
import SwiftTUIEffects
import SwiftTUITransitions

struct Departures: View {
  @State private var showingBoard = false

  var body: some View {
    VStack {
      Button(showingBoard ? "Hide departures" : "Show departures") {
        withAnimation(.easeInOut) { showingBoard.toggle() }
      }
      .feedbackEffect(.shine, trigger: showingBoard)

      if showingBoard {
        Text("21:18   Observatory")
          .padding(1)
          .background(.blue)
          .transition(.clockWipe)
      }
    }
  }
}
```

A band of light crosses the button each time the board opens or closes. The board opens with a clockwise sweep, and the sweep runs back when the board closes. For an effect that repeats, `ambientEffect(.radar, isActive: scanning)` turns a radar beam while `scanning` is true.

Some transitions take a direction or a position, such as `.wipe(from: .left)` and `.iris(at: clickLocation)`. A view keeps its focus and its input handlers while an effect plays. Under Reduce Motion, the view appears without the transition or the effect.

Each package has a gallery. Run `swift run -c release transition-gallery` or `swift run -c release effect-gallery` from a checkout. The counter on the [home page](https://swifttui.sh/#demo) plays `.ripple` on each increment. The usage guides for [Transitions](https://swifttui.sh/docs/transitions/documentation/swifttuitransitions/getting-started) and [Effects](https://swifttui.sh/docs/effects/documentation/swifttuieffects/getting-started) have the steps in full.

## How they are built

Over the last few minor versions, SwiftTUI gained the primitives that a library like [Pow](https://github.com/EmergeTools/Pow) needs. SwiftUI supplied the model: custom `Transition` and `Animatable` types, and shader effects that change the geometry and the color of a view.

- [0.23](https://swifttui.sh/updates/swifttui-0-23/) added the `Transition` protocol, and evaluates an `Animatable` view, modifier, or shape on every frame.
- [0.24](https://swifttui.sh/updates/swifttui-0-24/) added `RunLoopTestHarness`, which steps an animation frame by frame in a test.
- [0.25](https://swifttui.sh/updates/swifttui-0-25/) added `colorEffect`, `distortionEffect`, and `layerEffect`.

The libraries are built on these APIs and use no private ones. Each library depends on one framework product, `SwiftTUIViews`. So you can build a transition or an effect of your own in the same way, and the way is familiar from SwiftUI.

Most of the library transitions have three parts. A `Transition` gives a progress of 1 in the identity phase and 0 in the other phases. An `Animatable` modifier receives the values between them, one for each frame. A shader draws the frame for that value. This transition reveals a view through a round opening:

```swift
import SwiftTUI

struct Iris: Transition {
  func body(content: Content, phase: TransitionPhase) -> some View {
    content.modifier(IrisFrame(progress: phase.isIdentity ? 1 : 0))
  }
}

struct IrisFrame: ViewModifier, Animatable {
  var progress: Double

  nonisolated var animatableData: Double {
    get { progress }
    set { progress = newValue }
  }

  func body(content: Content) -> some View {
    let open = min(1, max(0, progress))
    return content.colorEffect(
      CellColorShader(IrisKernel(open: open)), isEnabled: open < 1)
  }
}

struct IrisKernel: CellColorKernel {
  var open: Double

  func shade(
    at point: CellPoint, paint: CellPaint, context: CellEffectContext
  ) -> CellPaint {
    let size = context.sourceBounds.size
    let halfWidth = Double(size.width) / 2
    let height = Double(size.height)
    // A cell is about twice as tall as it is wide: a row is two columns.
    let dx = Double(point.x) + 0.5 - halfWidth
    let dy = 2 * (Double(point.y) + 0.5) - height
    let reach = (halfWidth * halfWidth + height * height) * open * open
    var result = paint
    if dx * dx + dy * dy >= reach { result.coverage = 0 }
    return result
  }
}

Text("21:18   Observatory").transition(Iris())
```

A coverage of zero hides a cell, and the content beneath the view shows through. The modifier clamps `progress` because a spring can give values outside 0 through 1. It disables the shader on the last frame, so that frame is the ordinary view. The library's [`.iris`](https://github.com/SwiftTUI/swift-tui-transitions/blob/0.1.0/Sources/SwiftTUITransitions/IrisTransition.swift) adds a center position. Other transitions, such as `.clockWipe` and `.zipper`, animate the path of a `clipShape`.

## Shaders are Swift

One part differs from SwiftUI. A SwiftUI shader is a function in the Metal Shading Language. A SwiftTUI shader is Swift: a value that conforms to a kernel protocol, as `IrisKernel` does, or a closure.

There are two reasons. A SwiftTUI app runs in terminals on macOS, Linux, and Windows, and in a browser. These hosts have no graphics pipeline in common. Also, a cell is much larger than a pixel. A terminal of 200 columns and 50 rows has 10,000 cells, so a GPU would be overkill.

A Swift shader can also do what a pixel shader cannot. A cell has a character, so `.scramble` and `.decode` replace the characters of a view until its text settles, and `.sparkBurst()` draws its sparks in Braille. A shader can read the cells beneath its view. `.crossfade` blends with them on every frame, and `.caustics` bends them like water.

A kernel is an `Equatable`, `Sendable` value, so you test it as you test other Swift code. `feedbackEffect(_:progress:)` and `ambientEffect(_:phase:)` draw one frame of an effect with no clock.

[Animating Views](https://github.com/SwiftTUI/swift-tui/blob/0.26.0/Sources/SwiftTUIViews/SwiftTUIViews.docc/Animating-Views.md) and [Transforming a View's Painted Cells](https://github.com/SwiftTUI/swift-tui/blob/0.26.0/Sources/SwiftTUIViews/SwiftTUIViews.docc/Cell-Effects.md) are the framework guides for these APIs.

## Try them

Give the libraries a spin, or write an effect of your own with the APIs beneath them. Add some pizzazz to your TUI, and tell us how it goes on [Discord](https://discord.gg/8j35kYDFxn).
