/* ORBIT Research Studio and Observatory: projects, CSV analysis, reports, shared gallery. */
(function () {
  "use strict";
  var O = window.ORBIT, h = O.h, $ = O.$;
  var MAX = 120000;
  var STATUS = { idea: "Idea", in_progress: "In progress", done: "Done" };

  /* ---------- CSV and stats ---------- */
  function parseCSV(text) {
    text = String(text || "").replace(/^\uFEFF/, "");
    var first = text.split(/\r?\n/)[0] || "";
    var delim = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ";" : (first.match(/\t/g) || []).length > (first.match(/,/g) || []).length ? "\t" : ",";
    var rows = [], row = [], f = "", q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
      else if (ch === '"') q = true;
      else if (ch === delim) { row.push(f); f = ""; }
      else if (ch === "\n") { row.push(f); rows.push(row); row = []; f = ""; }
      else if (ch !== "\r") f += ch;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    rows = rows.filter(function (r) { return r.some(function (c) { return c.trim() !== ""; }); });
    var head = (rows.shift() || []).map(function (s, j) { return s.trim() || "column " + (j + 1); });
    return { head: head, rows: rows };
  }
  function column(ds, name) {
    var j = ds.head.indexOf(name);
    return j < 0 ? [] : ds.rows.map(function (r) { var v = parseFloat(String(r[j] == null ? "" : r[j]).trim()); return isFinite(v) ? v : null; });
  }
  function numericCols(ds) {
    return ds.head.filter(function (n) { var c = column(ds, n), k = c.filter(function (v) { return v != null; }).length; return k >= 2 && k >= c.length * 0.5; });
  }
  function stats(xs, ys) {
    var pairs = [];
    for (var i = 0; i < xs.length; i++) if (xs[i] != null && ys[i] != null) pairs.push([xs[i], ys[i]]);
    var n = pairs.length;
    if (n < 2) return { n: n };
    var mx = 0, my = 0; pairs.forEach(function (p) { mx += p[0]; my += p[1]; }); mx /= n; my /= n;
    var sxx = 0, syy = 0, sxy = 0; pairs.forEach(function (p) { sxx += (p[0] - mx) * (p[0] - mx); syy += (p[1] - my) * (p[1] - my); sxy += (p[0] - mx) * (p[1] - my); });
    var slope = sxx ? sxy / sxx : NaN, icpt = my - slope * mx, r2 = sxx && syy ? (sxy * sxy) / (sxx * syy) : NaN;
    return { n: n, mx: mx, my: my, sx: Math.sqrt(sxx / (n - 1)), sy: Math.sqrt(syy / (n - 1)), slope: slope, icpt: icpt, r2: r2, pairs: pairs };
  }
  function stats1(xs) {
    var v = xs.filter(function (x) { return x != null; }), n = v.length;
    if (!n) return { n: 0 };
    var m = v.reduce(function (a, b) { return a + b; }, 0) / n, s = n > 1 ? Math.sqrt(v.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0) / (n - 1)) : 0;
    return { n: n, m: m, s: s, min: Math.min.apply(null, v), max: Math.max.apply(null, v) };
  }
  // Applies the log option: log10 of positive values only.
  function prep(arr, log) { return arr.map(function (v) { return v == null ? null : log ? (v > 0 ? Math.log10(v) : null) : v; }); }

  /* ---------- chart drawing (shared with the Observatory) ---------- */
  function drawChart(canvas, prev, p, ds) {
    if (prev) prev.destroy();
    if (!window.Chart || !ds || !p.xcol) return null;
    var xs = column(ds, p.xcol), log = !!p.logscale;
    if (p.chart_type === "histogram") {
      var v = prep(xs, log).filter(function (x) { return x != null; });
      if (!v.length) return null;
      var lo = Math.min.apply(null, v), hi = Math.max.apply(null, v), bins = Math.max(5, Math.min(30, Math.round(Math.sqrt(v.length)))), w = (hi - lo) / bins || 1;
      var counts = new Array(bins).fill(0);
      v.forEach(function (x) { counts[Math.min(bins - 1, Math.floor((x - lo) / w))]++; });
      var labels = counts.map(function (_, i) { var a = lo + i * w; return log ? O.fmt(Math.pow(10, a), 2) : O.fmt(a, 2); });
      return new Chart(canvas, { type: "bar", data: { labels: labels, datasets: [{ label: "Count", data: counts, backgroundColor: "var(--chart-1)" }] }, options: { plugins: { legend: { display: false } }, scales: { x: { title: { display: true, text: p.xcol + (log ? " (log bins, bin start)" : " (bin start)") } }, y: { title: { display: true, text: "Count" } } } } });
    }
    if (!p.ycol) return null;
    var ys = column(ds, p.ycol), pts = [];
    for (var i = 0; i < xs.length; i++) if (xs[i] != null && ys[i] != null && (!log || (xs[i] > 0 && ys[i] > 0))) pts.push({ x: xs[i], y: ys[i] });
    if (p.chart_type === "line") pts.sort(function (a, b) { return a.x - b.x; });
    var s = stats(prep(xs, log), prep(ys, log)), sets = [{ label: p.ycol, data: pts, backgroundColor: "var(--chart-1)", borderColor: "var(--chart-1)", showLine: p.chart_type === "line", pointRadius: p.chart_type === "line" ? 2 : 3, tension: 0 }];
    if (s.n >= 2 && isFinite(s.slope)) {
      var xmin = Math.min.apply(null, pts.map(function (q) { return q.x; })), xmax = Math.max.apply(null, pts.map(function (q) { return q.x; })), fit = [];
      for (var k = 0; k <= 40; k++) {
        var x = log ? Math.pow(10, Math.log10(xmin) + (Math.log10(xmax) - Math.log10(xmin)) * k / 40) : xmin + (xmax - xmin) * k / 40;
        var y = log ? Math.pow(10, s.icpt + s.slope * Math.log10(x)) : s.icpt + s.slope * x;
        fit.push({ x: x, y: y });
      }
      sets.push({ label: "Linear fit (R² " + s.r2.toFixed(3) + ")", data: fit, showLine: true, pointRadius: 0, borderColor: "var(--chart-reference)", borderDash: [3, 4], borderWidth: 1 });
    }
    return new Chart(canvas, { type: "scatter", data: { datasets: sets }, options: { scales: { x: { type: log ? "logarithmic" : "linear", title: { display: true, text: p.xcol } }, y: { type: log ? "logarithmic" : "linear", title: { display: true, text: p.ycol } } } } });
  }
  function statsList(p, ds) {
    var out = [];
    if (!ds || !p.xcol) return out;
    var log = !!p.logscale, L = log ? "log₁₀ " : "";
    if (p.chart_type === "histogram" || !p.ycol) {
      var a = stats1(prep(column(ds, p.xcol), log));
      if (!a.n) return out;
      out.push(["Values (n)", String(a.n)], ["Mean " + L + p.xcol, O.fmt(a.m)], ["Std dev", O.fmt(a.s)], ["Range", O.fmt(a.min) + " to " + O.fmt(a.max)]);
      return out;
    }
    var s = stats(prep(column(ds, p.xcol), log), prep(column(ds, p.ycol), log));
    if (s.n < 2) { out.push(["Pairs", s.n + " (need 2 or more numeric pairs)"]); return out; }
    out.push(["Pairs (n)", String(s.n)], ["Mean " + L + "x / y", O.fmt(s.mx) + " / " + O.fmt(s.my)], ["Std dev x / y", O.fmt(s.sx) + " / " + O.fmt(s.sy)],
      ["Regression", L + "y = " + O.fmt(s.slope, 4) + " · " + L + "x " + (s.icpt >= 0 ? "+ " : "− ") + O.fmt(Math.abs(s.icpt), 4)], ["R²", isFinite(s.r2) ? s.r2.toFixed(4) : "–"]);
    return out;
  }
  O.studio = { parseCSV: parseCSV, drawChart: drawChart, statsList: statsList };
