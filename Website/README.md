# Website

Astro site that frames the
[`swift-tui-counter-demo/WebExample`](https://github.com/SwiftTUI/swift-tui-counter-demo/tree/0.20.1/WebExample)
WASI demo in an iframe.
Deployed at <https://swifttui.sh>.

The site copy is the public marketing layer for the framework. Keep its state,
runtime, capability-negotiation, and terminal-safety claims consistent with the
repository documentation and DocC catalogs.

The deploy workflow (`.github/workflows/cloudflare-pages.yml`) composes a
complete local artifact:

```
/              <- this Astro site (Website/dist/)
/docs/         <- DocC archive
/webexample/   <- WebExample WASI demo
```

Publication splits this into the main website and two DocC data deployments,
with immutable data URLs behind the same public documentation routes. See the
[repository README](../README.md#cloudflare-deployment) for composition and
asset budgets.

The iframe loads `/webexample/` from the same origin. Thus, the COOP/COEP
headers in `public/_headers` also isolate the iframe.

## Local

```sh
bun install
bun run test           # all script tests, including adversarial fixtures
bun run test:browser   # build + keyboard/iframe journeys in three browser engines
bun run dev            # http://localhost:4321
bun run build:wasm     # release WebExample, q11 Brotli wasm
bun run build:wasm:dev # debug WebExample, q9 Brotli wasm
bun run build:docc     # combined DocC archive for linkable public products
bun run build:full     # release WebExample + DocC + Astro dist/
bun run build:dev      # debug WebExample + DocC + Astro dist/
```

Script tests live directly under `scripts/` and end in `.test.ts`. The test
command passes their paths explicitly: unrestricted discovery with Bun 1.3.14
can leave spawned shell fixtures with invalid output descriptors on macOS
(STUI-1403).

Browser journeys in `e2e/` use the pinned Playwright Chromium, Firefox, and
WebKit builds (`bunx playwright install chromium firefox webkit` once). They
cover keyboard navigation, navigation without JavaScript, and focus through
the demo's loading, ready, and retry states. The demo tests use a same-origin
iframe fixture. Run `bun run test:browser:built` against an existing build.
Reports and failure artifacts stay in `../.build/site-browser-results/`.

On `1.0.0-dev` the wasm scripts fetch the counter branch selected in
`../docs/releases.yml` into `../.build/public-inputs/`. Set `WEBEXAMPLE_DIR` to
the path of a WebExample checkout only for unpublished local inputs; a relative
path is resolved from this directory. Full website builds generate DocC from
the repositories in `../docs/docc-repos.yml`. Then the builds copy the archive
to `Website/dist/docs/`.

Local documentation builds and the deployment workflow use each curated
`docc-repos.yml` ref by default. Explicitly set `DOCC_SOURCE_REF` or the workflow's
optional `docs_ref` to `main` for an all-branch preview. A shared-tag override
is valid only for an explicitly synchronized snapshot; ordinary independent
releases keep the per-repository curated refs.

## Website inventory

| Page | Content |
| --- | --- |
| `/` | The original logo and tagline, a two-sentence introduction to the framework, the interactive counter with its copyable Swift view, and the “Get Started” instructions for adding SwiftTUI to an app or running the counter locally. |
| `/guides/` | DocC module index for the framework and libraries. |
| `/updates/` | The update archive, individual posts, and RSS feed. |

GitHub and Discord are linked from the shared top bar, and the shared footer
links to [optional.dev](https://optional.dev/). In development, the
server serves any composed archives in `dist/docs/`. A checkout without the
archives links through to the published DocC site.

The catalog links live in `src/lib/docc-archives.ts`.

## Updates

The authored posts at `/updates/` live in `src/content/updates/*.md`. Add a
Markdown file with a stable filename (its URL slug) and `title`, `description`,
`published` (YYYY-MM-DD), and `kind` (`Release` or `Highlight`) frontmatter.
Start a release title with the bare version number, as in `0.25 adds shaders
for terminal cells`; the post page sets the rest of the title on its own line.
Write version numbers without a `SwiftTUI` prefix in titles and body text.
The listing sorts newest first; the post page, `/updates/rss.xml`, and sitemap
are generated from the same collection. Posts are written for the website and
are not imported from GitHub releases. Link to the relevant changelog or
release notes from the article when they add useful detail.

## Design system

The marketing pages share the full-width layout in `src/layouts/Site.astro`
and the base rules in `src/styles/site.css`. The logo lives at
`logo/logo.svg`. Its navy and mint supply the site's text and link colors.
`src/styles/tokens.css` owns the palette, fonts, sizing, and spacing.
The site follows the system's light or dark appearance.

The fonts in `public/fonts/` are self-hosted. Keep the upstream OFL licenses
beside the IBM Plex and Ioskeley Mono font files.

The site's monospace face is [Ioskeley Mono](https://github.com/ahatem/IoskeleyMono).
To reproduce the three subsets, run `Scripts/subset_mono_font.sh <directory>`
from the repository root. Supply `IoskeleyMono-{Regular,Bold,Italic}.woff2`
(version 34.4.0) and `LICENSE.md`. The script verifies their SHA-256 digests
before using `uv` to run fontTools. The site caches `/fonts/*` as immutable
for a year, so changed bytes need a new file name.

The DocC archives get the same system through `docs-theme/`: `bun run
docc-theme` generates `theme-settings.json` (Swift-DocC-Render's theme file,
resolved from the tokens) and `docs-theme.css` (the font faces plus
`overrides.css`), and `Scripts/apply_docc_theme.sh` copies both into every
mount during `build:docc`. `scripts/docc-theme.test.ts` fails when the
committed output is stale.
