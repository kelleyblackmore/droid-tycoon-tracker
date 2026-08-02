#!/usr/bin/env python3
"""Inline the CSS and JS into single-file copies of both pages.

Writes standalone/index.html and standalone/catalog.html -- one file each, no
sibling assets, nothing to serve. Handy for dropping on a tablet, mailing to
someone, or keeping a copy that still works with no network.

    python3 build_standalone.py

Portraits are not inlined; the standalone copies fall back to stencil badges.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).parent
OUT = ROOT / "standalone"

PAGES = ["index.html", "catalog.html"]

CSS_TAG = re.compile(r'[ \t]*<link rel="stylesheet" href="([^"]+)">\n?')
JS_TAG = re.compile(r'[ \t]*<script src="([^"]+)"></script>\n?')
# Google Fonts needs a network round-trip; drop it so the file is truly offline.
FONT_TAGS = re.compile(
    r'[ \t]*<link[^>]*(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>\n?'
)


def read(rel: str) -> str:
    p = ROOT / rel
    if not p.exists():
        sys.exit(f"missing {rel} -- run build_data.py first?")
    return p.read_text(encoding="utf-8")


def inline(html: str) -> str:
    html = FONT_TAGS.sub("", html)
    html = CSS_TAG.sub(
        lambda m: "<style>\n" + read(m.group(1)) + "</style>\n", html
    )
    html = JS_TAG.sub(
        lambda m: "<script>\n" + read(m.group(1)) + "</script>\n", html
    )
    return html


def main() -> int:
    OUT.mkdir(exist_ok=True)
    for page in PAGES:
        src = read(page)
        # Both pages link to each other; keep that working side by side.
        out = inline(src)
        dest = OUT / page
        dest.write_text(out, encoding="utf-8")
        print(f"wrote {dest.relative_to(ROOT)}  ({len(out) // 1024} KB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
