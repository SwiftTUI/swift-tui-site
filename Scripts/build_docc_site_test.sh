#!/usr/bin/env bash
set -euo pipefail

script_dir="$(CDPATH= cd -- "$(dirname "$0")" && pwd)"
build_script="$script_dir/build_docc_site.sh"
if [ ! -f "$build_script" ]; then
  build_script="$script_dir/Scripts/build_docc_site.sh"
fi

tmp_dir="$(mktemp -d)"
trap 'rm -rf "$tmp_dir"' EXIT

site_root="$tmp_dir/site"
source_parent="$tmp_dir/parent"
source_checkout="$source_parent/source"
libraries=(charts terminal-view effects transitions)

mkdir -p "$site_root/Scripts" "$site_root/docs" "$site_root/Website/dist" \
  "$site_root/Website/docs-theme" \
  "$source_checkout"
cp "$build_script" "$site_root/Scripts/build_docc_site.sh"
cp "$(dirname "$build_script")/apply_docc_theme.sh" "$site_root/Scripts/apply_docc_theme.sh"
printf '{"theme":{}}\n' > "$site_root/Website/docs-theme/theme-settings.json"
printf '/* fixture theme */\n' > "$site_root/Website/docs-theme/docs-theme.css"

# Each fixture repository has its own mount.
cat > "$site_root/docs/docc-repos.yml" <<'EOF'
swiftRepos:
  - name: swift-tui
    repository: SwiftTUI/swift-tui
    ref: fixture
    doccCommand: ./make-docs.sh
    outputPath: .build-docs
    mountPath: docs
EOF
for library in "${libraries[@]}"; do
  cat >> "$site_root/docs/docc-repos.yml" <<EOF
  - name: swift-tui-$library
    repository: SwiftTUI/swift-tui-$library
    ref: $library-fixture
    doccCommand: ./make-docs.sh
    outputPath: .build-docs
    mountPath: docs/$library
EOF
  mkdir "$source_parent/$library"
  cat > "$source_parent/$library/make-docs.sh" <<EOF
#!/bin/sh
set -eu
mkdir -p .build-docs
echo 'local overlay $library docs' > .build-docs/index.html
EOF
  chmod +x "$source_parent/$library/make-docs.sh"
done

git -C "$source_parent" init -q

cat > "$source_checkout/make-docs.sh" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
mkdir -p .build-docs/documentation/fixture
printf 'local overlay docs\n' > .build-docs/index.html
printf '<html><head><title>x</title></head><body>shell</body></html>\n' \
  > .build-docs/documentation/fixture/index.html
EOF
chmod +x "$source_checkout/make-docs.sh"

SWIFTTUI_CHECKOUT="$source_checkout" \
SWIFTTUI_CHARTS_CHECKOUT="$source_parent/charts" \
SWIFTTUI_TERMINAL_VIEW_CHECKOUT="$source_parent/terminal-view" \
SWIFTTUI_EFFECTS_CHECKOUT="$source_parent/effects" \
SWIFTTUI_TRANSITIONS_CHECKOUT="$source_parent/transitions" \
DOCC_SOURCE_REF=nonexistent-remote-ref \
  "$site_root/Scripts/build_docc_site.sh" >/dev/null

grep -q "local overlay docs" "$site_root/Website/dist/docs/index.html"
for library in "${libraries[@]}"; do
  grep -q "local overlay $library docs" "$site_root/Website/dist/docs/$library/index.html"
done
# Each shell uses the stylesheet for its own mount.
for mount in docs "${libraries[@]/#/docs/}"; do
  test -f "$site_root/Website/dist/$mount/theme-settings.json"
  test -f "$site_root/Website/dist/$mount/docs-theme.css"
done
grep -q '<link rel="stylesheet" href="/docs/docs-theme.css"></head>' \
  "$site_root/Website/dist/docs/documentation/fixture/index.html"
test "$(grep -o 'docs-theme.css' "$site_root/Website/dist/docs/documentation/fixture/index.html" | wc -l | tr -d ' ')" = 1

# A set-but-missing local checkout must fail loudly, not clone a public tag.
if SWIFTTUI_CHARTS_CHECKOUT="$source_parent/does-not-exist" \
  SWIFTTUI_CHECKOUT="$source_checkout" \
  "$site_root/Scripts/build_docc_site.sh" >/dev/null 2>&1; then
  printf '[build_docc_site_test] FAIL: missing SWIFTTUI_CHARTS_CHECKOUT did not fail\n' >&2
  exit 1
