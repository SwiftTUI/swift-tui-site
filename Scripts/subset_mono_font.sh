#!/usr/bin/env bash
# Regenerates the site's Ioskeley Mono web subset in Website/public/fonts/.
#
# The source is the set of faces that the installed @swifttui/web package
# ships for its DOM renderer, so run `bun install --cwd Website` first. The
# script needs uv (https://docs.astral.sh/uv/) to run fontTools' pyftsubset.
#
# /fonts/* is cached as immutable for a year (Website/public/_headers). When
# the bytes of a face change, raise REVISION so the face gets a new file name,
# update the @font-face URLs in Website/src/styles/tokens.css, remove the old
# files, and run `bun run --cwd Website docc-theme`.
set -euo pipefail

REVISION=1
FONTTOOLS_VERSION=4.69.1
BROTLI_VERSION=1.2.1

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
source_dir="$repo_root/Website/node_modules/@swifttui/web/fonts"
output_dir="$repo_root/Website/public/fonts"

# Basic Latin through Latin Extended-A, general punctuation, the euro sign,
# arrows, the comparison signs, the symbols a key cap names, box drawing,
# block elements, geometric shapes, Braille patterns and the replacement
# character. A character outside these ranges falls back to the next family
# in --font-mono.
unicodes="U+0020-007E,U+00A0-017F,U+2010-2027,U+2030-203A,U+20AC"
unicodes="$unicodes,U+2190-2199,U+21A9-21AA,U+21D0-21D4,U+21E5,U+21E7"
unicodes="$unicodes,U+2260-2265,U+2303,U+2325,U+232B,U+2326,U+238B"
unicodes="$unicodes,U+2500-259F,U+25A0-25CF,U+2800-28FF,U+FFFD"

# The subset omits contextual alternates (calt), which draw `->`, `!=` and
# `>=` as ligatures. Code on the site shows the characters as typed.
layout_features="ccmp,locl,mark,mkmk"

if ! command -v uv >/dev/null 2>&1; then
  >&2 echo "subset_mono_font: uv is required (https://docs.astral.sh/uv/)."
  exit 1
fi

for face in Regular Bold Italic; do
  source_file="$source_dir/IoskeleyMono-$face.woff2"
  if [ ! -f "$source_file" ]; then
    >&2 echo "subset_mono_font: missing $source_file; run bun install --cwd Website."
    exit 1
  fi
  output_file="$output_dir/IoskeleyMono-$face.subset-$REVISION.woff2"
  uv run --quiet \
    --with "fonttools==$FONTTOOLS_VERSION" --with "brotli==$BROTLI_VERSION" \
    pyftsubset "$source_file" \
    --output-file="$output_file" \
    --flavor=woff2 \
    --unicodes="$unicodes" \
    --layout-features="$layout_features"
  echo "wrote ${output_file#"$repo_root"/} ($(wc -c <"$output_file" | tr -d ' ') bytes)"
done

cp "$source_dir/LICENSE.md" "$output_dir/LICENSE-IoskeleyMono.md"
