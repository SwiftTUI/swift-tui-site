#!/usr/bin/env bash
# Regenerates the site's Ioskeley Mono web subset in Website/public/fonts/.
#
# Pass a directory containing the Ioskeley Mono 34.4.0 WOFF2 faces and LICENSE.md.
# The script uses uv (https://docs.astral.sh/uv/) to run fontTools' pyftsubset.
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
source_dir="${1:?Usage: Scripts/subset_mono_font.sh /path/to/ioskeley-mono}"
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

# Check every original and its license before writing any subset.
(cd "$source_dir" && shasum -a 256 --check <<'HASHES'
f8f147c0f0818dc67a4bb055b4ba805df4914b05cb37601fdddf003a3e2bca2f  IoskeleyMono-Regular.woff2
ecb4c9be16ba0ef098f5e578669bc6b3475384c573057daf889e8bbde7f38ea6  IoskeleyMono-Bold.woff2
a639ec84dae0846e202896c27034c85a3eaf8ec61350f454c7d0820223db5c15  IoskeleyMono-Italic.woff2
9d86d441dca57c8fbe8d74d07b4a5ae4a851b8827ae00859b1319284c745d811  LICENSE.md
HASHES
)

for face in Regular Bold Italic; do
  source_file="$source_dir/IoskeleyMono-$face.woff2"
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
