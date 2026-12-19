/* ORBIT Tool 4: Black Hole Lab. Schwarzschild numbers, tidal stretch, and an artistic disk. */
(function () {
  "use strict";
  var O = window.ORBIT, h = O.h, $ = O.$;
  var G = 6.674e-11, C = 2.998e8, MSUN = 1.989e30, L = 2, g = 9.81, DANGER = 10;
  var AU = 1.496e11, LY = 9.461e15;
  var st = { logM: 1, logD: 1, tilt: 14, spin: !O.settings.still, visible: false };

  function len(m) {
    if (m < 1000) return O.fmt(m, 1) + " m";
    var km = m / 1000;
    if (m < 0.05 * AU) return (km < 1e7 ? O.fmt(km, km < 100 ? 2 : 0) : O.sci(km, 3)) + " km";
    if (m < 0.05 * LY) return O.fmt(m / AU, 2) + " AU";
    return O.fmt(m / LY, 3) + " ly";
  }
  function massLabel(M) {
    if (M < 1000) return O.fmt(M, M < 10 ? 2 : 1) + " M☉";
    if (M < 1e6) return O.fmt(M / 1000, 1) + " thousand M☉";
    if (M < 1e9) return O.fmt(M / 1e6, 2) + " million M☉";
    return O.fmt(M / 1e9, 2) + " billion M☉";
  }
  function update() {
    var M = Math.pow(10, st.logM), kg = M * MSUN, rs = 2 * G * kg / (C * C);
    var x = Math.pow(10, st.logD), r = x * rs;
    var tid = 2 * G * kg * L / (r * r * r), tidG = tid / g;
    var rDanger = Math.cbrt(2 * G * kg * L / (DANGER * g));
    var rho = kg / ((4 / 3) * Math.PI * rs * rs * rs);
    $("bh-m-o").textContent = massLabel(M);
    $("bh-d-o").textContent = O.fmt(x, x < 10 ? 2 : 0) + " r_s · " + len(r);
    $("bh-tilt-o").textContent = st.tilt + "°";
    var out = O.clear($("bh-out"));
    function ro(a, b, n) { out.appendChild(h("div", { class: "x-readout" }, [h("span", { text: a }), h("b", { text: b }), n ? h("small", { text: n }) : null])); }
    ro("Schwarzschild radius r_s", len(rs), "Event horizon; 2.95 km × " + O.sci(M, 3));
    ro("Photon sphere 1.5 r_s", len(1.5 * rs), "Light can circle here, unstably");
    ro("ISCO 3 r_s", len(3 * rs), "Innermost stable circular orbit");
    ro("Mean density inside r_s", O.sci(rho, 2) + " kg/m³", rho < 1.2 ? "Less dense than air" : rho < 1000 ? "Less dense than water" : "Denser than water");
    ro("Tidal stretch on a 2 m human", tidG >= 0.01 ? O.fmt(tidG, tidG < 10 ? 2 : 0) + " g" : O.sci(tidG, 2) + " g", O.sci(tid, 3) + " m/s² head to toe, at " + O.fmt(x, x < 10 ? 2 : 0) + " r_s");
    var verdict;
    if (rDanger > rs) verdict = "Spaghettified before the horizon: stretching passes " + DANGER + " g at " + len(rDanger) + ", " + O.fmt(rDanger / rs, 0) + " r_s out.";
    else verdict = "Crosses the horizon intact: stretching only reaches " + DANGER + " g at " + O.fmt(rDanger / rs, 2) + " r_s, inside the horizon.";
    ro("Where it becomes dangerous", tidG >= DANGER ? "Danger here" : "Safe here for now", verdict);
  }
  function syncSliders() { $("bh-m").value = st.logM; $("bh-d").value = st.logD; }
  $("bh-m").addEventListener("input", function (e) { st.logM = Number(e.target.value); update(); });
  $("bh-d").addEventListener("input", function (e) { st.logD = Number(e.target.value); update(); });
  $("bh-tilt").addEventListener("input", function (e) { st.tilt = Number(e.target.value); update(); draw(0); });
  [].forEach.call(document.querySelectorAll("[data-bh]"), function (b) {
    b.addEventListener("click", function () { setMass(Number(b.getAttribute("data-bh"))); });
  });
  function setMass(M) {
    st.logM = Math.log10(M); syncSliders(); update();
    [].forEach.call(document.querySelectorAll("[data-bh]"), function (x) { x.setAttribute("aria-pressed", Math.abs(Math.log10(Number(x.getAttribute("data-bh"))) - st.logM) < 0.001 ? "true" : "false"); });
  }
  O.on("bh-mass", setMass);
  $("bh-play").addEventListener("click", function () { setSpin(!st.spin); });
  function setSpin(on) { st.spin = on; $("bh-play").textContent = on ? "Pause disk" : "Spin disk"; $("bh-play").setAttribute("aria-pressed", on ? "true" : "false"); kick(); }

  /* ---------- artistic disk ---------- */
  var cv = $("bh-canvas"), stage = $("bh-stage"), ctx = cv.getContext("2d"), W = 0, H = 0, parts = [], stars = [];
  function resize() {
    var r = stage.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var rnd = O.rng(11); parts = []; stars = [];
    for (var i = 0; i < 1100; i++) parts.push({ r: 1.15 + Math.pow(rnd(), 1.6) * 2.9, a: rnd() * 6.283, s: 0.6 + rnd() * 1.6, k: rnd() });
    for (var j = 0; j < 120; j++) stars.push([rnd() * W, rnd() * H, rnd() * 0.9 + 0.2]);
  }
  function col(r, b) {
    var t = Math.min(1, (r - 1.15) / 2.9);
    var R = 255, G2 = Math.round(235 - 140 * t), B = Math.round(190 - 170 * t);
    return "rgba(" + R + "," + G2 + "," + B + "," + Math.min(1, b).toFixed(3) + ")";
  }
  function draw(dt) {
    if (!W) resize();
    var R = Math.min(W, H) * 0.13, cx = W / 2, cy = H / 2, sinT = Math.sin(st.tilt * Math.PI / 180);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#02030a"; ctx.fillRect(0, 0, W, H);
    stars.forEach(function (s) {
      // weak "lensing": stars near the hole are pushed outward
      var dx = s[0] - cx, dy = s[1] - cy, d = Math.hypot(dx, dy) || 1, push = (R * R * 1.6) / d;
      ctx.fillStyle = "rgba(220,228,255," + (0.3 + s[2] * 0.5) + ")";
      ctx.fillRect(s[0] + dx / d * push, s[1] + dy / d * push, s[2] * 1.4, s[2] * 1.4);
    });
    if (dt) parts.forEach(function (p) { p.a += dt * 0.9 / Math.pow(p.r, 1.5); });
    ctx.globalCompositeOperation = "lighter";
    function disk(front) {
      parts.forEach(function (p) {
        var sn = Math.sin(p.a); if ((sn > 0) !== front) return;
        var x = cx + Math.cos(p.a) * p.r * R * 1.05, y = cy + sn * p.r * R * sinT;
        var dop = 1 + 0.75 * (-Math.cos(p.a)); // approaching side brighter
        ctx.fillStyle = col(p.r, (0.12 + 0.3 / p.r) * dop * (0.6 + p.k));
        ctx.beginPath(); ctx.arc(x, y, p.s * (1 + (front ? 0.3 : 0)), 0, 6.283); ctx.fill();
      });
    }
    disk(false);
    // lensed image of the far side of the disk: a glow arched over and under the shadow
    var lg = ctx.createRadialGradient(cx, cy, R * 0.95, cx, cy, R * 1.9);
    lg.addColorStop(0, "rgba(255,210,140,0.55)"); lg.addColorStop(0.25, "rgba(255,150,70,0.28)"); lg.addColorStop(1, "rgba(255,120,50,0)");
    ctx.fillStyle = lg; ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.9, R * (1.9 - 0.6 * sinT), 0, 0, 6.283); ctx.fill();
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.283); ctx.fill();
    ctx.strokeStyle = "rgba(255,236,200,0.9)"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(cx, cy, R * 1.02, 0, 6.283); ctx.stroke();
    ctx.globalCompositeOperation = "lighter";
    disk(true);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgba(166,176,207,0.9)"; ctx.font = "12px Geist, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("Shadow ≈ 2.6 r_s", cx, cy + R * 0.12);
  }
  var raf = 0, last = 0;
  function loop(t) {
    raf = 0;
    if (!st.visible) return;
    var dt = last && st.spin ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
    draw(dt);
    if (st.spin) raf = requestAnimationFrame(loop); else last = 0;
  }
  function kick() { if (!raf && st.visible) raf = requestAnimationFrame(loop); }
  if (window.ResizeObserver) new ResizeObserver(function () { if (st.visible) { resize(); kick(); } }).observe(stage);
  O.on("route", function (r) { st.visible = r.view === "lab" && r.sub === "bh"; if (st.visible) { resize(); kick(); } });
  O.on("settings", function (S) { if (S.still && st.spin) setSpin(false); });
  setSpin(st.spin);
  update();
})();
