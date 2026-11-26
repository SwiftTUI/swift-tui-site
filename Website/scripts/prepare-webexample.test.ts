import { afterEach, expect, test } from "bun:test";
import {
  chmod,
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const websiteRoot = resolve(import.meta.dir, "..");
const siteRoot = resolve(websiteRoot, "..");
const tempRoots: string[] = [];

afterEach(async () => {
  await Promise.all(
    tempRoots
      .splice(0)
      .map((root) => rm(root, { recursive: true, force: true })),
  );
});

test("overlay WebExample inputs install without a frozen lockfile", async () => {
  const { counterDemoRoot, logPath, env } = await makeFixture();

  const result = runPrepareWebExample({
    env: {
      ...env,
      SWIFTTUI_COUNTER_DEMO_CHECKOUT: counterDemoRoot,
    },
  });

  expect(result.exitCode).toBe(0);
  const log = await readFile(logPath, "utf8");
  expect(log).toContain(`cwd=${counterDemoRoot}`);
  expect(log).toContain("args=install");
  expect(log).not.toContain("--frozen-lockfile");
});

test("plain WebExample overrides keep frozen lockfile installs", async () => {
  const { counterDemoRoot, logPath, env } = await makeFixture();

  const result = runPrepareWebExample({ env });

  expect(result.exitCode).toBe(0);
  const log = await readFile(logPath, "utf8");
  expect(log).toContain(`cwd=${counterDemoRoot}`);
  expect(log).toContain("args=install --frozen-lockfile");
});

test.each([undefined, "", "1.2.3+site.1"])(
  "default checkout is recloned and frozen with ref override %j",
  async (refOverride) => {
    const root = await realpath(
      await mkdtemp(join(tmpdir(), "prepare-webexample-default-")),
    );
    tempRoots.push(root);

    const fakeBin = join(root, "bin");
    const fakeGit = join(fakeBin, "git");
    const fakeBun = join(fakeBin, "bun");
    const logPath = join(root, "commands.log");

    // The preparation script owns its checkout, so run it in a disposable site.
    const fixtureWebsite = join(root, "Website");
    const defaultCounterDemoRoot = join(
      root,
      ".build/public-inputs/swift-tui-counter-demo",
    );
    await mkdir(join(fixtureWebsite, "scripts"), { recursive: true });
    await mkdir(join(root, "docs"), { recursive: true });
    await copyFile(
      join(websiteRoot, "scripts/prepare-webexample.ts"),
      join(fixtureWebsite, "scripts/prepare-webexample.ts"),
    );
    await copyFile(
      join(siteRoot, "docs/releases.yml"),
      join(root, "docs/releases.yml"),
    );
    await mkdir(join(defaultCounterDemoRoot, "node_modules"), {
      recursive: true,
    });
    await mkdir(fakeBin, { recursive: true });

    await writeFile(
      fakeGit,
      `#!/usr/bin/env bash
set -euo pipefail
printf 'git %s\\n' "$*" >> "$FAKE_COMMAND_LOG"
if [[ "$*" == "-C ${defaultCounterDemoRoot} rev-parse --show-toplevel" ]]; then
  printf '${root}\\n'
  exit 0
fi
if [[ "$1" == "clone" ]]; then
  mkdir -p "$7/WebExample"
  exit 0
fi
exit 0
`,
    );

    await writeFile(
      fakeBun,
      `#!/usr/bin/env bash
set -euo pipefail
printf 'bun cwd=%s args=%s\\n' "$PWD" "$*" >> "$FAKE_COMMAND_LOG"
`,
    );
    await chmod(fakeGit, 0o755);
    await chmod(fakeBun, 0o755);

    const result = runPrepareWebExample({
      cwd: fixtureWebsite,
      env: {
        PATH: `${fakeBin}:${process.env.PATH ?? ""}`,
        FAKE_COMMAND_LOG: logPath,
        ...(refOverride === undefined
          ? {}
          : { SWIFTTUI_COUNTER_DEMO_REF: refOverride }),
      },
    });

    expect(result.exitCode).toBe(0);
    const log = await readFile(logPath, "utf8");
    const releases = await readFile(
      join(siteRoot, "docs/releases.yml"),
      "utf8",
    );
    const selectedRef =
      refOverride || releases.match(/^\s*counterDemoRef:\s*(\S+)\s*$/m)?.[1];
    expect(selectedRef).toBeDefined();
    expect(log).toContain(
      `git clone --depth 1 --branch ${selectedRef} https://github.com/SwiftTUI/swift-tui-counter-demo.git`,
    );
    expect(log).not.toContain(`git -C ${defaultCounterDemoRoot} fetch`);
    expect(log).toContain(
      `bun cwd=${defaultCounterDemoRoot} args=install --frozen-lockfile`,
    );
  },
);

async function makeFixture(): Promise<{
  counterDemoRoot: string;
  logPath: string;
  env: Record<string, string>;
}> {
  const root = await realpath(
    await mkdtemp(join(tmpdir(), "prepare-webexample-")),
  );
  tempRoots.push(root);

  const counterDemoRoot = join(root, "swift-tui-counter-demo");
  const webExampleDir = join(counterDemoRoot, "WebExample");
  const fakeBin = join(root, "bin");
  const fakeBun = join(fakeBin, "bun");
  const logPath = join(root, "bun.log");

  await mkdir(webExampleDir, { recursive: true });
  await mkdir(fakeBin, { recursive: true });
  await writeFile(
    fakeBun,
    `#!/usr/bin/env bash
set -euo pipefail
{
  printf 'cwd=%s\\n' "$PWD"
  printf 'args=%s\\n' "$*"
} >> "$FAKE_BUN_LOG"
`,
  );
  await chmod(fakeBun, 0o755);

  const env = {
    PATH: `${fakeBin}:${process.env.PATH ?? ""}`,
    FAKE_BUN_LOG: logPath,
    WEBEXAMPLE_DIR: webExampleDir,
  };

  return { counterDemoRoot, logPath, env };
}

function runPrepareWebExample(options: {
  cwd?: string;
  env: Record<string, string>;
}): Bun.SyncSubprocess<"pipe", "pipe"> {
  return Bun.spawnSync({
    cmd: [process.execPath, "run", "scripts/prepare-webexample.ts"],
    cwd: options.cwd ?? websiteRoot,
    env: options.env,
    stdout: "pipe",
    stderr: "pipe",
  });
}
