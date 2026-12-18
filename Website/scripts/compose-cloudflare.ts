import { createHash } from "node:crypto";
import {
  cp,
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";
import {
  fingerprintWebExample,
  planWebExampleFingerprint,
} from "./fingerprint-webexample";

export const dataProjects = {
  views: "swift-tui-docc-views",
  other: "swift-tui-docc-data",
} as const;

const viewsPath = "docs/data/documentation/swifttuiviews";
const mounts = [
  "docs",
  "docs/charts",
  "docs/terminal-view",
  "docs/effects",
  "docs/transitions",
];
const dataPaths = mounts.map((mount) => `${mount}/data`);
const shellPaths = mounts.map((mount) => `${mount}/index.html`);
const fileLimit = 20_000;
const sizeLimit = 25 * 1024 * 1024;

export async function filesUnder(root: string): Promise<string[]> {
  const files: string[] = [];
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) files.push(...(await filesUnder(path)));
    else if (entry.isFile()) files.push(path);
    else
      throw new Error(
        `Deployment input is not a regular file or directory: ${path}`,
      );
  }
  return files;
}

export async function checkBudget(
  root: string,
  maximumFiles = fileLimit,
): Promise<number> {
  const files = await filesUnder(root);
  if (files.length > maximumFiles)
    throw new Error(`${root}: ${files.length} files exceeds ${maximumFiles}`);
  for (const file of files) {
    if ((await stat(file)).size >= sizeLimit)
      throw new Error(`${file} exceeds the 25 MiB asset limit`);
  }
  return files.length;
}

export async function composeCloudflare(
  websiteDist: string,
  webExampleDist: string,
  outputRoot: string,
  revision: string,
  maximumFiles = fileLimit,
): Promise<Record<string, number>> {
  const output = resolve(outputRoot);
  for (const input of [websiteDist, webExampleDist]) {
    for (const [parent, child] of [
      [resolve(input), output],
      [output, resolve(input)],
    ] as const) {
      const path = relative(parent, child);
      if (!path || (path !== ".." && !path.startsWith(`..${sep}`))) {
        throw new Error(
          "Deployment output and input directories must not overlap",
        );
      }
    }
  }
  // Validate required inputs before replacing the generated deployment tree.
  await validateInputs(websiteDist, webExampleDist);
  await rm(output, { recursive: true, force: true });
  const site = join(output, "site");
  // The core alpha is a separate DocC preview. Keep its full archive in
  // dist for local use without duplicating the stable API on Pages.
  const corePreview = resolve(websiteDist, "docs/core");
  await cp(websiteDist, site, {
    recursive: true,
    filter: (source) => resolve(source) !== corePreview,
  });
  await rm(join(site, "webexample"), { recursive: true, force: true });
  await cp(webExampleDist, join(site, "webexample"), { recursive: true });
  await fingerprintWebExample(site);
  // Pages rewrites each documentation route to the shell for its archive.
  // Browser pages do not use the compiler's cross-archive linking digest.
  for (const path of mounts) {
    await rm(join(site, path, "documentation"), {
      recursive: true,
      force: true,
    });
    await rm(join(site, path, "linkable-entities.json"), { force: true });
  }

  const counts: Record<string, number> = {};
  for (const key of ["views", "other"] as const) {
    const destination = join(output, key);
    for (const path of key === "views" ? [viewsPath] : dataPaths) {
      await mkdir(join(destination, path, ".."), { recursive: true });
      await rename(join(site, path), join(destination, path));
    }
    await writeFile(
      join(destination, "_headers"),
      "/*\n  Access-Control-Allow-Origin: *\n  X-Robots-Tag: noindex\n",
    );
    await writeFile(
      join(destination, "_publication.json"),
      JSON.stringify({ revision, project: dataProjects[key] }),
    );
  }
  await distributeViewsData(output, maximumFiles);
  for (const key of ["views", "other"] as const) {
    counts[key] = await checkBudget(join(output, key), maximumFiles);
  }
  // DocC treats HTTP data redirects as renamed pages. Its scoped loader must
  // request the data origin directly; public JSON URLs still have redirects.
  for (const path of shellPaths) {
    const shell = await readFile(join(site, path), "utf8");
    if (!shell.includes("</head>"))
      throw new Error(`Missing DocC HTML head: ${path}`);
    await writeFile(
      join(site, path),
      shell.replace(
        "</head>",
        '<script src="/docc-data-routing.js"></script></head>',
      ),
    );
  }
  await writeFile(
    join(site, "docc-data-routing.js"),
    "// Finalized after both data deployments are verified.\n",
  );
  // Keep an unmodified source so finalization is idempotent on retries.
  await cp(join(site, "_redirects"), join(output, "site-redirects.txt"));
  counts.site = await checkBudget(site, maximumFiles);
  return counts;
}

