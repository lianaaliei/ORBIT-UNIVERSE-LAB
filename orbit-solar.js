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
    scene.add(new T.AmbientLight(0xffffff, 0.22));
    var light = new T.PointLight(0xfff2dd, 1.7, 0); scene.add(light);
    // sun
    var sun = new T.Mesh(new T.SphereGeometry(1, 48, 32), new T.MeshBasicMaterial({ color: 0xffd27a }));
    scene.add(sun);
    var gc = document.createElement("canvas"); gc.width = gc.height = 128;
    var g = gc.getContext("2d"), grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "rgba(255,230,160,1)"); grad.addColorStop(0.25, "rgba(255,190,90,0.55)"); grad.addColorStop(1, "rgba(255,150,60,0)");
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
    var glow = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(gc), transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    scene.add(glow);
    // background stars
    var sg = new T.BufferGeometry(), pts = [], r = O.rng(3);
    for (var i = 0; i < 1500; i++) {
      var u = r() * 2 - 1, t = r() * Math.PI * 2, s = Math.sqrt(1 - u * u), R = 2500;
      pts.push(R * s * Math.cos(t), R * u, R * s * Math.sin(t));
    }
    sg.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    scene.add(new T.Points(sg, new T.PointsMaterial({ color: 0xcfd8ff, size: 2, sizeAttenuation: false })));
    // planets and orbits
    var meshes = P.map(function (p) {
      var m = new T.Mesh(new T.SphereGeometry(1, 32, 20), new T.MeshStandardMaterial({ color: p.c, roughness: 0.85, metalness: 0, emissive: p.c, emissiveIntensity: 0.08 }));
      scene.add(m);
      if (p.ring) {
        var ring = new T.Mesh(new T.RingGeometry(1.25, 2.3, 64), new T.MeshBasicMaterial({ color: 0xd9c690, side: T.DoubleSide, transparent: true, opacity: 0.55 }));
        ring.rotation.x = -Math.PI / 2 + 0.47;
        m.add(ring);
      }
      var lg = new T.BufferGeometry();
      lg.setAttribute("position", new T.Float32BufferAttribute(new Float32Array(257 * 3), 3));
      var line = new T.Line(lg, new T.LineBasicMaterial({ color: 0x7f9cff, transparent: true, opacity: 0.32 }));
      scene.add(line);
      return { mesh: m, line: line };
    });
    three = { T: T, renderer: renderer, scene: scene, camera: camera, sun: sun, glow: glow, meshes: meshes, canvas: cv };
    bindPointer(cv);
    rebuildOrbits();
    return true;
  }
  function toScene(v) { return { x: v.x, y: v.z, z: -v.y }; } // ecliptic → three (y up)
  function rebuildOrbits() {
    if (!three) return;
    P.forEach(function (p, k) {
      var arr = three.meshes[k].line.geometry.attributes.position;
      for (var j = 0; j <= 256; j++) {
        var q = toScene(map(posAtE(p, (j / 256) * Math.PI * 2)));
        arr.setXYZ(j, q.x, q.y, q.z);
      }
      arr.needsUpdate = true;
      three.meshes[k].line.geometry.computeBoundingSphere();
    });
  }

  /* ---------- camera and input ---------- */
  function camPos() {
    var c = st.cam;
    return { x: c.d * Math.sin(c.ph) * Math.cos(c.th), y: c.d * Math.cos(c.ph), z: c.d * Math.sin(c.ph) * Math.sin(c.th) };
  }
  var ptrs = {}, drag = null;
  function bindPointer(el) {
    el.addEventListener("pointerdown", function (e) {
      el.setPointerCapture && el.setPointerCapture(e.pointerId);
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      drag = { x: e.clientX, y: e.clientY, moved: 0, pinch: null };
    });
    el.addEventListener("pointermove", function (e) {
      if (!ptrs[e.pointerId]) return;
      var prev = ptrs[e.pointerId]; ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(ptrs);
      if (ids.length >= 2) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]], dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (drag.pinch) zoom(drag.pinch / dist);
        drag.pinch = dist; drag.moved += 10;
      } else {
        var dx = e.clientX - prev.x, dy = e.clientY - prev.y;
        drag.moved += Math.abs(dx) + Math.abs(dy);
        if (st.mode === "3d") { st.cam.th += dx * 0.006; st.cam.ph = Math.min(Math.PI - 0.05, Math.max(0.05, st.cam.ph - dy * 0.006)); }
        else { st.pan.x += dx; st.pan.y += dy; }
        render();
      }
    });
    function up(e) {
      var was = ptrs[e.pointerId]; delete ptrs[e.pointerId];
      if (drag && was && drag.moved < 8 && Object.keys(ptrs).length === 0) pick(e.clientX, e.clientY);
      if (!Object.keys(ptrs).length) drag = null; else if (drag) drag.pinch = null;
    }
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", function (e) { delete ptrs[e.pointerId]; drag = null; });
    el.addEventListener("wheel", function (e) { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
    el.addEventListener("keydown", function (e) {
      var k = e.key, used = true;
      if (k === "ArrowLeft") st.mode === "3d" ? (st.cam.th -= 0.1) : (st.pan.x += 20);
      else if (k === "ArrowRight") st.mode === "3d" ? (st.cam.th += 0.1) : (st.pan.x -= 20);
      else if (k === "ArrowUp") st.mode === "3d" ? (st.cam.ph = Math.max(0.05, st.cam.ph - 0.1)) : (st.pan.y += 20);
      else if (k === "ArrowDown") st.mode === "3d" ? (st.cam.ph = Math.min(Math.PI - 0.05, st.cam.ph + 0.1)) : (st.pan.y -= 20);
      else if (k === "+" || k === "=") zoom(0.85);
      else if (k === "-" || k === "_") zoom(1.18);
      else if (k === " ") togglePlay();
      else used = false;
      if (used) { e.preventDefault(); render(); }
    });
  }
  st.pan = { x: 0, y: 0 }; st.zoom2d = 1;
  function zoom(f) {
    if (st.mode === "3d") st.cam.d = Math.min(3000, Math.max(4, st.cam.d * f));
    else st.zoom2d = Math.min(60, Math.max(0.2, st.zoom2d / f));
    render();
  }
  bindPointer(c2);

  /* ---------- screen projection, shared by labels and picking ---------- */
  var screen = [];
  function pick(cx, cy) {
    var rect = stage.getBoundingClientRect(), x = cx - rect.left, y = cy - rect.top, best = -1, bd = 30;
    screen.forEach(function (s, k) { if (!s) return; var d = Math.hypot(s.x - x, s.y - y) - s.r; if (d < bd) { bd = d; best = k; } });
    select(best >= 0 ? best : null);
  }

  /* ---------- info card ---------- */
  function dateStr(days) { return new Date(J2000 + days * 86400000).toISOString().slice(0, 10); }
  function select(k) {
    st.sel = k;
    O.clear(card);
    if (k == null) { card.hidden = true; render(); return; }
    var p = P[k];
    card.hidden = false;
    card.appendChild(h("h4", null, [h("span", { text: p.n }), h("button", { class: "x-close", type: "button", "aria-label": "Close planet card", onclick: function () { select(null); } }, "×")]));
    var dl = h("dl");
    function row(a, b, id) { dl.appendChild(h("dt", { text: a })); dl.appendChild(h("dd", { text: b, id: id })); }
    row("Mass", O.fmt(p.m) + "×10²⁴ kg (" + O.fmt(p.m / 5.97, 3) + " Earths)");
    row("Radius", O.fmt(p.R, 0) + " km");
    row("Day length", p.day);
    row("Known moons", String(p.moons));
    row("Orbit", p.a + " AU · " + p.P + " yr · e " + p.e);
    row("From the Sun now", "", "solar-card-r");
    row("Simulated date", "", "solar-card-d");
    card.appendChild(dl);
    card.appendChild(h("p", { class: "fineprint", text: "Facts: NASA planetary fact sheet. Position: simulated." }));
    updateCard();
    render();
  }
  function updateCard() {
    if (st.sel == null) return;
    var v = pos(P[st.sel], st.days), r = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
    var a = $("solar-card-r"), d = $("solar-card-d");
    if (a) a.textContent = r.toFixed(3) + " AU";
    if (d) d.textContent = dateStr(st.days);
  }

  /* ---------- render ---------- */
  var size = { w: 0, h: 0 };
  function resize() {
    var r = stage.getBoundingClientRect();
    size.w = Math.max(1, r.width); size.h = Math.max(1, r.height);
    if (three) { three.renderer.setSize(size.w, size.h, false); three.camera.aspect = size.w / size.h; three.camera.updateProjectionMatrix(); }
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    c2.width = size.w * dpr; c2.height = size.h * dpr;
    c2.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function render3D() {
    var t = three, cp = camPos();
    t.camera.position.set(cp.x, cp.y, cp.z); t.camera.lookAt(0, 0, 0);
    var sr = sunRadius();
    t.sun.scale.setScalar(sr); t.glow.scale.setScalar(sr * 5);
    var V = new t.T.Vector3();
    screen = [];
    P.forEach(function (p, k) {
      var q = toScene(map(pos(p, st.days))), m = t.meshes[k].mesh, rad = pRadius(p);
      m.position.set(q.x, q.y, q.z); m.scale.setScalar(Math.max(rad, 1e-4));
      t.meshes[k].line.material.opacity = st.sel === k ? 0.85 : 0.3;
      V.set(q.x, q.y, q.z).project(t.camera);
      var vis = V.z < 1;
      var sx = (V.x * 0.5 + 0.5) * size.w, sy = (-V.y * 0.5 + 0.5) * size.h;
      var dist = Math.hypot(cp.x - q.x, cp.y - q.y, cp.z - q.z);
      var pr = (rad / dist) * (size.h / 2) / Math.tan((t.camera.fov * D2R) / 2);
      screen[k] = vis ? { x: sx, y: sy, r: Math.min(pr, 60) } : null;
    });
    t.renderer.render(t.scene, t.camera);
  }
  function render2D() {
    var ctx = c2.getContext("2d"), W = size.w, H = size.h;
    ctx.clearRect(0, 0, W, H);
    var maxR = st.trueScale ? 310 : 105;
    var k = (Math.min(W, H) / 2 / maxR) * 0.92 * st.zoom2d, cx = W / 2 + st.pan.x, cy = H / 2 + st.pan.y;
    function tp(v) { var m = map(v); return { x: cx + m.x * k, y: cy - m.y * k }; }
    ctx.lineWidth = 1;
    P.forEach(function (p, i) {
      ctx.strokeStyle = st.sel === i ? "rgba(140,170,255,0.85)" : "rgba(127,156,255,0.3)";
      ctx.beginPath();
      for (var j = 0; j <= 128; j++) { var q = tp(posAtE(p, (j / 128) * Math.PI * 2)); j ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }
      ctx.stroke();
    });
    var sr = Math.max(4, sunRadius() * k);
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, sr * 3);
    g.addColorStop(0, "rgba(255,230,160,1)"); g.addColorStop(0.3, "rgba(255,190,90,0.6)"); g.addColorStop(1, "rgba(255,150,60,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, sr * 3, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#ffd27a"; ctx.beginPath(); ctx.arc(cx, cy, sr, 0, 6.283); ctx.fill();
    screen = [];
    P.forEach(function (p, i) {
      var q = tp(pos(p, st.days)), r = pRadius(p) * k;
      if (p.ring && r > 1.5) { ctx.strokeStyle = "rgba(217,198,144,0.6)"; ctx.lineWidth = Math.max(1, r * 0.5); ctx.beginPath(); ctx.ellipse(q.x, q.y, r * 1.9, r * 0.7, -0.4, 0, 6.283); ctx.stroke(); ctx.lineWidth = 1; }
      ctx.fillStyle = p.css; ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(r, 0.6), 0, 6.283); ctx.fill();
      if (st.sel === i) { ctx.strokeStyle = "#5fe3f0"; ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(r, 3) + 5, 0, 6.283); ctx.stroke(); }
      screen[i] = { x: q.x, y: q.y, r: Math.min(r, 60) };
    });
  }
  function placeLabels() {
    P.forEach(function (p, k) {
      var s = screen[k], el = labelEls[k];
      if (!s || s.x < -20 || s.y < -20 || s.x > size.w + 20 || s.y > size.h + 20) { el.style.display = "none"; return; }
      el.style.display = "";
      el.style.transform = "translate(" + Math.round(s.x) + "px," + Math.round(s.y - Math.max(s.r, 3) - 6) + "px) translate(-50%,-100%)";
      el.style.color = st.sel === k ? "#5fe3f0" : "";
    });
  }
  var raf = 0, last = 0, cardTick = 0;
  function render() { if (!raf && st.visible) raf = requestAnimationFrame(loop); }
  function loop(t) {
    raf = 0;
    if (!st.visible) return;
    var dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t;
    if (st.playing) st.days += dt * st.speed;
    if (st.mode === "3d") render3D(); else render2D();
    placeLabels();
    $("solar-date").textContent = "Simulated date " + dateStr(st.days);
    if (++cardTick % 6 === 0 || !st.playing) updateCard();
    if (st.playing) raf = requestAnimationFrame(loop); else last = 0;
  }

  /* ---------- mode and controls ---------- */
  function setMode() {
    var want3d = !O.settings.low && init3D();
    st.mode = want3d ? "3d" : "2d";
    if (three) three.canvas.style.display = want3d ? "" : "none";
    c2.style.display = want3d ? "none" : "";
    $("solar-mode").textContent = want3d ? "3D view" : O.settings.low ? "2D view (low bandwidth)" : "2D view (3D unavailable)";
    resize(); render();
  }
  function setPlaying(on) { st.playing = on; $("solar-play").textContent = on ? "Pause" : "Play"; $("solar-play").setAttribute("aria-label", on ? "Pause simulation" : "Play simulation"); last = 0; render(); }
  function togglePlay() { setPlaying(!st.playing); }
  $("solar-play").addEventListener("click", togglePlay);
  $("solar-today").addEventListener("click", function () { st.days = (Date.now() - J2000) / 86400000; updateCard(); render(); });
  $("solar-reset").addEventListener("click", function () { st.cam = { th: 0.6, ph: 1.05, d: defaultDist() }; st.pan = { x: 0, y: 0 }; st.zoom2d = 1; render(); });
  O.rangeLabel($("solar-speed"), $("solar-speed-o"), function (v) {
    st.speed = Math.pow(10, -1 + 4.6 * v / 100);
    var s = st.speed;
    return (s >= 365 ? O.fmt(s / 365.25, 1) + " yr" : O.fmt(s, s < 1 ? 2 : 0) + " days") + "/s";
  });
  O.rangeLabel($("solar-size"), $("solar-size-o"), function (v) {
    st.exag = Math.round(Math.pow(10, v / 25));
    render();
    return st.exag.toLocaleString("en-US") + "×";
  });
  function setScale(tr) {
    st.trueScale = tr;
    $("solar-log").setAttribute("aria-pressed", tr ? "false" : "true");
    $("solar-true").setAttribute("aria-pressed", tr ? "true" : "false");
    $("solar-scale-note").textContent = tr
      ? "True scale: distances are proportional (1 AU = 10 units). The inner planets crowd the Sun; zoom in to see them."
      : "Log scale squeezes the outer planets in so all eight fit. Distances are not to scale.";
    st.cam.d = defaultDist(); st.zoom2d = 1; st.pan = { x: 0, y: 0 };
    rebuildOrbits(); render();
  }
  $("solar-log").addEventListener("click", function () { setScale(false); });
  $("solar-true").addEventListener("click", function () { setScale(true); });
  var list = $("solar-list");
  P.forEach(function (p, k) {
    list.appendChild(h("button", { class: "btn", type: "button", onclick: function () { select(k); } }, [h("span", { style: "width:8px;height:8px;border-radius:50%;background:" + p.css }), p.n]));
  });

  if (window.ResizeObserver) new ResizeObserver(function () { if (st.visible) { resize(); render(); } }).observe(stage);
  O.on("route", function (r) {
    st.visible = r.view === "lab" && r.sub === "solar";
    if (st.visible) {
      if (!st.inited) { st.inited = true; setPlaying(st.playing); setMode(); }
      else { resize(); render(); }
    }
  });
  O.on("settings", function (S) {
    if (S.still && st.playing) setPlaying(false);
    if (st.inited) setMode();
  });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { last = 0; render(); } });
})();
