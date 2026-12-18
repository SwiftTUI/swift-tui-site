# SwiftTUI Website

Source for **[swifttui.sh](https://swifttui.sh)**: the public SwiftTUI site, the
combined DocC archive, and the in-browser WebExample demo. See it live:
<https://swifttui.sh>

This repo builds the site that explains and demos
[SwiftTUI](https://github.com/SwiftTUI/swift-tui). For the org-wide build and
pin model, see the
[org root](https://github.com/SwiftTUI/swift-tui-org).

The site is an Astro/Bun app in [`Website/`](Website). DocC composition and
release pins live in [`docs/`](docs)
([`docc-repos.yml`](docs/docc-repos.yml), [`releases.yml`](docs/releases.yml)).
Build and gate scripts live in [`Scripts/`](Scripts).

## Local development

Every command targets the Astro app via `--cwd Website`:

```bash
bun install --cwd Website --frozen-lockfile
bun run --cwd Website dev         # local dev server
bun run --cwd Website check       # astro check — types + diagnostics
bun run --cwd Website build       # site only — fast, no wasm
bun run --cwd Website build:full  # full artifact — wasm demo + site + DocC
```

`dev`, `check`, and `build` need only Bun. `build:full` and `build:wasm` also
compile and compress the WebExample wasm. These commands require Swift 6.4.x
through `swiftly`, Binaryen, and Brotli. If a tool is absent, `build:full` stops
at the wasm step.

The full artifact has this layout:

```text
/              Astro site
/docs/         combined DocC archive
/webexample/   WebExample WASI demo
```


## WebExample and DocC inputs

On `1.0.0-dev` the build fetches the matching `swift-tui-counter-demo`
branch selected in `docs/releases.yml` into `.build/public-inputs/`. That
checkout supplies WebExample and its Canvas runtime. To test unpublished changes, point the build at a
local WebExample checkout instead:

```bash
WEBEXAMPLE_DIR=/path/to/swift-tui-counter-demo/WebExample \
  bun run --cwd Website build:wasm
```

A relative `WEBEXAMPLE_DIR` is resolved from `Website/`, the working directory
of the Bun scripts, wherever the command starts; `Scripts/check_site.sh`
resolves it the same way.

[`docs/docc-repos.yml`](docs/docc-repos.yml) lists the DocC inputs.
[`docs/releases.yml`](docs/releases.yml) selects the showcased framework,
libraries, hosts, and applications separately. The site's own version belongs
to `Website/package.json`. The `current.counterDemoRef`
ref is selected separately so a demo packaging repair can ship without
republishing the framework. Local builds and deployments use that ref by
default. The optional `counter_demo_ref` workflow input overrides it.

The documentation build adds library links to the combined DocC landing page.
The marketing site uses the same links in its documentation directory.

Local documentation builds and website deployments default to each curated
ref in `docc-repos.yml`. A new component release does not automatically advance
the documentation or demo selection. Build logs record each archive's exact
fetched revision. For an archive with a `revision` field, the build checks the selected tag against that commit.
To preview all current branches, explicitly set the optional
`docs_ref` workflow input or `DOCC_SOURCE_REF` environment variable to `main`;
a shared tag is also accepted. A missing ref fails the build. The local
checkout variables take precedence over the ref override for source overlays.

Both manifests are YAML: values may be plain, single-quoted or double-quoted,
with trailing `#` comments. `docc-repos.yml` holds only the `swiftRepos:` list,
one flat `key: value` mapping per entry with each value on its own line; the
build refuses any line it cannot place there, such as another top-level key, a
nested mapping or a value continued onto the next line. A ref (in either
manifest, `DOCC_SOURCE_REF` or `counter_demo_ref`) must be a branch, tag or
commit ID: letters, digits and `._/+-`, starting with a letter or digit; quote
one that YAML would read as a number, such as `"1.0"`. Each `mountPath` must
name its own directory inside `Website/dist`, listed before any mount nested in
it. Mounts are compared as directories, so a spelling that differs only in case
on a case-insensitive volume, or a path through a symlink, counts as the mount
it reaches. The build checks all of this before it deletes anything.

### Previewing SwiftTUI Core

The documentation build also produces the Core alpha archive under
`Website/dist/docs/core`. Serve `Website/dist` locally and open
`/docs/core/documentation/` to browse it. The Pages deployment keeps the
stable reference at `/docs/documentation/` and links to the
[alpha migration guide](https://github.com/SwiftTUI/swift-tui/blob/1.0.0-alpha.2/docs/MIGRATION-1.0-alpha.md).
The separate alpha archive stays out of the three Pages projects.

## Cloudflare deployment

The dispatch-only deployment workflow builds the complete site, then runs
`Website/scripts/compose-cloudflare.ts`. The generated `_cf-pages-artifact/`
contains three independent static deployments, each checked against the Free
plan's 20,000-file and 25 MiB single-file limits:

- `site/`: the website, the DocC application shells and search indexes, and
  the compressed browser demo, deployed to the project selected by the
  `CLOUDFLARE_PAGES_PROJECT` repository variable (default: `swift-tui`).
- `views/`: SwiftTUIViews DocC JSON, deployed to `swift-tui-docc-views`.
- `other/`: the remaining framework and library DocC JSON, plus
  any complete Views symbol directories that overflow the first data project's
  budget, deployed to `swift-tui-docc-data`. Composition moves the largest
  directories that fit its remaining capacity and generates matching specific
  routes ahead of the general Views route. All JSON bytes and public paths are
  preserved; composition still fails if the data cannot fit the two projects.

The two data projects are direct-upload Pages projects with production branch
`main`, in the same account as the site. The workflow uses its existing
`CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` secrets for all three.
`deploy-docc-data.ts` uploads and verifies both data deployments before writing
the main site's redirects. These redirects name immutable deployment URLs;
keep those deployments while a site release references them. Public page URLs
remain under `swifttui.sh/docs/`. Data responses allow cross-origin reads.
The ordinary local `Website/dist/` retains the entire self-contained archive.
The deployment copy excludes each archive's `linkable-entities.json` compiler
digest, which supports linking from other documentation archives and can exceed
the per-file limit. Browser page data and search indexes remain in the deployment;
the complete local archives retain the digest for documentation build tools.

Generated DocC shells load a scoped fetch adapter for these JSON paths. It
requests the data deployments directly because DocC interprets an HTTP data
redirect as a renamed page. Other requests retain the browser's normal fetch
behavior; redirected data requests omit credentials. The public JSON paths
also remain usable through HTTP redirects. The adapter filename includes its
content hash so custom-domain browser caching cannot retain another
deployment's data routes.

The deployment copy also fingerprints the demo's WASM, scene manifest, worker,
frontend, and stylesheet. HTML references the hashed frontend and stylesheet;
the frontend references the hashed worker, scene manifest, and WASM. This makes
a new runtime load for returning browsers even when they retain earlier
immutable responses. Stable asset aliases
remain available, and generated headers preserve Brotli encoding for the hashed
WASM. Tagged counter-demo inputs are not modified.

Wrangler is pinned to 4.129.0 for its structured deployment output. Each data
project exposes `_publication.json` so deployment verification can check the
exact source revision and CORS headers before publishing the main site.

## License

MIT. See [LICENSE](LICENSE). The build creates the DocC archive under `/docs/`
from the separate [`swift-tui`](https://github.com/SwiftTUI/swift-tui)
repository. That repository also uses the MIT license.

## Version compatibility

See the [compatibility policy](docs/COMPATIBILITY.md) for supported major lines,
independent dependency adoption, and experimental interfaces.
