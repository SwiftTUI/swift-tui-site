---
title: "0.25 adds shaders for terminal cells"
description: "Recolor, move, and resample the cells a view paints with colorEffect, distortionEffect, and layerEffect."
published: 2026-11-23
kind: Release
---

0.25 lets a view transform the cells it paints. A shader is ordinary Swift: a named kernel or a closure that runs for each cell. The view keeps its layout, identity, focus, and actions.

## Three effects

`colorEffect` changes ink, paper, or coverage, and preserves each glyph's character, width, decorations, and link. `distortionEffect` moves cells. `layerEffect` samples the mounted subtree, so it can replace, drop, or rearrange glyphs.

This kernel changes the ink of every covered glyph to ANSI palette entry 196:

```swift
struct PaletteInk: CellColorKernel {
  var index: UInt8

  func shade(
    at position: CellPoint, paint: CellPaint, context: CellEffectContext
  ) -> CellPaint {
    var result = paint
    result.foreground = .indexed(index)
    return result
  }
}

let label = Text("Warning")
  .colorEffect(CellColorShader(PaletteInk(index: 196)))
```

A cell is not a pixel, and the API reflects that. `CellLayer` distinguishes an unpainted column, a painted space, and the trailing column of a wide glyph. Sampling a glyph preserves its ink, paper, decorations, and link. Indexed colors keep their palette slots on capable terminals and resolve to the selected palette on RGB hosts.

## Behind, across, and around a view

A compositing shader can read the lower glyph at the current paint position, and `backdropEffect` changes the cells behind a mounted view. Region kernels clear, copy, and move whole spans with `CellEffectBuffer`. A prepared layer kernel can keep per-instance state.

`placementEffect` draws the new content during an animated layout change. A stroke-style `border` overload accepts a shader that reads only that stroke's painted cells.

[Transforming a View's Painted Cells](https://github.com/SwiftTUI/swift-tui/blob/0.25.0/Sources/SwiftTUIViews/SwiftTUIViews.docc/Cell-Effects.md) is the guide.

## 0.25.1

0.25.1 builds and tests with Swift 6.4.3 and its matching WASI and Android SDKs. Swift Async Algorithms resolves from 1.1.7. Swift Collections stays at 1.7.5, because 1.7.6 traps when a WASI app creates an empty deque.

The browser package now versions on its own. Its [0.22.1 release](https://github.com/SwiftTUI/swift-tui-web/blob/0.22.1/CHANGELOG.md#0221---2026-11-23) selects the Swift 6.4.3 WASI SDK by default and preserves input-method confirmation in native editors.

See the release notes for [0.25.0](https://github.com/SwiftTUI/swift-tui/releases/tag/0.25.0) and [0.25.1](https://github.com/SwiftTUI/swift-tui/releases/tag/0.25.1), or the [changelog](https://github.com/SwiftTUI/swift-tui/blob/0.25.1/CHANGELOG.md#0250---2026-11-23), for the full changes.
