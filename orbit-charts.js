/* ORBIT chart theme for Chart.js, plus OrbitKit.wash, OrbitKit.labels and OrbitKit.data. Load it after chart.js and datalabels.js. */
(function () {
  "use strict";
  var Chart = window.Chart;
  if (!Chart) throw new Error("orbit-charts.js needs chart.js loaded before it");
  var doc = document, root = doc.documentElement;
  var TOKEN = /^var\(--[\w-]+\)$/;
  var PER_POINT = { pie: true, doughnut: true, polarArea: true };
  var LABEL_GAP_PX = 14; // the least vertical distance between two names drawn at line ends
  var VALUE_LABELS_MAX = 6; // value axis labels, when the chart sets no step or limit of its own

  // A canvas cannot read var(), so each token is read from the value a styled element gets.
  var cache = {};
  function computed(prop, value) {
    var probe = doc.createElement("span");
    probe.style[prop] = value;
    (doc.body || root).appendChild(probe);
    var out = getComputedStyle(probe)[prop];
    probe.remove();
    return out;
  }
  function resolve(token) {
    if (!(token in cache)) cache[token] = computed("color", token);
    return cache[token];
  }
  function live(token) { return function () { return resolve(token); }; }
  function isToken(v) { return typeof v === "string" && TOKEN.test(v.trim()); }
  function sameColor(a, b) { return typeof a === "string" && a.replace(/\s/g, "") === String(b).replace(/\s/g, ""); }
  function seriesTokens() {
    var tokens = [];
    for (var i = 1; getComputedStyle(root).getPropertyValue("--chart-" + i).trim(); i++) tokens.push("var(--chart-" + i + ")");
    return tokens;
  }

  function cssVar(name) { return getComputedStyle(root).getPropertyValue(name).trim(); }
  function applyDefaults() {
    var d = Chart.defaults, tip = d.plugins.tooltip, legend = d.plugins.legend.labels;
    var sans = cssVar("--sans"), mono = cssVar("--chart-mono");
    d.font.family = sans; d.font.size = 12; d.font.weight = 400;
    d.color = resolve("var(--chart-ink-2)");
    d.borderColor = resolve("var(--chart-grid)");
    // A chart copies its axis defaults when it is built, so axis colors are functions that read the theme at each draw.
