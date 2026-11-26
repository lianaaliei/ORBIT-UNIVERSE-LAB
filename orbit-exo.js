/* ORBIT Tool 3: Exoplanet Explorer over the embedded NASA Exoplanet Archive extract. */
(function () {
  "use strict";
  var O = window.ORBIT, h = O.h, $ = O.$, sv = O.sv;
  var DATA = [];
  try { DATA = window.OrbitKit.data("exo-data"); } catch (e) { console.error(e); }
  O.exoplanets = DATA;
  var PC_LY = 3.2616, RSUN_REARTH = 109.1, RSUN_AU = 0.00465047;
  var METHOD_COLOR = { "Transit": "var(--chart-1)", "Radial Velocity": "var(--chart-2)", "Astrometry": "var(--chart-3)", "Imaging": "var(--chart-4)" };
  var methods = [];
  DATA.forEach(function (d) { if (methods.indexOf(d.discoverymethod) < 0) methods.push(d.discoverymethod); });
  methods.sort(function (a, b) { return count(b) - count(a); });
  function count(m) { return DATA.filter(function (d) { return d.discoverymethod === m; }).length; }
  methods.forEach(function (m, i) { if (!METHOD_COLOR[m]) METHOD_COLOR[m] = "var(--chart-" + (5 + i) + ")"; $("exo-method").appendChild(h("option", { value: m, text: m + " (" + count(m) + ")" })); });

  var COLS = [
    ["pl_name", "Planet", false], ["discoverymethod", "Method", false], ["disc_year", "Year", true],
    ["pl_rade", "Radius (R⊕)", true], ["pl_orbper", "Period (days)", true], ["sy_dist", "Distance (pc)", true], ["pl_eqt", "Temp. (K)", true],
  ];
  var st = { q: "", method: "", rmin: null, rmax: null, dmax: Infinity, sort: "sy_dist", dir: 1, shown: 30, sel: null, noise: 300, seed: 1 };
  var DMIN = 1.8, DMAX = 2100;
  function distFromSlider(v) { return v >= 100 ? Infinity : DMIN * Math.pow(DMAX / DMIN, v / 100); }

  /* ---------- filtering and table ---------- */
  function filtered() {
    var q = st.q.toLowerCase();
    return DATA.filter(function (d) {
      if (q && d.pl_name.toLowerCase().indexOf(q) < 0 && d.hostname.toLowerCase().indexOf(q) < 0) return false;
      if (st.method && d.discoverymethod !== st.method) return false;
      if (st.rmin != null && d.pl_rade < st.rmin) return false;
      if (st.rmax != null && d.pl_rade > st.rmax) return false;
      if (d.sy_dist > st.dmax) return false;
      return true;
    }).sort(function (a, b) {
      var x = a[st.sort], y = b[st.sort];
      if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1;
      return (typeof x === "string" ? x.localeCompare(y) : x - y) * st.dir;
    });
  }
  var head = $("exo-head");
  COLS.forEach(function (c) {
    var btn = h("button", { class: "x-sortbtn", type: "button", "data-key": c[0], onclick: function () {
      if (st.sort === c[0]) st.dir = -st.dir; else { st.sort = c[0]; st.dir = 1; }
      renderTable();
    } }, c[1]);
    head.appendChild(h("th", { scope: "col" }, btn));
  });
  var sortSel = $("exo-sort");
  COLS.forEach(function (c) {
    sortSel.appendChild(h("option", { value: c[0] + ":1", text: c[1] + (c[2] ? ", low to high" : ", A to Z") }));
    sortSel.appendChild(h("option", { value: c[0] + ":-1", text: c[1] + (c[2] ? ", high to low" : ", Z to A") }));
  });
  sortSel.addEventListener("change", function () { var p = sortSel.value.split(":"); st.sort = p[0]; st.dir = Number(p[1]); renderTable(); });
  function renderTable() {
    var rows = filtered(), body = O.clear($("exo-body"));
    sortSel.value = st.sort + ":" + st.dir;
    [].forEach.call(head.querySelectorAll(".x-sortbtn"), function (b) {
      var on = b.getAttribute("data-key") === st.sort;
      if (on) { b.setAttribute("aria-sort", st.dir > 0 ? "ascending" : "descending"); b.setAttribute("data-arrow", st.dir > 0 ? "↑" : "↓"); b.parentNode.setAttribute("aria-sort", st.dir > 0 ? "ascending" : "descending"); }
      else { b.removeAttribute("aria-sort"); b.parentNode.removeAttribute("aria-sort"); }
    });
    rows.slice(0, st.shown).forEach(function (d) {
      var tr = h("tr", { class: st.sel === d ? "is-picked" : null }, [
        h("th", { scope: "row" }, [h("button", { class: "x-rowbtn", type: "button", onclick: function () { select(d, true); } }, d.pl_name), h("small", { text: d.hostname })]),
        h("td", { "data-label": "Method", text: d.discoverymethod }),
        h("td", { "data-label": "Year", text: String(d.disc_year) }),
        h("td", { class: "num", "data-label": "Radius (R⊕)", text: O.fmt(d.pl_rade, 2) }),
        h("td", { class: "num", "data-label": "Period (days)", text: O.fmt(d.pl_orbper, 2) }),
        h("td", { class: "num", "data-label": "Distance (pc)" }, [O.fmt(d.sy_dist, 2), h("small", { text: O.fmt(d.sy_dist * PC_LY, 1) + " ly" })]),
        h("td", { class: d.pl_eqt == null ? "muted" : null, "data-label": "Temp. (K)", text: d.pl_eqt == null ? "n/a" : O.fmt(d.pl_eqt, 0) }),
      ]);
      body.appendChild(tr);
    });
    if (!rows.length) body.appendChild(h("tr", null, h("th", { scope: "row", colspan: "7", class: "muted" }, "No planets match these filters.")));
    $("exo-count").textContent = "Showing " + Math.min(st.shown, rows.length) + " of " + rows.length + " matching planets (" + DATA.length + " in the dataset).";
    $("exo-more").hidden = rows.length <= st.shown;
    renderChart(rows);
  }
  function onFilter() { st.shown = 30; renderTable(); }
  $("exo-q").addEventListener("input", function (e) { st.q = e.target.value.trim(); onFilter(); });
  $("exo-method").addEventListener("change", function (e) { st.method = e.target.value; onFilter(); });
  function num(v) { var n = parseFloat(v); return isFinite(n) ? n : null; }
  $("exo-rmin").addEventListener("input", function (e) { st.rmin = num(e.target.value); onFilter(); });
  $("exo-rmax").addEventListener("input", function (e) { st.rmax = num(e.target.value); onFilter(); });
  O.rangeLabel($("exo-dist"), $("exo-dist-o"), function (v) {
    st.dmax = distFromSlider(v);
    return isFinite(st.dmax) ? O.fmt(st.dmax, st.dmax < 10 ? 1 : 0) + " pc (" + O.fmt(st.dmax * PC_LY, 0) + " ly)" : "all distances";
  });
  $("exo-dist").addEventListener("input", onFilter);
  $("exo-more").addEventListener("click", function () { st.shown += 30; renderTable(); });
  $("exo-reset").addEventListener("click", function () {
    $("exo-q").value = ""; $("exo-method").value = ""; $("exo-rmin").value = ""; $("exo-rmax").value = ""; $("exo-dist").value = 100;
    $("exo-dist").dispatchEvent(new Event("input"));
    st.q = ""; st.method = ""; st.rmin = st.rmax = null; st.dmax = Infinity; onFilter();
  });

  /* ---------- scatter chart ---------- */
  var chart = null;
  function renderChart(rows) {
    if (!window.Chart || !st.visible) { st.chartStale = true; return; }
    st.chartStale = false;
    var sets = methods.map(function (m) {
      return {
        label: m, backgroundColor: METHOD_COLOR[m], borderColor: METHOD_COLOR[m], pointRadius: 3.2, pointHoverRadius: 6,
        data: rows.filter(function (d) { return d.discoverymethod === m; }).map(function (d) { return { x: d.pl_orbper, y: d.pl_rade, name: d.pl_name }; }),
      };
    });
    sets.unshift({
      label: "Selected", backgroundColor: "var(--chart-ink)", borderColor: "var(--chart-ink)", pointRadius: 7, pointHoverRadius: 8, pointStyle: "circle",
      data: st.sel ? [{ x: st.sel.pl_orbper, y: st.sel.pl_rade, name: st.sel.pl_name }] : [],
    });
    if (chart) { chart.data.datasets = sets; chart.update("none"); return; }
    chart = new Chart($("exo-chart"), {
      type: "scatter",
      data: { datasets: sets },
      options: {
        scales: {
          x: { type: "logarithmic", title: { display: true, text: "Orbital period (days, log)" }, ticks: { callback: function (v) { return [0.1, 1, 10, 100, 1000, 10000, 100000].indexOf(v) >= 0 ? v.toLocaleString("en-US") : ""; } } },
          y: { type: "logarithmic", title: { display: true, text: "Radius (Earth radii, log)" }, ticks: { callback: function (v) { return [0.5, 1, 2, 5, 10, 20].indexOf(v) >= 0 ? v : ""; } } },
        },
        plugins: {
          legend: { labels: { filter: function (it) { return it.text !== "Selected"; } } },
          tooltip: { callbacks: { label: function (c) { var p = c.raw; return p.name + ": " + O.fmt(p.x, 2) + " d, " + O.fmt(p.y, 2) + " R⊕"; } } },
        },
        onClick: function (evt, els) {
          if (!els.length) return;
          var p = chart.data.datasets[els[0].datasetIndex].data[els[0].index];
          var d = DATA.find(function (x) { return x.pl_name === p.name; });
          if (d) select(d, true);
        },
      },
    });
  }

  /* ---------- detail panel ---------- */
  function derived(d) {
    var mstar = Math.min(3, Math.max(0.08, d.st_rad)); // assumption: M ≈ R in solar units
    var aAU = Math.cbrt(mstar * Math.pow(d.pl_orbper / 365.25, 2));
    var k = d.pl_rade / (d.st_rad * RSUN_REARTH);
    var rsAU = d.st_rad * RSUN_AU, rpAU = d.pl_rade / RSUN_REARTH * RSUN_AU;
    var T14 = (d.pl_orbper * 24 / Math.PI) * Math.asin(Math.min(1, (rsAU + rpAU) / aAU));
    var L = d.st_rad * d.st_rad * Math.pow(d.st_teff / 5772, 4);
    return { a: aAU, k: k, depth: k * k, T14: T14, tau: T14 * k / (1 + k), L: L, S: L / (aAU * aAU), mstar: mstar };
  }
  var lcChart = null;
  function select(d, open) {
    st.sel = d;
    var p = O.clear($("exo-detail")), x = derived(d);
    p.hidden = false;
    p.appendChild(h("div", { class: "x-row", style: "justify-content:space-between" }, [
      h("h3", { text: d.pl_name, style: "margin:0" }),
      h("button", { class: "x-close", type: "button", "aria-label": "Close planet details", onclick: function () { st.sel = null; p.hidden = true; renderTable(); } }, "×"),
    ]));
    p.appendChild(h("p", { class: "fineprint", text: "Orbits " + d.hostname + ". Found by " + d.discoverymethod.toLowerCase() + " in " + d.disc_year + "." }));
    var grid = h("div", { class: "x-grid2 x-grid2--even" });
    // all fields
    var rows = [
      ["Distance", O.fmt(d.sy_dist, 3) + " pc", O.fmt(d.sy_dist * PC_LY, 2) + " light-years (1 pc = 3.2616 ly)"],
      ["Radius", O.fmt(d.pl_rade, 3) + " R⊕", O.fmt(d.pl_rade / 3.88, 2) + " Neptunes · " + O.fmt(d.pl_rade / 11.21, 3) + " Jupiters"],
      ["Mass", d.pl_bmasse == null ? "n/a" : O.fmt(d.pl_bmasse, 3) + " M⊕", d.discoverymethod === "Radial Velocity" ? "From radial velocity; may be a minimum mass" : null],
      ["Orbital period", O.fmt(d.pl_orbper, 4) + " days", O.fmt(d.pl_orbper / 365.25, 4) + " years"],
      ["Equilibrium temperature", d.pl_eqt == null ? "n/a" : O.fmt(d.pl_eqt, 0) + " K", d.pl_eqt == null ? null : O.fmt(d.pl_eqt - 273.15, 0) + " °C"],
      ["Star temperature", O.fmt(d.st_teff, 0) + " K", null],
      ["Star radius", O.fmt(d.st_rad, 3) + " R☉", O.fmt(d.st_rad * RSUN_REARTH, 1) + " R⊕"],
      ["Discovery", d.discoverymethod + ", " + d.disc_year, null],
    ];
    var dl = h("dl");
    rows.forEach(function (r) { dl.appendChild(h("div", { class: "row" }, [h("dt", null, [r[0], r[2] ? h("small", { text: r[2] }) : null]), h("dd", { text: r[1] })])); });
    var left = h("div", null, [h("span", { class: "x-label x-label--real" }, "Real: NASA Exoplanet Archive"), h("div", { class: "breakdown", style: "margin-top:10px" }, dl)]);
    // size comparison
    var right = h("div", null, [h("span", { class: "x-label x-label--real" }, "Size compared with Earth, Neptune and Jupiter"), sizeSvg(d)]);
    right.appendChild(h("div", { class: "x-readouts", style: "margin-top:10px" }, [
      ro("Estimated orbit size", O.fmt(x.a, 4) + " AU", "Kepler III, star mass ≈ " + O.fmt(x.mstar, 2) + " M☉ (assumed)"),
      ro("Starlight received", O.fmt(x.S, 3) + " × Earth's", "Star luminosity " + O.fmt(x.L, 4) + " L☉"),
    ]));
    grid.appendChild(left); grid.appendChild(right);
    p.appendChild(grid);
    // light curve
    p.appendChild(h("h3", { text: "Transit light curve", style: "margin-top:18px" }));
    p.appendChild(h("div", { class: "x-labels" }, [h("span", { class: "x-label x-label--sim" }, "Simulated from real parameters"), d.discoverymethod !== "Transit" ? h("span", { class: "x-label x-label--art" }, "This planet was not found by transit; it may never transit as seen from Earth") : null]));
    p.appendChild(h("div", { class: "x-readouts" }, [
      ro("Depth (Rp/Rs)²", O.fmt(x.depth * 1e6, 0) + " ppm", O.fmt(x.depth * 100, 4) + "% dimming"),
      ro("Duration (central)", O.fmt(x.T14, 2) + " h", "Ingress " + O.fmt(x.tau * 60, 1) + " min"),
      ro("Rp / Rs", O.fmt(x.k, 4), "Rp in R⊕, 1 R☉ = 109.1 R⊕"),
    ]));
    var fig = h("figure", { class: "chart" }, [
      h("figcaption", { class: "chart__cap" }, ["Simulated brightness of " + d.hostname + " during a transit", h("small", { text: "Relative flux against hours from mid-transit · noise " + st.noise + " ppm" , id: "lc-sub" })]),
      h("div", { class: "chart__canvas" }, h("canvas", { id: "lc-chart", role: "img", "aria-label": "Simulated light curve: the star dims by " + O.fmt(x.depth * 1e6, 0) + " parts per million for " + O.fmt(x.T14, 1) + " hours" })),
    ]);
    p.appendChild(fig);
    var nIn = h("input", { type: "range", id: "lc-noise", min: "0", max: "3000", step: "10", value: String(st.noise) });
    var nOut = h("output", { id: "lc-noise-o" });
    p.appendChild(h("div", { class: "x-field" }, [h("label", { for: "lc-noise" }, ["Noise (photometric scatter) ", nOut]), nIn]));
    p.appendChild(h("div", { class: "x-row" }, [
      h("button", { class: "btn", type: "button", onclick: function () { st.seed++; drawLC(d); } }, "Draw new noise"),
      h("button", { class: "btn", type: "button", onclick: function () { fillHZ(d); $("hz-panel").scrollIntoView({ behavior: O.settings.still ? "auto" : "smooth", block: "start" }); } }, "Check its habitable zone"),
    ]));
    nOut.textContent = st.noise + " ppm";
    nIn.addEventListener("input", function () { st.noise = Number(nIn.value); nOut.textContent = st.noise + " ppm"; $("lc-sub").textContent = "Relative flux against hours from mid-transit · noise " + st.noise + " ppm"; drawLC(d); });
    if (lcChart) { lcChart.destroy(); lcChart = null; }
    drawLC(d);
    renderTable();
    if (open) { p.focus({ preventScroll: true }); p.scrollIntoView({ behavior: O.settings.still ? "auto" : "smooth", block: "start" }); }
  }
  function ro(label, val, note) { return h("div", { class: "x-readout" }, [h("span", { text: label }), h("b", { text: val }), note ? h("small", { text: note }) : null]); }
  function sizeSvg(d) {
    var items = [["Earth", 1, "#6ea8ff"], [d.pl_name, d.pl_rade, "#5fe3f0"], ["Neptune", 3.88, "#6f8cf0"], ["Jupiter", 11.21, "#d8b48a"]].sort(function (a, b) { return a[1] - b[1]; });
    var W = 360, H = 170, maxR = 70, scale = maxR / Math.max(11.21, d.pl_rade), x = 10, kids = [];
    var total = items.reduce(function (s, it) { return s + Math.max(2, it[1] * scale) * 2 + 18; }, 0);
    var shrink = Math.min(1, (W - 10) / total); scale *= shrink;
    items.forEach(function (it) {
      var r = Math.max(1.5, it[1] * scale);
      kids.push(sv("circle", { cx: x + r, cy: 120 - r, r: r, fill: it[2], opacity: it[0] === d.pl_name ? 1 : 0.75, stroke: it[0] === d.pl_name ? "#fff" : "none", "stroke-width": 1.5 }));
      kids.push(sv("text", { x: x + r, y: 140, "text-anchor": "middle", fill: "#a6b0cf", "font-size": 12, "font-family": "Geist, sans-serif" }, it[0].length > 14 ? it[0].slice(0, 13) + "…" : it[0]));
      kids.push(sv("text", { x: x + r, y: 156, "text-anchor": "middle", fill: "#eef1ff", "font-size": 12, "font-family": "Geist Mono, monospace" }, O.fmt(it[1], 2) + " R⊕"));
      x += r * 2 + 18 * shrink;
    });
    kids.unshift(sv("line", { x1: 0, x2: W, y1: 120, y2: 120, stroke: "rgba(150,170,255,0.2)" }));
    return sv("svg", { class: "x-sizes", viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": d.pl_name + " is " + O.fmt(d.pl_rade, 2) + " Earth radii, compared with Earth, Neptune and Jupiter" }, kids);
  }
  function gauss(r) { var u = 1 - r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function drawLC(d) {
    var x = derived(d), half = x.T14 / 2, N = 220, span = x.T14 * 1.1, r = O.rng(st.seed * 7919 + d.pl_name.length);
    function model(t) {
      var at = Math.abs(t);
      if (at >= half) return 1;
      if (at <= half - x.tau) return 1 - x.depth;
      return 1 - x.depth * (half - at) / x.tau;
    }
    var obs = [], mod = [];
    for (var i = 0; i <= N; i++) {
      var t = -span + (2 * span * i) / N;
      obs.push({ x: t, y: model(t) + gauss(r) * st.noise * 1e-6 });
      mod.push({ x: t, y: model(t) });
    }
    var sets = [
      { label: "Simulated observations", data: obs, backgroundColor: "var(--chart-3)", borderColor: "var(--chart-3)", pointRadius: 1.8, showLine: false },
      { label: "Model (no noise)", data: mod, borderColor: "var(--chart-ink)", backgroundColor: "var(--chart-ink)", pointRadius: 0, showLine: true, borderWidth: 1.5, tension: 0 },
    ];
    if (lcChart) { lcChart.data.datasets = sets; lcChart.update("none"); return; }
    var canvas = $("lc-chart");
    if (!canvas || !window.Chart) return;
    lcChart = new Chart(canvas, {
      type: "scatter",
      data: { datasets: sets },
      options: {
        scales: {
          x: { type: "linear", title: { display: true, text: "Hours from mid-transit" }, ticks: { callback: function (v) { return O.fmt(v, 1) + " h"; } } },
          y: { title: { display: true, text: "Relative brightness" }, ticks: { callback: function (v) { return v.toFixed(Math.max(3, Math.min(6, Math.ceil(-Math.log10(Math.max(x.depth, 1e-6))) + 1))); } } },
        },
        plugins: { tooltip: { callbacks: { label: function (c) { return O.fmt(c.raw.x, 2) + " h: " + c.raw.y.toFixed(6); } } } },
      },
    });
  }

  /* ---------- habitable zone ---------- */
  function hz() {
    var T = parseFloat($("hz-teff").value), R = parseFloat($("hz-rs").value), a = parseFloat($("hz-a").value), out = O.clear($("hz-out"));
    if (!(T > 0 && R > 0 && a > 0)) { out.appendChild(h("p", { class: "fineprint", text: "Enter a positive temperature, radius and distance." })); return; }
    var L = R * R * Math.pow(T / 5772, 4), inner = Math.sqrt(L / 1.1), outer = Math.sqrt(L / 0.53), S = L / (a * a);
    var verdict = S > 1.1 ? "Too hot: inside the inner edge" : S < 0.53 ? "Too cold: beyond the outer edge" : "Inside the estimated habitable zone";
    out.appendChild(ro("Star luminosity", O.fmt(L, 4) + " L☉", "L = R² (T / 5772 K)⁴"));
    out.appendChild(ro("Habitable zone", O.fmt(inner, 3) + " to " + O.fmt(outer, 3) + " AU", "Flux 1.1 to 0.53 × Earth's"));
    out.appendChild(ro("Starlight at orbit", O.fmt(S, 3) + " × Earth's", null));
    out.appendChild(ro("Verdict", verdict, null));
    var lo = Math.min(inner / 3, a / 1.5), hi = Math.max(outer * 3, a * 1.5);
    function pct(v) { return (Math.log(v / lo) / Math.log(hi / lo)) * 100; }
    $("hz-zone").style.left = pct(inner) + "%"; $("hz-zone").style.width = (pct(outer) - pct(inner)) + "%";
    $("hz-pin").style.left = pct(a) + "%";
    $("hz-bar").setAttribute("title", "Log scale from " + O.fmt(lo, 3) + " to " + O.fmt(hi, 3) + " AU; green is the habitable zone, white is the orbit");
  }
  function fillHZ(d) {
    var x = derived(d);
    $("hz-teff").value = Math.round(d.st_teff); $("hz-rs").value = d.st_rad; $("hz-a").value = x.a.toFixed(4);
    hz();
  }
  ["hz-teff", "hz-rs", "hz-a"].forEach(function (id) { $(id).addEventListener("input", hz); });
  $("hz-use").addEventListener("click", function () {
    if (st.sel) fillHZ(st.sel);
    else { O.clear($("hz-out")).appendChild(h("p", { class: "fineprint", text: "Pick a planet in the table or chart first." })); }
  });
  $("hz-earth").addEventListener("click", function () { $("hz-teff").value = 5772; $("hz-rs").value = 1; $("hz-a").value = 1; hz(); });
  hz();

  /* ---------- wiring ---------- */
  st.visible = false;
  O.on("route", function (r) {
    st.visible = r.view === "lab" && r.sub === "exo";
    if (st.visible && (st.chartStale || !chart)) renderChart(filtered());
  });
  O.on("exo-select", function (name) {
    var d = DATA.find(function (x) { return x.pl_name === name; });
    if (d) setTimeout(function () { select(d, true); }, 150);
  });
  O.exoSelect = function (name) { O.emit("exo-select", name); O.go("#/lab/exo"); };
  /* live data hook (orbit-live.js): swap the rows in place so every view sees the same array */
  O.setExoplanets = function (rows) {
    if (!Array.isArray(rows) || !rows.length) return;
    DATA.length = 0;
    rows.forEach(function (d) { if (d && d.pl_name) DATA.push(d); });
    methods.length = 0;
    DATA.forEach(function (d) { if (d.discoverymethod && methods.indexOf(d.discoverymethod) < 0) methods.push(d.discoverymethod); });
    methods.sort(function (a, b) { return count(b) - count(a); });
    var sel = $("exo-method"), keep = sel.value;
    while (sel.options.length > 1) sel.remove(1);
    methods.forEach(function (m, i) {
      if (!METHOD_COLOR[m]) METHOD_COLOR[m] = "var(--chart-" + Math.min(7, 5 + i) + ")";
      sel.appendChild(h("option", { value: m, text: m + " (" + count(m) + ")" }));
    });
    if (methods.indexOf(keep) >= 0) sel.value = keep; else { sel.value = ""; st.method = ""; }
    if (st.sel) st.sel = DATA.find(function (x) { return x.pl_name === st.sel.pl_name; }) || null;
    renderTable();
    O.emit("exoplanets", DATA);
  };
  renderTable();
})();
