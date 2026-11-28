/* ORBIT Tool 1: Solar System on Keplerian orbits, in Three.js with a 2D canvas fallback. */
(function () {
  "use strict";
  var O = window.ORBIT, h = O.h, $ = O.$;
  var D2R = Math.PI / 180, AU_KM = 1.496e8;
  // a (AU), e, i, node, long. of perihelion, mean longitude at J2000 (deg), period (yr): NASA fact sheets / JPL mean elements
  var P = [
    { n: "Mercury", a: 0.387, P: 0.241, e: 0.206, i: 7.0, O: 48.33, w: 77.46, L: 252.25, R: 2440, m: 0.330, day: "4,222.6 h (176 Earth days)", moons: 0, c: 0xb5a9a0, css: "#b5a9a0" },
    { n: "Venus", a: 0.723, P: 0.615, e: 0.007, i: 3.39, O: 76.68, w: 131.53, L: 181.98, R: 6052, m: 4.87, day: "2,802 h (116.8 Earth days)", moons: 0, c: 0xe8cf9b, css: "#e8cf9b" },
    { n: "Earth", a: 1.0, P: 1.0, e: 0.017, i: 0.0, O: 0, w: 102.94, L: 100.46, R: 6371, m: 5.97, day: "24.0 h", moons: 1, c: 0x4d8dff, css: "#6ea8ff" },
    { n: "Mars", a: 1.524, P: 1.881, e: 0.093, i: 1.85, O: 49.56, w: 336.04, L: 355.45, R: 3390, m: 0.642, day: "24.7 h", moons: 2, c: 0xd9643a, css: "#e0764d" },
    { n: "Jupiter", a: 5.203, P: 11.86, e: 0.049, i: 1.3, O: 100.46, w: 14.75, L: 34.4, R: 69911, m: 1898, day: "9.9 h", moons: 95, c: 0xd8b48a, css: "#d8b48a" },
    { n: "Saturn", a: 9.537, P: 29.45, e: 0.057, i: 2.49, O: 113.67, w: 92.43, L: 49.94, R: 58232, m: 568, day: "10.7 h", moons: 146, c: 0xe6d29a, css: "#e6d29a", ring: true },
    { n: "Uranus", a: 19.19, P: 84.02, e: 0.046, i: 0.77, O: 74.02, w: 170.96, L: 313.23, R: 25362, m: 86.8, day: "17.2 h", moons: 28, c: 0x9fe0e6, css: "#9fe0e6" },
    { n: "Neptune", a: 30.07, P: 164.8, e: 0.01, i: 1.77, O: 131.78, w: 44.97, L: 304.88, R: 24622, m: 102, day: "16.1 h", moons: 16, c: 0x4f73e0, css: "#6f8cf0" },
  ];
  var J2000 = Date.UTC(2000, 0, 1, 12);

  function kepler(M, e) {
    var E = M + e * Math.sin(M);
    for (var k = 0; k < 8; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    return E;
  }
  // heliocentric ecliptic position (AU) of planet p at E (eccentric anomaly)
  function posAtE(p, E) {
    var xp = p.a * (Math.cos(E) - p.e), yp = p.a * Math.sqrt(1 - p.e * p.e) * Math.sin(E);
    var om = (p.w - p.O) * D2R, Om = p.O * D2R, inc = p.i * D2R;
    var co = Math.cos(om), so = Math.sin(om), cO = Math.cos(Om), sO = Math.sin(Om), ci = Math.cos(inc), si = Math.sin(inc);
    return {
      x: (co * cO - so * sO * ci) * xp + (-so * cO - co * sO * ci) * yp,
      y: (co * sO + so * cO * ci) * xp + (-so * sO + co * cO * ci) * yp,
      z: so * si * xp + co * si * yp,
    };
  }
  function pos(p, days) {
    var M = ((p.L - p.w) + 360 * days / (p.P * 365.25)) * D2R;
    M = ((M % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    return posAtE(p, kepler(M, p.e));
  }

  var st = {
    days: (Date.now() - J2000) / 86400000,
    playing: !O.settings.still,
    trueScale: false,
    exag: 1000,
    speed: 10,
    sel: null,
    cam: { th: 0.6, ph: 1.05, d: 240 },
    mode: null,
    inited: false,
    visible: false,
  };
  function map(v) {
    // scene units from AU vector, keeping direction
    var r = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z) || 1e-9;
    var s = st.trueScale ? r * 10 : 14 * Math.log2(1 + r / 0.25);
    return { x: (v.x / r) * s, y: (v.y / r) * s, z: (v.z / r) * s };
  }
  function pRadius(p) { return (p.R / AU_KM) * 10 * st.exag; }
  function sunRadius() { return st.trueScale ? 1 : 5; }
  function defaultDist() { return st.trueScale ? 760 : 240; }

  var stage = $("solar-stage"), c2 = $("solar-2d"), labels = $("solar-labels"), card = $("solar-card");
  var labelEls = P.map(function (p) { var e = h("span", { class: "x-plabel", text: p.n }); labels.appendChild(e); return e; });

  /* ---------- 3D ---------- */
  var three = null;
  function init3D() {
    if (three) return true;
    if (!window.THREE) return false;
    var T = window.THREE, renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" }); } catch (e) { return false; }
    if (!renderer || !renderer.getContext()) return false;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    var cv = renderer.domElement;
    cv.setAttribute("tabindex", "0");
    cv.setAttribute("aria-label", "3D Solar System. Drag or use arrow keys to rotate, pinch or plus and minus to zoom.");
    cv.style.position = "absolute"; cv.style.inset = "0";
    stage.insertBefore(cv, labels);
    var scene = new T.Scene();
    var camera = new T.PerspectiveCamera(50, 1, 0.05, 6000);
