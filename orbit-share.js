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
      mem.progress = mem.progress.filter(function (i) { return i !== item; });
      if (input.done) mem.progress.push(item);
      persist(); return ok();
    }
    if (action === "set_visibility") {
      var proj = mem.projects.find(function (x) { return x.id === input.id; });
      if (!proj) return refuse("Save the project before publishing it.");
      var vis = input.visibility === "public" ? "public" : "private";
      var name = str(input.display_name, 40).trim();
      if (vis === "public" && !name) return refuse("Add a display name to publish to the Observatory.");
      proj.visibility = vis; proj.display_name = name || proj.display_name || "";
      if (vis === "public") { proj.published_at = proj.published_at || now(); mem.name = name; }
      persist(); return ok();
    }
    if (action === "add_comment") {
      var body = str(input.body, 1000).trim();
      if (!body) return refuse("Write a comment first.");
      var target = find(input.project_id);
      if (!target || target.visibility !== "public") return refuse("This project is no longer in the Observatory.");
      var author = str(input.author, 40).trim() || mem.name || "Stargazer";
      if (input.author) mem.name = author;
      (mem.comments[target.id] = mem.comments[target.id] || []).push({ id: str(input.id, 64) || O.uid("c").toLowerCase(), author: author, body: body, created_at: now(), mine: true });
      persist(); return ok();
    }
    if (action === "delete_comment") {
      var list = mem.comments[input.project_id] || [];
      mem.comments[input.project_id] = list.filter(function (c) { return c.id !== input.id; });
      persist(); return ok();
    }
    if (action === "report_project") {
      if (mem.reports.indexOf(input.project_id) < 0) mem.reports.push(str(input.project_id, 64));
      persist(); return ok();
    }
    if (action === "clear_reports") { mem.reports = []; persist(); return ok(); }
    return refuse("That action isn't available.");
  }

  /* ---------- the API: always this browser ---------- */
  var base = O.api;
  var api = {
    data: null,
    get available() { return true; },
    get mode() { return storageOK ? "device" : "memory"; },
    get name() { return mem.name; },
    load: function () { return ok(); },
    run: function (action, input) { return localRun(action, input); },
    explain: base.explain,
  };
  O.api = api;

  function chip() {
    var c = $("st-save-state"), m = api.mode;
    c.textContent = m === "device" ? "Saved in this browser" : "Not saved, export to keep";
    c.classList.toggle("chip--solid", m === "memory");
    if (O.studio.refreshGallery) O.studio.refreshGallery();
  }

  /* ---------- files ---------- */
  function slug(t) { return (String(t || "orbit-project").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60)) || "orbit-project"; }
  function readFile(input, cb) {
    var f = input.files && input.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () { input.value = ""; var d; try { d = JSON.parse(String(r.result)); } catch (e) { cb(null, f.name); return; } cb(d, f.name); };
    r.readAsText(f);
  }
  function projectFile(p) { return JSON.stringify({ orbit: "project", version: 1, exported_at: now(), project: p }, null, 2); }
  function downloadProject(p) { O.download(slug(p.title) + ".orbit.json", projectFile(p), "application/json"); }

  $("st-export-all").addEventListener("click", function () {
    var d = api.data || {};
    var out = { orbit: "projects", version: 1, exported_at: now(), projects: (S.mine() || []).map(function (p) { return normalize(p); }), progress: (d.progress || []).slice(), shared: mem.shared.slice() };
    O.download("orbit-backup-" + now().slice(0, 10) + ".json", JSON.stringify(out, null, 2), "application/json");
    O.say(msg, "Exported " + out.projects.length + " project" + (out.projects.length === 1 ? "" : "s") + " and your Learn progress.", "good");
  });
  $("st-import").addEventListener("click", function () { $("st-import-file").click(); });
  $("st-import-file").addEventListener("change", function (e) {
    readFile(e.target, function (d, name) { if (!d) { O.say(msg, name + " isn't valid JSON.", "bad"); return; } importAll(d); });
  });
  function importAll(d) {
    var list = Array.isArray(d) ? d : d.orbit === "project" ? [d.project] : Array.isArray(d.projects) ? d.projects : d.title ? [d] : [];
    var prog = Array.isArray(d.progress) ? d.progress.filter(function (i) { return typeof i === "string"; }) : [];
    if (Array.isArray(d.shared)) { d.shared.forEach(function (s) { if (s && s.project) addShared(s.project, s.source || "file", true); }); persist(); }
    if (!list.length && !prog.length) { O.say(msg, "No ORBIT projects found in that file.", "bad"); return; }
    var saved = 0, failed = 0, btn = $("st-import"); btn.disabled = true;
    O.say(msg, "Importing…");
    var chain = Promise.resolve();
    list.forEach(function (p) {
      chain = chain.then(function () {
        var n = normalize(p); delete n.dataset_omitted;
        if (!n.title) { failed++; return; }
        return api.run("save_project", n).then(function (res) { if (res && res.outcome === "saved") saved++; else failed++; }, function () { failed++; });
      });
    });
    var have = ((api.data && api.data.progress) || []);
    prog.filter(function (i) { return have.indexOf(i) < 0; }).forEach(function (i) {
      chain = chain.then(function () { return api.run("set_progress", { item: i, done: true }).catch(function () {}); });
    });
    chain.then(function () {
      btn.disabled = false;
      O.say(msg, "Imported " + saved + " project" + (saved === 1 ? "" : "s") + (prog.length ? " and Learn progress" : "") + (failed ? ". " + failed + " couldn't be saved." : "."), failed ? "bad" : "good");
    });
  }

  /* ---------- share links ---------- */
  function sharePayload() {
    var p = S.current();
    if (!p.title) return null;
    var n = normalize(p);
    if (n.dataset.length > SHARE_MAX) { n.dataset = ""; n.dataset_omitted = true; n.xcol = n.ycol = ""; }
    return n;
  }
  function encode(p) {
    var q = Object.assign({}, p); delete q.id;
    return LZ.compressToEncodedURIComponent(JSON.stringify({ v: 1, p: q }));
  }
  function decode(code) {
    try { var o = JSON.parse(LZ.decompressFromEncodedURIComponent(code)); return o && o.p && o.p.title ? normalize(o.p, true) : null; } catch (e) { return null; }
  }
  $("st-share-link").addEventListener("click", function () {
    var p = sharePayload();
    if (!p) { O.say(msg, "Give the project a title first.", "bad"); $("st-title").focus(); return; }
    var url = location.href.split("#")[0] + "#share=" + encode(p);
    try { history.replaceState(null, "", url); } catch (e) { /* frame may block it */ }
    var out = $("st-share-out"), field = $("st-share-url"), hint = $("st-share-hint");
    out.hidden = false; field.value = url;
    var note = p.dataset_omitted ? " The dataset is over 50 KB, so the link carries the write-up only; send the .orbit.json file for the data." : "";
    function done(copied) {
      hint.textContent = (copied ? "Copied. " : "Select the link to copy it. ") + "Anyone who opens it sees a read-only copy, no account needed." + note;
      O.say(msg, copied ? "Share link copied." : "Share link ready below.", "good");
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { done(true); }, function () { field.select(); var c = false; try { c = document.execCommand("copy"); } catch (e) {} done(c); });
    else { field.select(); var c = false; try { c = document.execCommand("copy"); } catch (e) {} done(c); }
  });
  $("st-share-url").addEventListener("focus", function (e) { e.target.select(); });
  $("st-download-orbit").addEventListener("click", function () {
    var p = S.current();
    if (!p.title) { O.say(msg, "Give the project a title first.", "bad"); $("st-title").focus(); return; }
    var n = normalize(p); delete n.dataset_omitted;
    downloadProject(n); O.say(msg, "Downloaded " + slug(n.title) + ".orbit.json.", "good");
  });
  $("st-open-file").addEventListener("click", function () { $("st-open-input").click(); });
  $("st-open-input").addEventListener("change", function (e) {
    readFile(e.target, function (d, name) {
      if (!d) { O.say(msg, name + " isn't valid JSON.", "bad"); return; }
      if (d.orbit === "projects" || Array.isArray(d)) { importAll(d); return; }
      var p = normalize(d.orbit === "project" ? d.project : d, true);
      if (!p.title) { O.say(msg, "No ORBIT project found in " + name + ".", "bad"); return; }
      addShared(p, "file"); openViewer(p);
    });
  });

  /* ---------- Shared with me ---------- */
  function addShared(p, source, quiet) {
    var key = p.title + "|" + p.question.slice(0, 80);
    mem.shared = mem.shared.filter(function (s) { return s.key !== key; });
    mem.shared.unshift({ key: key, sid: O.uid("s").toLowerCase(), source: source, received_at: now(), project: p });
    mem.shared = mem.shared.slice(0, 50);
    if (!quiet) { persist(); if (S.refreshGallery) S.refreshGallery(); }
  }
  function renderShared(g) {
    g.appendChild(h("div", { style: "grid-column:1/-1" }, [
      h("h3", { text: "Shared with me" }),
      h("p", { class: "fineprint", text: "Projects you opened from share links or .orbit.json files, kept " + (storageOK ? "in this browser." : "for this visit.") }),
    ]));
    if (!mem.shared.length) { g.appendChild(h("p", { class: "fineprint", style: "grid-column:1/-1", text: "Nothing shared with you yet. Open a share link, or use Open file in the Research Studio." })); return; }
    mem.shared.forEach(function (s) {
      var p = s.project;
      g.appendChild(h("article", { class: "x-gcard" }, [
        h("div", { class: "x-gcard__meta" }, [h("span", { class: "x-status", "data-s": p.status, text: { idea: "Idea", in_progress: "In progress", done: "Done" }[p.status] }), h("span", { text: (s.source === "link" ? "From a link" : "From a file") + " · " + String(s.received_at).slice(0, 10) })]),
        h("h3", { text: p.title }),
        p.question ? h("p", { text: p.question }) : null,
        p.dataset_name ? h("p", { class: "fineprint", text: "Dataset: " + p.dataset_name }) : null,
        h("div", { class: "x-row" }, [
          h("button", { class: "btn", type: "button", onclick: function () { openViewer(p); } }, "Open"),
          h("button", { class: "btn btn--danger", type: "button", onclick: function () { mem.shared = mem.shared.filter(function (x) { return x.sid !== s.sid; }); persist(); S.refreshGallery(); O.say(omsg, "Removed “" + p.title + "”."); } }, "Remove"),
        ]),
      ]));
    });
  }
  O.share = { renderShared: renderShared };

  /* ---------- read-only viewer ---------- */
  var vChart = null;
  var SECTIONS = [["question", "Question"], ["hypothesis", "Hypothesis"], ["methodology", "Method"], ["observations", "Observations"], ["results", "Results"]];
  function closeViewer() { var b = $("sh-viewer"); b.hidden = true; if (vChart) { vChart.destroy(); vChart = null; } O.clear(b); }
  function openViewer(p) {
    if (O.route.view !== "studio") O.go("#/studio");
    setTimeout(function () { renderViewer(p); }, 60);
  }
  function renderViewer(p) {
    var box = $("sh-viewer");
    if (vChart) { vChart.destroy(); vChart = null; }
    O.clear(box); box.hidden = false;
    box.appendChild(h("div", { class: "x-row", style: "justify-content:space-between" }, [h("span", { class: "x-label x-label--real" }, "Shared project · read-only"), h("button", { class: "x-close", type: "button", "aria-label": "Close shared project", onclick: closeViewer }, "×")]));
    box.appendChild(h("h3", { text: p.title }));
    SECTIONS.forEach(function (s) { if (p[s[0]]) box.appendChild(h("div", null, [h("p", { style: "font-weight:500", text: s[1] }), h("p", { class: "sub", style: "white-space:pre-wrap", text: p[s[0]] })])); });
    if (p.dataset && p.xcol) {
      var pds = S.parseCSV(p.dataset);
      box.appendChild(h("figure", { class: "chart" }, [h("figcaption", { class: "chart__cap" }, [p.chart_type === "histogram" ? "Distribution of " + p.xcol : p.ycol + " against " + p.xcol, h("small", { text: (p.dataset_name || "Shared data") + (p.logscale ? " · log axes" : "") })]), h("div", { class: "chart__canvas" }, h("canvas", { id: "sh-chart", role: "img", "aria-label": "Chart of the shared project's data" }))]));
      vChart = S.drawChart($("sh-chart"), null, p, pds);
      var ro = h("div", { class: "x-readouts" });
      S.statsList(p, pds).forEach(function (r) { ro.appendChild(h("div", { class: "x-readout" }, [h("span", { text: r[0] }), h("b", { text: r[1] })])); });
      box.appendChild(ro);
    } else if (p.dataset_omitted) box.appendChild(h("p", { class: "fineprint", text: "The dataset was over 50 KB, so the link carries the write-up only." }));
    var imp = h("button", { class: "x-cta", type: "button" }, "Import to my Studio");
    imp.addEventListener("click", function () {
      imp.disabled = true;
      var n = normalize(p, true); delete n.dataset_omitted;
      api.run("save_project", n).then(function (res) {
        if (res && res.outcome === "saved") {
          var mine = (S.mine() || []).find(function (x) { return x.id === n.id; }) || n;
          S.open(Object.assign({}, mine, { isNew: false })); closeViewer();
          O.say(msg, "Imported “" + n.title + "” to your Studio.", "good");
          $("st-editor").scrollIntoView({ behavior: O.settings.still ? "auto" : "smooth" });
        } else { O.say(msg, (res && res.refusal) || "Couldn't import that project.", "bad"); imp.disabled = false; }
      }, function (e) { O.say(msg, api.explain(e), "bad"); imp.disabled = false; });
    });
    box.appendChild(h("div", { class: "x-row" }, [imp, h("button", { class: "btn", type: "button", onclick: function () { downloadProject(Object.assign({}, p)); } }, "Download .orbit.json"), h("button", { class: "btn", type: "button", onclick: closeViewer }, "Close")]));
    box.focus({ preventScroll: true });
    box.scrollIntoView({ behavior: O.settings.still ? "auto" : "smooth", block: "start" });
  }
  function checkHash() {
    var m = /[#&]share=([^&]+)/.exec(location.hash || "");
    if (!m) return;
    var p = decode(m[1]);
    if (!p) { O.go("#/studio"); setTimeout(function () { O.say(msg, "That share link is damaged or incomplete. Ask for it again, or for the .orbit.json file.", "bad"); }, 80); return; }
    addShared(p, "link"); openViewer(p);
  }
  window.addEventListener("hashchange", checkHash);

  /* ---------- project ideas ---------- */
  var EXO_SRC = "https://exoplanetarchive.ipac.caltech.edu", SILSO = "https://www.sidc.be/SILSO/datafiles", GAIA = "https://gea.esac.esa.int/archive/", SDSS = "https://www.sdss.org", MPC = "https://minorplanetcenter.net";
  var IDEAS = [
    { level: "beginner", bundled: true, title: "Do bigger planets weigh more?", q: "How does an exoplanet's mass grow with its radius?", hyp: "Mass rises with radius, but the slope flattens for gas giants, which are puffed up rather than denser.", m: "Plot planet mass (pl_bmasse) against radius (pl_rade) on log axes. Compare the fitted slope for small and large planets.", ds: "Included: NASA exoplanets (Planetary Systems Composite Parameters)", url: EXO_SRC, x: "pl_rade", y: "pl_bmasse", chart: "scatter", log: true },
    { level: "beginner", bundled: true, title: "How fast are we finding new worlds?", q: "How has the number of exoplanets discovered each year changed?", hyp: "Discoveries jump after space telescopes like Kepler (2009) and TESS (2018) start work.", m: "Make a histogram of discovery year (disc_year). Look for spikes and match them to missions.", ds: "Included: NASA exoplanets (Planetary Systems Composite Parameters)", url: EXO_SRC, x: "disc_year", y: "", chart: "histogram", log: false },
    { level: "intermediate", bundled: true, title: "Do closer planets run hotter?", q: "How does a planet's equilibrium temperature depend on its orbital period?", hyp: "Temperature falls with period as roughly P^(−1/3), since distance grows as P^(2/3) and temperature as distance^(−1/2).", m: "Plot equilibrium temperature (pl_eqt) against orbital period (pl_orbper) on log axes and compare the slope with −0.33. Star temperature adds scatter.", ds: "Included: NASA exoplanets (Planetary Systems Composite Parameters)", url: EXO_SRC, x: "pl_orbper", y: "pl_eqt", chart: "scatter", log: true },
    { level: "beginner", title: "Find the Sun's 11-year cycle", q: "How regularly does the number of sunspots rise and fall?", hyp: "Sunspot numbers peak about every 11 years.", m: "Download yearly mean sunspot numbers, plot them as a line against year, and measure the time between peaks.", ds: "SILSO yearly mean total sunspot number", url: SILSO },
    { level: "intermediate", title: "Do quick solar cycles peak higher?", q: "Is there a link between a solar cycle's length and the height of its peak?", hyp: "Shorter cycles reach higher maximum sunspot numbers.", m: "From the SILSO cycle table, list each cycle's length and maximum. Plot maximum against length and fit a line.", ds: "SILSO solar cycle maxima and minima", url: SILSO },
    { level: "beginner", title: "Build a colour–brightness diagram", q: "Do nearby stars fall into groups when plotted by colour and brightness?", hyp: "Most stars sit on a main sequence, with a smaller group of giants and white dwarfs apart from it.", m: "Query Gaia for stars within 100 pc with good parallaxes. Compute absolute G magnitude and plot it against BP−RP colour.", ds: "Gaia DR3 gaia_source (parallax, phot_g_mean_mag, bp_rp)", url: GAIA },
    { level: "intermediate", title: "Do cluster stars move together?", q: "Do the stars of the Pleiades share a common motion across the sky?", hyp: "Cluster members bunch tightly in proper motion, apart from field stars.", m: "Query Gaia around the Pleiades (RA 56.75°, Dec 24.12°, 2° radius). Plot pmdec against pmra and pick out the clump.", ds: "Gaia DR3 gaia_source (pmra, pmdec, parallax)", url: GAIA },
    { level: "intermediate", title: "Are fainter galaxies farther away?", q: "Do galaxies with higher redshift look fainter?", hyp: "Apparent magnitude rises (gets fainter) with redshift, as Hubble's law predicts.", m: "Pull a few thousand SDSS galaxy spectra with redshift and r-band magnitude. Plot magnitude against redshift and look at the trend and spread.", ds: "SDSS SpecObj and PhotoObj (z, petroMag_r)", url: SDSS },
    { level: "beginner", title: "Spot the gaps in the asteroid belt", q: "Are asteroids spread evenly through the main belt?", hyp: "There are gaps where an asteroid's orbit would resonate with Jupiter's, such as 3:1 near 2.5 AU.", m: "Download orbital elements for numbered asteroids. Make a histogram of semi-major axis from 2 to 3.5 AU and find the dips.", ds: "Minor Planet Center MPCORB orbital elements", url: MPC },
    { level: "intermediate", title: "Which methods find which planets?", q: "Do transit and radial-velocity surveys find different kinds of planets?", hyp: "Transits favour short-period planets; radial velocity finds more massive, longer-period ones.", m: "Download the full Planetary Systems Composite table. Compare period and mass for each discovery method with histograms or a scatter plot.", ds: "NASA Exoplanet Archive Planetary Systems Composite Parameters (full table)", url: EXO_SRC },
  ];
  var level = "all";
  function renderIdeas() {
    var list = O.clear($("st-ideas-list"));
    IDEAS.filter(function (i) { return level === "all" || i.level === level; }).forEach(function (i) {
      list.appendChild(h("article", { class: "x-gcard" }, [
        h("div", { class: "x-gcard__meta" }, [h("span", { class: "x-label x-label--sim" }, i.level === "beginner" ? "Beginner" : "Intermediate"), i.bundled ? h("span", { class: "x-label x-label--real" }, "Data included") : null]),
        h("h3", { text: i.title }),
        h("p", { text: i.q }),
        h("p", { text: "Hypothesis: " + i.hyp }),
        h("p", { text: "Method: " + i.m }),
        h("p", { class: "fineprint" }, ["Data: " + i.ds + " · ", h("a", { class: "link", href: i.url, target: "_blank", rel: "noopener", text: i.url.replace(/^https:\/\//, "").replace(/\/$/, "") })]),
        h("button", { class: "btn", type: "button", style: "justify-self:start", onclick: function () { startIdea(i); } }, "Start this project"),
      ]));
    });
  }
  function startIdea(i) {
    var p = Object.assign(S.blank(), { title: i.title, question: i.q, hypothesis: i.hyp, methodology: i.m + "\n\nData: " + i.ds + " (" + i.url + ")", status: "idea" });
    if (i.bundled) Object.assign(p, { dataset: S.exoCSV(), dataset_name: S.EXO_NAME, xcol: i.x, ycol: i.y || "", chart_type: i.chart, logscale: i.log, status: "in_progress" });
    S.open(p); S.markDirty();
    O.say(msg, i.bundled ? "Project started with the NASA exoplanets loaded. Check the chart, write your results, then save." : "Project started. Download the data from " + i.url.replace(/^https:\/\//, "") + ", upload it as CSV, then save.", "good");
    $("st-editor").scrollIntoView({ behavior: O.settings.still ? "auto" : "smooth" });
  }
  [].forEach.call(document.querySelectorAll("#st-ideas [data-level]"), function (b) {
    b.addEventListener("click", function () {
      level = b.getAttribute("data-level");
      [].forEach.call(document.querySelectorAll("#st-ideas [data-level]"), function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      renderIdeas();
    });
  });
  renderIdeas();
  chip();

  // Runs after ORBIT's own start, which already called O.api.load() on this API.
  function boot() { checkHash(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else setTimeout(boot, 0);
})();
