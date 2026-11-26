# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

1. **Terminal app developers** are the primary audience. They need to decide whether SwiftTUI fits the tool they want to build. A developer evaluating it for a table editor, for example, should be able to inspect how selection and scrolling work, find the source, and run the example locally. Assume familiarity with terminals. Explain SwiftUI concepts as they become relevant.
2. **Apple and SwiftUI developers** are the secondary audience. They can build on their knowledge of views, state, and focus. Show where that knowledge transfers and where terminal cells, keyboard input, and the capabilities of a terminal session change how they write an app.

## Product Purpose

The SwiftTUI website helps developers choose and use a Swift framework for building terminal interfaces. A successful first visit gives a developer enough evidence to judge fit and a working example they can run in their own terminal. Returning visitors can go directly to a task guide or the DocC reference for a specific API.

## Positioning

SwiftTUI lets developers describe a terminal interface as a tree of Swift views. When tracked state changes, the runtime updates the dependent views and emits the cells that changed. The live counter makes that relationship observable in a browser.

## Operating Context

Developers can try the counter before installing a toolchain, open the
DocC index to browse guides and APIs, and follow releases in Updates.
GitHub provides the framework source, and Discord connects the community.

## Capabilities and Constraints

- Keep public claims about state, rendering, terminal capabilities, and host support consistent with the selected release and its DocC catalogs. Identify features supplied by companion packages and label preview or experimental support.
- The framework, site, hosts, and demo have independent versions. The public build uses the selected tagged demo and curated documentation revisions. See [release selections](docs/releases.yml) and [DocC sources](docs/docc-repos.yml).
- Maintain the Astro and Bun workflow. The website and generated DocC theme share a single source for design tokens. See the [website conventions](Website/README.md#design-system).

## Evidence on Hand

| Developer question | Evidence |
| --- | --- |
| What happens when state changes? | [Interactive counter](Website/src/components/DemoTerminal.astro) |
| Where are the guides and APIs? | [DocC index](Website/src/pages/guides.astro) |
| What's changed? | [Updates](Website/src/content/updates/) |

## Product Principles

- Start with the terminal developer’s task. Explain what happens to input, focus, layout, and output in terms they can test in their own terminal.
- Pair a capability claim with something a visitor can inspect or run. Use the smallest example that answers the question and link to the implementation for detail.
- Use SwiftUI terminology precisely. Describe the familiar behavior and spell out the terminal-specific differences that affect implementation.

## Accessibility & Inclusion

Keep navigation usable by keyboard and available when JavaScript is disabled. Preserve focus through the demo’s loading, ready, and retry states. A demo that finishes loading after a visitor has moved on must leave focus with the visitor. These behaviors have [browser regression coverage](Website/e2e/MarketingKeyboard.browser.ts).
