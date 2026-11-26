/* ORBIT live data: newest NASA exoplanets (browser, then cache, then bundled), NASA APOD, next Moon phases. */
(function () {
  "use strict";
  var O = window.ORBIT, h = O.h, $ = O.$;
  var LS_EXO = "orbit-exo-live", LS_APOD = "orbit-apod", LS_UPDATED = "orbit-live-updated";
  var DAY = 864e5;
  var COLS = ["pl_name", "hostname", "disc_year", "discoverymethod", "pl_orbper", "pl_rade", "pl_bmasse", "pl_eqt", "sy_dist", "st_teff", "st_rad"];
  var ADQL = "select top 1000 " + COLS.join(",") + " from pscomppars where pl_rade is not null and pl_orbper is not null and sy_dist is not null order by sy_dist";
  var TAP = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query=" + encodeURIComponent(ADQL) + "&format=json";
  var APOD = "https://api.nasa.gov/planetary/apod?api_key=DEMO_KEY";
  var BUNDLED_COUNT = (O.exoplanets || []).length;

  function lsGet(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full or blocked */ } }
  function when(iso) {
    var d = new Date(iso);
    return isNaN(d) ? "unknown" : d.toLocaleString([], { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  }
  function timeout(ms) {
    if (!window.AbortController) return { signal: undefined, done: function () {} };
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, ms);
    return { signal: c.signal, done: function () { clearTimeout(t); } };
  }
  function getJSON(url, ms) {
    var to = timeout(ms || 15000);
    return fetch(url, { signal: to.signal, cache: "no-store" }).then(function (r) {
      to.done();
      if (!r.ok) { var e = new Error("HTTP " + r.status); e.status = r.status; throw e; }
      return r.json();
    }, function (e) { to.done(); throw e; });
  }
  function clean(rows) {
    if (!Array.isArray(rows)) return [];
    return rows.filter(function (d) { return d && d.pl_name && d.pl_rade != null && d.pl_orbper != null && d.sy_dist != null; });
  }
  function fromTable(t) {
    if (!t || !Array.isArray(t.cols) || !Array.isArray(t.rows)) return [];
    return t.rows.map(function (r) { var o = {}; t.cols.forEach(function (c, i) { o[c] = r[i]; }); return o; });
  }

  /* ---------- status line ---------- */
  function stampUpdated(iso) {
    var el = $("live-updated");
    el.textContent = when(iso);
    el.setAttribute("datetime", iso);
    lsSet(LS_UPDATED, iso);
  }
  function showExo(rows, label, live) {
    O.setExoplanets && O.setExoplanets(rows);
    O.emit("exo-updated", O.exoplanets || rows);
    var n = (O.exoplanets || rows).length;
    $("live-count").textContent = n.toLocaleString("en-US");
    $("live-count-label").textContent = live ? "Exoplanets, live from NASA" : "Real exoplanets from NASA";
    $("exo-total").textContent = n.toLocaleString("en-US");
    var src = $("live-source");
    src.textContent = label;
    src.className = "x-label " + (live ? "x-label--real" : "x-label--art");
  }

  /* ---------- exoplanets: direct, then cache, then bundled ---------- */
  // data/exoplanets.json is refreshed every day by the site's scheduled updater (scripts/update_data.py).
  function viaBackend() {
    return getJSON("data/exoplanets.json?d=" + new Date().toISOString().slice(0, 13), 15000).then(function (f) {
      var rows = clean(f && f.rows);
      if (!rows.length) throw new Error("no rows");
      return { rows: rows, fetched_at: f.fetched_at, via: "site" };
    });
  }
  // NASA's TAP server sends no CORS headers, so a browser fetch always fails; it's only tried
  // if a future check finds the server allowing it (window.ORBIT_TAP_CORS = true).
  function direct() {
    if (!window.ORBIT_TAP_CORS) return Promise.reject(new Error("TAP blocks browser requests"));
    return getJSON(TAP, 20000).then(function (rows) {
      rows = clean(rows);
      if (!rows.length) throw new Error("empty");
      return { rows: rows, fetched_at: new Date().toISOString(), via: "browser" };
    });
  }
  var busy = false;
  function refreshExo(force) {
    var backendCopy = null;
    return viaBackend(force).then(function (r) {
      backendCopy = r;
      return r;
    }, function () { return direct(); }).then(function (r) {
      lsSet(LS_EXO, r);
      showExo(r.rows, "NASA Exoplanet Archive, updated " + when(r.fetched_at), true);
      return true;
    }).catch(function () {
      var c = backendCopy || lsGet(LS_EXO);
      if (c && c.rows && c.rows.length) {
        showExo(clean(c.rows), "Cached copy from " + when(c.fetched_at) + " (NASA unreachable)", false);
      } else {
        showExo([], "NASA Exoplanet Archive extract, 2026-12-19", false);
        $("live-count").textContent = BUNDLED_COUNT.toLocaleString("en-US");
        $("exo-total").textContent = BUNDLED_COUNT.toLocaleString("en-US");
      }
      return false;
    });
  }

  /* ---------- APOD ---------- */
  function drawApod(a, note) {
    var body = O.clear($("apod-body"));
    $("apod-h").textContent = a.title || "Astronomy Picture of the Day";
    if (a.media_type === "image" && a.url) {
      body.appendChild(h("figure", { class: "x-apod__media" }, h("img", { src: a.url, alt: a.title || "NASA Astronomy Picture of the Day", loading: "lazy", decoding: "async" })));
    } else if (a.url) {
      body.appendChild(h("p", null, h("a", { class: "btn", href: a.url, target: "_blank", rel: "noopener" }, "Watch today's video")));
    }
    var meta = [a.date, a.copyright ? "© " + String(a.copyright).replace(/\s+/g, " ").trim() : "NASA"].filter(Boolean).join(" · ");
    body.appendChild(h("p", { class: "fineprint", text: meta + (note ? " · " + note : "") }));
    if (a.explanation) body.appendChild(h("p", { class: "x-apod__text", text: a.explanation }));
    body.appendChild(h("p", null, h("a", { class: "link", href: "https://apod.nasa.gov/apod/astropix.html", target: "_blank", rel: "noopener" }, "More on apod.nasa.gov")));
  }
  function apodFallback(reason) {
    var c = lsGet(LS_APOD);
    if (c && c.title) { drawApod(c, "saved copy; " + reason); return; }
    var body = O.clear($("apod-body"));
    $("apod-h").textContent = "Today's picture is on its way";
    body.appendChild(h("figure", { class: "x-apod__media x-apod__media--wait" }, [h("img", { src: "orbit-earth.jpg", alt: "", loading: "lazy" }), h("figcaption", { text: "NASA's picture service is busy. It will appear here automatically." })]));
    body.appendChild(h("p", { class: "fineprint", text: reason + " Everything else in ORBIT keeps working." }));
    body.appendChild(h("p", null, h("a", { class: "link", href: "https://apod.nasa.gov/apod/astropix.html", target: "_blank", rel: "noopener" }, "Open apod.nasa.gov")));
  }
  function refreshApod(force) {
    // the DEMO_KEY is shared and rate-limited: reuse a copy fetched in the last 6 hours
    var c = lsGet(LS_APOD);
    if (!force && c && c.title && c._at && Date.now() - c._at < 6 * 36e5) { drawApod(c); return Promise.resolve(true); }
    // the daily updater saves today's picture in data/apod.json; NASA's API is the backup
    return getJSON("data/apod.json?d=" + new Date().toISOString().slice(0, 13), 10000).then(function (a) {
      if (!a || !a.title || !a.url) throw new Error("no file");
      if (Date.now() - Date.parse(a.fetched_at || 0) > 2 * DAY) throw new Error("stale file");
      return a;
    }).catch(function () { return getJSON(APOD, 12000); }).then(function (a) {
      if (!a || !a.title) throw new Error("empty");
      a._at = Date.now();
      lsSet(LS_APOD, a);
      drawApod(a);
      return true;
    }).catch(function (e) {
      var why = !navigator.onLine ? "You're offline." : e && (e.status === 429 || e.status === 503) ? "NASA's shared demo key is rate-limited right now; try again later." : "NASA's picture service didn't answer.";
      apodFallback(why);
      return false;
    });
  }

  /* ---------- next events from the Sky Tonight Moon model ---------- */
  function wrap(x) { return ((x + 540) % 360) - 180; }
  function nextPhase(target, from) {
    var E = O.skyEngine, f = function (t) { return wrap(E.moonElong(t) - target); };
    var step = 6 * 36e5, t = from, a = f(t);
    for (var i = 0; i < 40 * 4; i++) {
      var t2 = t + step, b = f(t2);
      if (a < 0 && b >= 0 && b - a < 90) {
        var lo = t, hi = t2;
        for (var k = 0; k < 30; k++) { var m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; }
        return (lo + hi) / 2;
      }
      t = t2; a = b;
    }
    return null;
  }
  function drawEvents() {
    var list = O.clear($("events"));
    if (!O.skyEngine) { list.appendChild(h("li", { text: "Moon model unavailable." })); return; }
    var now = Date.now(), ev = [];
    var full = nextPhase(180, now), nw = nextPhase(0, now);
    if (full) ev.push(["Full Moon", full, "Bright sky; faint targets wash out"]);
    if (nw) ev.push(["New Moon", nw, "Darkest skies for galaxies and nebulae"]);
    if (full) { var f2 = nextPhase(180, full + 2 * DAY); if (f2) ev.push(["Full Moon", f2, "The one after"]); }
    if (nw) { var n2 = nextPhase(0, nw + 2 * DAY); if (n2) ev.push(["New Moon", n2, "The one after"]); }
    ev.sort(function (a, b) { return a[1] - b[1]; });
    ev.forEach(function (e) {
      var d = new Date(e[1]), days = Math.round((e[1] - now) / DAY);
      list.appendChild(h("li", null, [
        h("span", null, [e[0], h("small", { text: e[2] })]),
        h("b", { text: d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }) + ", " + d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) + (days <= 0 ? " (today)" : " (in " + days + " d)") }),
      ]));
    });
  }

  /* ---------- wiring ---------- */
  function refreshAll(force) {
    if (busy) return;
    busy = true;
    var btn = $("live-refresh");
    btn.disabled = true; btn.textContent = "Refreshing…";
    drawEvents();
    Promise.all([refreshExo(force), refreshApod(force)]).then(function (r) {
      if (r[0] || r[1]) stampUpdated(new Date().toISOString());
      if (force) O.toast(r[0] && r[1] ? "Data refreshed" : r[0] || r[1] ? "Partly refreshed; some sources are unreachable" : "Couldn't reach NASA; showing saved data");
    }).then(function () { busy = false; btn.disabled = false; btn.textContent = "Refresh data"; });
  }
  // first paint from the last good copy, then fetch the newest
  var cached = lsGet(LS_EXO);
  if (cached && cached.rows && cached.rows.length) showExo(clean(cached.rows), "Cached copy from " + when(cached.fetched_at) + ", checking for newer…", false);
  else { $("live-source").textContent = "Checking for the newest NASA data…"; $("live-source").className = "x-label x-label--art"; }
  var lastIso = lsGet(LS_UPDATED);
  if (lastIso) $("live-updated").textContent = when(lastIso);
  $("live-refresh").addEventListener("click", function () { refreshAll(true); });
  if (!O.skyEngine) O.on("sky-engine", drawEvents);
  refreshAll(false);
  // keep the Moon dates current on long sessions
  setInterval(drawEvents, 6 * 36e5);
})();
