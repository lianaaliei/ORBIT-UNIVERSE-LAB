/* ORBIT storage: browser store for projects, Observatory and progress, JSON backup, share links and files, Shared with me, project ideas. */
(function () {
  "use strict";
  var O = window.ORBIT, h = O.h, $ = O.$, S = O.studio;
  var msg = $("studio-msg"), omsg = $("obs-msg");
  var STATUSES = ["idea", "in_progress", "done"], CHARTS = ["scatter", "line", "histogram"];
  var SHARE_MAX = 50000, DATA_MAX = 120000;
  if (O.lz && !window.LZString) window.LZString = { compressToEncodedURIComponent: O.lz.compress, decompressFromEncodedURIComponent: O.lz.decompress };
  var LZ = window.LZString;

  /* ---------- local store: everything lives in this browser (localStorage, else memory) ---------- */
  var KEY = "orbit-store-v1", storageOK = false;
  var mem = { projects: [], progress: [], shared: [], comments: {}, reports: [], examples: [], name: "", seeded: false };
  try {
    localStorage.setItem("orbit-probe", "1"); localStorage.removeItem("orbit-probe"); storageOK = true;
    var raw = localStorage.getItem(KEY);
    if (raw) {
      var d = JSON.parse(raw);
      if (d && typeof d === "object") {
        ["projects", "progress", "shared", "reports", "examples"].forEach(function (k) { if (Array.isArray(d[k])) mem[k] = d[k]; });
        if (d.comments && typeof d.comments === "object") mem.comments = d.comments;
        if (typeof d.name === "string") mem.name = d.name;
        mem.seeded = !!d.seeded;
      }
    }
  } catch (e) { storageOK = false; }
  function persist() {
    if (!storageOK) return;
    try { localStorage.setItem(KEY, JSON.stringify(mem)); }
    catch (e) { storageOK = false; chip(); O.say(msg, "This browser stopped saving. Export all (JSON) to keep your work.", "bad"); }
  }
  function now() { return new Date().toISOString(); }
  function str(v, n) { return String(v == null ? "" : v).slice(0, n); }
  function normalize(p, freshId) {
    p = p || {};
    var id = !freshId && /^[a-z0-9-]{1,64}$/.test(String(p.id || "")) ? p.id : O.uid("p").toLowerCase().replace(/[^a-z0-9-]/g, "");
    var ds = typeof p.dataset === "string" && p.dataset.length <= DATA_MAX ? p.dataset : "";
    return {
      id: id, title: str(p.title, 140).trim(), question: str(p.question, 2000), hypothesis: str(p.hypothesis, 2000), methodology: str(p.methodology, 4000),
      observations: str(p.observations, 4000), results: str(p.results, 4000), status: STATUSES.indexOf(p.status) >= 0 ? p.status : "idea",
      dataset: ds, dataset_name: ds ? str(p.dataset_name, 120) : "", xcol: ds ? str(p.xcol, 120) : "", ycol: ds ? str(p.ycol, 120) : "",
      chart_type: CHARTS.indexOf(p.chart_type) >= 0 ? p.chart_type : "scatter", logscale: !!p.logscale, dataset_omitted: !!p.dataset_omitted,
    };
  }

  /* Two worked examples so the Observatory is never empty; both use real data and can be hidden with Report. */
  function seed() {
    if (mem.seeded) return;
    mem.seeded = true;
    var t = "2026-12-19T09:00:00.000Z";
    mem.examples = [
      {
        id: "example-kepler-third-law", title: "Does Kepler's third law hold for our planets?",
        question: "Is a planet's orbital period squared proportional to its distance from the Sun cubed?",
        hypothesis: "If T² ∝ a³, then log T against log a is a straight line with slope 1.5.",
        methodology: "Semi-major axes and periods from the NASA planetary fact sheets. Plot period against distance on log axes and fit a straight line.",
        observations: "All eight planets fall on one straight line, from Mercury at 0.39 AU to Neptune at 30 AU.",
        results: "The fitted slope is 1.50 with R² = 1.000, exactly what Kepler's third law predicts.",
        status: "done", dataset_name: "planets_nasa_factsheet.csv", xcol: "a_au", ycol: "period_yr", chart_type: "scatter", logscale: true,
        dataset: "planet,a_au,period_yr\nMercury,0.387,0.241\nVenus,0.723,0.615\nEarth,1.000,1.000\nMars,1.524,1.881\nJupiter,5.203,11.86\nSaturn,9.537,29.45\nUranus,19.19,84.02\nNeptune,30.07,164.8",
        display_name: "ORBIT examples", visibility: "public", published_at: t, created_at: t, updated_at: t, example: true,
      },
      {
        id: "example-discovery-years", title: "How fast are we finding new worlds?",
        question: "How has the number of exoplanets discovered each year changed?",
        hypothesis: "Discoveries jump after space telescopes like Kepler (2009) and TESS (2018) start work.",
        methodology: "A histogram of discovery year for the nearest well-measured exoplanets in the NASA Exoplanet Archive.",
        observations: "Almost none before 2010, then a steady flow that peaks in the late 2010s.",
        results: "", status: "in_progress", dataset_name: "nasa_exoplanets_pscomppars_2026-12-19.csv", xcol: "disc_year", ycol: "", chart_type: "histogram", logscale: false,
        dataset: S && S.exoCSV ? S.exoCSV() : "",
        display_name: "ORBIT examples", visibility: "public", published_at: "2026-12-19T08:00:00.000Z", created_at: t, updated_at: t, example: true,
      },
    ];
    persist();
  }
  seed();

  function withComments(p, mine) {
    var o = Object.assign({}, p);
    o.mine = !!mine;
    o.comments = (mem.comments[p.id] || []).slice();
    return o;
  }
  function localData() {
    var ps = mem.projects.slice().sort(function (a, b) { return String(b.updated_at).localeCompare(String(a.updated_at)); });
    var pub = mem.projects.filter(function (p) { return p.visibility === "public"; }).map(function (p) { return withComments(p, true); })
      .concat(mem.examples.map(function (p) { return withComments(p, false); }))
      .filter(function (p) { return mem.reports.indexOf(p.id) < 0; })
      .sort(function (a, b) { return String(b.published_at || "").localeCompare(String(a.published_at || "")); });
    return {
      me: { name: mem.name, isOwner: false },
      myProjects: ps.map(function (p) { return Object.assign({}, p); }),
      gallery: pub, reportedCount: mem.reports.length, progress: mem.progress.slice(), local: true,
    };
  }
  function ok() { var d = localData(); api.data = d; O.emit("data", d); chip(); return Promise.resolve({ outcome: "saved", data: d }); }
  function refuse(t) { return Promise.resolve({ outcome: "refused", refusal: t }); }
  function find(id) { return mem.projects.find(function (x) { return x.id === id; }) || mem.examples.find(function (x) { return x.id === id; }); }
  function localRun(action, input) {
    input = input || {};
    if (action === "save_project") {
      var p = normalize(input);
      if (!p.title) return refuse("Give the project a title first.");
      if (input.dataset && String(input.dataset).length > DATA_MAX) return refuse("That dataset is too large to save. Keep it under 120 KB.");
      var old = mem.projects.find(function (x) { return x.id === p.id; });
      delete p.dataset_omitted;
      p.visibility = old ? old.visibility || "private" : "private";
      p.display_name = old ? old.display_name || "" : "";
      p.published_at = old ? old.published_at || null : null;
      p.created_at = old ? old.created_at : now(); p.updated_at = now();
      mem.projects = mem.projects.filter(function (x) { return x.id !== p.id; }).concat([p]);
      persist(); return ok();
    }
    if (action === "delete_project") {
      mem.projects = mem.projects.filter(function (x) { return x.id !== input.id; });
      delete mem.comments[input.id];
      persist(); return ok();
    }
    if (action === "set_progress") {
      var item = str(input.item, 80);
