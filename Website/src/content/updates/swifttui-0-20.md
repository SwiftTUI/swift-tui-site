---
title: "0.20 steadies scrolling, nested layout, and shutdown"
description: "Scroll views keep their geometry across skipped layouts, nested measurement uses less stack, and terminal sessions start and exit quietly."
published: 2026-10-30
kind: Release
---

0.20 is a maintenance release. It repairs scroll geometry, nested measurement, incremental repainting, and programmatic exit, and it removes repeated work from terminal repaints.

## Scrolling and layout

Scroll views preserve their committed geometry across frames that skip layout, so later scrolling and hit testing use the correct viewport. Hosted collection measurement and custom-layout alignment refresh when the viewport changes, instead of reusing values from the previous one.

Custom layouts and hosted collections use smaller nested measurement frames. This prevents stack overflows on the frame worker, including on Windows.

`ForEach` rows over a binding invalidate when computed IDs change without a write to the collection. Disabled Picker options ignore pointer clicks.

## Rendering and exit

Terminal repainting reuses sanitized hyperlink destinations and computes each row's text width in one pass. The output bytes are unchanged. Incremental rendering repaints image attachment and presentation-layer changes even when the text cells are the same. Pixel mouse coordinates pick up new cell dimensions after a terminal font or zoom change.

Programmatic termination presents pending state changes and runs final callbacks before it returns, including when a task outside an input turn requests it. Web-hosted apps stay interactive when the server has no terminal. One-shot rendering uses the visible Windows console width before falling back to `COLUMNS`.

## 0.20.1

Tables keep cells aligned with their columns on worker-rendered frames, discover wider rows after scrolling, and retain their widest columns. Automatic columns obey the same 65,536-cell limit as fixed columns. In narrow hosted forms, a field revealed by focus stays fully visible together with its validation error.

Terminal sessions no longer print unsolicited browser-companion, reader, or debug-bundle notices at startup or exit. Explicit reader output and deferred runtime issue reporting remain available.

See the release notes for [0.20.0](https://github.com/SwiftTUI/swift-tui/releases/tag/0.20.0) and [0.20.1](https://github.com/SwiftTUI/swift-tui/releases/tag/0.20.1), or the [changelog](https://github.com/SwiftTUI/swift-tui/blob/0.20.1/CHANGELOG.md#0201---2026-11-01), for the full changes.
