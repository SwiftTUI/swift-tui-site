"""Prepare the site's disposable SwiftTUI 0.26.0 clone for symbol-only DocC."""

import re
from pathlib import Path

# build_docc_site.sh checks the exact source revision before invoking this script.
checkout = Path(__file__).resolve().parents[1] / ".build-docs-work" / "swift-tui"
for directory in ("Sources", "Platforms"):
    for article in (checkout / directory).glob("**/*.docc/*.md"):
        article.unlink()

# These source comments cite the retired articles in standalone “See” lines
# or parenthetical asides. DocC otherwise prints their raw doc: URLs as prose.
for path in (checkout / "Sources/SwiftTUIViews").rglob("*.swift"):
    source = path.read_text()
    if "<doc:" not in source:
        continue
    source = re.sub(
        r"(?m)^(?:[ \t]*///\n)?[ \t]*/// See <doc:[^\n]+(?:\n[ \t]*/// <doc:[^\n]+)?\.\n",
        "",
        source,
    )
    source = re.sub(
        r"(?: |\n[ \t]*/// )\(see(?: |\n[ \t]*/// )<doc:[^>]+>\)", "", source
    )
    source = source.replace(" See <doc:Authoring-Styles>.", "")
    source = source.replace(
        " See\n/// <doc:Divergences-And-Gaps> for the rules and the limits.", ""
    )
    if "<doc:" in source:
        raise ValueError(f"Unrecognized article reference in {path}")
    path.write_text(source)
