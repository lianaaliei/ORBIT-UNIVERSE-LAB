/* ORBIT Tool 5: Sky Tonight. GMST/LST, alt/az, Schlyter's low-precision planets and Moon, dusk/dawn, all offline. */
(function () {
  "use strict";
  var O = window.ORBIT, h = O.h, $ = O.$;
  var R = Math.PI / 180, sin = function (x) { return Math.sin(x * R); }, cos = function (x) { return Math.cos(x * R); };
  var atan2 = function (y, x) { return Math.atan2(y, x) / R; }, rev = function (x) { return ((x % 360) + 360) % 360; };

  var CITIES = [
    ["Tehran", 35.69, 51.39], ["Mashhad", 36.30, 59.61], ["Isfahan", 32.65, 51.67], ["Shiraz", 29.59, 52.58], ["Tabriz", 38.08, 46.29],
    ["Amsterdam", 52.37, 4.90], ["Madrid", 40.42, -3.70], ["London", 51.51, -0.13], ["Paris", 48.86, 2.35], ["Berlin", 52.52, 13.40],
    ["Stockholm", 59.33, 18.07], ["Helsinki", 60.17, 24.94], ["Vilnius", 54.69, 25.28], ["Riga", 56.95, 24.11], ["Tallinn", 59.44, 24.75],
    ["Vienna", 48.21, 16.37], ["Zurich", 47.38, 8.54], ["Istanbul", 41.01, 28.98], ["Dubai", 25.20, 55.27], ["New York", 40.71, -74.01],
    ["Los Angeles", 34.05, -118.24], ["Toronto", 43.65, -79.38], ["Tokyo", 35.68, 139.69], ["Sydney", -33.87, 151.21], ["Delhi", 28.61, 77.21],
    ["Beijing", 39.90, 116.40], ["Cairo", 30.04, 31.24], ["São Paulo", -23.55, -46.63], ["Moscow", 55.76, 37.62]
  ];
  // name, type, RA (h, J2000), Dec (deg), magnitude, how to see it
  var EYE = "Naked eye", BIN = "Binoculars", TEL = "Telescope";
  var TARGETS = [
    ["Sirius", "Star", 6.752, -16.716, -1.46, EYE], ["Canopus", "Star", 6.399, -52.696, -0.74, EYE],
    ["Alpha Centauri", "Star", 14.660, -60.835, -0.27, EYE], ["Arcturus", "Star", 14.261, 19.182, -0.05, EYE],
    ["Vega", "Star", 18.616, 38.784, 0.03, EYE], ["Capella", "Star", 5.278, 45.998, 0.08, EYE],
    ["Rigel", "Star", 5.242, -8.202, 0.13, EYE], ["Procyon", "Star", 7.655, 5.225, 0.34, EYE],
    ["Betelgeuse", "Star", 5.919, 7.407, 0.50, EYE], ["Altair", "Star", 19.846, 8.868, 0.77, EYE],
    ["Aldebaran", "Star", 4.599, 16.509, 0.85, EYE], ["Spica", "Star", 13.420, -11.161, 0.97, EYE],
    ["Antares", "Star", 16.490, -26.432, 1.09, EYE], ["Pollux", "Star", 7.755, 28.026, 1.14, EYE],
    ["Fomalhaut", "Star", 22.961, -29.622, 1.16, EYE], ["Deneb", "Star", 20.690, 45.280, 1.25, EYE],
    ["Regulus", "Star", 10.140, 11.967, 1.35, EYE], ["Polaris", "Star", 2.530, 89.264, 1.98, EYE],
    ["Large Magellanic Cloud", "Galaxy", 5.392, -69.756, 0.9, EYE], ["Pleiades (M45)", "Open cluster", 3.783, 24.117, 1.6, EYE],
    ["Andromeda Galaxy (M31)", "Galaxy", 0.712, 41.269, 3.4, EYE], ["Orion Nebula (M42)", "Nebula", 5.588, -5.391, 4.0, EYE],
    ["Beehive Cluster (M44)", "Open cluster", 8.667, 19.983, 3.7, BIN], ["Omega Centauri", "Globular cluster", 13.447, -47.479, 3.9, BIN],
    ["Double Cluster", "Open clusters", 2.333, 57.133, 4.3, BIN], ["Hercules Cluster (M13)", "Globular cluster", 16.695, 36.460, 5.8, BIN],
    ["Lagoon Nebula (M8)", "Nebula", 18.060, -24.383, 6.0, BIN], ["Crab Nebula (M1)", "Supernova remnant", 5.575, 22.014, 8.4, TEL],
    ["Whirlpool Galaxy (M51)", "Galaxy", 13.498, 47.195, 8.4, TEL], ["Ring Nebula (M57)", "Planetary nebula", 18.893, 33.029, 8.8, TEL]
  ];
  // Schlyter elements: N, i, w, a, e, M as [base, rate per day]; magnitude base and phase coefficient
  var PLANETS = [
    ["Mercury", [48.3313, 3.24587e-5], [7.0047, 5e-8], [29.1241, 1.01444e-5], [0.387098, 0], [0.205635, 5.59e-10], [168.6562, 4.0923344368], -0.36, 0.027],
    ["Venus", [76.6799, 2.4659e-5], [3.3946, 2.75e-8], [54.891, 1.38374e-5], [0.72333, 0], [0.006773, -1.302e-9], [48.0052, 1.6021302244], -4.34, 0.013],
    ["Mars", [49.5574, 2.11081e-5], [1.8497, -1.78e-8], [286.5016, 2.92961e-5], [1.523688, 0], [0.093405, 2.516e-9], [18.6021, 0.5240207766], -1.51, 0.016],
    ["Jupiter", [100.4542, 2.76854e-5], [1.303, -1.557e-7], [273.8777, 1.64505e-5], [5.20256, 0], [0.048498, 4.469e-9], [19.895, 0.0830853001], -9.25, 0.014],
    ["Saturn", [113.6634, 2.3898e-5], [2.4886, -1.081e-7], [339.3939, 2.97661e-5], [9.55475, 0], [0.055546, -9.499e-9], [316.967, 0.0334442282], -9.0, 0.044],
    ["Uranus", [74.0005, 1.3978e-5], [0.7733, 1.9e-8], [96.6612, 3.0565e-5], [19.18171, -1.55e-8], [0.047318, 7.45e-9], [142.5905, 0.011725806], -7.15, 0.001],
    ["Neptune", [131.7806, 3.0173e-5], [1.77, -2.55e-7], [272.8461, -6.027e-6], [30.05826, 3.313e-8], [0.008606, 2.15e-9], [260.2471, 0.005995147], -6.9, 0.001]
  ];

  function kepler(M, e) { var E = M + (e / R) * sin(M) * (1 + e * cos(M)); for (var k = 0; k < 4; k++) E = E - (E - (e / R) * sin(E) - M) / (1 - e * cos(E)); return E; }
  function orbit(N, i, w, a, e, M) {
    var E = kepler(rev(M), e), xv = a * (cos(E) - e), yv = a * Math.sqrt(1 - e * e) * sin(E);
    var v = atan2(yv, xv), r = Math.hypot(xv, yv), u = v + w;
    var x = r * (cos(N) * cos(u) - sin(N) * sin(u) * cos(i)), y = r * (sin(N) * cos(u) + cos(N) * sin(u) * cos(i)), z = r * sin(u) * sin(i);
    return { lon: atan2(y, x), lat: atan2(z, Math.hypot(x, y)), r: r };
  }
  function sunPos(d) {
    var w = 282.9404 + 4.70935e-5 * d, e = 0.016709 - 1.151e-9 * d, M = rev(356.047 + 0.9856002585 * d);
    var E = kepler(M, e), xv = cos(E) - e, yv = Math.sqrt(1 - e * e) * sin(E);
    return { lon: rev(atan2(yv, xv) + w), r: Math.hypot(xv, yv), M: M, L: rev(M + w) };
  }
  function toEq(lon, lat, d) {
    var ecl = 23.4393 - 3.563e-7 * d, x = cos(lon) * cos(lat), y = sin(lon) * cos(lat), z = sin(lat);
    var ye = y * cos(ecl) - z * sin(ecl), ze = y * sin(ecl) + z * cos(ecl);
    return { ra: rev(atan2(ye, x)), dec: atan2(ze, Math.hypot(x, ye)) };
  }
  function planet(p, d, sun) {
    var el = function (k) { return p[k][0] + p[k][1] * d; };
    var o = orbit(el(1), el(2), el(3), el(4), el(5), el(6));
    var Mj = 19.895 + 0.0830853001 * d, Ms = 316.967 + 0.0334442282 * d, Mu = 142.5905 + 0.011725806 * d;
    if (p[0] === "Jupiter") o.lon += -0.332 * sin(2 * Mj - 5 * Ms - 67.6) - 0.056 * sin(2 * Mj - 2 * Ms + 21) + 0.042 * sin(3 * Mj - 5 * Ms + 21) - 0.036 * sin(Mj - 2 * Ms) + 0.022 * cos(Mj - Ms) + 0.023 * sin(2 * Mj - 3 * Ms + 52) - 0.016 * sin(Mj - 5 * Ms - 69);
    if (p[0] === "Saturn") { o.lon += 0.812 * sin(2 * Mj - 5 * Ms - 67.6) - 0.229 * cos(2 * Mj - 4 * Ms - 2) + 0.119 * sin(Mj - 2 * Ms - 3) + 0.046 * sin(2 * Mj - 6 * Ms - 69) + 0.014 * sin(Mj - 3 * Ms + 32); o.lat += -0.02 * cos(2 * Mj - 4 * Ms - 2) + 0.018 * sin(2 * Mj - 6 * Ms - 49); }
    if (p[0] === "Uranus") o.lon += 0.04 * sin(Ms - 2 * Mu + 6) + 0.035 * sin(Ms - 3 * Mu + 33) - 0.015 * sin(Mj - Mu + 20);
    var xh = o.r * cos(o.lon) * cos(o.lat), yh = o.r * sin(o.lon) * cos(o.lat), zh = o.r * sin(o.lat);
    var xg = xh + sun.r * cos(sun.lon), yg = yh + sun.r * sin(sun.lon), dist = Math.hypot(xg, yg, zh);
    var fv = Math.acos(Math.max(-1, Math.min(1, (o.r * o.r + dist * dist - sun.r * sun.r) / (2 * o.r * dist)))) / R;
    var mag = p[7] + 5 * Math.log10(o.r * dist) + p[8] * fv + (p[0] === "Mercury" ? 2.2e-13 * Math.pow(fv, 6) : p[0] === "Venus" ? 4.2e-7 * Math.pow(fv, 3) : 0);
    var eq = toEq(atan2(yg, xg), atan2(zh, Math.hypot(xg, yg)), d);
    eq.mag = mag; return eq;
  }
  function moon(d, sun) {
    var N = 125.1228 - 0.0529538083 * d, w = 318.0634 + 0.1643573223 * d, M = rev(115.3654 + 13.0649929509 * d);
    var o = orbit(N, 5.1454, w, 60.2666, 0.0549, M);
    var Lm = rev(N + w + M), D = Lm - sun.L, F = Lm - N, Ms = sun.M;
    var lon = o.lon - 1.274 * sin(M - 2 * D) + 0.658 * sin(2 * D) - 0.186 * sin(Ms) - 0.059 * sin(2 * M - 2 * D) - 0.057 * sin(M - 2 * D + Ms) + 0.053 * sin(M + 2 * D) + 0.046 * sin(2 * D - Ms) + 0.041 * sin(M - Ms) - 0.035 * sin(D) - 0.031 * sin(M + Ms) - 0.015 * sin(2 * F - 2 * D) + 0.011 * sin(M - 4 * D);
    var lat = o.lat - 0.173 * sin(F - 2 * D) - 0.055 * sin(M - F - 2 * D) - 0.046 * sin(M + F - 2 * D) + 0.033 * sin(F + 2 * D) + 0.017 * sin(2 * M + F);
    var eq = toEq(lon, lat, d), elong = rev(lon - sun.lon);
    eq.illum = (1 - Math.cos(Math.acos(cos(elong) * cos(lat)))) / 2;
    eq.waxing = elong < 180;
    eq.mag = -12.7 + 0.026 * Math.abs(180 - Math.acos(cos(elong) * cos(lat)) / R) + 4e-9 * Math.pow(Math.abs(180 - Math.acos(cos(elong) * cos(lat)) / R), 4);
    return eq;
  }
  function horiz(ra, dec, lst, lat) {
    var H = lst - ra, alt = Math.asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(H)) / R;
    var az = rev(atan2(sin(H), cos(H) * sin(lat) - Math.tan(dec * R) * cos(lat)) + 180);
    return { alt: alt, az: az };
  }
  function lstOf(t, lonE) { var jd = t / 864e5 + 2440587.5; return rev(280.46061837 + 360.98564736629 * (jd - 2451545) + lonE); }
  function dayNum(t) { return t / 864e5 + 2440587.5 - 2451543.5; }
  var PTS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  function compass(az) { return PTS[Math.round(az / 22.5) % 16]; }
  function hm(t) { return new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); }
  function day(t) { return new Date(t).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }); }

  /* ---------- the night's computation ---------- */
  var STEP = 10 * 6e4, night = null;
  function bodiesAt(t) {
    var d = dayNum(t), sun = sunPos(d), list = [];
    var se = toEq(sun.lon, 0, d); list.push({ name: "Sun", ra: se.ra, dec: se.dec, sun: true });
    var m = moon(d, sun); list.push({ name: "Moon", type: "Moon", ra: m.ra, dec: m.dec, mag: m.mag, use: EYE, moon: m });
    PLANETS.forEach(function (p) { var e = planet(p, d, sun); list.push({ name: p[0], type: "Planet", ra: e.ra, dec: e.dec, mag: e.mag, use: e.mag < 5.5 ? EYE : e.mag < 7.5 ? BIN : TEL }); });
    TARGETS.forEach(function (s) { list.push({ name: s[0], type: s[1], ra: s[2] * 15, dec: s[3], mag: s[4], use: s[5] }); });
    return list;
  }
  function compute(lat, lon, dateStr) {
    var p = dateStr.split("-"), t0 = new Date(+p[0], +p[1] - 1, +p[2], 12, 0, 0).getTime(), samples = [];
    for (var t = t0; t <= t0 + 864e5; t += STEP) {
      var lst = lstOf(t, lon), bs = bodiesAt(t);
      samples.push({ t: t, lst: lst, bodies: bs, pos: bs.map(function (b) { var a = horiz(b.ra, b.dec, lst, lat); if (b.moon) a.alt -= 0.95 * cos(a.alt); return a; }) });
    }
    var sunAlt = samples.map(function (s) { return s.pos[0].alt; }), minSun = Math.min.apply(null, sunAlt);
    var limit = minSun < -18 ? -18 : minSun < -12 ? -12 : minSun < -6 ? -6 : 99;
    var dark = samples.filter(function (s, i) { return sunAlt[i] < limit; });
    if (!dark.length) dark = samples.filter(function (s, i) { return sunAlt[i] === minSun; });
    var rows = [];
    samples[0].bodies.forEach(function (b, k) {
      if (b.sun) return;
      var best = null;
      dark.forEach(function (s) { var a = s.pos[k]; if (!best || a.alt > best.alt) best = { alt: a.alt, az: a.az, t: s.t, b: s.bodies[k] }; });
      if (best && best.alt >= 10) rows.push(best);
    });
    rows.sort(function (a, b) { return a.b.mag - b.b.mag; });
    return { samples: samples, dark: dark, limit: limit, minSun: minSun, rows: rows, lat: lat, lon: lon };
  }

  /* ---------- UI ---------- */
  var sel = $("sky-city"), latI = $("sky-lat"), lonI = $("sky-lon"), dateI = $("sky-date"), slider = $("sky-t"), msg = $("sky-msg");
  sel.appendChild(h("option", { value: "", text: "Custom (enter latitude and longitude)" }));
  CITIES.forEach(function (c, i) { sel.appendChild(h("option", { value: String(i), text: c[0] })); });
  function setCity(i) { sel.value = String(i); latI.value = CITIES[i][1]; lonI.value = CITIES[i][2]; }
  setCity(0);
  var now = new Date(); if (now.getHours() < 6) now.setDate(now.getDate() - 1);
  dateI.value = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
  function note(text, tone) { msg.textContent = text || ""; if (tone) msg.setAttribute("data-tone", tone); else msg.removeAttribute("data-tone"); }

  function run() {
    var lat = parseFloat(latI.value), lon = parseFloat(lonI.value);
    if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || !dateI.value) { note("Enter a latitude from -90 to 90 and a longitude from -180 to 180, and pick a date.", "bad"); return; }
    night = compute(lat, lon, dateI.value);
    var w = night.dark, a = w[0].t, z = w[w.length - 1].t, out = O.clear($("sky-sum"));
    function ro(k, v, n) { out.appendChild(h("div", { class: "x-readout" }, [h("span", { text: k }), h("b", { text: v }), n ? h("small", { text: n }) : null])); }
    var label = night.limit === -18 ? "Astronomical" : night.limit === -12 ? "Nautical" : night.limit === -6 ? "Civil" : "No";
    if (night.limit === 99) ro("Darkness", "None", "The Sun stays up all night here; showing its lowest point");
    else { ro(label + " dusk", hm(a), day(a)); ro(label + " dawn", hm(z + STEP), day(z + STEP)); }
    var mo = night.samples[Math.floor(night.samples.length / 2)].bodies[1].moon;
    var pct = Math.round(mo.illum * 100), phase = pct < 3 ? "New Moon" : pct > 97 ? "Full Moon" : (mo.waxing ? "Waxing " : "Waning ") + (pct < 47 ? "crescent" : pct <= 53 ? (mo.waxing ? "first quarter" : "last quarter") : "gibbous");
    ro("Moon", phase, pct + "% lit at midnight" + (pct > 60 ? "; its glare hides faint objects" : ""));
    ro("Visible above 10°", String(night.rows.length), "of " + (TARGETS.length + 8) + " targets");
    note(night.limit === -18 ? "" : night.limit === 99 ? "No true night on this date at this latitude." : "The Sun never gets 18° below the horizon tonight, so this uses the darkest window (Sun below " + -night.limit + "°).");
    var tb = O.clear($("sky-rows"));
    if (!night.rows.length) tb.appendChild(h("tr", null, h("td", { colspan: "6", class: "muted", text: "Nothing from the list climbs above 10° in darkness." })));
    night.rows.forEach(function (r) {
      var sub = r.b.moon ? phase + ", " + pct + "% lit" : r.b.type;
      tb.appendChild(h("tr", null, [
        h("th", { scope: "row" }, [r.b.name, h("small", { text: sub })]),
        h("td", { text: hm(r.t) }), h("td", { class: "num", text: Math.round(r.alt) + "°" }),
        h("td", { text: compass(r.az) + " (" + Math.round(r.az) + "°)" }),
        h("td", { class: "num", text: (r.b.mag < 0 ? "−" : "") + Math.abs(r.b.mag).toFixed(1) }), h("td", { text: r.b.use })
      ]));
    });
    slider.max = String(w.length - 1);
    var mid = night.samples.findIndex(function (s) { return new Date(s.t).getHours() === 22; });
    var di = w.indexOf(night.samples[mid]);
    slider.value = String(di >= 0 ? di : Math.floor((w.length - 1) / 2));
    draw();
  }

  /* ---------- polar chart ---------- */
  var cv = $("sky-chart"), stage = $("sky-stage"), ctx = cv.getContext("2d"), S = 0;
  stage.style.aspectRatio = "1"; stage.style.maxHeight = "560px"; stage.style.width = "100%"; stage.style.marginInline = "auto";
  function resize() {
    var r = stage.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    S = Math.min(r.width, r.height || r.width); if (!S) return;
    cv.width = Math.round(S * dpr); cv.height = Math.round(S * dpr); cv.style.width = S + "px"; cv.style.height = S + "px"; cv.style.margin = "0 auto";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function draw() {
    if (!night) return;
    if (!S) resize(); if (!S) return;
    var s = night.dark[+slider.value] || night.dark[0], c = S / 2, rad = c - 26;
    $("sky-t-o").textContent = hm(s.t);
    ctx.clearRect(0, 0, S, S);
    ctx.strokeStyle = "rgba(160,180,230,0.28)"; ctx.lineWidth = 1;
    [0, 30, 60].forEach(function (alt) { ctx.beginPath(); ctx.arc(c, c, rad * (90 - alt) / 90, 0, 2 * Math.PI); ctx.stroke(); });
    ctx.beginPath(); ctx.moveTo(c - rad, c); ctx.lineTo(c + rad, c); ctx.moveTo(c, c - rad); ctx.lineTo(c, c + rad); ctx.stroke();
    ctx.fillStyle = "#c9d4f5"; ctx.font = "500 13px Geist, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    [["N", 0], ["E", 90], ["S", 180], ["W", 270]].forEach(function (p) { ctx.fillText(p[0], c - (rad + 14) * sin(p[1]), c - (rad + 14) * cos(p[1])); });
    ctx.font = "12px Geist, sans-serif"; ctx.textAlign = "left";
    s.bodies.forEach(function (b, k) {
      var a = s.pos[k]; if (b.sun || a.alt < 0) return;
      var r = rad * (90 - a.alt) / 90, x = c - r * sin(a.az), y = c - r * cos(a.az);
      var size = b.moon ? 7 : Math.max(1.6, 4.6 - 0.7 * b.mag);
      ctx.fillStyle = b.moon ? "#f4ecd0" : b.type === "Planet" ? "#ffd592" : b.type === "Star" ? "#eef3ff" : "#9fe9f2";
      ctx.globalAlpha = a.alt < 10 ? 0.45 : 1;
      if (b.type === "Star" || b.moon || b.type === "Planet") { ctx.beginPath(); ctx.arc(x, y, size, 0, 2 * Math.PI); ctx.fill(); }
      else { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, 4, 0, 2 * Math.PI); ctx.stroke(); }
      if (b.mag < 1.5 || b.type !== "Star") { ctx.fillStyle = "rgba(220,228,250,0.85)"; ctx.fillText(b.name.replace(/ \(M\d+\)/, ""), x + size + 4, y); }
      ctx.globalAlpha = 1;
    });
    ctx.fillStyle = "rgba(201,212,245,0.7)"; ctx.textAlign = "left"; ctx.fillText("Centre: overhead · edge: horizon · rings at 30° and 60°", 10, S - 10);
  }

  /* ---------- events ---------- */
  sel.addEventListener("change", function () { if (sel.value !== "") { setCity(+sel.value); note(""); run(); } });
  [latI, lonI].forEach(function (i) { i.addEventListener("change", function () { sel.value = ""; run(); }); });
  dateI.addEventListener("change", run);
  slider.addEventListener("input", draw);
  $("sky-geo").addEventListener("click", function () {
    if (!navigator.geolocation) { note("This browser can't share its location. Pick a city or type your latitude and longitude.", "bad"); return; }
    note("Asking your browser for your location…");
    navigator.geolocation.getCurrentPosition(function (p) {
      sel.value = ""; latI.value = p.coords.latitude.toFixed(2); lonI.value = p.coords.longitude.toFixed(2);
      note("Using your location: " + latI.value + "°, " + lonI.value + "°.", "good"); run();
    }, function (e) {
      note(e && e.code === 1 ? "Location is blocked for this page, which is fine: pick the nearest city or type your latitude and longitude." : "Couldn't get your location just now. Pick a city or type your latitude and longitude.", "bad");
    }, { timeout: 10000, maximumAge: 6e5 });
  });
  if (window.ResizeObserver) new ResizeObserver(function () { resize(); draw(); }).observe(stage);
  O.on("route", function (r) { if (r.view === "lab" && r.sub === "sky") { if (!night) run(); else { resize(); draw(); } } });
  if (O.route && O.route.sub === "sky") run();
  /* engine hook for the Next events card: Moon-Sun elongation (0 new, 180 full) at time t */
  O.skyEngine = {
    moonElong: function (t) {
      var d = dayNum(t), s = sunPos(d);
      var N = 125.1228 - 0.0529538083 * d, w = 318.0634 + 0.1643573223 * d, M = rev(115.3654 + 13.0649929509 * d);
      var o = orbit(N, 5.1454, w, 60.2666, 0.0549, M);
      var Lm = rev(N + w + M), D = Lm - s.L, Ms = s.M;
      var lon = o.lon - 1.274 * sin(M - 2 * D) + 0.658 * sin(2 * D) - 0.186 * sin(Ms) - 0.059 * sin(2 * M - 2 * D) - 0.057 * sin(M - 2 * D + Ms) + 0.053 * sin(M + 2 * D) + 0.046 * sin(2 * D - Ms) + 0.041 * sin(M - Ms) - 0.035 * sin(D) - 0.031 * sin(M + Ms);
      return rev(lon - s.lon);
    },
    illum: function (t) { var d = dayNum(t); return moon(d, sunPos(d)).illum; },
  };
  O.emit("sky-engine", O.skyEngine);
})();
