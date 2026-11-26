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
