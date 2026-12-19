/* ORBIT dashboard: insight art, the ask bar, and card shortcuts on Mission Control. */
(function () {
  "use strict";
  var O = window.ORBIT;
  if (!O) return;
  var doc = document;

  // Insight cards reuse the featured-discovery artwork.
  [].forEach.call(doc.querySelectorAll(".d-ins__art[data-art]"), function (el) {
    if (O.art) el.appendChild(O.art(el.getAttribute("data-art")));
  });

  // Barnard b opens straight on its row in the Exoplanet Explorer.
  [].forEach.call(doc.querySelectorAll("[data-exo]"), function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      O.emit("exo-select", a.getAttribute("data-exo"));
      O.go("#/lab/exo");
    });
  });
  [].forEach.call(doc.querySelectorAll(".d-mile[data-q]"), function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      O.emit("catalog-search", a.getAttribute("data-q"));
      O.go("#/discover");
    });
  });
  var m87 = doc.querySelector('[data-ins="m87"]');
  if (m87) m87.addEventListener("click", function (e) { e.preventDefault(); O.emit("bh-mass", 6.5e9); O.go("#/lab/bh"); });
  var jw = doc.querySelector('[data-ins="jwst"]');
  if (jw) jw.addEventListener("click", function (e) { e.preventDefault(); O.emit("learn-open", "advanced"); O.go("#/learn"); });

  // Live charts: rebuilt from whatever planet list is current (built-in, cached, or today's update).
  var SHORT = { "Transit": "Transit", "Radial Velocity": "RV", "Astrometry": "Astrom.", "Imaging": "Imaging", "Microlensing": "Microlens", "Transit Timing Variations": "TTV", "Eclipse Timing Variations": "ETV", "Pulsar Timing": "Pulsar", "Orbital Brightness Modulation": "OBM", "Disk Kinematics": "Disk" };
  var SIZES = [
    ["Super-Earths & sub-Neptunes", function (r) { return r >= 1.6 && r < 4; }],
    ["Gas giants", function (r) { return r >= 8; }],
    ["Rocky, under 1.6 R⊕", function (r) { return r < 1.6; }],
    ["Neptune-size", function (r) { return r >= 4 && r < 8; }],
  ];
  function fmt(n) { return n.toLocaleString("en-US"); }
  function drawCharts(rows) {
    rows = rows || O.exoplanets || [];
    if (!rows.length) return;
    var bars = doc.getElementById("d-bars"), meter = doc.getElementById("d-meter");
    var by = {};
    rows.forEach(function (d) { var m = d.discoverymethod || "Other"; by[m] = (by[m] || 0) + 1; });
    var top = Object.keys(by).sort(function (a, b) { return by[b] - by[a]; }).slice(0, 4);
    var max = by[top[0]] || 1;
    if (bars) {
      O.clear(bars);
      top.forEach(function (m) {
        var p = Math.max(0.08, Math.log10(by[m] + 1) / Math.log10(max + 1));
        bars.appendChild(O.h("div", { style: "--p:" + p.toFixed(3), title: m + ": " + fmt(by[m]) }, [O.h("span", { text: fmt(by[m]) }), O.h("i"), O.h("em", { text: SHORT[m] || m })]));
      });
      bars.setAttribute("aria-label", top.map(function (m) { return m + " " + by[m]; }).join(", "));
    }
    if (meter) {
      var counts = SIZES.map(function (s) { return rows.filter(function (d) { return d.pl_rade != null && s[1](d.pl_rade); }).length; });
      var mx = Math.max.apply(null, counts) || 1;
      O.clear(meter);
      SIZES.forEach(function (s, i) {
        meter.appendChild(O.h("li", null, [O.h("span", { text: s[0] }), O.h("i", { style: "--v:" + Math.round(counts[i] / mx * 100) + "%" }), O.h("b", { text: fmt(counts[i]) })]));
      });
    }
  }
  O.on("exo-updated", drawCharts);
  drawCharts();

  // Ask bar: an exoplanet name opens the Explorer filtered to it; anything else searches the catalog.
  var form = doc.getElementById("d-ask"), input = doc.getElementById("d-ask-q");
  if (form && input) form.addEventListener("submit", function (e) {
    e.preventDefault();
    var q = input.value.trim();
    if (!q) { input.focus(); return; }
    var lq = q.toLowerCase();
    var hit = (O.exoplanets || []).some(function (d) {
      return (d.pl_name || "").toLowerCase().indexOf(lq) >= 0 || (d.hostname || "").toLowerCase().indexOf(lq) >= 0;
    });
    if (hit) {
      var ex = doc.getElementById("exo-q");
      if (ex) { ex.value = q; ex.dispatchEvent(new Event("input", { bubbles: true })); }
      O.go("#/lab/exo");
    } else {
      O.emit("catalog-search", q);
      O.go("#/discover");
    }
    input.value = "";
  });
})();
