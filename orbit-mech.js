/* ORBIT Tool 2: two-body and restricted three-body sandbox with velocity-Verlet integration (G = 1). */
(function () {
  "use strict";
  var O = window.ORBIT, h = O.h, $ = O.$;
  var DT = 0.05, STAR_R = 12, PLANET = { R: 220, m: 40, phase: 82 * Math.PI / 180, soft2: 4, hitR: 7 };
  var cv = $("mech-canvas"), stage = $("mech-stage"), ctx = cv.getContext("2d");
  var out = $("mech-readouts"); out.removeAttribute("aria-live");
  var s = { M: 1000, r0: 120, v0: 2.89, warp: 8, sling: false, playing: !O.settings.still, visible: false, inited: false };
  var b; // body state

  function planetAt(t) {
    var w = Math.sqrt(s.M / PLANET.R) / PLANET.R, a = PLANET.phase + w * t;
    return { x: PLANET.R * Math.cos(a), y: PLANET.R * Math.sin(a) };
  }
  function acc(x, y, t) {
    var r2 = x * x + y * y, r3 = Math.pow(r2, 1.5), ax = -s.M * x / r3, ay = -s.M * y / r3, dq = Infinity;
    if (s.sling) {
      var q = planetAt(t), dx = x - q.x, dy = y - q.y, d2 = dx * dx + dy * dy, d3 = Math.pow(d2 + PLANET.soft2, 1.5);
      ax -= PLANET.m * dx / d3; ay -= PLANET.m * dy / d3; dq = Math.sqrt(d2);
    }
    return { x: ax, y: ay, dq: dq };
  }
  function reset() {
    b = { x: s.r0, y: 0, vx: 0, vy: s.v0, t: 0, end: null, trail: [] };
    var a = acc(b.x, b.y, 0); b.ax = a.x; b.ay = a.y;
    b.trail.push(b.x, b.y);
    readouts(); draw();
  }
  function step() {
    if (b.end) return;
    b.x += b.vx * DT + 0.5 * b.ax * DT * DT;
    b.y += b.vy * DT + 0.5 * b.ay * DT * DT;
    b.t += DT;
    var a = acc(b.x, b.y, b.t);
    b.vx += 0.5 * (b.ax + a.x) * DT; b.vy += 0.5 * (b.ay + a.y) * DT;
    b.ax = a.x; b.ay = a.y;
    var r = Math.hypot(b.x, b.y);
    if (r < STAR_R) b.end = "Crashed into the star";
    else if (a.dq < PLANET.hitR) b.end = "Hit the planet";
    else if (r > 2500) b.end = "Escaped to deep space";
  }
  function elements() {
    var r = Math.hypot(b.x, b.y), v2 = b.vx * b.vx + b.vy * b.vy, mu = s.M;
    var eps = v2 / 2 - mu / r, rv = b.x * b.vx + b.y * b.vy;
    var ex = ((v2 - mu / r) * b.x - rv * b.vx) / mu, ey = ((v2 - mu / r) * b.y - rv * b.vy) / mu;
    var e = Math.hypot(ex, ey), a = -mu / (2 * eps);
    return { r: r, v: Math.sqrt(v2), vc: Math.sqrt(mu / r), ve: Math.sqrt(2 * mu / r), eps: eps, e: e, ex: ex, ey: ey, a: a, T: eps < 0 ? 2 * Math.PI * Math.sqrt(a * a * a / mu) : Infinity, h: b.x * b.vy - b.y * b.vx };
  }
  function readouts() {
    var k = elements();
    O.clear(out);
    function ro(label, val, note) { out.appendChild(h("div", { class: "x-readout" }, [h("span", { text: label }), h("b", { text: val }), note ? h("small", { text: note }) : null])); }
    ro("Distance r", O.fmt(k.r, 1));
    ro("Orbital speed |v|", O.fmt(k.v, 3));
    ro("Circular speed √(GM/r)", O.fmt(k.vc, 3));
    ro("Escape speed √(2GM/r)", O.fmt(k.ve, 3));
    ro("Specific energy ε", O.fmt(k.eps, 3), k.eps < 0 ? "Negative: bound" : "Zero or positive: unbound");
    ro("Eccentricity e", O.fmt(k.e, 3), k.e < 0.02 ? "Nearly circular" : k.e < 1 ? "Ellipse" : k.e < 1.0005 ? "Parabola" : "Hyperbola");
    ro("Semi-major axis a", k.eps < 0 ? O.fmt(k.a, 1) : "∞ (unbound)");
    ro("Period T (Kepler III)", k.eps < 0 ? O.fmt(k.T, 1) + " t" : "No period", k.eps < 0 ? "T = 2π√(a³/GM)" : null);
    $("mech-status").textContent = b.end ? b.end : k.eps >= 0 ? "Escape trajectory" : k.e < 0.02 ? "Circular orbit" : "Bound ellipse";
    $("mech-time").textContent = "t = " + b.t.toFixed(1) + (s.sling ? " · slingshot planet on" : "");
  }
  var W = 0, H = 0;
  function resize() {
    var r = stage.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function draw() {
    if (!W) resize();
    ctx.clearRect(0, 0, W, H);
    var view = Math.max(300, s.r0 * 1.7), k = Math.min(W, H) / 2 / view, cx = W / 2, cy = H / 2;
    function X(x) { return cx + x * k; } function Y(y) { return cy - y * k; }
    // grid rings
    ctx.strokeStyle = "rgba(127,156,255,0.08)"; ctx.lineWidth = 1;
    for (var g = 100; g < view * 1.5; g += 100) { ctx.beginPath(); ctx.arc(cx, cy, g * k, 0, 6.283); ctx.stroke(); }
    // osculating orbit (dashed) when bound
    var el = elements();
    if (!b.end && el.eps < 0 && el.e < 0.98) {
      var w = Math.atan2(el.ey, el.ex), a = el.a, bb = a * Math.sqrt(1 - el.e * el.e), c = a * el.e;
      ctx.save(); ctx.setLineDash([4, 6]); ctx.strokeStyle = "rgba(95,227,240,0.35)";
      ctx.beginPath(); ctx.ellipse(X(-c * Math.cos(w)), Y(-c * Math.sin(w)), a * k, bb * k, -w, 0, 6.283); ctx.stroke(); ctx.restore();
    }
    // planet for slingshot
    if (s.sling) {
