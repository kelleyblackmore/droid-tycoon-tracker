/* index.html -- the tracker. */

(function () {
  "use strict";

  var DT = window.DT;
  var T = window.TRACKER;
  var S = T.state;

  var el = {
    tabs: document.getElementById("tabs"),
    pathNote: document.getElementById("path-note"),
    order: document.getElementById("order"),
    ladder: document.getElementById("ladder"),
    upgrades: document.getElementById("upgrades"),
    upgradeNote: document.getElementById("upgrade-note"),
    chips: document.getElementById("chips"),
    updated: document.getElementById("updated"),
    version: document.getElementById("version")
  };

  var PATH_BLURB = {
    1: "First run",
    2: "After 1st Super Rebirth",
    3: "After 2nd Super Rebirth",
    4: "After 3rd Super Rebirth"
  };

  /* ---------- path tabs ---------- */

  function renderTabs() {
    el.tabs.textContent = "";
    Object.keys(DT.paths).forEach(function (p) {
      var n = Number(p);
      var b = document.createElement("button");
      b.type = "button";
      b.className = "tab";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", S.path === n ? "true" : "false");
      b.innerHTML = "Path " + n +
        '<span class="tab-sub">' + PATH_BLURB[n] + "</span>";
      b.addEventListener("click", function () { T.setPath(n); });
      el.tabs.appendChild(b);
    });
  }

  /* ---------- stale-path notice ----------
   *
   * Path 1 is checked against the current game version; paths 2-4 have not
   * been re-checked since an older one. A ladder that might be out of date
   * should say so rather than look as authoritative as the one that isn't.
   */

  function renderPathNote() {
    var stale = (DT.stalePaths || {})[String(S.path)];
    var short = T.maxLevel(S.path) < DT.maxLevels;
    el.pathNote.textContent = "";
    if (!stale && !short) {
      el.pathNote.hidden = true;
      return;
    }
    el.pathNote.hidden = false;

    var bits = [];
    if (stale) {
      bits.push("This ladder was last checked against game version " + stale +
        "; the game is on " + DT.gameVersion + ".");
    }
    if (short) {
      bits.push("Rebirths " + (T.maxLevel(S.path) + 1) + "–" + DT.maxLevels +
        " are not documented for this path yet.");
    }
    el.pathNote.innerHTML = "<span>&#9888;</span><span>" + bits.join(" ") +
      " Path 1 is current — see DATA_NOTES.md.</span>";
  }

  /* ---------- work order ---------- */

  function renderOrder() {
    var lv = T.levelData(S.path, S.level);
    el.order.textContent = "";
    if (!lv) return;

    var ready = T.levelMet(S.path, S.level);
    var last = S.level >= T.maxLevel(S.path);

    /* head */
    var head = document.createElement("div");
    head.className = "order-head";

    var lvl = document.createElement("div");
    lvl.className = "order-level";
    lvl.innerHTML = "Path " + S.path + " &middot; next gate" +
      "<strong>Rebirth " + S.level + "</strong>";
    head.appendChild(lvl);

    var cr = document.createElement("div");
    cr.className = "order-credits";
    cr.innerHTML =
      '<span class="k">Credits needed</span>' +
      '<span class="v">' + T.credits(lv.credits) + "</span>" +
      '<span class="exact">' + T.exact(lv.credits) + "</span>";
    head.appendChild(cr);
    el.order.appendChild(head);

    /* three gates */
    var gates = document.createElement("div");
    gates.className = "gates";

    lv.reqs.forEach(function (r) {
      var d = DT.droids[r.slug];
      var met = T.meets(r.slug, r.tier);

      var g = document.createElement("div");
      g.className = "gate" + (met ? " done" : "");

      var top = document.createElement("div");
      top.className = "gate-top";
      top.appendChild(T.portrait(r.slug, false));

      var name = document.createElement("div");
      name.style.minWidth = "0";
      name.innerHTML =
        '<div class="gate-name">' + esc(d ? d.name : r.slug) + "</div>" +
        '<div class="gate-need">needs ' + T.tierName(r.tier) + "</div>";
      top.appendChild(name);

      var chk = document.createElement("span");
      chk.className = "gate-check";
      chk.textContent = met ? "✓" : "";
      chk.setAttribute("aria-label", met ? "requirement met" : "not yet owned");
      top.appendChild(chk);

      g.appendChild(top);
      g.appendChild(T.pips(r.slug, r.tier));
      gates.appendChild(g);
    });
    el.order.appendChild(gates);

    /* Sourcing note. Most of paths 2-4 is single-sourced, so that case stays
     * quiet -- a banner on every level is a banner nobody reads. Genuine
     * disagreements between sources get the loud treatment. */
    if (lv.src !== "confirmed") {
      var warn = document.createElement("div");
      warn.className = "order-warn" + (lv.src === "single" ? " soft" : "");
      warn.innerHTML = "<span>&#9888;</span><span>" + (lv.src === "disputed"
        ? "<strong>Sources disagree on this level.</strong> The gates above are the majority reading — check the in-game requirement panel before committing to a grind."
        : "One source only — worth a glance at the in-game requirement panel."
      ) + "</span>";
      el.order.appendChild(warn);
    }

    /* actions */
    var foot = document.createElement("div");
    foot.className = "order-foot";

    var status = document.createElement("div");
    status.className = "order-status" + (ready ? " ready" : "");
    var missing = lv.reqs.filter(function (r) { return !T.meets(r.slug, r.tier); }).length;
    status.textContent = ready
      ? "All three droids ready — bank the credits and rebirth."
      : missing + (missing === 1 ? " droid" : " droids") + " to go.";
    foot.appendChild(status);

    var back = document.createElement("button");
    back.type = "button";
    back.className = "btn ghost";
    back.textContent = "← Back";
    back.disabled = S.level <= 1;
    back.addEventListener("click", function () { T.setLevel(S.level - 1); });
    foot.appendChild(back);

    if (last) {
      var sup = document.createElement("button");
      sup.type = "button";
      sup.className = "btn primary";
      sup.textContent = "Log Super Rebirth → Path " +
        (DT.paths[S.path + 1] ? S.path + 1 : 1);
      sup.addEventListener("click", function () {
        if (confirm(
          "Log a Super Rebirth?\n\nThis moves you to Path " +
          (DT.paths[S.path + 1] ? S.path + 1 : 1) +
          " level 1 and clears every droid you have marked, because the game takes them."
        )) T.superRebirth();
      });
      foot.appendChild(sup);
    } else {
      var next = document.createElement("button");
      next.type = "button";
      next.className = "btn primary";
      next.textContent = "Rebirth done → " + (S.level + 1);
      next.addEventListener("click", function () { T.advance(); });
      foot.appendChild(next);
    }

    el.order.appendChild(foot);
  }

  /* ---------- upgrade chip costs ----------
   *
   * Reference only. Cost depends on the droid's rarity, which this project
   * does not track per droid, so the planner can't do the arithmetic for you
   * -- you read your droid's rarity off its card in game and find the row.
   * Rendered once; nothing here depends on progress.
   */

  function renderChips() {
    var c = DT.chips;
    if (!c) return;

    var suspect = {};
    (c.suspect || []).forEach(function (s) { suspect[s[0] + "/" + s[1]] = true; });

    var t = document.createElement("table");
    t.className = "chips";

    var thead = document.createElement("thead");
    var hr = document.createElement("tr");
    hr.appendChild(th("Rarity", ""));
    c.tiers.forEach(function (tier) {
      hr.appendChild(th(T.tierName(tier), tier));
    });
    thead.appendChild(hr);
    t.appendChild(thead);

    var tbody = document.createElement("tbody");
    c.rarities.forEach(function (rarity) {
      var tr = document.createElement("tr");
      var rh = document.createElement("th");
      rh.scope = "row";
      rh.textContent = rarity;
      tr.appendChild(rh);
      c.tiers.forEach(function (tier) {
        var td = document.createElement("td");
        var n = c.costs[rarity][tier];
        td.textContent = n.toLocaleString("en-US");
        if (suspect[rarity + "/" + tier]) {
          td.className = "suspect";
          td.title = "Breaks the progression the rest of the table follows — " +
            "verify in game. See DATA_NOTES.md.";
          td.appendChild(document.createTextNode(" ?"));
        }
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    t.appendChild(tbody);

    el.chips.textContent = "";
    el.chips.appendChild(t);

    function th(label, tier) {
      var e = document.createElement("th");
      e.scope = "col";
      e.textContent = label;
      if (tier) e.dataset.tier = tier;
      return e;
    }
  }

  /* ---------- ladder ---------- */

  function renderLadder() {
    el.ladder.textContent = "";
    (DT.paths[S.path] || []).forEach(function (lv) {
      var row = document.createElement("button");
      row.type = "button";
      row.className = "rung" +
        (lv.level < S.level ? " past" : "") +
        (lv.level === S.level ? " now" : "");
      row.addEventListener("click", function () { T.setLevel(lv.level); });

      var n = document.createElement("span");
      n.className = "rung-lv";
      n.textContent = lv.level;
      row.appendChild(n);

      var c = document.createElement("span");
      c.className = "rung-cr";
      c.textContent = T.credits(lv.credits);
      row.appendChild(c);

      var reqs = document.createElement("span");
      reqs.className = "rung-reqs";
      lv.reqs.forEach(function (r) {
        var d = DT.droids[r.slug];
        var met = T.meets(r.slug, r.tier);
        var s = document.createElement("span");
        s.className = "req" + (met ? " met" : "");
        s.dataset.tier = r.tier;
        s.innerHTML = esc(d ? d.name : r.slug) +
          '<span class="tier">' + r.tier + "</span>";
        s.title = (d ? d.name : r.slug) + " — " + T.tierName(r.tier);
        reqs.appendChild(s);
      });
      row.appendChild(reqs);

      row.appendChild(T.flag(lv.src));
      el.ladder.appendChild(row);
    });
  }

  /* ---------- upgrade planner ---------- */

  function renderUpgrades() {
    el.upgrades.textContent = "";
    var peak = T.peakAhead(S.path, S.level);

    var rows = Object.keys(peak).map(function (slug) {
      var have = S.owned[slug] || null;
      return {
        slug: slug,
        have: have,
        want: peak[slug].tier,
        at: peak[slug].level,
        gap: T.tierIndex(peak[slug].tier) - (have ? T.tierIndex(have) : -1)
      };
    }).filter(function (r) { return r.gap > 0; });

    /* Soonest gate first, then biggest jump -- that is grind order. */
    rows.sort(function (a, b) {
      return a.at - b.at || b.gap - a.gap;
    });

    el.upgradeNote.textContent = rows.length
      ? "Peak variant each droid is asked for across the rest of Path " + S.path +
        " — the number to aim at, not the next step."
      : "";

    if (!rows.length) {
      var done = document.createElement("div");
      done.className = "empty";
      done.textContent = "Nothing left to chase on this path. Everything from " +
        "Rebirth " + S.level + " onward is covered by droids you already hold.";
      el.upgrades.appendChild(done);
      return;
    }

    rows.forEach(function (r) {
      var d = DT.droids[r.slug];
      var card = document.createElement("div");
      card.className = "up";
      card.appendChild(T.portrait(r.slug, false));

      var cost = T.chipCost(r.slug, r.have, r.want);
      var meta = "first needed at rebirth " + r.at;
      if (cost !== null) {
        meta += " · " + cost.toLocaleString("en-US") + " chips" +
          (T.chipCostSuspect(r.slug, r.have, r.want) ? "?" : "");
      }

      var body = document.createElement("div");
      body.className = "up-body";
      body.innerHTML =
        '<div class="up-name">' + esc(d ? d.name : r.slug) +
          (d && d.rarity ? ' <span class="up-rarity">' + esc(d.rarity) + "</span>" : "") +
        "</div>" +
        '<div class="up-arrow">' +
          (r.have ? '<b data-tier="' + r.have + '">' + T.tierName(r.have) + "</b>" : "not owned") +
          " → " +
          '<b data-tier="' + r.want + '">' + T.tierName(r.want) + "</b>" +
        "</div>" +
        '<div class="up-meta">' + meta + "</div>";
      if (cost !== null && T.chipCostSuspect(r.slug, r.have, r.want)) {
        body.querySelector(".up-meta").title =
          "Includes a chip cost that breaks the table's own progression — " +
          "verify in game. See DATA_NOTES.md.";
      }
      card.appendChild(body);
      el.upgrades.appendChild(card);
    });
  }

  /* ---------- glue ---------- */

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function renderAll() {
    renderTabs();
    renderPathNote();
    renderOrder();
    renderLadder();
    renderUpgrades();
  }

  T.onChange(renderAll);

  el.updated.textContent = DT.updated;
  el.version.textContent = DT.gameVersion;
  renderChips();

  document.getElementById("reset").addEventListener("click", function () {
    if (confirm("Clear all saved progress on this device?")) T.reset();
  });

  renderAll();
})();
