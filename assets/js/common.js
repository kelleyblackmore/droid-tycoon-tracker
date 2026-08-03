/* Shared helpers for both pages. Expects window.DT from data.js. */

(function () {
  "use strict";

  var DT = window.DT;
  var KEY = "droid-tycoon-tracker/v1";

  /* ---------- progress state ----------
   *
   * Stored in localStorage only. Shape:
   *   { path: 1..4, level: 1..27, owned: { slug: "D"|"G"|"X"|"R"|"B" } }
   *
   * `owned` records the *best* variant you hold, because a higher variant
   * satisfies a lower gate. Logging a Super Rebirth clears it -- the game
   * takes your droids.
   */

  var listeners = [];
  var state = load();

  function blank() {
    return { path: 1, level: 1, owned: {} };
  }

  function load() {
    var s = blank();
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return s;
      var got = JSON.parse(raw);
      if (got && typeof got === "object") {
        if (DT.paths[got.path]) s.path = got.path;
        if (got.level >= 1 && got.level <= maxLevel(s.path)) s.level = got.level;
        if (got.owned && typeof got.owned === "object") {
          Object.keys(got.owned).forEach(function (slug) {
            if (DT.droids[slug] && DT.tiers.indexOf(got.owned[slug]) !== -1) {
              s.owned[slug] = got.owned[slug];
            }
          });
        }
      }
    } catch (e) {
      /* corrupt or unavailable storage -- start clean rather than break */
    }
    return s;
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      /* private mode / quota -- the page still works for this session */
    }
  }

  function emit() {
    listeners.forEach(function (fn) { fn(state); });
  }

  function commit() {
    save();
    emit();
  }

  /* ---------- queries ---------- */

  function maxLevel(path) {
    return DT.paths[path] ? DT.paths[path].length : 0;
  }

  function levelData(path, level) {
    var rows = DT.paths[path] || [];
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].level === level) return rows[i];
    }
    return null;
  }

  function tierIndex(t) {
    return DT.tiers.indexOf(t);
  }

  /* A gate is met when the variant you hold is at least the one asked for. */
  function meets(slug, tier) {
    var have = state.owned[slug];
    return !!have && tierIndex(have) >= tierIndex(tier);
  }

  function levelMet(path, level) {
    var lv = levelData(path, level);
    if (!lv) return false;
    return lv.reqs.every(function (r) { return meets(r.slug, r.tier); });
  }

  /* Highest variant this path still asks for, from `fromLevel` onward.
   * That is the number to aim at when upgrading -- not the next step. */
  function peakAhead(path, fromLevel) {
    var out = {};
    (DT.paths[path] || []).forEach(function (lv) {
      if (lv.level < fromLevel) return;
      lv.reqs.forEach(function (r) {
        if (!out[r.slug] || tierIndex(r.tier) > tierIndex(out[r.slug].tier)) {
          out[r.slug] = { tier: r.tier, level: lv.level };
        }
      });
    });
    return out;
  }

  /* ---------- mutations ---------- */

  function setPath(path) {
    if (!DT.paths[path] || state.path === path) return;
    state.path = path;
    if (state.level > maxLevel(path)) state.level = maxLevel(path);
    commit();
  }

  function setLevel(level) {
    level = Math.max(1, Math.min(maxLevel(state.path), level));
    if (state.level === level) return;
    state.level = level;
    commit();
  }

  function setOwned(slug, tier) {
    if (!DT.droids[slug]) return;
    if (tier === null || state.owned[slug] === tier) {
      delete state.owned[slug];
    } else if (tierIndex(tier) !== -1) {
      state.owned[slug] = tier;
    }
    commit();
  }

  /* Advancing a rebirth keeps your droids -- the game does not take them. */
  function advance() {
    if (state.level < maxLevel(state.path)) {
      state.level += 1;
      commit();
    }
  }

  /* A Super Rebirth moves you to the next path and wipes your droids. */
  function superRebirth() {
    var next = state.path + 1;
    if (!DT.paths[next]) next = 1;
    state.path = next;
    state.level = 1;
    state.owned = {};
    commit();
  }

  /* Mutate in place -- callers hold a reference to `state`. */
  function reset() {
    var fresh = blank();
    state.path = fresh.path;
    state.level = fresh.level;
    state.owned = fresh.owned;
    commit();
  }

  function onChange(fn) {
    listeners.push(fn);
  }

  /* ---------- formatting ---------- */

  var UNITS = [
    [1e12, "T"],
    [1e9, "B"],
    [1e6, "M"],
    [1e3, "K"]
  ];

  function credits(n) {
    for (var i = 0; i < UNITS.length; i++) {
      if (n >= UNITS[i][0]) {
        var v = n / UNITS[i][0];
        var s = v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2);
        return s.replace(/\.0+$/, "").replace(/(\.\d)0$/, "$1") + UNITS[i][1];
      }
    }
    return String(n);
  }

  function exact(n) {
    return n.toLocaleString("en-US");
  }

  function tierName(t) {
    return DT.tierNames[t] || t;
  }

  /* ---------- portraits ----------
   *
   * Portraits are optional. Until assets/droids/<slug>.png exists, show a
   * stencil badge with the droid's initials. Change the extension here to
   * switch the whole site to .webp or .jpg.
   */

  var EXT = ".png";

  function portraitPath(slug) {
    return "assets/droids/" + slug + EXT;
  }

  /* ---------- class icons ----------
   *
   * Drawn here rather than sourced, so there is no third-party art in the
   * repo. One glyph per droid class: a spanner for Worker, a ringed planet
   * for Astromech, a blaster for Battle. They sit behind the initials on the
   * badge, which gives all 60 droids something to tell them apart while the
   * portrait folder is still empty.
   */

  var CLASS_ICONS = {
    Worker:
      '<path d="M18.1 5.6a5 5 0 0 0-6.6 6.2L3.4 19.9 5.6 22l8.1-8.1a5 5 0 0 0 6.2-6.6l-2.9 2.9-2.3-.6-.6-2.3 2.9-2.9z"/>',
    Astromech:
      '<circle cx="12" cy="12" r="5.4"/>' +
      '<ellipse cx="12" cy="12" rx="10.6" ry="3.7" fill="none" ' +
      'stroke="currentColor" stroke-width="1.7" transform="rotate(-24 12 12)"/>',
    Battle:
      '<path d="M2.5 8.2h12.8v2.6h-2.4l-1.2 2.1H9.6v3.1H7.1v-3.1H5.4a2.9 2.9 0 0 1-2.9-2.9V8.2z"/>' +
      '<path d="M17.1 7.1 22 9.5l-4.9 2.4V7.1z"/>'
  };

  function classIcon(cls) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "cls-icon");
    svg.setAttribute("fill", "currentColor");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = CLASS_ICONS[cls] || "";
    return svg;
  }

  function portrait(slug, big) {
    var d = DT.droids[slug];
    var cls = big ? " lg" : "";
    var badge = document.createElement("div");
    badge.className = "badge" + cls;
    badge.setAttribute("aria-hidden", "true");
    if (!d) {
      badge.textContent = "?";
      return badge;
    }
    if (d.rarity) badge.dataset.rarity = d.rarity;
    if (d.cls) {
      badge.dataset.cls = d.cls;
      badge.appendChild(classIcon(d.cls));
    }
    var ini = document.createElement("span");
    ini.className = "ini";
    ini.textContent = d.initials;
    badge.appendChild(ini);

    var img = document.createElement("img");
    img.className = "portrait" + cls;
    img.loading = "lazy";
    img.alt = "";
    img.src = portraitPath(slug);
    img.style.display = "none";
    img.addEventListener("load", function () {
      img.style.display = "";
      if (badge.parentNode) badge.parentNode.removeChild(badge);
    });
    img.addEventListener("error", function () {
      if (img.parentNode) img.parentNode.removeChild(img);
    });

    var frag = document.createDocumentFragment();
    frag.appendChild(badge);
    frag.appendChild(img);
    return frag;
  }

  /* ---------- tier pips ----------
   *
   * Five buttons, D through B. Tap the variant you own; tap it again to
   * clear. Everything at or below your pick reads as satisfied.
   */

  function pips(slug, needTier) {
    var wrap = document.createElement("div");
    wrap.className = "pips";
    wrap.setAttribute("role", "group");
    wrap.setAttribute("aria-label",
      "Variant owned for " + (DT.droids[slug] ? DT.droids[slug].name : slug));

    DT.tiers.forEach(function (t) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "pip";
      b.dataset.tier = t;
      b.textContent = t;
      b.title = tierName(t);

      var have = state.owned[slug];
      var owns = !!have && tierIndex(have) >= tierIndex(t);
      if (owns) b.dataset.have = "1";
      if (have === t) b.dataset.owned = "1";
      if (needTier && t === needTier) b.dataset.need = "1";

      b.setAttribute("aria-pressed", have === t ? "true" : "false");
      b.setAttribute("aria-label",
        tierName(t) + (needTier === t ? " (required)" : ""));

      b.addEventListener("click", function () {
        setOwned(slug, have === t ? null : t);
      });
      wrap.appendChild(b);
    });
    return wrap;
  }

  /* ---------- upgrade chip costs ----------
   *
   * You upgrade one tier at a time, so getting from what you hold to what a
   * path wants costs the sum of every step in between -- not just the last
   * one. Returns null when the droid's rarity is unknown, which is the only
   * honest answer if the cost table can't be applied.
   */

  function chipCost(slug, fromTier, toTier) {
    var d = DT.droids[slug];
    var chips = DT.chips;
    if (!d || !d.rarity || !chips) return null;
    var row = chips.costs[d.rarity];
    if (!row) return null;

    var from = fromTier ? tierIndex(fromTier) : -1;
    var to = tierIndex(toTier);
    if (to <= from) return 0;

    /* Start at 1, never 0: Default is where a droid arrives, so there is no
     * chip cost to reach it. Not owning the droid at all is a credit problem,
     * not a chip one. */
    var total = 0;
    for (var i = Math.max(from + 1, 1); i <= to; i++) {
      var step = row[DT.tiers[i]];
      if (step === undefined) return null;
      total += step;
    }
    return total;
  }

  /* True when any step in that range is flagged as suspect in the source. */
  function chipCostSuspect(slug, fromTier, toTier) {
    var d = DT.droids[slug];
    var chips = DT.chips;
    if (!d || !d.rarity || !chips || !chips.suspect) return false;
    var from = fromTier ? tierIndex(fromTier) : -1;
    var to = tierIndex(toTier);
    return chips.suspect.some(function (s) {
      if (s[0] !== d.rarity) return false;
      var at = tierIndex(s[1]);
      return at > from && at <= to;
    });
  }

  /* ---------- confidence flag ---------- */

  var FLAG_TEXT = {
    confirmed: "confirmed",
    single: "one source",
    disputed: "sources differ"
  };

  var FLAG_TITLE = {
    confirmed: "Two or more independent sources agree on this level.",
    single: "Only one source covers this level -- check the in-game panel.",
    disputed: "Sources disagree here. See DATA_NOTES.md."
  };

  function flag(src) {
    var el = document.createElement("span");
    el.className = "flag " + src;
    el.textContent = FLAG_TEXT[src] || src;
    el.title = FLAG_TITLE[src] || "";
    return el;
  }

  /* ---------- exports ---------- */

  window.TRACKER = {
    state: state,
    onChange: onChange,
    setPath: setPath,
    setLevel: setLevel,
    setOwned: setOwned,
    advance: advance,
    superRebirth: superRebirth,
    reset: reset,
    maxLevel: maxLevel,
    levelData: levelData,
    meets: meets,
    levelMet: levelMet,
    peakAhead: peakAhead,
    tierIndex: tierIndex,
    tierName: tierName,
    credits: credits,
    exact: exact,
    chipCost: chipCost,
    chipCostSuspect: chipCostSuspect,
    portrait: portrait,
    portraitPath: portraitPath,
    classIcon: classIcon,
    pips: pips,
    flag: flag
  };
})();
