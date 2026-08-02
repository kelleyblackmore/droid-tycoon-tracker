# Data notes

Where sources disagree, or where the shipped tables look odd. Sourcing rule 3 in
[SOURCES.md](SOURCES.md) says to record disagreements rather than resolve them silently, so
they live here.

Every level in `build_data.py` carries a `src` marker, surfaced in the UI:

| Marker | Meaning | Count |
| --- | --- | --- |
| `confirmed` | two or more genuinely independent sources agree | 27 |
| `single` | one source only — verify in game before a long grind | 84 |
| `disputed` | sources disagree; shipped value is the majority reading | 0 |

All 27 confirmed levels are path 1's rebirths 1–27. Everything else is single-sourced.

---

## Resolved

### Path 1, Rebirth 18 — settled in favour of BB9

Previously `disputed`. iGeeksBlog listed Opti-STRK as the first droid where Insider Gaming
listed BB9 Diamond. A v1.23 community chart agrees with Insider Gaming, so the level is now
`confirmed` as **BB9 Diamond, R7 Diamond, Mono-WLKR Rainbow** and the dispute is closed.

### Path 1 verified end to end

The same v1.23 chart matches all 27 of our path 1 levels exactly — every droid and every
variant, checked programmatically, zero differences. That is what moved path 1 from
"mostly single-sourced" to `confirmed`, and it is a strong signal the rebirth requirements
did not move between v1.17 and v1.23.

---

## The Galactic tier

The variant ladder is six tiers, not five:

**Default → Gold → Diamond → Rainbow → Beskar → Galactic**

Galactic was added above Beskar and is not mentioned anywhere in the Insider Gaming guides
that the original tables came from — those describe a five-tier ladder. Tier letters in
`build_data.py` are `D G X R B L`; Galactic is `L` because `G` was already Gold, the same
reason Diamond is `X`.

Only path 1's rebirths 28–30 gate on Galactic, across five droids: Proto-Roller, Mecha-Droid,
Mono-WLKR, Loadlifter and B2-RP.

---

## Version skew between paths

**Path 1 is current (v1.23). Paths 2–4 have not been re-checked since v1.17.**

Path 1 now runs to rebirth 30. Paths 2–4 stop at 27, because no source consulted documents
their levels 28–30 — those ladders may well have been extended too, we just don't know how.
The tracker shows a notice on paths 2–4 saying both things, rather than letting a possibly
stale ladder look as authoritative as the verified one.

`build_data.py` allows paths of different lengths for exactly this reason: a path simply ends
at its last table row.

---

## Odd-looking data, kept as published

These come from Insider Gaming and are reproduced faithfully. They may be real, or they may be
copy-paste artifacts in the source. None break the tracker — a higher variant satisfies a lower
gate, so a repeat or a downgrade is simply already covered.

**Paths 2 and 3 are identical at levels 13–20.** Eight consecutive levels, same droids, same
variants.

**Paths 3 and 4 are identical at 13 of 27 levels** (2, 4–13, 19, 20).

**Variant regressions** — a level asking for a lower variant than an earlier level on the same
path already required:

- Path 4, Rebirth 14: BAL-CORE Diamond, after Rebirth 12 asked for BAL-CORE Rainbow.

`build_data.py` detects these and prints them on every run, so a new one introduced by a patch
will not slip past unnoticed.

**Repeated gates** — the same droid and variant asked for twice on one path:

- Path 2: B2-RP Beskar at both 23 and 24
- Path 3: B2-RP Beskar at both 22 and 24
- Path 4: B2 Super Rainbow at both 13 and 15; R7 Rainbow at both 18 and 19

---

## Upgrade chip costs

Transcribed from the v1.23 chart. Chips needed to take one droid *into* each variant, by that
droid's own rarity:

| Rarity | Gold | Diamond | Rainbow | Beskar | Galactic |
| --- | --- | --- | --- | --- | --- |
| Common | 10 | 25 | 40 | 80 | 120 |
| Rare | 30 | 60 | 100 | 250 | 400 |
| Epic | 120 | 180 | 240 | **3,000** | **6,000** |
| Legend | 400 | 1,200 | 3,000 | 7,500 | 20,000 |
| Mythic | 4,000 | 8,000 | 20,000 | 40,000 | 70,000 |

**The two bold cells are flagged in the UI with a `?`.** Every other row steps up roughly 2–3×
per tier; the Epic row jumps 240 → 3,000, which is 12.5×, and lands above the Legend row's
Rainbow cost. That is either a genuine spike in the game or a transcription error — it was read
off a screenshot, so it could be either. Worth confirming in game before planning an Epic
Beskar upgrade around it.

### Rarity

Each droid's rarity is what picks the row, and it now ships in `RARITY` in `build_data.py`,
so the upgrade planner costs each jump for you — "not owned → Beskar · 3,540 chips" — instead
of making you find the row. Upgrades are one tier at a time, so the figure is the sum of every
step in between, and it inherits the `?` if any step crosses a suspect cell.

Rarity came from the community Droidex listings (droidex.web.app and Insider Gaming's Droidex
page), which agree on every droid we gate on except one:

| Droid | droidex.web.app | Insider Gaming | Shipped |
| --- | --- | --- | --- |
| Proto-Roller | Legendary | Epic | **Legend** |

droidex.web.app lists Proto-Roller's income (972/s) alongside the other Legendaries rather
than the Epics, which is why it won. It matters: at Epic the Rainbow→Beskar step costs 3,000
chips, at Legend it costs 7,500. Worth confirming in game.

`build_data.py` fails the build if any gated droid is missing a rarity, so a droid added by a
patch can't silently lose its chip costs.

Note this is *data* — rarity, income, class — read off public pages. The droid artwork on
those same sites is not ours to take; see the portraits rule in [SOURCES.md](SOURCES.md).

---

## Name spellings

Sources are inconsistent about capitalisation and hyphens. `CANON` in `build_data.py`
normalises them, so tables can be pasted in unchanged. The ones that are genuinely different
spellings rather than just case:

| Seen as | Normalised to |
| --- | --- |
| `B-U4D` | `BU-4D` |
| `Drift-R` | `DRFT-R` |
| `Cycolens` | `Cyclens` |
| `Mecha Droid` | `Mecha-Droid` |
| `Proto Roller` | `Proto-Roller` |

`build_data.py` reports any name it does not recognise instead of silently inventing a new
droid, which is what catches a patch adding one.

---

## What could not be reached

Two sources listed in [SOURCES.md](SOURCES.md) as primary were unavailable when these tables
were built on 2 August 2026:

- **Droid Tycoon Wiki — Rebirths** returned HTTP 402.
- **droidtycoonguide.com — Progression Path** returned HTTP 404, so its four-path tables could
  not be used as the independent check on paths 2–4.

**Re-checking paths 2–4 is the highest-value data task outstanding** — they are both stale
against the current game version and single-sourced. A v1.23 chart for cycles 2, 3 and 4 in the
style of the path 1 one would fix both problems at once.
