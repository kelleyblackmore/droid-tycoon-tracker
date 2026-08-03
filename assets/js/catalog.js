/* catalog.html -- every droid used as a gate. */

(function () {
  "use strict";

  var DT = window.DT;
  var T = window.TRACKER;
  var S = T.state;

  var el = {
    grid: document.getElementById("grid"),
    search: document.getElementById("search"),
    fams: document.getElementById("fams"),
    coverage: document.getElementById("coverage"),
    count: document.getElementById("count")
  };

  var all = Object.keys(DT.droids).map(function (k) { return DT.droids[k]; });
  var classes = ["All"].concat(
    all.map(function (d) { return d.cls; })
      .filter(function (c, i, a) { return c && a.indexOf(c) === i; })
      .sort()
  );
  var rarities = ["All"].concat(
    (DT.chips ? DT.chips.rarities : []).filter(function (r) {
      return all.some(function (d) { return d.rarity === r; });
    })
  );

  var filter = { q: "", cls: "All", rarity: "All" };

  /* ---------- portrait coverage ----------
   *
   * Reports how much of the catalog has real art yet (PROJECT_PLAN M2).
   *
   * This has to be its own probe rather than piggybacking on the cards: the
   * card portraits are lazy-loaded, so the ones below the fold never fire
   * load or error and would leave the count hanging forever. Misses are 404s
   * against a static host, and once a portrait does exist this warms the
   * cache for the card that wants it.
   */

  function measureCoverage() {
    var found = 0, checked = 0, total = all.length;
    if (!total) { el.coverage.textContent = "no droids"; return; }

    all.forEach(function (d) {
      var img = new Image();
      img.onload = function () { found++; tick(); };
      img.onerror = tick;
      img.src = T.portraitPath(d.slug);
    });

    /* Update as results arrive so the label never sits on "counting". */
    function tick() {
      checked++;
      el.coverage.textContent = checked < total
        ? found + " of " + total + " portraits (" + checked + " checked)"
        : found + " of " + total + " portraits";
    }
  }

  /* ---------- filters ---------- */

  function renderFams() {
    el.fams.textContent = "";
    group(classes, "cls", el.fams);
    var sep = document.createElement("span");
    sep.className = "chip-sep";
    sep.setAttribute("aria-hidden", "true");
    el.fams.appendChild(sep);
    group(rarities, "rarity", el.fams);

    function group(values, key, host) {
      values.forEach(function (v) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "chip" + (key === "rarity" ? " chip-rarity" : "");
        if (key === "rarity" && v !== "All") b.dataset.rarity = v;
        if (key === "cls" && v !== "All") b.appendChild(inlineIcon(v));
        b.appendChild(document.createTextNode(v));
        b.setAttribute("aria-pressed", filter[key] === v ? "true" : "false");
        b.addEventListener("click", function () {
          filter[key] = v;
          renderFams();
          renderGrid();
        });
        host.appendChild(b);
      });
    }

    function inlineIcon(cls) {
      var svg = T.classIcon(cls);
      svg.setAttribute("class", "cls-icon cls-inline");
      return svg;
    }
  }

  /* ---------- grid ---------- */

  function matches(d) {
    if (filter.cls !== "All" && d.cls !== filter.cls) return false;
    if (filter.rarity !== "All" && d.rarity !== filter.rarity) return false;
    if (!filter.q) return true;
    return d.name.toLowerCase().indexOf(filter.q) !== -1 ||
           d.slug.indexOf(filter.q) !== -1;
  }

  function renderGrid() {
    var rows = all.filter(matches);
    el.count.textContent = rows.length + " of " + all.length + " droids";
    el.grid.textContent = "";

    if (!rows.length) {
      var none = document.createElement("div");
      none.className = "empty";
      none.textContent = "No droid matches that.";
      el.grid.appendChild(none);
      return;
    }

    rows.forEach(function (d) {
      var card = document.createElement("article");
      card.className = "card";

      var top = document.createElement("div");
      top.className = "card-top";
      top.appendChild(T.portrait(d.slug, true));

      var nm = document.createElement("div");
      nm.style.minWidth = "0";
      nm.innerHTML = '<div class="card-name">' + esc(d.name) + "</div>";
      var meta = document.createElement("div");
      meta.className = "card-fam";
      if (d.cls) {
        var ic = T.classIcon(d.cls);
        ic.setAttribute("class", "cls-icon cls-inline");
        meta.appendChild(ic);
        meta.appendChild(document.createTextNode(d.cls));
      }
      if (d.rarity) {
        var rr = document.createElement("span");
        rr.className = "card-rarity";
        rr.dataset.rarity = d.rarity;
        rr.textContent = d.rarity;
        meta.appendChild(document.createTextNode(" "));
        meta.appendChild(rr);
      }
      nm.appendChild(meta);
      top.appendChild(nm);
      card.appendChild(top);

      /* which paths and levels ask for it */
      var gates = document.createElement("div");
      gates.className = "card-gates";
      var byPath = {};
      d.gates.forEach(function (g) {
        (byPath[g.path] = byPath[g.path] || []).push(g);
      });
      Object.keys(byPath).sort().forEach(function (p) {
        var row = document.createElement("div");
        row.className = "gate-row";
        var lab = document.createElement("span");
        lab.className = "p";
        lab.textContent = "Path " + p;
        row.appendChild(lab);

        var lv = document.createElement("span");
        lv.className = "lv";
        byPath[p].sort(function (a, b) { return a.level - b.level; })
          .forEach(function (g) {
            var c = document.createElement("span");
            c.className = "lvchip";
            c.dataset.tier = g.tier;
            c.textContent = g.level + " " + g.tier;
            c.title = "Rebirth " + g.level + " — " + T.tierName(g.tier);
            lv.appendChild(c);
          });
        row.appendChild(lv);
        gates.appendChild(row);
      });
      card.appendChild(gates);

      /* the filename this card is waiting for */
      var file = document.createElement("div");
      file.className = "card-file";
      file.textContent = T.portraitPath(d.slug);
      card.appendChild(file);

      /* mark ownership straight from the catalog (PROJECT_PLAN M4) */
      var own = document.createElement("div");
      own.className = "card-own";
      var lbl = document.createElement("span");
      lbl.className = "lbl";
      var have = S.owned[d.slug];
      lbl.textContent = have ? "you own: " + T.tierName(have) : "not owned";
      own.appendChild(lbl);
      own.appendChild(T.pips(d.slug, d.peak[S.path] || null));
      card.appendChild(own);

      el.grid.appendChild(card);
    });
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  el.search.addEventListener("input", function () {
    filter.q = el.search.value.trim().toLowerCase();
    renderGrid();
  });

  T.onChange(renderGrid);

  document.getElementById("updated").textContent = DT.updated;

  renderFams();
  renderGrid();
  measureCoverage();
})();
