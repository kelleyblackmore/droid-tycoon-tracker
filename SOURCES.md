# Sources and reference links

Where the numbers came from, and where to look when the game patches.

## Primary — check these first on patch day

| Source | Use it for | Link | Status 2026-08-02 |
| --- | --- | --- | --- |
| **v1.23 community chart (Cycle 1)** | Path 1, levels 1–30, plus the Galactic tier and the upgrade chip costs. Supplied as an image; transcribed by hand into `build_data.py` | supplied directly | current |
| Insider Gaming — Super Rebirth requirements | All four paths, levels 1–27. **The shipped tables come from here.** | https://insider-gaming.com/fortnite-droid-tycoon-super-rebirth-requirements/ | reachable |
| Insider Gaming — standard rebirth requirements | Path 1, levels 1–23. Same publisher as the above, so it corroborates but doesn't count as independent | https://insider-gaming.com/fortnite-star-wars-droid-tycoon-rebirth-requirements/ | reachable |
| iGeeksBlog — Rebirth requirements | Path 1, levels 1–20. The independent check that confirms most of path 1. Uses "Any Legendary" instead of naming a variant | https://www.igeeksblog.com/fortnite-droid-tycoon-rebirth-requirements/ | reachable |
| Droid Tycoon Wiki — Rebirths | Path 1 ladder, slot unlocks, weapon and cosmetic unlocks, and the note that higher variants satisfy lower gates | https://star-wars-droid-tycoon.fandom.com/wiki/Rebirths | **HTTP 402** |
| Droid Tycoon Wiki — Update Log | What changed in each version | https://star-wars-droid-tycoon.fandom.com/wiki/Droid_Tycoon_Update_Log | untested |
| droidtycoonguide.com — Progression Path | All four paths in tabbed tables. Would be the independent check on paths 2–4 | https://droidtycoonguide.com/guides/progression/ | **HTTP 404** |
| droidtycoonguide.com — Updates | Dated changelog, more readable than the wiki's | https://droidtycoonguide.com/updates/ | untested |
| Community tracker sheet (Cait & Omega) | The spreadsheet both guide sites cross-reference. Use it to settle disagreements | https://docs.google.com/spreadsheets/d/1otLCKSCMKICMlnefirQ8KZhh_rdZTd5Mp8h0UYFUiqg/edit | untested |

The two marked failures are a large part of why 84 of 111 levels ship as `single` — every one
of them on paths 2–4. A v1.23 chart for cycles 2, 3 and 4, in the style of the cycle 1 one,
would fix that faster than either site coming back. See [DATA_NOTES.md](DATA_NOTES.md).

## Secondary

- Tech Nerdiness — rebirth requirements, levels 1–20:
  https://www.technerdiness.com/fortnite/fortnite-star-wars-droid-tycoon-rebirth-requirements/
- Retbit — rebirth requirement guide:
  https://www.retbit.com/2026/05/25/fortnite-star-wars-droid-tycoon-rebirth-requirement-guide/
- GAMES.GG — Super Rebirth requirements. Same four chapters, but the tables load client-side so
  they don't survive a plain fetch:
  https://games.gg/fortnite/guides/fortnite-star-wars-droid-tycoon-all-super-rebirth-requirements/
- GAMES.GG — standard rebirth requirements, with a decent section on which droids recur across
  levels: https://games.gg/fortnite/guides/fortnite-star-wars-droid-tycoon-all-rebirth-requirement/
- droidtycoonguide.com — droid glossary, one page per droid showing its gates on all four
  paths: https://droidtycoonguide.com/droids/
- droidtycoonguide.com — strategies (chip farming, Sandcrawler spawns, trade row):
  https://droidtycoonguide.com/guides/strategies/
- Droid Tycoon Wiki — home, for droid pages, battle droids, events, daily missions:
  https://star-wars-droid-tycoon.fandom.com/wiki/Star_Wars:_Droid_Tycoon_Wiki

## Community

- r/StarWarsDroidTycoon: https://www.reddit.com/r/StarWarsDroidTycoon/
- The Super Rebirth requirement thread you sent — worth pulling in by hand, since Reddit blocks
  automated fetching: https://www.reddit.com/r/StarWarsDroidTycoon/comments/1v6vnfa/super_rebirth_full_requirement_guide_with/
- Droid Tycoon Guide Discord: https://discord.gg/droidtycoon

## Provenance of the shipped data

- **Path 1, levels 1–27** — the v1.23 chart matches Insider Gaming on all 27 levels exactly,
  checked programmatically. Marked `confirmed`. This also settled the old level-18
  disagreement with iGeeksBlog in favour of BB9 (see DATA_NOTES.md).
- **Path 1, levels 28–30** — the v1.23 chart alone; no other source lists them. Marked
  `single`. These are the only levels that gate on Galactic droids.
- **Paths 2–4, all levels** — Insider Gaming only, and not re-checked since v1.17. Marked
  `single`, and the tracker shows a version-skew notice on those paths. Their levels 28–30 are
  undocumented, so those ladders stop at 27.
- **The variant ladder is six tiers** — Default, Gold, Diamond, Rainbow, Beskar, Galactic. The
  Insider Gaming guides predate Galactic and describe five.
- **Upgrade chip costs** — v1.23 chart only. Two cells are flagged as suspect in the UI; see
  DATA_NOTES.md.
- Credit thresholds are identical across all four paths and agree across every source that
  lists them.
- Requirements from Rebirth 11 up were rebalanced in the 12 May 2026 update, and 21–23 were
  added on 30 May 2026. Anything written before those dates is stale.
- `droidtycoonguide.com/guides/super-rebirth/` is linked from that site's own navigation but
  has returned a 404 on every attempt — try it again later, it has the Nova Crystal payouts and
  Nova Shop pricing that nothing else covers well.

## Tooling

- GitHub Pages docs: https://docs.github.com/en/pages
- The site uses Chakra Petch, IBM Plex Sans and IBM Plex Mono from Google Fonts. Swapping in
  self-hosted copies would be the move if you ever want it working fully offline —
  `build_standalone.py` currently just strips the font links, so standalone copies fall back to
  system fonts.

## Sourcing rules for this repo

1. In-game screenshots beat every guide. When you clear a level, screenshot the requirement
   panel — that's the source of record.
2. Two independent sources before a level is marked `confirmed`. Guides that cite the same
   community spreadsheet, or two pages from the same publisher, count as one.
3. Record disagreements rather than resolving them silently — they go in DATA_NOTES.md.
4. No game art, no wiki images. Own screenshots only. That includes assets rehosted by other
   fan sites and trackers — those are extracted game files, so taking them is the same problem
   with an extra owner attached. Facts from those sites (rarity, class, income, requirements)
   are fine; their images are not. The class glyphs on the badges are drawn in this repo for
   exactly this reason.
