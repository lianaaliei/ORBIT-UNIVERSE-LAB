/* ORBIT core: DOM helpers, settings, router, starfield, storage bridge, home view. */
(function () {
  "use strict";
  var O = (window.ORBIT = {});
  var doc = document, root = doc.documentElement;

  /* ---------- DOM helpers (textContent only) ---------- */
  function h(tag, props, kids) {
    var el = doc.createElement(tag);
    if (props) for (var k in props) {
      var v = props[k];
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k.slice(0, 2) === "on" && typeof v === "function") el.addEventListener(k.slice(2), v);
      else if (k === "style") el.setAttribute("style", v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    add(el, kids);
    return el;
  }
  function add(el, kids) {
    if (kids == null) return;
    if (!Array.isArray(kids)) kids = [kids];
    kids.forEach(function (c) {
      if (c == null || c === false) return;
      if (Array.isArray(c)) add(el, c);
      else el.appendChild(typeof c === "string" || typeof c === "number" ? doc.createTextNode(String(c)) : c);
    });
  }
  var NS = "http://www.w3.org/2000/svg";
  function sv(tag, attrs, kids) {
    var el = doc.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) if (attrs[k] != null) el.setAttribute(k, attrs[k]);
    if (kids) (Array.isArray(kids) ? kids : [kids]).forEach(function (c) {
      if (c == null) return;
      el.appendChild(typeof c === "string" ? doc.createTextNode(c) : c);
    });
    return el;
  }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
  function $(id) { return doc.getElementById(id); }
  O.h = h; O.sv = sv; O.clear = clear; O.$ = $;

  /* ---------- numbers ---------- */
  var SUP = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  function fmt(n, d) {
    if (n == null || !isFinite(n)) return "–";
    var a = Math.abs(n);
    if (a !== 0 && (a >= 1e7 || a < 1e-3)) return sci(n, 3);
    var dd = d != null ? d : a >= 1000 ? 0 : a >= 100 ? 1 : a >= 10 ? 2 : 3;
    return n.toLocaleString("en-US", { maximumFractionDigits: dd, minimumFractionDigits: 0 });
  }
  function sci(n, sig) {
    if (!isFinite(n)) return "–";
    if (n === 0) return "0";
    var e = Math.floor(Math.log10(Math.abs(n)));
    var m = n / Math.pow(10, e);
    if (Math.abs(m) >= 9.995) { m /= 10; e += 1; }
    var ms = m.toFixed(Math.max(0, (sig || 3) - 1)).replace(/\.?0+$/, "");
    if (e === 0) return ms;
    return ms + "×10" + String(e).split("").map(function (c) { return SUP[c]; }).join("");
  }
  O.fmt = fmt; O.sci = sci;
  O.uid = function (p) { return (p || "id") + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8); };
  O.rng = function (seed) { var s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
  O.download = function (name, text, mime) {
    var blob = new Blob([text], { type: mime || "text/plain" });
    var url = URL.createObjectURL(blob);
    var a = h("a", { href: url, download: name });
    doc.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  };

  /* ---------- events ---------- */
  var bus = {};
  O.on = function (n, f) { (bus[n] = bus[n] || []).push(f); };
  O.emit = function (n, d) { (bus[n] || []).forEach(function (f) { try { f(d); } catch (e) { console.error(e); } }); };

  /* ---------- settings ---------- */
  var mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  function readPref(k) { try { return localStorage.getItem("orbit-" + k) === "1"; } catch (e) { return false; } }
  function savePref(k, v) { try { localStorage.setItem("orbit-" + k, v ? "1" : "0"); } catch (e) { /* storage blocked */ } }
  /* lite mode is gone: clear any saved state so nobody stays stuck in it */
  try { localStorage.removeItem("orbit-low"); } catch (e) { /* storage blocked */ }
  var S = (O.settings = { low: false, hc: false, reduced: mqReduce.matches });
  Object.defineProperty(S, "still", { get: function () { return S.low || S.reduced; } });
  function applySettings() {
    root.classList.toggle("x-low", S.low);
    root.classList.toggle("x-hc", S.hc);
    root.classList.toggle("x-still", S.still);
    if (doc.body) doc.body.classList.toggle("x-lite", S.low);
    O.emit("settings", S);
  }
  /* brief toast, shared by the toggles and live data */
  var toastEl = null, toastTimer = 0;
  O.toast = function (text) {
    if (!toastEl) {
      toastEl = h("div", { class: "x-toast", role: "status", "aria-live": "polite" });
      doc.body.appendChild(toastEl);
    }
    toastEl.textContent = text;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-on"); }, 2200);
  };
  if (mqReduce.addEventListener) mqReduce.addEventListener("change", function () { S.reduced = mqReduce.matches; applySettings(); });

  /* ---------- router ---------- */
  var VIEWS = ["home", "lab", "discover", "studio", "observatory", "learn", "about"];
  var SUBS = ["solar", "orbits", "exo", "bh", "sky"];
  O.route = { view: null, sub: null };
  function parse() {
    var p = (location.hash || "").replace(/^#\/?/, "").split("/");
    var view = VIEWS.indexOf(p[0]) >= 0 ? p[0] : null;
    if (!view) return null;
    var sub = view === "lab" ? (SUBS.indexOf(p[1]) >= 0 ? p[1] : "solar") : null;
    return { view: view, sub: sub };
  }
  function go(first) {
    var r = parse();
    if (!r) {
      // a plain in-page anchor such as #main: leave the current view alone
      if (O.route.view) return;
      r = { view: "home", sub: null };
    }
    var changed = r.view !== O.route.view || r.sub !== O.route.sub;
    O.route = r;
    [].forEach.call(doc.querySelectorAll(".x-view"), function (v) { v.hidden = v.getAttribute("data-view") !== r.view; });
    [].forEach.call(doc.querySelectorAll("#tabs a"), function (a) {
      if (a.getAttribute("data-view") === r.view) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    var bar = $("tabs"), cur = bar.querySelector("[aria-current]");
    if (cur && bar.scrollWidth > bar.clientWidth) {
      var l = cur.offsetLeft - 8, rt = cur.offsetLeft + cur.offsetWidth + 8;
      if (l < bar.scrollLeft) bar.scrollLeft = l; else if (rt > bar.scrollLeft + bar.clientWidth) bar.scrollLeft = rt - bar.clientWidth;
    }
    if (r.view === "lab") {
      [].forEach.call(doc.querySelectorAll(".x-tool"), function (t) { t.hidden = t.getAttribute("data-sub") !== r.sub; });
      [].forEach.call(doc.querySelectorAll(".x-subtabs a"), function (a) {
        if (a.getAttribute("data-sub") === r.sub) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
      });
    }
    var titles = { home: "Mission Control", lab: "Cosmic Laboratory", discover: "Discover", studio: "Research Studio", observatory: "Observatory", learn: "Learn Together", about: "About" };
    doc.title = (r.view === "home" ? "ORBIT Universe Lab" : titles[r.view] + " · ORBIT");
    if (changed) {
      if (!first) {
        window.scrollTo({ top: 0, behavior: "auto" });
        $("main").focus({ preventScroll: true });
      }
      O.emit("route", r);
    }
    sky.setActive(r.view === "home");
  }
  O.go = function (hash) { if (location.hash === hash) go(false); else location.hash = hash; };
  window.addEventListener("hashchange", function () { go(false); });

  /* ---------- starfield ---------- */
  var sky = (function () {
    var c = $("sky"), ctx = c.getContext("2d"), stars = [], active = false, raf = 0, w = 0, ht = 0, dpr = 1, t0 = 0;
    var pointer = { x: 0, y: 0 };
    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; ht = window.innerHeight;
      c.width = w * dpr; c.height = ht * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(420, (w * ht) / 2600));
      var r = O.rng(7);
      stars = [];
      for (var i = 0; i < n; i++) {
        var z = r();
        stars.push({ x: r() * w, y: r() * ht, z: z, s: 0.3 + z * 1.4, tw: r() * 6.28, hue: r() < 0.15 ? "rgb(180 200 255" : r() < 0.25 ? "rgb(200 180 255" : r() < 0.3 ? "rgb(150 240 250" : "rgb(240 244 255" });
      }
    }
    function frame(t) {
      var dt = t0 ? Math.min(50, t - t0) : 16; t0 = t;
      ctx.clearRect(0, 0, w, ht);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        if (active && !S.still) {
          s.x -= (0.006 + s.z * 0.02) * dt;
          if (s.x < -4) s.x = w + 4;
        }
        var px = s.x + pointer.x * s.z * 14, py = s.y + pointer.y * s.z * 14;
        var a = 0.35 + 0.65 * s.z * (S.still ? 1 : 0.75 + 0.25 * Math.sin(t / 900 + s.tw));
        ctx.fillStyle = s.hue + " / " + a.toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(px, py, s.s, 0, 6.2832); ctx.fill();
      }
      if (active && !S.still) raf = requestAnimationFrame(frame); else raf = 0;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }
    window.addEventListener("resize", function () { build(); kick(); }, { passive: true });
    window.addEventListener("pointermove", function (e) {
      if (!active || S.still) return;
      pointer.x = (e.clientX / w - 0.5) * 2; pointer.y = (e.clientY / ht - 0.5) * 2;
    }, { passive: true });
    doc.addEventListener("visibilitychange", function () { if (!doc.hidden) kick(); });
    O.on("settings", kick);
    build();
    return {
      setActive: function (on) { active = on; c.classList.toggle("is-dim", !on); kick(); },
    };
  })();

  /* ---------- storage bridge (orbit-share.js swaps in the browser store) ---------- */
  O.api = {
    data: null,
    get available() { return true; },
    load: function () { O.emit("data", null); return Promise.resolve(null); },
    run: function () { return Promise.resolve({ outcome: "refused", refusal: "Storage isn't ready yet. Try again in a moment." }); },
    explain: function (e) {
      if (!e) return "Something went wrong. Try again.";
      return "Something went wrong (" + (e.message || e.code || "error") + "). Try again.";
    },
  };
  O.say = function (el, text, tone) { el.textContent = text || ""; if (tone) el.setAttribute("data-tone", tone); else el.removeAttribute("data-tone"); };

  /* ---------- home: tiles ---------- */
  function icon(kind) {
    var g = { fill: "none", stroke: "currentColor", "stroke-width": "1.6", "stroke-linecap": "round" };
    var a = Object.assign({ width: 22, height: 22, viewBox: "0 0 24 24", "aria-hidden": "true" }, g);
    var P = {
      solar: [sv("circle", { cx: 12, cy: 12, r: 2.6, fill: "#ffd27a", stroke: "none" }), sv("ellipse", { cx: 12, cy: 12, rx: 10, ry: 4.2 }), sv("circle", { cx: 21, cy: 11, r: 1.4, fill: "#5fe3f0", stroke: "none" })],
      orbits: [sv("circle", { cx: 12, cy: 12, r: 2 }), sv("path", { d: "M3 17c2-9 12-14 18-9", "stroke-dasharray": "2 2.5" }), sv("circle", { cx: 21, cy: 8, r: 1.5, fill: "#9b7bff", stroke: "none" })],
      exo: [sv("circle", { cx: 12, cy: 12, r: 7 }), sv("path", { d: "M5 12h14", opacity: 0.6 }), sv("circle", { cx: 9, cy: 12, r: 2.2, fill: "#5fe3f0", stroke: "none" })],
      bh: [sv("circle", { cx: 12, cy: 12, r: 3.4, fill: "#000" }), sv("ellipse", { cx: 12, cy: 12, rx: 10, ry: 3, stroke: "#ffb35c" }), sv("circle", { cx: 12, cy: 12, r: 5, stroke: "#ffb35c", opacity: 0.6 })],
      discover: [sv("path", { d: "M12 3l2 6 6 .5-4.7 3.8 1.6 6.2L12 16l-4.9 3.5 1.6-6.2L4 9.5 10 9z" })],
      studio: [sv("path", { d: "M4 20V11M10 20V5M16 20v-6M2 20h20" })],
      observatory: [sv("path", { d: "M4 20h16M8 20l3-7M16 20l-3-7M6 9l9-5 3 5-9 5z" })],
      learn: [sv("path", { d: "M2 8l10-5 10 5-10 5zM6 10v5c3 3 9 3 12 0v-5" })],
      about: [sv("circle", { cx: 12, cy: 12, r: 9 }), sv("path", { d: "M12 11v6M12 7.5v.5" })],
    };
    return sv("svg", a, P[kind]);
  }
  var TILES = [
    ["solar", "#/lab/solar", "Solar System 3D", "Fly around the Sun and 8 planets on real Kepler orbits.", "rgb(255 200 110 / 0.35)"],
    ["orbits", "#/lab/orbits", "Orbital Mechanics", "Launch satellites: circles, ellipses, escapes and slingshots.", "rgb(155 123 255 / 0.4)"],
    ["exo", "#/lab/exo", "Exoplanet Explorer", "Search real NASA exoplanets and simulate their transits.", "rgb(95 227 240 / 0.35)"],
    ["bh", "#/lab/bh", "Black Hole Lab", "Event horizons, photon spheres and spaghettification.", "rgb(255 150 80 / 0.35)"],
    ["discover", "#/discover", "Discover the Universe", "24 famous stars, galaxies, nebulae and more.", "rgb(77 141 255 / 0.4)"],
    ["studio", "#/studio", "Research Studio", "Upload data, chart it, fit a line, export a report.", "rgb(95 227 240 / 0.3)"],
    ["observatory", "#/observatory", "Observatory", "Browse and comment on everyone's shared research.", "rgb(155 123 255 / 0.35)"],
    ["learn", "#/learn", "Learn Together", "Three paths, quizzes, and a glossary of 25 terms.", "rgb(120 240 170 / 0.3)"],
    ["about", "#/about", "About ORBIT", "How it's built, the data sources and the assumptions.", "rgb(200 210 255 / 0.25)"],
  ];
  var tiles = $("tiles");
  TILES.forEach(function (t) {
    tiles.appendChild(h("a", { class: "x-tile", href: t[1], style: "--x-tint:" + t[4] }, [
      h("span", { class: "x-tile__icon" }, icon(t[0])), h("h3", { text: t[2] }), h("p", { text: t[3] }),
    ]));
  });
  O.icon = icon;

  /* ---------- home: featured discoveries ---------- */
  function art(kind) {
    var W = 300, H = 96, r = O.rng(kind.length * 97);
    var defs = sv("defs"), kids = [defs];
    var id = "fa-" + kind;
    function rg(gid, stops) { defs.appendChild(sv("radialGradient", { id: gid }, stops.map(function (s) { return sv("stop", { offset: s[0], "stop-color": s[1], "stop-opacity": s[2] == null ? 1 : s[2] }); }))); return "url(#" + gid + ")"; }
    kids.push(sv("rect", { width: W, height: H, fill: "#050816" }));
    for (var i = 0; i < 40; i++) kids.push(sv("circle", { cx: r() * W, cy: r() * H, r: r() * 0.9 + 0.2, fill: "#fff", opacity: 0.3 + r() * 0.6 }));
    if (kind === "barnard") {
      kids.push(sv("circle", { cx: 90, cy: 48, r: 60, fill: rg(id + "a", [[0, "#ffb08a"], [0.25, "#ff6a3d"], [0.6, "#a32a20", 0.5], [1, "#000", 0]]) }));
      kids.push(sv("ellipse", { cx: 90, cy: 48, rx: 120, ry: 20, fill: "none", stroke: "#5fe3f0", "stroke-opacity": 0.35 }));
      kids.push(sv("circle", { cx: 205, cy: 41, r: 6, fill: "#b9a89a" }));
    } else if (kind === "trappist") {
      kids.push(sv("circle", { cx: 34, cy: 48, r: 40, fill: rg(id + "a", [[0, "#ffc3a0"], [0.3, "#ff5a36"], [1, "#400", 0]]) }));
      [[72, 2.4], [96, 2.5], [122, 1.9], [150, 2.2], [182, 2.5], [216, 2.6], [252, 1.9]].forEach(function (p, i) {
        kids.push(sv("circle", { cx: p[0], cy: 48, r: p[1] * 2.2, fill: ["#c9a27e", "#d8b896", "#7aa7d9", "#5f8fd0", "#6b9bd6", "#8aa8c8", "#a8b4c4"][i] }));
      });
    } else if (kind === "m87") {
      kids.push(sv("circle", { cx: 150, cy: 48, r: 44, fill: rg(id + "a", [[0, "#000"], [0.42, "#000"], [0.55, "#ffcf70"], [0.7, "#e2621b", 0.8], [1, "#300", 0]]) }));
      kids.push(sv("circle", { cx: 150, cy: 48, r: 17, fill: "#000" }));
    } else {
      for (var j = 0; j < 46; j++) {
        var cx = r() * W, cy = r() * H, rx = 1 + r() * 5;
        kids.push(sv("ellipse", { cx: cx, cy: cy, rx: rx, ry: rx * (0.3 + r() * 0.7), transform: "rotate(" + Math.round(r() * 180) + " " + cx + " " + cy + ")", fill: ["#ffd9a0", "#ff9c6b", "#c9d8ff", "#ffffff", "#ffb3d0"][j % 5], opacity: 0.55 + r() * 0.45 }));
      }
      kids.push(sv("path", { d: "M120 30 A40 34 0 0 1 182 40", fill: "none", stroke: "#ffc890", "stroke-width": 1.6, opacity: 0.8 }));
      kids.push(sv("path", { d: "M118 70 A40 34 0 0 0 186 62", fill: "none", stroke: "#ffc890", "stroke-width": 1.2, opacity: 0.6 }));
      kids.push(sv("circle", { cx: 152, cy: 50, r: 7, fill: rg(id + "a", [[0, "#fff"], [0.4, "#ffe2b0"], [1, "#ffe2b0", 0]]) }));
    }
    return sv("svg", { viewBox: "0 0 " + W + " " + H, preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true" }, kids);
  }
  O.art = art;
  var FEAT = [
    ["barnard", "Barnard b", "The nearest planet in ORBIT's NASA dataset: 1.83 pc (5.96 light-years) away, circling Barnard's Star every 3.15 days. Found by radial velocity in 2024; about 0.3 Earth masses.", "Open in Explorer", function () { O.emit("exo-select", "Barnard b"); O.go("#/lab/exo"); }],
    ["trappist", "TRAPPIST-1's seven worlds", "A cool red dwarf about 40 light-years away with seven Earth-sized planets, announced in 2017. Several orbit in or near its habitable zone.", "Find it in Discover", function () { O.emit("catalog-search", "TRAPPIST"); O.go("#/discover"); }],
    ["m87", "First image of a black hole", "In April 2019 the Event Horizon Telescope showed M87*, a black hole of about 6.5 billion Suns, 55 million light-years away, as a glowing ring around a dark shadow.", "Weigh it in the Lab", function () { O.emit("bh-mass", 6.5e9); O.go("#/lab/bh"); }],
    ["jwst", "JWST's deep field", "Webb's First Deep Field (July 2022) shows galaxy cluster SMACS 0723 as it was 4.6 billion years ago, its gravity bending light from thousands of far older galaxies.", "Learn about cosmology", function () { O.emit("learn-open", "advanced"); O.go("#/learn"); }],
  ];
  var strip = $("featured-strip");
  FEAT.forEach(function (f) {
    strip.appendChild(h("article", { class: "x-fact" }, [
      h("div", { class: "x-fact__art" }, art(f[0])),
      h("span", { class: "x-label x-label--real", style: "justify-self:start" }, "Real discovery"),
      h("h3", { text: f[1] }), h("p", { text: f[2] }),
      h("button", { class: "btn", type: "button", style: "justify-self:start", onclick: f[4] }, f[3]),
    ]));
  });

  /* ---------- start ---------- */
  O.start = function () {
    root.setAttribute("data-theme", "dark"); // ORBIT is always deep-space dark
    applySettings();
    go(true);
    O.api.load();
  };
  O.rangeLabel = function (input, out, f) {
    function u() { out.textContent = f(Number(input.value)); }
    input.addEventListener("input", u); u();
    return u;
  };
  // Every module script loads after this one; start once the page has parsed them all.
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", function () { O.start(); });
  else setTimeout(function () { O.start(); }, 0);
})();
