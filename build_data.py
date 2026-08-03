#!/usr/bin/env python3
"""Build assets/js/data.js from the readable requirement tables below.

The tables are the source of truth. Edit them, then run:

    python3 build_data.py

One line per level, in level order:

    Droid TIER | Droid TIER | Droid TIER

Tier letters: D Default, G Gold, X Diamond, R Rainbow, B Beskar, L Galactic.
(D and G were taken when Diamond and Galactic came along, hence X and L.)

Paths may be different lengths -- a path stops at the last line you give it, so a
ladder whose late levels are not known yet simply ends early.

Name spellings are normalised through CANON, so you can paste straight from a
guide without tidying it up first. Anything unmapped keeps the spelling you
typed and is reported by --check.

Run with --check to validate without writing (used by CI).
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).parent
OUT = ROOT / "assets" / "js" / "data.js"

# Last time the tables below were checked against a source. Shown in the footer.
UPDATED = "2026-08-02"

# Game version these tables describe. Put this in the commit message too.
# Path 1 is verified against a v1.23 chart; paths 2-4 have not been re-checked
# since v1.17, which is what STALE_PATHS below marks in the UI.
GAME_VERSION = "1.23"

# Variant ladder, lowest to highest. Order is what drives "a higher variant
# satisfies a lower gate", so keep it sorted.
TIERS = ["D", "G", "X", "R", "B", "L"]
TIER_NAMES = {
    "D": "Default",
    "G": "Gold",
    "X": "Diamond",
    "R": "Rainbow",
    "B": "Beskar",
    "L": "Galactic",
}

# Credit thresholds are identical on all four paths; only the droid gates move.
CREDITS = [
    10_000,
    150_000,
    975_000,
    2_950_000,
    5_350_000,
    9_850_000,
    14_500_000,
    36_000_000,
    89_000_000,
    220_000_000,
    550_000_000,
    1_360_000_000,
    3_400_000_000,
    8_450_000_000,
    21_000_000_000,
    52_000_000_000,
    130_000_000_000,
    325_000_000_000,
    810_000_000_000,
    2_000_000_000_000,
    3_000_000_000_000,
    4_500_000_000_000,
    6_000_000_000_000,
    9_000_000_000_000,
    13_500_000_000_000,
    21_000_000_000_000,
    32_000_000_000_000,
    45_000_000_000_000,
    68_000_000_000_000,
    100_000_000_000_000,
]

# Upgrade chip cost to take a droid *into* each tier, by the droid's rarity.
# There is no entry for Default -- that is where a droid starts.
#
# Transcribed from the v1.23 community chart. Combined with RARITY below, this
# is what lets the upgrade planner cost a jump in chips rather than just show
# the table and make you find your own row.
CHIP_RARITIES = ["Common", "Rare", "Epic", "Legend", "Mythic"]
CHIP_TIERS = ["G", "X", "R", "B", "L"]
CHIP_COSTS = {
    "Common": {"G": 10,   "X": 25,   "R": 40,    "B": 80,    "L": 120},
    "Rare":   {"G": 30,   "X": 60,   "R": 100,   "B": 250,   "L": 400},
    "Epic":   {"G": 120,  "X": 180,  "R": 240,   "B": 3000,  "L": 6000},
    "Legend": {"G": 400,  "X": 1200, "R": 3000,  "B": 7500,  "L": 20000},
    "Mythic": {"G": 4000, "X": 8000, "R": 20000, "B": 40000, "L": 70000},
}

# Each droid's rarity, which is what picks the row out of CHIP_COSTS. Sourced
# from the community Droidex listings (droidex.web.app and Insider Gaming),
# which agree on every droid here except Proto-Roller -- see DATA_NOTES.md.
# build_data.py fails if a gated droid is missing from this map.
RARITY = {
    "Common": ["Mouse", "Pit", "Gonk", "CB", "R3", "R5", "R8",
               "B1 Battle", "DRK-1 Probe", "ID10"],
    "Rare": ["BDX Explorer", "ARG", "Senate Hovercam", "BU-4D", "BAL-CORE",
             "Roll-R", "2BB", "A-LT", "R4", "R9", "B1 Security", "NAV-EX",
             "Vect-ARM", "HOV-R"],
    "Epic": ["Groundmech", "LO", "AMP Walker", "Sen-TRI", "Opti-Pod",
             "Gunrunner", "BB", "R2", "R6", "TRAK-R", "ORB-Walker",
             "UTIL-TEC", "B1 Heavy", "B2 Super", "B2 Heavy", "Strike-ORB",
             "HAUL-R", "LNG-Shot"],
    "Legend": ["Proto-Roller", "Mecha-Droid", "Mono-WLKR", "BB9", "R7",
               "B2-RP", "Cyclo-GRAV", "Opti-STRK"],
    "Mythic": ["Snow Mouse", "Loadlifter", "LEP", "RIC-1200", "DRFT-R",
               "Cyclens", "MO-Trak", "Tri-TEK", "IG", "KX"],
}

# Cells worth a second look before trusting. The Epic row's Beskar and Galactic
# costs break the progression every other row follows (roughly 2-3x per tier)
# with a 12.5x jump, and they land above the Legend row's Rainbow cost. Either
# the game is genuinely spiky there or the chart is wrong; flagged in the UI
# rather than quietly corrected. See DATA_NOTES.md.
CHIP_SUSPECT = [("Epic", "B"), ("Epic", "L")]

# Paths whose tables have not been re-checked against the current game version.
# Surfaced in the UI so a stale ladder says so rather than looking authoritative.
STALE_PATHS = {
    2: "1.17",
    3: "1.17",
    4: "1.17",
}

# Spelling normalisation. Keys are compared case-insensitively with spaces,
# hyphens and dots stripped, so only genuinely different spellings need an
# entry here -- not every capitalisation a guide happens to use.
CANON = {
    "bu4d": "BU-4D",           # sources also write B-U4D
    "mechadroid": "Mecha-Droid",
    "protoroller": "Proto-Roller",
    "monowlkr": "Mono-WLKR",
    "cyclograv": "Cyclo-GRAV",
    "optistrk": "Opti-STRK",
    "optipod": "Opti-Pod",
    "balcore": "BAL-CORE",
    "strikeorb": "Strike-ORB",
    "orbwalker": "ORB-Walker",
    "trakr": "TRAK-R",
    "motrak": "MO-Trak",
    "vectarm": "Vect-ARM",
    "navex": "NAV-EX",
    "utiltec": "UTIL-TEC",
    "haulr": "HAUL-R",
    "hovr": "HOV-R",
    "rollr": "Roll-R",
    "drftr": "DRFT-R",         # sources also write Drift-R
    "driftr": "DRFT-R",
    "cyclens": "Cyclens",      # sources also write Cycolens
    "cycolens": "Cyclens",
    "ric1200": "RIC-1200",
    "tritek": "Tri-TEK",
    "sentri": "Sen-TRI",
    "lngshot": "LNG-Shot",
    "drk1probe": "DRK-1 Probe",
    "senatehovercam": "Senate Hovercam",
    "bdxexplorer": "BDX Explorer",
    "snowmouse": "Snow Mouse",
    "ampwalker": "AMP Walker",
    "b1battle": "B1 Battle",
    "b1security": "B1 Security",
    "b1heavy": "B1 Heavy",
    "b2super": "B2 Super",
    "b2heavy": "B2 Heavy",
    "b2rp": "B2-RP",
    "alt": "A-LT",
    "id10": "ID10",
    "pit": "Pit",
    "cb": "CB",
    "bb": "BB",
    "bb9": "BB9",
    "2bb": "2BB",
    "arg": "ARG",
    "lo": "LO",
    "ig": "IG",
    "kx": "KX",
    "lep": "LEP",
    "gonk": "Gonk",
    "mouse": "Mouse",
    "r2": "R2",
    "r3": "R3",
    "r4": "R4",
    "r5": "R5",
    "r6": "R6",
    "r7": "R7",
    "r8": "R8",
    "r9": "R9",
    "groundmech": "Groundmech",
    "gunrunner": "Gunrunner",
    "loadlifter": "Loadlifter",
}

# The game's own droid classes, from the community Droidex listings. Used for
# the catalog filters and to pick each droid's class icon.
CLASS = {
    "Worker": ["Mouse", "Pit", "Gonk", "BDX Explorer", "ARG",
               "Senate Hovercam", "BU-4D", "BAL-CORE", "Roll-R", "Groundmech",
               "LO", "AMP Walker", "Sen-TRI", "Opti-Pod", "Gunrunner",
               "Proto-Roller", "Mecha-Droid", "Mono-WLKR", "Snow Mouse",
               "Loadlifter", "LEP", "RIC-1200"],
    "Astromech": ["CB", "R3", "R5", "R8", "2BB", "A-LT", "R4", "R9", "BB",
                  "R2", "R6", "TRAK-R", "ORB-Walker", "UTIL-TEC", "BB9", "R7",
                  "DRFT-R", "Cyclens", "MO-Trak", "Tri-TEK"],
    "Battle": ["DRK-1 Probe", "ID10", "B1 Battle", "B1 Security", "NAV-EX",
               "Vect-ARM", "HOV-R", "B1 Heavy", "B2 Super", "B2 Heavy",
               "Strike-ORB", "HAUL-R", "LNG-Shot", "B2-RP", "Cyclo-GRAV",
               "Opti-STRK", "IG", "KX"],
}

# Per-level sourcing confidence. See DATA_NOTES.md for the reasoning.
#   confirmed -- two or more genuinely independent sources agree
#   single    -- one source only; verify in game before a long grind
#   disputed  -- sources disagree; the shipped value is the majority reading
CONFIDENCE = {}
# Path 1, levels 1-27: the v1.23 community chart agrees with Insider Gaming on
# all 27, which also settles the old level-18 disagreement in favour of BB9.
for _lvl in range(1, 28):
    CONFIDENCE[(1, _lvl)] = "confirmed"
# Path 1, levels 28-30 come from that chart alone -- no other source lists them.
# Everything on paths 2-4 still traces back to Insider Gaming alone, and has not
# been re-checked since v1.17. Both fall through to the "single" default.

PATHS = {}

PATHS[1] = """
CB D                | Pit D             | DRK-1 Probe D
BDX Explorer D      | 2BB D             | BAL-CORE D
A-LT D              | B-U4D D           | R9 G
ARG G               | B1 Security G     | Groundmech D
B-U4D G             | HOV-R G           | R9 X
Groundmech G        | ARG X             | A-LT X
BB G                | B1 Security X     | B-U4D X
UTIL-TEC G          | LO G              | HOV-R X
Groundmech R        | R6 G              | TRAK-R G
LO R                | HAUL-R R          | Strike-ORB G
AMP Walker R        | B1 Heavy R        | BB9 D
Proto-Roller G      | Mono-WLKR D       | Mecha-Droid D
R7 D                | Cyclo-GRAV D      | B2-RP D
Opti-STRK D         | Mono-WLKR G       | Mecha-Droid G
B2-RP G             | BB9 G             | R7 G
Opti-STRK G         | Mono-WLKR X       | Proto-Roller X
B2-RP X             | Cyclo-GRAV X      | Mecha-Droid X
BB9 X               | R7 X              | Mono-WLKR R
B2-RP R             | Cyclo-GRAV R      | Proto-Roller R
R7 R                | Opti-STRK R       | Mecha-Droid R
BB B                | ORB-Walker B      | Groundmech B
AMP Walker B        | B1 Heavy B        | Proto-Roller B
Opti-STRK B         | Mono-WLKR B       | R7 B
BB9 B               | Cyclo-GRAV B      | MO-Trak D
B2-RP B             | IG D              | Drift-R G
Cycolens G          | Loadlifter X      | RIC-1200 R
KX X                | Tri-TEK R         | Snow Mouse B
Proto-Roller L      | MO-Trak R         | Drift-R B
Mecha-Droid L       | Mono-WLKR L       | IG B
Loadlifter L        | B2-RP L           | KX B
"""

PATHS[2] = """
Mouse D             | Gonk D            | ID10 D
Roll-R D            | NAV-EX D          | Senate Hovercam D
R4 D                | Vect-ARM D        | BDX Explorer G
2BB G               | BAL-CORE G        | ORB-Walker D
R4 G                | Vect-ARM G        | NAV-EX G
Gunrunner D         | 2BB X             | BAL-CORE X
Roll-R X            | BDX Explorer X    | R2 G
R4 X                | B2 Super G        | Gunrunner G
NAV-EX R            | Strike-ORB G      | AMP Walker G
Vect-ARM R          | R2 X              | B2 Super X
Strike-ORB X        | B2 Heavy X        | BAL-CORE R
ORB-Walker R        | R2 R              | BB9 D
B2 Super R          | Mecha Droid D     | Proto-Roller D
B2 Heavy R          | B2-RP D           | R7 G
Strike-ORB R        | BB9 G             | Proto-Roller G
B2-RP X             | AMP Walker R      | Mecha-Droid G
Opti-Pod R          | R7 X              | Mono-WLKR G
UTIL-TEC R          | BB9 X             | Proto-Roller X
Mecha-Droid X       | R7 R              | B2-RP R
Mono-WLKR R         | Opti-STRK R       | Cyclo-GRAV R
LO B                | R6 B              | HAUL-R B
Sen-TRI B           | Strike-ORB B      | Proto-Roller B
BB9 B               | Cyclo-GRAV B      | B2-RP B
Opti-STRK B         | B2-RP B           | Snow Mouse D
Mono-WLKR B         | Tri-TEK G         | RIC-1200 D
KX G                | DRFT-R X          | IG R
LEP X               | Loadlifter R      | MO-Trak B
"""

PATHS[3] = """
Mouse D             | Pit D             | Gonk D
2BB D               | R3 D              | Senate Hovercam D
R4 D                | R5 D              | R8 D
R9 G                | B1 Battle G       | B1 Security G
2BB G               | R3 G              | Senate Hovercam G
BDX Explorer X      | R4 X              | R5 X
R8 X                | R9 X              | B1 Battle X
B1 Security R       | R3 R              | 2BB R
BDX Explorer R      | R4 R              | R5 R
TRAK-R D            | Groundmech D      | Senate Hovercam R
B2 Heavy D          | B2 Super D        | UTIL-TEC D
TRAK-R G            | Groundmech G      | BAL-CORE R
B2 Super R          | Mecha-Droid D     | Proto-Roller D
B2 Heavy R          | B2-RP D           | R7 G
Strike-ORB R        | BB9 G             | Proto-Roller G
AMP Walker R        | B2-RP X           | Mecha-Droid G
Opti-Pod R          | R7 X              | Mono-WLKR G
UTIL-TEC R          | BB9 X             | Proto-Roller X
Mecha-Droid X       | R7 R              | B2-RP R
Mono-WLKR R         | Opti-STRK R       | Cyclo-GRAV R
B2 Super B          | Opti-Pod B        | R2 B
Gunrunner B         | LNG-Shot B        | B2-RP B
Mono-WLKR B         | Mecha Droid B     | Cyclo-GRAV B
BB9 B               | B2-RP B           | RIC-1200 D
Proto-Roller B      | Loadlifter D      | MO-Trak G
LEP G               | Tri-TEK X         | Snow Mouse R
RIC-1200 X          | IG R              | DRFT-R B
"""

PATHS[4] = """
ID10 D              | Pit D             | DRK-1 Probe D
R3 D                | 2BB D             | Senate Hovercam D
R4 D                | R5 G              | R8 G
R9 G                | B1 Battle G       | B1 Security G
2BB G               | R3 G              | Senate Hovercam G
BDX Explorer X      | R4 X              | R5 X
R8 X                | R9 X              | B1 Battle X
B1 Security R       | R3 R              | 2BB R
BDX Explorer R      | R4 R              | R5 R
TRAK-R D            | Groundmech D      | Senate Hovercam R
B2 Heavy D          | B2 Super D        | UTIL-TEC D
BAL-CORE R          | Groundmech G      | TRAK-R G
B2 Super R          | Mecha-Droid D     | Proto-Roller D
BAL-CORE X          | Groundmech X      | TRAK-R R
B2 Heavy X          | B2 Super R        | B2-RP D
UTIL-TEC R          | BB9 D             | R7 G
Opti-STRK D         | Cyclo-GRAV G      | Mecha Droid G
B2-RP G             | BB9 G             | R7 R
Mecha Droid X       | R7 R              | B2-RP R
Mono-WLKR R         | Opti-STRK R       | Cyclo-GRAV R
HAUL-R B            | Groundmech B      | AMP Walker B
Gunrunner B         | Strike-ORB B      | B2 Super B
Mono-WLKR B         | Cyclo-GRAV B      | B2-RP B
Mecha-Droid B       | Proto Roller B    | MO-Trak D
Opti-STRK B         | Tri-TEK D         | DRFT-R G
Cyclens G           | LEP X             | MO-Trak R
RIC-1200 X          | Snow Mouse R      | Loadlifter B
"""


# --------------------------------------------------------------------------
# Parsing
# --------------------------------------------------------------------------

def key(name: str) -> str:
    """Collapse a droid name to its lookup key: lowercase, alphanumerics only."""
    return re.sub(r"[^a-z0-9]", "", name.lower())


def canon(name: str) -> str:
    """Map any source spelling onto the canonical one."""
    return CANON.get(key(name), name.strip())


def slug(name: str) -> str:
    """URL- and filename-safe id, e.g. 'Mono-WLKR' -> 'mono-wlkr'."""
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", name.lower())).strip("-")


def initials(name: str) -> str:
    """Two or three characters for the stencil badge fallback."""
    compact = re.sub(r"[^A-Za-z0-9]", "", name)
    words = re.split(r"[\s\-]+", name)
    if len(words) > 1:
        return "".join(w[0] for w in words if w)[:3].upper()
    return compact[:3].upper()


def parse_path(text: str, path_no: int, problems: list[str]) -> list[dict]:
    levels = []
    lines = [ln.strip() for ln in text.strip().splitlines() if ln.strip()]
    # A short path is allowed -- it just means the late levels are not known
    # yet. A path longer than the credit table is a genuine mistake.
    if len(lines) > len(CREDITS):
        problems.append(
            f"path {path_no}: {len(lines)} levels but only {len(CREDITS)} credit values"
        )
    for i, line in enumerate(lines):
        lvl = i + 1
        cells = [c.strip() for c in line.split("|")]
        if len(cells) != 3:
            problems.append(f"path {path_no} level {lvl}: {len(cells)} requirements, expected 3")
            continue
        reqs = []
        for cell in cells:
            parts = cell.rsplit(None, 1)
            if len(parts) != 2 or parts[1] not in TIER_NAMES:
                problems.append(f"path {path_no} level {lvl}: cannot read {cell!r}")
                continue
            raw, tier = parts
            name = canon(raw)
            if key(raw) not in CANON:
                problems.append(
                    f"path {path_no} level {lvl}: {raw!r} is not in CANON "
                    f"(kept as-is; add it if this is a new droid)"
                )
            reqs.append({"slug": slug(name), "tier": tier})
        levels.append({
            "level": lvl,
            "credits": CREDITS[i] if i < len(CREDITS) else 0,
            "reqs": reqs,
            "src": CONFIDENCE.get((path_no, lvl), "single"),
        })
    return levels


def build():
    problems: list[str] = []
    paths = {n: parse_path(t, n, problems) for n, t in sorted(PATHS.items())}

    # Droid index: every droid that appears as a gate anywhere, with the peak
    # variant asked of it on each path.
    names: dict[str, str] = {}
    for n, t in sorted(PATHS.items()):
        for line in t.strip().splitlines():
            for cell in line.split("|"):
                cell = cell.strip()
                if not cell:
                    continue
                parts = cell.rsplit(None, 1)
                if len(parts) == 2 and parts[1] in TIER_NAMES:
                    nm = canon(parts[0])
                    names[slug(nm)] = nm

    class_of = {}
    for cls, members in CLASS.items():
        for m in members:
            class_of[slug(m)] = cls

    rarity_of = {}
    for rar, members in RARITY.items():
        for m in members:
            rarity_of[slug(m)] = rar

    droids = {}
    for sl, nm in sorted(names.items(), key=lambda kv: kv[1].lower()):
        gates = []
        peak = {}
        for n, levels in paths.items():
            for lv in levels:
                for r in lv["reqs"]:
                    if r["slug"] != sl:
                        continue
                    gates.append({"path": n, "level": lv["level"], "tier": r["tier"]})
                    if TIERS.index(r["tier"]) > TIERS.index(peak.get(n, "D")):
                        peak[n] = r["tier"]
                    peak.setdefault(n, r["tier"])
        droids[sl] = {
            "name": nm,
            "slug": sl,
            "initials": initials(nm),
            "cls": class_of.get(sl),
            "rarity": rarity_of.get(sl),
            "gates": gates,
            "peak": peak,
        }
        if sl not in rarity_of:
            problems.append(
                f"{nm} has no rarity -- add it to RARITY so chip costs can be shown"
            )
        if sl not in class_of:
            problems.append(
                f"{nm} has no class -- add it to CLASS so it gets a class icon"
            )

    # Chip table must cover every rarity and every upgradeable tier.
    for rarity in CHIP_RARITIES:
        row = CHIP_COSTS.get(rarity, {})
        missing = [t for t in CHIP_TIERS if t not in row]
        if missing:
            problems.append(f"chip costs: {rarity} missing {', '.join(missing)}")
    for t in CHIP_TIERS:
        if t not in TIER_NAMES:
            problems.append(f"chip costs: unknown tier {t}")

    # Validation the CI check in PROJECT_PLAN.md M5 asks for.
    for n, levels in paths.items():
        for lv in levels:
            if len(lv["reqs"]) != 3:
                problems.append(f"path {n} level {lv['level']}: {len(lv['reqs'])} requirements")
            for r in lv["reqs"]:
                if r["slug"] not in droids:
                    problems.append(f"path {n} level {lv['level']}: unknown droid {r['slug']}")

    # Regressions: a gate asking for a *lower* variant than an earlier level on
    # the same path already required. Harmless in play (you keep the better
    # droid) but usually means a source typo, so surface it.
    regressions = []
    for n, levels in paths.items():
        best: dict[str, str] = {}
        for lv in levels:
            for r in lv["reqs"]:
                prev = best.get(r["slug"])
                if prev and TIERS.index(r["tier"]) < TIERS.index(prev):
                    regressions.append(
                        f"path {n} level {lv['level']}: {droids[r['slug']]['name']} "
                        f"{TIER_NAMES[r['tier']]} after {TIER_NAMES[prev]}"
                    )
                if not prev or TIERS.index(r["tier"]) > TIERS.index(prev):
                    best[r["slug"]] = r["tier"]

    data = {
        "updated": UPDATED,
        "gameVersion": GAME_VERSION,
        "tiers": TIERS,
        "tierNames": TIER_NAMES,
        "maxLevels": len(CREDITS),
        "stalePaths": {str(k): v for k, v in STALE_PATHS.items()},
        "chips": {
            "rarities": CHIP_RARITIES,
            "tiers": CHIP_TIERS,
            "costs": CHIP_COSTS,
            "suspect": [[r, t] for r, t in CHIP_SUSPECT],
        },
        "paths": paths,
        "droids": droids,
    }
    return data, problems, regressions


def main():
    data, problems, regressions = build()
    check_only = "--check" in sys.argv

    for p in problems:
        print(f"  problem: {p}", file=sys.stderr)
    for r in regressions:
        print(f"  note: {r}")

    if problems:
        print(f"\n{len(problems)} problem(s) found.", file=sys.stderr)
        return 1

    js = (
        "/* Generated by build_data.py -- do not edit by hand.\n"
        "   Edit the tables in build_data.py and re-run it instead. */\n"
        "window.DT = " + json.dumps(data, indent=1, sort_keys=False) + ";\n"
    )

    if check_only:
        current = OUT.read_text(encoding="utf-8") if OUT.exists() else ""
        if current != js:
            print("assets/js/data.js is out of date -- run build_data.py", file=sys.stderr)
            return 1
        print("data.js is up to date.")
        return 0

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(js, encoding="utf-8")
    levels = sum(len(v) for v in data["paths"].values())
    print(f"\nwrote {OUT.relative_to(ROOT)}: "
          f"{len(data['paths'])} paths, {levels} levels, {len(data['droids'])} droids")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
