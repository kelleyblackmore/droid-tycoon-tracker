# Project plan — Droid Tycoon Rebirth Tracker

**Goal:** a page you can open mid-session and know, in under five seconds, which three droids
and how many credits stand between you and the next rebirth — on whichever of the four paths
you're currently on.

**Non-goals:** a full game wiki, droid economy stats, a build calculator, anything with a
backend or an account. If it needs a server, it's out of scope.

**Status:** v0.1 published at
<https://kelleyblackmore.github.io/droid-tycoon-tracker/> — four paths × 27 levels, tracker,
upgrade planner, droid catalog, stencil-badge portrait fallbacks, per-level confidence markers.
Next up is M2 (portraits) and the M3 re-check of paths 2–4.

---

## Milestones

### M1 — Publish (one evening)

The point of this one is that the URL exists and your kids can open it on a tablet.

- [x] `git init`, first commit
- [x] Push to `kelleyblackmore/droid-tycoon-tracker`
- [x] Pages deploying from `main` / root
- [x] Confirm `.nojekyll` is committed (underscore-free here, but it also stops Jekyll from
      choking on anything added later)
- [ ] **Open the live URL on your phone, on cell data** — the last unticked box. Check the work
      order card, tab row, and that tapping a droid bay sticks after a refresh
- [x] Fill in the repo description and topics; link the live site in the About panel
- [x] Add `LICENSE` — MIT for the code. Say plainly in the README that requirement data is
      community-sourced and the project is unofficial

**Done when:** the site loads over HTTPS from a phone on cell data and progress survives a
reload.

*Verified on the live deploy: all four paths × 27 levels render, fonts load, a Rainbow droid
satisfies a Gold gate, no console errors. Verified at a 375px viewport: no horizontal scroll,
gates stack to one column, 42px tap targets, ownership survives a reload and carries between
the two pages. What's left is a real phone on a real cell connection.*

### M2 — Portraits (the catalog, spread over a few sessions)

60 droids. Don't try to do it in one sitting; do them as you unlock them.

- [ ] Decide the shot standard: same camera distance, neutral background in your base, square
      crop, 256×256 PNG. Consistency matters more than quality here
- [ ] Capture as you go — every new droid gets a screenshot before you sell or upgrade it
- [ ] Add `tools/crop.py` (Pillow: centre-crop to square, resize to 256, strip metadata) so the
      folder stays uniform