fi

# Public builds fetch their selected ref, with isolated local remotes so the
# test needs no network, credentials, or user Git configuration.
remote_root="$tmp_dir/remotes"
mkdir -p "$remote_root"
for repo in swift-tui "${libraries[@]/#/swift-tui-}"; do
  tag=fixture
  if [[ "$repo" != swift-tui ]]; then tag="${repo#swift-tui-}-fixture"; fi
  remote="$remote_root/$repo"
  git -c init.defaultBranch=main init -q "$remote"
  printf '#!/bin/sh\nmkdir -p .build-docs\nprintf "tagged %s\\n" > .build-docs/index.html\n' \
    "$repo" > "$remote/make-docs.sh"
  chmod +x "$remote/make-docs.sh"
  git -C "$remote" add make-docs.sh
  git -C "$remote" -c core.hooksPath=/dev/null -c commit.gpgsign=false \
    -c user.name=Fixture -c user.email=fixture@example.invalid commit -qm tagged
  git -C "$remote" -c tag.gpgsign=false tag "$tag"
  printf '#!/bin/sh\nmkdir -p .build-docs\nprintf "head %s\\n" > .build-docs/index.html\n' \
    "$repo" > "$remote/make-docs.sh"
  git -C "$remote" add make-docs.sh
  git -C "$remote" -c core.hooksPath=/dev/null -c commit.gpgsign=false \
    -c user.name=Fixture -c user.email=fixture@example.invalid commit -qm head
done

git_config="$tmp_dir/gitconfig"
git config --file "$git_config" "url.file://$remote_root/.insteadOf" https://github.com/SwiftTUI/
export GIT_CONFIG_GLOBAL="$git_config" GIT_CONFIG_NOSYSTEM=1
unset SWIFTTUI_CHECKOUT SWIFTTUI_CHARTS_CHECKOUT SWIFTTUI_TERMINAL_VIEW_CHECKOUT \
  SWIFTTUI_EFFECTS_CHECKOUT SWIFTTUI_TRANSITIONS_CHECKOUT DOCC_SOURCE_REF

# A site-owned source selection binds the public tag to its commit.
effects_revision=$(git -C "$remote_root/swift-tui-effects" rev-parse 'effects-fixture^{commit}')
awk -v revision="$effects_revision" '{ print; if ($0 == "    ref: effects-fixture") print "    revision: " revision }' \
  "$site_root/docs/docc-repos.yml" > "$tmp_dir/manifest"
cp "$tmp_dir/manifest" "$site_root/docs/docc-repos.yml"

"$site_root/Scripts/build_docc_site.sh" > "$tmp_dir/tagged.log" 2>&1
grep -q 'tagged swift-tui$' "$site_root/Website/dist/docs/index.html"
for library in "${libraries[@]}"; do
  grep -q "tagged swift-tui-$library$" "$site_root/Website/dist/docs/$library/index.html"
done

DOCC_SOURCE_REF=main "$site_root/Scripts/build_docc_site.sh" > "$tmp_dir/head.log" 2>&1
grep -q 'head swift-tui$' "$site_root/Website/dist/docs/index.html"
for library in "${libraries[@]}"; do
  grep -q "head swift-tui-$library$" "$site_root/Website/dist/docs/$library/index.html"
done
grep -q "ref=main revision=$(git -C "$remote_root/swift-tui" rev-parse HEAD)" "$tmp_dir/head.log"

sed "s/$effects_revision/0000000000000000000000000000000000000000/" "$tmp_dir/manifest" > "$site_root/docs/docc-repos.yml"
if "$site_root/Scripts/build_docc_site.sh" > "$tmp_dir/mismatch.log" 2>&1; then
  echo "[build_docc_site_test] mismatched tag revision passed" >&2
  exit 1
fi
grep -q "swift-tui-effects tag effects-fixture resolved to $effects_revision, expected" "$tmp_dir/mismatch.log"
cp "$tmp_dir/manifest" "$site_root/docs/docc-repos.yml"

for invalid_ref in missing-ref --help 'main;echo'; do
  if DOCC_SOURCE_REF="$invalid_ref" "$site_root/Scripts/build_docc_site.sh" > "$tmp_dir/invalid.log" 2>&1; then
    printf '[build_docc_site_test] FAIL: invalid ref succeeded: %s\n' "$invalid_ref" >&2
    exit 1
  fi
done

printf '[build_docc_site_test] ok\n'
