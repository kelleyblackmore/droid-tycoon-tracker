# Data notes

Where sources disagree, or where the shipped tables look odd. Sourcing rule 3 in
[SOURCES.md](SOURCES.md) says to record disagreements rather than resolve them silently, so
they live here.

Every level in `build_data.py` carries a `src` marker, surfaced in the UI:

| Marker | Meaning | Count |
| --- | --- | --- |
| `confirmed` | two or more genuinely independent sources agree | 19 |
| `disputed` | sources disagree; shipped value is the majority reading | 1 |
| `single` | one source only — verify in game before a long grind | 88 |

That is a lot of `single`, and it is the honest number. See "What could not be reached" below.

---

## Disagreements

### Path 1, Rebirth 18 — first droid

| Source | Droid 1 | Droid 2 | Droid 3 |
| --- | --- | --- | --- |
| Insider Gaming (Super Rebirth) | BB9 (Diamond) | R7 (Diamond) | Mono-WLKR (Rainbow) |
| Insider Gaming (standard rebirth) | BB9 (Diamond) | R7 (Diamond) | Mono-WLKR (Rainbow) |
| iGeeksBlog | Opti-STRK (Any Legendary) | R7 (Any Legendary) | Mono-WLKR (Any Legendary) |

**Shipped:** BB9 Diamond, on the two-against-one reading. Flagged `disputed`, so the tracker
shows a warning on that level. Worth a screenshot when you reach it.

### Tier vocabulary

iGeeksBlog writes "Any Legendary" where the other sources name a specific variant (levels
11–15 and 18 on path 1). That is a coarser bucket than Default/Gold/Diamond/Rainbow/Beskar,
so it can confirm *which droid* but not *which variant*. Levels where it was the only
corroboration are still treated as single-sourced on the variant.

---

## Odd-looking data, kept as published

These all come from Insider Gaming and are reproduced faithfully. They may be real, or they
may be copy-paste artifacts in the source. None of them break the tracker — a higher variant
satisfies a lower gate, so a repeat or a downgrade is simply already covered.

**Paths 2 and 3 are identical at levels 13–20.** Eight consecutive levels, same droids, same
variants. Either the ladders genuinely converge in the mid-game or a table was duplicated.

**Paths 3 and 4 are identical at 13 of 27 levels** (2, 4–13, 19, 20). Same question.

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

Two of the sources listed in [SOURCES.md](SOURCES.md) as primary were unavailable when these
tables were built on 2 August 2026:

- **Droid Tycoon Wiki — Rebirths** returned HTTP 402.
- **droidtycoonguide.com — Progression Path** returned HTTP 404, so its four-path tables could
  not be used as the independent check on paths 2–4 that SOURCES.md assumes.

This is why only 19 levels are marked `confirmed` — all of them on path 1, where Insider
Gaming and iGeeksBlog independently agree. Everything on paths 2–4 traces back to Insider
Gaming alone.

**Retry both before trusting the `single` markers too far.** If droidtycoonguide.com comes
back, cross-checking paths 2–4 against it would flip most of the ladder to `confirmed` in one
sitting, and is the single highest-value data task outstanding.
