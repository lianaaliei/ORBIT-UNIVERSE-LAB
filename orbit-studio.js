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

  /* ---------- editor state ---------- */
  var FIELDS = ["title", "question", "hypothesis", "methodology", "observations", "results"];
  var cur = blank(), ds = null, chart = null, dirty = false, busy = false;
  function blank() { return { id: O.uid("p").toLowerCase().replace(/[^a-z0-9-]/g, ""), title: "", question: "", hypothesis: "", methodology: "", observations: "", results: "", status: "idea", dataset: "", dataset_name: "", xcol: "", ycol: "", chart_type: "scatter", logscale: false, visibility: "private", display_name: "", isNew: true }; }
  var msg = $("studio-msg");
  function load(p) {
    cur = Object.assign(blank(), p, { isNew: !!p.isNew });
    FIELDS.forEach(function (f) { $("st-" + f).value = cur[f] || ""; });
    $("st-status").value = cur.status; $("st-type").value = cur.chart_type; $("st-log").checked = !!cur.logscale;
    $("st-display").value = cur.display_name || (O.api.data && O.api.data.me && O.api.data.me.name) || "";
    ds = cur.dataset ? parseCSV(cur.dataset) : null;
    $("st-file-name").textContent = cur.dataset_name ? cur.dataset_name + " · " + (ds ? ds.rows.length : 0) + " rows" : "Tap to choose a file, or drop one here. Parsed in your browser, up to 120 KB.";
    $("st-editor-h").textContent = cur.isNew ? "New project" : "Editing: " + cur.title;
    $("st-confirm").hidden = true;
    fillCols(); redraw(); shareUI(); renderList();
    dirty = false;
  }
  function read() { FIELDS.forEach(function (f) { cur[f] = $("st-" + f).value; }); cur.status = $("st-status").value; cur.chart_type = $("st-type").value; cur.logscale = $("st-log").checked; cur.xcol = $("st-x").value; cur.ycol = $("st-y").value; }
  function fillCols() {
    var xs = $("st-x"), ys = $("st-y"); O.clear(xs); O.clear(ys);
    var cols = ds ? numericCols(ds) : [];
    if (!cols.length) { xs.appendChild(h("option", { value: "", text: ds ? "No numeric columns" : "Upload data first" })); ys.appendChild(h("option", { value: "", text: "–" })); xs.disabled = ys.disabled = true; cur.xcol = cur.ycol = ""; return; }
    xs.disabled = ys.disabled = false;
    cols.forEach(function (c) { xs.appendChild(h("option", { value: c, text: c })); ys.appendChild(h("option", { value: c, text: c })); });
    if (cols.indexOf(cur.xcol) < 0) cur.xcol = cols[0];
    if (cols.indexOf(cur.ycol) < 0) cur.ycol = cols[1] || cols[0];
    xs.value = cur.xcol; ys.value = cur.ycol;
  }
  function redraw() {
    var fig = $("st-chart-fig"), box = O.clear($("st-stats"));
    if (!ds || !cur.xcol) { fig.hidden = true; if (chart) { chart.destroy(); chart = null; } return; }
    fig.hidden = false;
    $("st-y").disabled = cur.chart_type === "histogram";
    var cap = $("st-chart-cap");
    cap.firstChild.textContent = cur.chart_type === "histogram" ? "Distribution of " + cur.xcol : cur.ycol + " against " + cur.xcol;
    cap.querySelector("small").textContent = (cur.dataset_name || "Your data") + (cur.logscale ? " · log axes" : "");
    chart = drawChart($("st-chart"), chart, cur, ds);
    statsList(cur, ds).forEach(function (r) { box.appendChild(h("div", { class: "x-readout" }, [h("span", { text: r[0] }), h("b", { text: r[1] })])); });
  }
  FIELDS.concat(["status"]).forEach(function (f) { $("st-" + f).addEventListener("input", function () { dirty = true; }); });
  ["st-x", "st-y", "st-type", "st-log"].forEach(function (id) { $(id).addEventListener("change", function () { read(); dirty = true; redraw(); }); });

  function setDataset(text, name) {
    if (text.length > MAX) { O.say(msg, "That file is " + Math.round(text.length / 1024) + " KB. Keep datasets under 120 KB.", "bad"); return; }
    var parsed = parseCSV(text);
    if (!parsed.head.length || !parsed.rows.length) { O.say(msg, "Couldn't find a header row and data in that file.", "bad"); return; }
    cur.dataset = text; cur.dataset_name = name; ds = parsed; dirty = true;
    $("st-file-name").textContent = name + " · " + parsed.rows.length + " rows, " + parsed.head.length + " columns";
    O.say(msg, "Loaded " + name + ". Pick columns below.", "good");
    cur.xcol = cur.ycol = ""; fillCols(); redraw();
  }
  $("st-file").addEventListener("change", function (e) {
    var f = e.target.files && e.target.files[0]; if (!f) return;
    if (f.size > MAX) { O.say(msg, "That file is " + Math.round(f.size / 1024) + " KB. Keep datasets under 120 KB.", "bad"); e.target.value = ""; return; }
    var r = new FileReader(); r.onload = function () { setDataset(String(r.result), f.name); e.target.value = ""; }; r.readAsText(f);
  });
  var drop = $("st-drop");
  ["dragenter", "dragover"].forEach(function (n) { drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.add("is-over"); }); });
  ["dragleave", "drop"].forEach(function (n) { drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.remove("is-over"); }); });
  drop.addEventListener("drop", function (e) {
    var f = e.dataTransfer && e.dataTransfer.files[0]; if (!f) return;
    var r = new FileReader(); r.onload = function () { setDataset(String(r.result), f.name); }; r.readAsText(f);
  });
  function csvCell(v) { var s = v == null ? "" : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  var EXO_NAME = "nasa_exoplanets_pscomppars_2026-12-19.csv";
  function exoCSV() {
    var keys = ["pl_name", "hostname", "disc_year", "discoverymethod", "pl_orbper", "pl_rade", "pl_bmasse", "pl_eqt", "sy_dist", "st_teff", "st_rad"];
    return keys.join(",") + "\n" + (O.exoplanets || []).map(function (d) { return keys.map(function (k) { return csvCell(d[k]); }).join(","); }).join("\n");
  }
  $("st-use-exo").addEventListener("click", function () {
    setDataset(exoCSV(), EXO_NAME);
    cur.xcol = "pl_orbper"; cur.ycol = "pl_rade"; cur.logscale = true; $("st-log").checked = true; fillCols(); redraw();
  });
  $("st-clear-data").addEventListener("click", function () { cur.dataset = ""; cur.dataset_name = ""; ds = null; dirty = true; $("st-file-name").textContent = "Tap to choose a file, or drop one here. Parsed in your browser, up to 120 KB."; fillCols(); redraw(); });

  /* ---------- list ---------- */
  function mine() { return (O.api.data && O.api.data.myProjects) || []; }
  function renderList() {
    var list = O.clear($("st-list")), ps = mine();
    if (!ps.length) { list.appendChild(h("p", { class: "fineprint", text: "No saved projects yet. Start one, or load the Kepler sample." })); return; }
    ps.forEach(function (p) {
      list.appendChild(h("button", { class: "x-proj", type: "button", "aria-current": p.id === cur.id ? "true" : "false", onclick: function () { load(p); $("st-editor").scrollIntoView({ behavior: O.settings.still ? "auto" : "smooth" }); } }, [
        h("span", { text: p.title }), h("span", { class: "x-status", "data-s": p.status, text: STATUS[p.status] || p.status }),
        h("small", { text: (p.visibility === "public" ? "Public as " + p.display_name + (p.hidden ? " · hidden after reports" : "") : "Private") + " · updated " + String(p.updated_at || "").slice(0, 10) }),
      ]));
    });
  }
  $("st-new").addEventListener("click", function () { load(blank()); O.say(msg, ""); $("st-title").focus(); });
  $("st-sample").addEventListener("click", function () {
    var csv = "planet,a_au,period_yr,eccentricity\nMercury,0.387,0.241,0.206\nVenus,0.723,0.615,0.007\nEarth,1.000,1.000,0.017\nMars,1.524,1.881,0.093\nJupiter,5.203,11.86,0.049\nSaturn,9.537,29.45,0.057\nUranus,19.19,84.02,0.046\nNeptune,30.07,164.8,0.010";
    var p = blank();
    Object.assign(p, {
      title: "Does Kepler's third law hold for our planets?",
      question: "Is a planet's orbital period squared proportional to its distance from the Sun cubed?",
      hypothesis: "If T² ∝ a³, then log T against log a is a straight line with slope 1.5.",
      methodology: "Take semi-major axes and periods from the NASA planetary fact sheets. Plot log₁₀ period against log₁₀ distance and fit a straight line.",
      observations: "", results: "", status: "in_progress", dataset: csv, dataset_name: "planets_nasa_factsheet.csv", xcol: "a_au", ycol: "period_yr", chart_type: "scatter", logscale: true,
    });
    load(p); dirty = true;
    O.say(msg, "Sample loaded. Check the slope and R², write your results, then save.", "good");
  });

  /* ---------- save, delete, share ---------- */
  function payload() {
    read();
    return { id: cur.id, title: cur.title.trim(), question: cur.question, hypothesis: cur.hypothesis, methodology: cur.methodology, observations: cur.observations, results: cur.results, status: cur.status, dataset: cur.dataset || "", dataset_name: cur.dataset_name || "", xcol: cur.xcol || "", ycol: cur.ycol || "", chart_type: cur.chart_type, logscale: !!cur.logscale };
  }
  function lock(on) { busy = on; ["st-save", "st-delete", "st-public", "st-private", "st-confirm-yes"].forEach(function (id) { $(id).disabled = on; }); }
  function handle(res, okText) {
    if (res && res.outcome === "refused") { O.say(msg, res.refusal || "That wasn't allowed.", "bad"); return false; }
    if (res && res.outcome === "saved") { O.say(msg, okText, "good"); return true; }
    O.say(msg, "Something went wrong. Try again.", "bad"); return false;
  }
  function save() {
    var p = payload();
    if (!p.title) { O.say(msg, "Give the project a title first.", "bad"); $("st-title").focus(); return Promise.resolve(false); }
    lock(true);
    return O.api.run("save_project", p).then(function (res) {
      var ok = handle(res, "Saved “" + p.title + "”.");
      if (ok) { cur.isNew = false; dirty = false; $("st-editor-h").textContent = "Editing: " + p.title; renderList(); }
      return ok;
    }, function (e) { O.say(msg, O.api.explain(e), "bad"); return false; }).then(function (ok) { lock(false); return ok; });
  }
  $("st-save").addEventListener("click", save);
  $("st-delete").addEventListener("click", function () {
    if (cur.isNew) { load(blank()); O.say(msg, "Draft cleared."); return; }
    $("st-confirm").hidden = false; $("st-confirm-no").focus();
  });
  $("st-confirm-no").addEventListener("click", function () { $("st-confirm").hidden = true; });
  $("st-confirm-yes").addEventListener("click", function () {
    lock(true);
    var title = cur.title;
    O.api.run("delete_project", { id: cur.id }).then(function (res) { if (handle(res, "Deleted “" + title + "”.")) load(blank()); }, function (e) { O.say(msg, O.api.explain(e), "bad"); }).then(function () { lock(false); $("st-confirm").hidden = true; });
  });
  function shareUI() {
    var pub = cur.visibility === "public";
    $("st-public").setAttribute("aria-pressed", pub ? "true" : "false");
    $("st-private").setAttribute("aria-pressed", pub ? "false" : "true");
    $("st-share-note").textContent = pub ? "Public in the Observatory as " + (cur.display_name || "you") + ". Send a share link so others can read it too." : "Private projects are visible only to you.";
  }
  function setVis(vis) {
    var name = $("st-display").value.trim();
    if (vis === "public" && !name) { O.say(msg, "Add a display name to publish.", "bad"); $("st-display").focus(); return; }
    var first = (cur.isNew || dirty) ? save() : Promise.resolve(true);
    first.then(function (ok) {
      if (!ok) return;
      lock(true);
      return O.api.run("set_visibility", { id: cur.id, visibility: vis, display_name: name }).then(function (res) {
        if (handle(res, vis === "public" ? "Published to the Observatory as " + name + "." : "Project is private again.")) { cur.visibility = vis; cur.display_name = name; shareUI(); renderList(); }
      }, function (e) { O.say(msg, O.api.explain(e), "bad"); }).then(function () { lock(false); });
    });
  }
  $("st-public").addEventListener("click", function () { setVis("public"); });
  $("st-private").addEventListener("click", function () { setVis("private"); });

  /* ---------- export ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function fname(ext) { return ((cur.title || "orbit-project").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "orbit-project") + "." + ext; }
  var SECTIONS = [["question", "Question"], ["hypothesis", "Hypothesis"], ["methodology", "Methodology"], ["observations", "Observations"], ["results", "Results"]];
  $("st-export-md").addEventListener("click", function () {
    read();
    var md = "# " + (cur.title || "Untitled project") + "\n\n*ORBIT research report · Status: " + STATUS[cur.status] + " · " + new Date().toISOString().slice(0, 10) + "*\n\n";
    SECTIONS.forEach(function (s) { md += "## " + s[1] + "\n\n" + (cur[s[0]] || "_Not written yet._") + "\n\n"; });
    if (ds) {
      md += "## Data\n\nDataset: " + (cur.dataset_name || "uploaded CSV") + " (" + ds.rows.length + " rows). Chart: " + cur.chart_type + " of " + (cur.chart_type === "histogram" ? cur.xcol : cur.ycol + " against " + cur.xcol) + (cur.logscale ? ", log axes" : "") + ".\n\n| Statistic | Value |\n|---|---|\n";
      statsList(cur, ds).forEach(function (r) { md += "| " + r[0] + " | " + r[1].replace(/\|/g, "\\|") + " |\n"; });
    }
    md += "\n---\nMade with ORBIT Universe Lab.\n";
    O.download(fname("md"), md, "text/markdown");
    O.say(msg, "Markdown report downloaded.", "good");
  });
  $("st-export-html").addEventListener("click", function () {
    read();
    var img = chart && !$("st-chart-fig").hidden ? chart.toBase64Image("image/png", 1) : "";
    var rows = ds ? statsList(cur, ds).map(function (r) { return "<tr><th>" + esc(r[0]) + "</th><td>" + esc(r[1]) + "</td></tr>"; }).join("") : "";
    var html = "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>" + esc(cur.title || "ORBIT report") + "</title>" +
      "<style>body{font:16px/1.5 system-ui,sans-serif;max-width:760px;margin:40px auto;padding:0 20px;color:#1d1d1f}h1{font-weight:600;margin-bottom:4px}h2{font-size:18px;margin-top:28px;border-top:1px solid #ddd;padding-top:16px}.meta{color:#666}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:8px;border-bottom:1px solid #eee}img{max-width:100%;background:#0b1126;border-radius:12px;padding:12px}p{white-space:pre-wrap}</style></head><body>" +
      "<h1>" + esc(cur.title || "Untitled project") + "</h1><p class=\"meta\">ORBIT research report · Status: " + esc(STATUS[cur.status]) + " · " + new Date().toISOString().slice(0, 10) + "</p>" +
      SECTIONS.map(function (s) { return "<h2>" + s[1] + "</h2><p>" + (esc(cur[s[0]]) || "<em>Not written yet.</em>") + "</p>"; }).join("") +
      (ds ? "<h2>Data</h2><p>Dataset: " + esc(cur.dataset_name || "uploaded CSV") + " (" + ds.rows.length + " rows)</p>" + (img ? "<img alt=\"Chart of the data\" src=\"" + img + "\">" : "") + "<table>" + rows + "</table>" : "") +
      "<p class=\"meta\">Made with ORBIT Universe Lab.</p></body></html>";
    O.download(fname("html"), html, "text/html");
    O.say(msg, "HTML report downloaded.", "good");
  });

  /* ---------- Observatory ---------- */
  var omsg = $("obs-msg"), detailChart = null, openId = null, pendingReport = null;
  function gallery() { return (O.api.data && O.api.data.gallery) || []; }
  var filt = { q: "", status: "", sort: "new" };
  function matches(p) {
    if (filt.status && p.status !== filt.status) return false;
    if (!filt.q) return true;
    var hay = [p.title, p.question, p.hypothesis, p.display_name, p.dataset_name, p.results].join(" ").toLowerCase();
    return filt.q.split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; });
  }
  function renderGallery() {
    var g = O.clear($("obs-gallery")), all = gallery(), d = O.api.data || {};
    var items = all.filter(matches);
    if (filt.sort === "comments") items.sort(function (a, b) { return b.comments.length - a.comments.length; });
    else if (filt.sort === "title") items.sort(function (a, b) { return a.title.localeCompare(b.title); });
    var count = $("obs-count");
    if (count) count.textContent = all.length ? (items.length === all.length ? all.length + " project" + (all.length === 1 ? "" : "s") + " in the gallery." : "Showing " + items.length + " of " + all.length + " projects.") : "";
    var rb = $("obs-restore");
    if (rb) { rb.hidden = !d.reportedCount; rb.textContent = "Show " + (d.reportedCount || 0) + " reported project" + (d.reportedCount === 1 ? "" : "s"); }
    if (!all.length) g.appendChild(h("p", { class: "fineprint", style: "grid-column:1/-1", text: "Nothing published yet. Publish a project from the Research Studio and it appears here." }));
    else if (!items.length) g.appendChild(h("p", { class: "fineprint", style: "grid-column:1/-1", text: "No projects match. Try another word or status." }));
    items.forEach(function (p) {
      var acts = [h("button", { class: "btn", type: "button", onclick: function () { openDetail(p.id); } }, "Read and comment (" + p.comments.length + ")")];
      if (p.mine) acts.push(h("button", { class: "btn", type: "button", onclick: function () { var mp = mine().find(function (x) { return x.id === p.id; }); if (mp) { load(mp); O.go("#/studio"); } } }, "Edit"));
      else acts.push(h("button", { class: "btn btn--danger", type: "button", onclick: function () { pendingReport = p.id; renderGallery(); } }, "Report"));
      g.appendChild(h("article", { class: "x-gcard" }, [
        h("div", { class: "x-gcard__meta" }, [h("span", { class: "x-status", "data-s": p.status, text: STATUS[p.status] }), h("span", { text: "by " + p.display_name }), h("span", { text: String(p.published_at || "").slice(0, 10) }),
          p.mine ? h("span", { class: "chip" }, "Yours") : null, p.example ? h("span", { class: "chip" }, "Example") : null]),
        h("h3", { text: p.title }),
        p.question ? h("p", { text: p.question }) : null,
        p.dataset_name ? h("p", { class: "fineprint", text: "Dataset: " + p.dataset_name }) : null,
        h("div", { class: "x-row" }, acts),
        pendingReport === p.id ? h("div", { class: "x-confirm" }, ["Hide this project from your gallery?",
          h("button", { class: "btn", type: "button", onclick: function (e) { report(p.id, e.target); } }, "Yes, hide it"),
          h("button", { class: "btn", type: "button", onclick: function () { pendingReport = null; renderGallery(); } }, "Cancel")]) : null,
      ]));
    });
    if (O.share) O.share.renderShared(g);
    if (openId) openDetail(openId, true);
  }
  function openDetail(id, quiet) {
    var p = gallery().find(function (x) { return x.id === id; }), box = $("obs-detail");
    if (!p) { openId = null; box.hidden = true; return; }
    openId = id;
    var draft = $("obs-comment") ? $("obs-comment").value : "";
    O.clear(box); box.hidden = false;
    box.appendChild(h("div", { class: "x-row", style: "justify-content:space-between" }, [h("h3", { text: p.title, style: "margin:0" }), h("button", { class: "x-close", type: "button", "aria-label": "Close project", onclick: function () { openId = null; box.hidden = true; } }, "×")]));
    box.appendChild(h("p", { class: "fineprint", text: "By " + p.display_name + " · " + STATUS[p.status] + " · published " + String(p.published_at || "").slice(0, 10) }));
    SECTIONS.forEach(function (s) { if (p[s[0]]) box.appendChild(h("div", null, [h("p", { style: "font-weight:500", text: s[1] }), h("p", { class: "sub", style: "white-space:pre-wrap", text: p[s[0]] })])); });
    if (p.dataset && p.xcol) {
      var pds = parseCSV(p.dataset);
      var fig = h("figure", { class: "chart" }, [h("figcaption", { class: "chart__cap" }, [p.chart_type === "histogram" ? "Distribution of " + p.xcol : p.ycol + " against " + p.xcol, h("small", { text: (p.dataset_name || "Shared data") + (p.logscale ? " · log axes" : "") })]), h("div", { class: "chart__canvas" }, h("canvas", { id: "obs-chart", role: "img", "aria-label": "Chart of the project's data" }))]);
      box.appendChild(fig);
      detailChart = drawChart($("obs-chart"), detailChart, p, pds);
      var ro = h("div", { class: "x-readouts" });
      statsList(p, pds).forEach(function (r) { ro.appendChild(h("div", { class: "x-readout" }, [h("span", { text: r[0] }), h("b", { text: r[1] })])); });
      box.appendChild(ro);
    }
    box.appendChild(h("h3", { text: "Comments (" + p.comments.length + ")" }));
    var ul = h("ul", { class: "x-comments" });
    p.comments.forEach(function (c) {
      ul.appendChild(h("li", null, [h("b", { text: c.author + " · " + String(c.created_at).slice(0, 10) }), c.body,
        c.mine ? h("button", { class: "btn btn--danger", type: "button", style: "margin-top:6px", onclick: function () { O.api.run("delete_comment", { project_id: p.id, id: c.id }).then(function () { O.say(omsg, "Comment deleted."); }); } }, "Delete") : null]));
    });
    if (!p.comments.length) ul.appendChild(h("li", { class: "sub" }, "No comments yet."));
    box.appendChild(ul);
    var ta = h("textarea", { class: "x-textarea", id: "obs-comment", maxlength: "1000", placeholder: "Ask a question or suggest a next step" });
    ta.value = draft;
    var who = h("input", { class: "x-input", id: "obs-name", maxlength: "40", placeholder: "Your name", autocomplete: "nickname" });
    who.value = (O.api.name) || "";
    var btn = h("button", { class: "x-cta", type: "button" }, "Post comment");
    function post() {
      var body = ta.value.trim();
      if (!body) { O.say(omsg, "Write a comment first.", "bad"); ta.focus(); return; }
      btn.disabled = true;
      O.api.run("add_comment", { id: O.uid("c").toLowerCase(), project_id: p.id, body: body, author: who.value.trim() }).then(function (res) {
        if (res.outcome === "refused") O.say(omsg, res.refusal, "bad");
        else { O.say(omsg, "Comment posted.", "good"); ta.value = ""; }
      }, function (e) { O.say(omsg, O.api.explain(e), "bad"); }).then(function () { btn.disabled = false; });
    }
    btn.addEventListener("click", post);
    ta.addEventListener("keydown", function (e) { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); post(); } });
    box.appendChild(h("div", { class: "x-field" }, [h("label", { for: "obs-name" }, "Name shown with your comment"), who]));
    box.appendChild(h("div", { class: "x-field" }, [h("label", { for: "obs-comment" }, "Add a comment"), ta, h("small", { text: "Ctrl + Enter to post." })]));
    box.appendChild(btn);
    if (!quiet) { box.focus({ preventScroll: true }); box.scrollIntoView({ behavior: O.settings.still ? "auto" : "smooth", block: "start" }); }
  }
  function report(id, el) {
    el.disabled = true;
    O.api.run("report_project", { project_id: id }).then(function (res) {
      if (res.outcome === "refused") O.say(omsg, res.refusal, "bad");
      else { O.say(omsg, "Hidden from your gallery. Use Show reported projects to bring it back.", "good"); if (openId === id) { openId = null; $("obs-detail").hidden = true; } }
    }, function (e) { O.say(omsg, O.api.explain(e), "bad"); }).then(function () { pendingReport = null; renderGallery(); });
  }
  function moderate(id, hide) {
    O.api.run("moderate", { project_id: id, hidden: hide }).then(function (res) {
      if (res.outcome === "refused") O.say(omsg, res.refusal, "bad"); else O.say(omsg, hide ? "Hidden from everyone but you." : "Visible again; its reports were cleared.", "good");
    }, function (e) { O.say(omsg, O.api.explain(e), "bad"); });
  }
  $("obs-q").addEventListener("input", function (e) { filt.q = e.target.value.trim().toLowerCase(); renderGallery(); });
  $("obs-status").addEventListener("change", function (e) { filt.status = e.target.value; renderGallery(); });
  $("obs-sort").addEventListener("change", function (e) { filt.sort = e.target.value; renderGallery(); });
  $("obs-restore").addEventListener("click", function () { O.api.run("clear_reports", {}).then(function () { O.say(omsg, "Reported projects are back in your gallery.", "good"); }); });
  Object.assign(O.studio, {
    open: function (p) { load(p); }, blank: blank, current: payload, mine: mine, exoCSV: exoCSV, EXO_NAME: EXO_NAME,
    isDirty: function () { return dirty; }, markDirty: function () { dirty = true; }, msg: msg, refreshGallery: function () { renderGallery(); },
  });

  O.on("data", function () { renderList(); renderGallery(); });
  O.on("data-error", function (t) { O.say(msg, t, "bad"); O.say(omsg, t, "bad"); });
  load(blank());
  renderGallery();
})();
