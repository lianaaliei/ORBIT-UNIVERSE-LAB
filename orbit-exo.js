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