/**
 * Every input the composition reads, and every precondition it asserts on
 * them, so a refused composition leaves the previous deployment tree intact.
 * Properties of the composed output (regular files only, file and size
 * budgets) are checked on the output itself.
 */
async function validateInputs(websiteDist: string, webExampleDist: string) {
  const requireInput = async (path: string, kind: "file" | "directory") => {
    const info = await stat(path).catch(() => undefined);
    if (!(kind === "file" ? info?.isFile() : info?.isDirectory()))
      throw new Error(`Missing deployment input ${kind}: ${path}`);
  };
  for (const path of [viewsPath, ...dataPaths])
    await requireInput(join(websiteDist, path), "directory");
  for (const path of ["_headers", "_redirects", ...shellPaths])
    await requireInput(join(websiteDist, path), "file");
  const wasm = join(webExampleDist, "TerminalApp/dist/assets/app.wasm");
  await requireInput(wasm, "file");
  for (const path of shellPaths) {
    if (!(await readFile(join(websiteDist, path), "utf8")).includes("</head>"))
      throw new Error(`Missing DocC HTML head: ${path}`);
  }
  await planWebExampleFingerprint(
    webExampleDist,
    await readFile(join(websiteDist, "_headers"), "utf8"),
  );
}

async function distributeViewsData(output: string, maximumFiles: number) {
  const views = join(output, "views");
  const other = join(output, "other");
  let viewsCount = (await filesUnder(views)).length;
  let otherCount = (await filesUnder(other)).length;
  if (viewsCount + otherCount > maximumFiles * 2) {
    throw new Error(
      `DocC data exceeds the combined ${maximumFiles * 2}-file budget`,
    );
  }
  if (viewsCount <= maximumFiles) return;
  // Keep complete symbol directories together so a short prefix route serves
  // every page. Move only overflow; existing deployments keep their partition.
  const source = join(views, viewsPath);
  const candidates = await Promise.all(
    (await readdir(source, { withFileTypes: true }))
      .filter((entry) => entry.isDirectory())
      .map(async (entry) => ({
        name: entry.name,
        count: (await filesUnder(join(source, entry.name))).length,
      })),
  );
  candidates.sort(
    (a, b) =>
      b.count - a.count || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
  );
  for (const candidate of candidates) {
    if (viewsCount <= maximumFiles) break;
    if (otherCount + candidate.count > maximumFiles) continue;
    const destination = join(other, viewsPath, candidate.name);
    await mkdir(join(destination, ".."), { recursive: true });
    await rename(join(source, candidate.name), destination);
    viewsCount -= candidate.count;
    otherCount += candidate.count;
  }
  if (viewsCount > maximumFiles) {
    throw new Error(
      "DocC Views directories cannot fit the data file budgets without splitting a directory",
    );
  }
}

export function deploymentOrigin(url: string, project: string): string {
  const parsed = new URL(url);
  const suffix = `.${project}.pages.dev`;
  const hash = parsed.hostname.slice(0, -suffix.length);
  if (
    parsed.protocol !== "https:" ||
    !parsed.hostname.endsWith(suffix) ||
    !/^[a-f0-9]{8}$/.test(hash) ||
    parsed.port ||
    parsed.username ||
    parsed.password ||
    parsed.pathname !== "/" ||
    parsed.search ||
    parsed.hash
  ) {
    throw new Error(`Expected an immutable deployment URL for ${project}`);
  }
  return parsed.origin;
}

