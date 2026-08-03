# Droid Tycoon Rebirth Tracker

A static site that answers one question fast: **which three droids do I need right now?**

Star Wars: Droid Tycoon cycles through four different rebirth requirement ladders. Path 1 is
your first run; each Super Rebirth pushes you to the next path, and after Path 4 you loop back
to Path 1. Credit costs are the same on every path — only the droid gates change.

Path 1 runs to rebirth 30 and is verified against the current game version; paths 2–4 stop at
27 and are older data. The site tells you which you're looking at.

Also here: [PROJECT_PLAN.md](PROJECT_PLAN.md) for what's next and the patch-day runbook,
[SOURCES.md](SOURCES.md) for where every number came from, and [DATA_NOTES.md](DATA_NOTES.md)
for how far each path can be trusted.

Two pages:

- **`index.html`** — the tracker. Pick your path, mark droids as owned, log rebirths, and see
  the upgrades worth chasing next.
- **`catalog.html`** — every droid used as a gate, with the path, level and variant each one is
  asked for. Filter by class or rarity, and mark ownership from here too.

The tracker page also carries the upgrade chip cost table (chips to take one droid into each
variant, by the droid's rarity).

## Deploy to GitHub Pages

```bash
git remote add origin git@github.com:kelleyblackmore/droid-tycoon-tracker.git
git push -u origin main
```

Then: **Settings → Pages → Source: Deploy from a branch → `main` / `/ (root)`**.

It goes live at `https://kelleyblackmore.github.io/droid-tycoon-tracker/` in about a minute.
No build step, no dependencies. `.nojekyll` is included so Pages serves the files as-is.

You can also just open `index.html` from disk — the data is a plain script, not a fetch, so it
works over `file://` too. For a copy with no sibling files at all:

```bash
python3 build_standalone.py
```

That writes `standalone/index.html` and `standalone/catalog.html`, each a single self-contained
file with the CSS, JS and data inlined and the web-font links stripped. Useful on a tablet with
no network. The folder is gitignored — it's a build output, not part of the deployed site.

## Adding droid pictures

Portraits are optional. Until an image exists, each droid shows a badge built from its class
glyph — a spanner for Worker, a ringed planet for Astromech, a blaster for Battle — tinted by
its rarity, with its initials over the top. Those glyphs are drawn in `common.js`, so there is
no third-party art anywhere in this repo. The moment a real file appears, it takes over.

Drop square images (256×256 or so) into `assets/droids/` named after the droid's slug:

```
assets/droids/r7.png
assets/droids/mono-wlkr.png
assets/droids/groundmech.png
```

Every card in the catalog prints the exact filename it's looking for, and the catalog header
counts how many of the 60 you have. The fastest way to fill it in is to open `catalog.html` and
work down the grid. Screenshots you take yourself are the way to go here — don't bulk-copy art
from the wiki or the game's store page into a public repo.

To use `.webp` or `.jpg` instead, change `EXT` in `portrait()` inside `assets/js/common.js`.

## Updating requirements after a patch

All 111 levels live in `build_data.py` as readable tables — one line per level,
`Droid TIER | Droid TIER | Droid TIER`, where the tier letter is `D` Default, `G` Gold,
`X` Diamond, `R` Rainbow, `B` Beskar, `L` Galactic. (`X` and `L` because `D` and `G` were
already taken when Diamond and Galactic arrived.) Paths may be different lengths — a path
just ends at its last row. Edit the table, then:

```bash
python3 build_data.py     # rewrites assets/js/data.js
```

The script normalises name spellings (`B-U4D` → `BU-4D`, `Mecha Droid` → `Mecha-Droid`), builds
the droid index, and works out each droid's peak variant. Add a new name spelling to the
`CANON` map if a patch introduces one — an unrecognised name is reported rather than silently
turned into a new droid, which is how you find out a patch added one.

It also prints any *variant regression* it finds (a level asking for a lower variant than an
earlier level on the same path already required). Those are usually source typos.

`python3 build_data.py --check` validates and fails if `assets/js/data.js` is out of date,
without writing anything — that's the form to wire into CI.

## How the tracker thinks

- **Six variants**, lowest to highest: Default, Gold, Diamond, Rainbow, Beskar, Galactic.
  Only path 1's rebirths 28–30 gate on Galactic.
- **A higher variant satisfies a lower gate.** Own a Beskar R7 and every R7 gate below it is
  covered. That's why you record the *best* variant you hold, and why the upgrade list shows
  the *peak* variant asked for across the rest of the path — the number to aim at, not the
  next step.
- **Marking a droid owned is per-run.** Logging a Super Rebirth clears it, because the game
  takes your droids. Logging an ordinary rebirth doesn't.
- **Progress is stored in your browser only** (localStorage). No account, no server, nothing
  leaves the device. Clearing site data resets it.

## Data provenance

Every level carries a confidence marker, shown in the ladder and on the work order:

| Marker | Meaning | Levels |
| --- | --- | --- |
| `confirmed` | two or more independent sources agree | 27 |
| `single` | one source only — check in game before a long grind | 84 |
| `disputed` | sources disagree; the majority reading is shipped | 0 |

**Path 1 is verified and current.** All 27 of its original levels match a v1.23 community chart
exactly, which also settled the one level the sources used to disagree about, and it now runs
to rebirth 30.

**Paths 2–4 are stale and single-sourced.** They trace back to Insider Gaming alone and have
not been re-checked since v1.17, because the community wiki and droidtycoonguide.com were both
unreachable when these tables were built (HTTP 402 and 404). Their levels 28–30 are unknown, so
those ladders stop at 27. The tracker says so on those paths rather than letting them look as
solid as path 1.

[DATA_NOTES.md](DATA_NOTES.md) has the details, including which levels look like source
copy-paste artifacts. Re-checking paths 2–4 is the highest-value data task outstanding.

Current as of 2 August 2026, game version 1.23.

Fan-made and unofficial. Not affiliated with Epic Games, Lucasfilm or Disney.