- [ ] Work down `catalog.html` — each card prints the filename it's waiting for
- [ ] Add an `alt` text pass once images exist (currently empty, which is correct for a
      decorative fallback but wrong once it's a real portrait)
- [x] Track coverage: the catalog header shows "N of 60 portraits", counted live

**Done when:** every droid on Path 1 has a portrait. Paths 2–4 fill in over time.

**Rule of thumb:** your own screenshots only. Don't bulk-pull wiki or store art into a public
repo — it's the one thing that could get the repo a takedown rather than a shrug.

### M3 — Trust the data (half an evening + ongoing)

Mostly done, and the picture is worse than this plan originally assumed: the wiki and
droidtycoonguide.com were both unreachable, so only 19 of 108 levels have genuinely
independent corroboration.

- [x] Add a `src` field per level in `build_data.py`: `confirmed`, `single` or `disputed`
- [x] Render non-confirmed levels with a flag in the ladder and a line on the work order.
      `single` is deliberately quiet — it's 88 of 108 levels, and a banner on every level is a
      banner nobody reads. `disputed` gets the loud treatment
- [x] Log disagreements in `DATA_NOTES.md` rather than silently picking a side
- [ ] **Retry droidtycoonguide.com and the wiki.** If the progression page comes back, paths
      2–4 can be cross-checked in one sitting and most of the ladder flips to `confirmed`.
      Highest-value data task outstanding
- [ ] Verify 21–27 yourself as you reach them, and flip them to `confirmed`
- [ ] Screenshot the in-game requirement panel each time you clear a level — that's your
      primary source, and it's better than any of the guides

**Done when:** every level carries a confidence marker and the UI shows it. *(The marker and UI
parts are done; raising the confidence itself is ongoing.)*

### M4 — Quality of life (pick off in any order)

Ordered by value per hour, roughly.

- [x] **Mark ownership from the catalog**, not just the work order — so you can tick a droid
      the moment it spawns instead of waiting for it to be the active gate
- [ ] **Next-path preview.** After a Super Rebirth you land on an unfamiliar ladder. A "what
      changes" diff between your current path and the next one is the thing no other guide does.
      Worth noting paths 2 and 3 are identical at levels 13–20, so that diff would be short
- [ ] **Export / import progress** as a JSON blob you can paste — lets you move between phone
      and desktop without a backend
- [x] **Print sheet** — `@media print` emits a checklist with completed levels dropped and the
      controls hidden. Could still use a tighter one-page layout
- [ ] **PWA shell** — manifest plus a tiny service worker, so it opens offline from the home
      screen. Genuinely useful for a game you play in short bursts
- [ ] **Deep links** — `?path=2&level=14` so you can share a specific gate in the subreddit
- [ ] **Per-droid pages** in the catalog, one per slug, for search traffic

### M5 — Keep it alive (recurring)

The game patches often; the value of this site is being right after a patch.

- [ ] Write `RUNBOOK.md` from the patch-day steps below
- [ ] Add a GitHub Action that runs `build_data.py --check` and fails if `assets/js/data.js` is
      dirty — the `--check` flag is already implemented for exactly this
- [x] Second check: every slug referenced in a path exists in the droid index, and every level
      has exactly three requirements — `build_data.py` asserts both and exits non-zero
- [x] Third check, unplanned but useful: variant regressions (a level asking for a lower
      variant than an earlier level on the same path already required) are reported on every run
- [ ] Issue templates: "requirement is wrong" (asks for path, level, screenshot) and "missing
      droid"
- [x] Put the last-verified date in the footer from `DT.updated`, not hardcoded prose

---

## Patch-day runbook

1. Read the update log on the wiki and the guide site's updates page (SOURCES.md).
2. Edit the affected lines in `build_data.py`. One line per level:
   `Droid TIER | Droid TIER | Droid TIER`, tiers `D G X R B`.
3. `python3 build_data.py && python3 build_standalone.py`
4. Skim the diff on `assets/js/data.js` — it should only touch levels you meant to change.
5. Bump `UPDATED` and `GAME_VERSION` in `build_data.py`.
6. Commit with the game version in the message (`v1.17: rebirth 24-27 retuned`), push.
   Pages redeploys itself.

If a patch adds droids, add the new names to `CANON` and `FAMILY` in the same edit, then
capture portraits for M2. `build_data.py` fails loudly on a name it doesn't recognise, so you
won't miss one.

---

## Risks

| Risk | Mitigation |
| --- | --- |
| Requirements change and the site is confidently wrong | Confidence markers (M3), last-verified date in the footer, fast patch-day loop |
| Most of the ladder rests on a single source | Stated plainly in the UI, README and DATA_NOTES rather than papered over; M3 retry task |
| Name spellings drift between sources (`B-U4D` vs `BU-4D`) | Already normalised through `CANON`; unmapped names fail the build |
| Portrait sourcing turns into an IP problem | Own screenshots only; no game art committed |
| Scope creep into a full wiki | Non-goals section above; anything economy-related goes in the icebox |
| The game's population drops off and this becomes dead weight | It cost an evening. Let it sit — the code is reusable for any prestige-ladder game |

---

## Icebox

Credit-per-hour calculator · time-to-next-rebirth estimate from your income rate · Sandcrawler
spawn-rate notes · upgrade chip cost tables · a generic "prestige ladder" template other
tycoon communities could fork.