export async function writeDataRedirects(
  outputRoot: string,
  urls: Record<keyof typeof dataProjects, string>,
) {
  const views = deploymentOrigin(urls.views, dataProjects.views);
  const other = deploymentOrigin(urls.other, dataProjects.other);
  const movedDirectories = await readdir(
    join(outputRoot, "other", viewsPath),
  ).catch((error) => {
    if (error.code !== "ENOENT") throw error;
    return [] as string[];
  });
  const routes: [string, string][] = [
    ...movedDirectories
      .sort()
      .map((name) => [`${viewsPath}/${name}`, other] as [string, string]),
    [viewsPath, views],
    ...dataPaths.map((path) => [path, other] as [string, string]),
  ];
  const redirects = routes.map(
    ([path, origin]) => `/${path}/* ${origin}/${path}/:splat 302`,
  );
  const original = await readFile(
    join(outputRoot, "site-redirects.txt"),
    "utf8",
  );
  await writeFile(
    join(outputRoot, "site/_redirects"),
    `${redirects.join("\n")}\n\n${original}`,
  );
  const router = dataFetchRouter(
    routes.map(([path, origin]) => [`/${path}/`, origin]),
  );
  // Custom domains can impose a browser cache lifetime on JavaScript. Tie the
  // URL to its contents so a new deployment cannot reuse stale data routes.
  const name = `docc-data-routing.${createHash("sha256").update(router).digest("hex")}.js`;
  const site = join(outputRoot, "site");
  const scriptPattern =
    /<script src="\/docc-data-routing(?:\.[a-f0-9]{64})?\.js"><\/script>/g;
  const shells = await Promise.all(
    shellPaths.map(async (path) => {
      const html = await readFile(join(site, path), "utf8");
      if ([...html.matchAll(scriptPattern)].length !== 1)
        throw new Error(`Expected one DocC data router: ${path}`);
      return [
        path,
        html.replace(scriptPattern, `<script src="/${name}"></script>`),
      ] as const;
    }),
  );
  await writeFile(join(site, name), router);
  for (const [path, html] of shells) await writeFile(join(site, path), html);
  for (const entry of await readdir(site)) {
    if (
      entry !== name &&
      /^docc-data-routing(?:\.[a-f0-9]{64})?\.js$/.test(entry)
    )
      await rm(join(site, entry));
  }
  await checkBudget(site);
}

export function dataFetchRouter(routes: [string, string][]): string {
  return `(() => {
  const routes = ${JSON.stringify(routes)};
  const fetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = (input, init) => {
    let url;
    try { url = new URL(input instanceof Request ? input.url : input, location.href); }
    catch { return fetch(input, init); }
    const method = init?.method ?? (input instanceof Request ? input.method : "GET");
    const route = routes.find(([prefix]) => url.pathname.startsWith(prefix));
    if (url.origin !== location.origin || method.toUpperCase() !== "GET" || !route) {
      return fetch(input, init);
    }
    const request = new Request(input instanceof Request ? input : url, init);
    const headers = new Headers(request.headers);
    headers.delete("authorization");
    headers.delete("proxy-authorization");
    const destination = new URL(url.pathname + url.search, route[1]);
    return fetch(destination, {
      method: "GET", mode: "cors", credentials: "omit", headers,
      cache: request.cache, integrity: request.integrity, keepalive: request.keepalive,
      redirect: request.redirect, referrer: request.referrer,
      referrerPolicy: request.referrerPolicy, signal: request.signal,
    });
  };
})();\n`;
}

if (import.meta.main) {
  const siteRoot = resolve(import.meta.dir, "../..");
  const demo = process.env.WEBEXAMPLE_DIR
    ? resolve(siteRoot, "Website", process.env.WEBEXAMPLE_DIR)
    : join(siteRoot, ".build/public-inputs/swift-tui-counter-demo/WebExample");
  const counts = await composeCloudflare(
    join(siteRoot, "Website/dist"),
    join(demo, "pages-dist"),
    join(siteRoot, "_cf-pages-artifact"),
    process.env.CF_COMMIT_SHA ??
      Bun.spawnSync(["git", "rev-parse", "HEAD"], { cwd: siteRoot })
        .stdout.toString()
        .trim(),
  );
  console.log(`[compose-cloudflare] file counts: ${JSON.stringify(counts)}`);
}
