/* ORBIT Discover: a 24-object catalog with filter chips, search and generated art. */
(function () {
  "use strict";
  var O = window.ORBIT, h = O.h, $ = O.$, sv = O.sv;
  var CATS = [["all", "All"], ["star", "Stars"], ["galaxy", "Galaxies"], ["nebula", "Nebulae"], ["exoplanet", "Exoplanets"], ["blackhole", "Black Holes"], ["solar", "Solar System"]];
  var REF = "NASA · ESA · Wikipedia";
  var OBJ = [
    { n: "Sirius", c: "star", t: "A1V main-sequence star + white dwarf", d: "The brightest star in the night sky, in Canis Major. Sirius A is a hot white star twice the Sun's mass, orbited by the faint white dwarf Sirius B.", m: [["Distance", "8.6 ly"], ["Mass", "2.06 M☉ (Sirius A)"], ["Radius", "1.71 R☉"]], f: ["Apparent magnitude −1.46, the brightest of any star after the Sun.", "Sirius B is a white dwarf about the size of Earth, yet nearly as massive as the Sun.", "The pair orbit each other every 50 years."], art: ["star", "#cfe0ff"] },
    { n: "Betelgeuse", c: "star", t: "M-type red supergiant", d: "Orion's red shoulder: a dying giant star so large that, placed at the Sun, it would reach past the orbit of Mars.", m: [["Distance", "About 550 ly (uncertain)"], ["Mass", "About 15 to 20 M☉"], ["Radius", "About 700 to 1,000 R☉"]], f: ["It dimmed sharply in 2019 to 2020, the Great Dimming, after puffing out a dust cloud.", "It is expected to explode as a supernova within roughly the next 100,000 years.", "It is a semi-regular variable star whose brightness changes over months and years."], art: ["star", "#ff8a5c", 1.25] },
    { n: "Proxima Centauri", c: "star", t: "M5.5V red dwarf, flare star", d: "The nearest star to the Sun, a small, cool red dwarf in the Alpha Centauri system. It is too faint to see without a telescope.", m: [["Distance", "4.25 ly"], ["Mass", "0.12 M☉"], ["Radius", "0.15 R☉"]], f: ["It hosts at least one confirmed planet, Proxima b, in its habitable zone.", "It orbits Alpha Centauri A and B at a distance of about 13,000 AU.", "Strong flares can briefly make it many times brighter."], art: ["star", "#ff6a3d", 0.6] },
    { n: "Polaris", c: "star", t: "F7 yellow supergiant, Cepheid variable", d: "The North Star, sitting less than a degree from the north celestial pole, so it barely moves as the sky turns.", m: [["Distance", "About 430 ly"], ["Mass", "About 5.4 M☉"], ["Radius", "About 37 R☉"]], f: ["It is the nearest Cepheid variable, pulsing in brightness every 4 days.", "Polaris is a triple star system.", "Navigators have used it for centuries to find north and judge their latitude."], art: ["star", "#fff1c9"] },
    { n: "Andromeda Galaxy (M31)", c: "galaxy", t: "Spiral galaxy", d: "The nearest large galaxy to the Milky Way, visible to the naked eye from dark sites as a faint smudge in Andromeda.", m: [["Distance", "2.5 million ly"], ["Size", "About 150,000 to 220,000 ly across"], ["Stars", "About 1 trillion"]], f: ["Edwin Hubble's 1920s measurements of its Cepheid stars proved it lies far outside the Milky Way.", "It is approaching us at about 110 km/s.", "It is one of the most distant objects easily seen with the naked eye."], art: ["galaxy", "#ffd9a8", 0.35] },
    { n: "Milky Way", c: "galaxy", t: "Barred spiral galaxy", d: "Our home galaxy. From inside it, we see its disk as a pale band of light across the night sky.", m: [["Sun to centre", "About 26,000 ly"], ["Size", "About 100,000 ly across"], ["Stars", "100 to 400 billion"]], f: ["The Sun takes about 230 million years to orbit the galactic centre once.", "A supermassive black hole, Sgr A*, sits at its centre.", "It has a central bar of stars and several spiral arms."], art: ["galaxy", "#cfe0ff", 0.5, true] },
    { n: "Large Magellanic Cloud", c: "galaxy", t: "Satellite galaxy (Magellanic spiral)", d: "A dwarf galaxy orbiting the Milky Way, easily seen with the naked eye from the Southern Hemisphere.", m: [["Distance", "About 160,000 ly"], ["Size", "About 30,000 ly across"], ["Type", "Irregular / Magellanic spiral"]], f: ["It hosts the Tarantula Nebula, the most active star-forming region in our Local Group.", "Supernova 1987A, the closest seen in modern times, exploded here.", "It is named after Ferdinand Magellan, whose crew recorded it in 1519."], art: ["irregular", "#bfd2ff"] },
    { n: "Sombrero Galaxy (M104)", c: "galaxy", t: "Spiral galaxy with a huge bulge", d: "A galaxy seen almost edge-on, with a bright central bulge and a dark lane of dust that makes it look like a wide-brimmed hat.", m: [["Distance", "About 30 million ly"], ["Size", "About 50,000 ly across"], ["Location", "Virgo"]], f: ["Its dust ring is where most of its new stars form.", "Its centre holds a black hole of about a billion solar masses.", "Hubble and JWST images of it are among the most famous galaxy portraits."], art: ["sombrero", "#ffe2b8"] },
    { n: "Orion Nebula (M42)", c: "nebula", t: "Emission nebula, star nursery", d: "A glowing cloud of gas and dust in Orion's sword, where thousands of new stars are forming. Visible to the naked eye.", m: [["Distance", "About 1,340 ly"], ["Size", "About 24 ly across"], ["Type", "H II region"]], f: ["It is the nearest region of massive star formation to Earth.", "Its glow is powered by the Trapezium, a cluster of young, hot stars.", "Hubble found protoplanetary disks, planets in the making, inside it."], art: ["nebula", ["#ff6fa8", "#7fb0ff", "#ffcf8a"]] },
    { n: "Crab Nebula (M1)", c: "nebula", t: "Supernova remnant", d: "The expanding debris of a star that exploded in 1054 and was recorded by Chinese astronomers as a 'guest star' visible in daylight.", m: [["Distance", "About 6,500 ly"], ["Size", "About 11 ly across"], ["Location", "Taurus"]], f: ["At its heart spins the Crab Pulsar, a neutron star turning about 30 times a second.", "The nebula is still expanding at about 1,500 km/s.", "It was the first object in Charles Messier's catalogue."], art: ["nebula", ["#ff8a5c", "#5fe3f0", "#b49cff"]] },
    { n: "Pillars of Creation (Eagle Nebula, M16)", c: "nebula", t: "Star-forming columns of gas and dust", d: "Towering columns of cold gas in the Eagle Nebula, sculpted by light from nearby young stars. New stars are forming inside them.", m: [["Distance", "About 6,500 ly"], ["Tallest pillar", "About 4 ly"], ["Location", "Serpens"]], f: ["Hubble's 1995 image made them one of the most famous pictures in astronomy.", "JWST imaged them again in 2022 in infrared, seeing through much of the dust.", "Ultraviolet light from hot stars is slowly eroding the pillars."], art: ["pillars", ["#c99a6b", "#5fe3f0"]] },
    { n: "Helix Nebula (NGC 7293)", c: "nebula", t: "Planetary nebula", d: "The shed outer layers of a Sun-like star, glowing around the white dwarf left behind. It shows the Sun's likely fate.", m: [["Distance", "About 650 ly"], ["Size", "About 2.5 ly across"], ["Location", "Aquarius"]], f: ["It is one of the nearest planetary nebulae to Earth.", "Its look has earned it the nickname 'the Eye of God'.", "Planetary nebulae have nothing to do with planets; the name comes from how they looked in early telescopes."], art: ["ring", ["#5fe3f0", "#ff6a5c"]] },
    { n: "TRAPPIST-1e", c: "exoplanet", t: "Rocky exoplanet", d: "One of seven Earth-sized planets around the ultracool red dwarf TRAPPIST-1, and one of the best candidates for a rocky world with liquid water.", m: [["Distance", "About 40 ly"], ["Radius", "About 0.92 R⊕"], ["Year", "6.1 days"]], f: ["TRAPPIST-1's seven planets were announced in 2017 using NASA's Spitzer telescope.", "All seven orbits would fit well inside Mercury's orbit around the Sun.", "TRAPPIST-1e orbits within its star's habitable zone."], art: ["planet", ["#6b9bd6", "#3d6fb0"], "#ff5a36"] },
    { n: "Proxima b", c: "exoplanet", t: "Exoplanet, likely rocky", d: "A planet around Proxima Centauri, the nearest star to the Sun. It is the nearest known exoplanet in a habitable zone.", m: [["Distance", "4.2 ly"], ["Mass", "At least about 1.07 M⊕"], ["Year", "11.2 days"]], f: ["It was found in 2016 by the radial-velocity method, from the star's tiny wobble.", "Its star's frequent flares may strip or bake its atmosphere.", "It orbits about 20 times closer to its star than Earth does to the Sun."], art: ["planet", ["#b07a5a", "#7a4a36"], "#ff6a3d"] },
    { n: "51 Pegasi b", c: "exoplanet", t: "Hot Jupiter", d: "The first exoplanet found around a Sun-like star, in 1995: a giant planet orbiting its star in just over four days.", m: [["Distance", "About 50 ly"], ["Mass", "About half of Jupiter's (minimum)"], ["Year", "4.23 days"]], f: ["Michel Mayor and Didier Queloz shared the 2019 Nobel Prize in Physics for its discovery.", "It created a new class of planet: hot Jupiters.", "It has the official name Dimidium."], art: ["planet", ["#e0a36b", "#9c5a33"], "#ffe6a8"], exo: "51 Peg b" },
    { n: "Sagittarius A* (Sgr A*)", c: "blackhole", t: "Supermassive black hole", d: "The black hole at the centre of the Milky Way. Astronomers weighed it by tracking stars racing around it.", m: [["Distance", "About 26,000 ly"], ["Mass", "About 4.3 million M☉"], ["Horizon radius", "About 12.7 million km"]], f: ["The Event Horizon Telescope released its first image in May 2022.", "Reinhard Genzel and Andrea Ghez shared the 2020 Nobel Prize for proving it is there.", "The star S2 orbits it every 16 years."], art: ["bh", "#ffb35c"], bh: 4.3e6 },
    { n: "M87*", c: "blackhole", t: "Supermassive black hole", d: "The black hole at the centre of galaxy M87 in Virgo, and the first black hole ever imaged, in 2019.", m: [["Distance", "About 55 million ly"], ["Mass", "About 6.5 billion M☉"], ["Horizon radius", "About 1.9×10¹⁰ km (about 128 AU)"]], f: ["The Event Horizon Telescope linked radio dishes across Earth to make the image.", "It launches a jet of particles about 5,000 light-years long.", "Its event horizon is larger than our Solar System's planetary orbits."], art: ["bh", "#ff8a3d"], bh: 6.5e9 },
    { n: "Cygnus X-1", c: "blackhole", t: "Stellar-mass black hole in an X-ray binary", d: "A black hole pulling gas from a blue supergiant companion, glowing brightly in X-rays.", m: [["Distance", "About 7,200 ly"], ["Mass", "About 21 M☉"], ["Companion", "Blue supergiant HDE 226868"]], f: ["It was the first object widely accepted as a black hole, in the 1970s.", "Stephen Hawking bet Kip Thorne in 1974 that it was not a black hole, and later conceded.", "The pair orbit each other every 5.6 days."], art: ["bh", "#9fd0ff"], bh: 21.2 },
    { n: "Jupiter", c: "solar", t: "Gas giant planet", d: "The largest planet, more than twice as massive as all the other planets combined, wrapped in bands of cloud.", m: [["From the Sun", "5.20 AU"], ["Mass", "318 M⊕"], ["Radius", "69,911 km"]], f: ["The Great Red Spot is a storm wider than Earth that has raged for centuries.", "A day lasts just under 10 hours, the shortest of any planet.", "It had 95 officially recognised moons in 2023, including Ganymede, the largest moon in the Solar System."], art: ["giant", ["#d8b48a", "#a8784f", "#efe0c8"]] },
    { n: "Saturn", c: "solar", t: "Gas giant planet", d: "The ringed planet. Its rings are mostly water ice, spanning hundreds of thousands of kilometres yet often only tens of metres thick.", m: [["From the Sun", "9.54 AU"], ["Mass", "95 M⊕"], ["Radius", "58,232 km"]], f: ["Its average density is lower than water's.", "Its moon Titan has a thick atmosphere and lakes of liquid methane.", "It has more known moons than any other planet."], art: ["ringed", ["#e6d29a", "#c4a76a"]] },
    { n: "Pluto", c: "solar", t: "Dwarf planet, Kuiper Belt", d: "A small icy world beyond Neptune, reclassified as a dwarf planet in 2006 and visited by NASA's New Horizons in 2015.", m: [["From the Sun", "About 39.5 AU (5.5 light-hours)"], ["Radius", "1,188 km"], ["Year", "248 Earth years"]], f: ["New Horizons revealed a heart-shaped plain of nitrogen ice, Tombaugh Regio.", "Its largest moon, Charon, is half Pluto's size; it has five known moons.", "It was discovered by Clyde Tombaugh in 1930."], art: ["planet", ["#d9c2a8", "#8f7060"], "#ffffff"] },
    { n: "Halley's Comet (1P/Halley)", c: "solar", t: "Periodic comet", d: "The most famous comet, returning to the inner Solar System about every 76 years. Its icy nucleus sheds the glowing tail.", m: [["Period", "About 76 years"], ["Nucleus", "About 15 × 8 km"], ["Next visit", "2061"]], f: ["Edmond Halley predicted its 1758 return, proving comets can orbit the Sun.", "ESA's Giotto probe photographed its nucleus up close in 1986.", "Its dust causes two meteor showers: the Eta Aquariids and the Orionids."], art: ["comet", "#bfe9ff"] },
  ];
  // the brief lists 22 objects by name; two more round out the catalog
  OBJ.splice(4, 0, { n: "Vega", c: "star", t: "A0V main-sequence star", d: "A bright blue-white star in Lyra, one of the three stars of the Summer Triangle, and long used as a brightness reference.", m: [["Distance", "25 ly"], ["Mass", "About 2.1 M☉"], ["Radius", "About 2.4 R☉ (it spins fast and bulges)"]], f: ["It was the first star other than the Sun to be photographed, in 1850.", "A disk of dust around it was found in 1983 by the IRAS satellite.", "Thanks to precession, it will be the North Star in about 12,000 years."], art: ["star", "#dfe8ff"] });
  OBJ.splice(13, 0, { n: "Ring Nebula (M57)", c: "nebula", t: "Planetary nebula", d: "A glowing shell of gas thrown off by a dying star in Lyra, looking like a smoke ring in a small telescope.", m: [["Distance", "About 2,600 ly"], ["Size", "About 1.3 ly across"], ["Location", "Lyra"]], f: ["JWST imaged it in detail in 2023.", "Its central white dwarf is hotter than 100,000 K.", "Charles Messier added it to his catalogue in 1779."], art: ["ring", ["#7fd0ff", "#ffb06b"]] });

  function artFor(o, i) {
    var W = 320, H = 150, a = o.art, kind = a[0], r = O.rng(i * 131 + 17), defs = sv("defs"), kids = [defs], id = "ca" + i;
    function rg(n, stops, attrs) { defs.appendChild(sv("radialGradient", Object.assign({ id: id + n }, attrs || {}), stops.map(function (s) { return sv("stop", { offset: s[0], "stop-color": s[1], "stop-opacity": s[2] == null ? 1 : s[2] }); }))); return "url(#" + id + n + ")"; }
    kids.push(sv("rect", { width: W, height: H, fill: rg("bg", [[0, "#0d1638"], [1, "#03050d"]]) }));
    for (var s = 0; s < 50; s++) kids.push(sv("circle", { cx: r() * W, cy: r() * H, r: r() * 0.9 + 0.2, fill: "#fff", opacity: 0.25 + r() * 0.6 }));
    var cx = W / 2, cy = H / 2;
    if (kind === "star") {
      var sz = 30 * (a[2] || 1);
      kids.push(sv("circle", { cx: cx, cy: cy, r: sz * 2.4, fill: rg("g", [[0, a[1]], [0.25, a[1], 0.6], [1, a[1], 0]]) }));
      kids.push(sv("circle", { cx: cx, cy: cy, r: sz * 0.6, fill: "#fff" }));
      kids.push(sv("path", { d: "M" + (cx - sz * 2) + " " + cy + "H" + (cx + sz * 2) + "M" + cx + " " + (cy - sz * 1.6) + "V" + (cy + sz * 1.6), stroke: a[1], "stroke-opacity": 0.5, "stroke-width": 1 }));
    } else if (kind === "galaxy" || kind === "sombrero") {
      var flat = kind === "sombrero" ? 0.22 : a[2];
      kids.push(sv("ellipse", { cx: cx, cy: cy, rx: 120, ry: 120 * flat, transform: "rotate(-18 " + cx + " " + cy + ")", fill: rg("g", [[0, "#fff"], [0.15, a[1]], [0.55, "#6f7fd0", 0.4], [1, "#000", 0]]) }));
      if (a[3]) kids.push(sv("rect", { x: 0, y: cy - 18, width: W, height: 36, fill: rg("band", [[0, a[1], 0.5], [1, a[1], 0]], { cx: "0.5", cy: "0.5", r: "0.5" }) }));
      if (kind === "sombrero") kids.push(sv("ellipse", { cx: cx, cy: cy + 3, rx: 118, ry: 6, transform: "rotate(-18 " + cx + " " + cy + ")", fill: "#1a0f08", opacity: 0.85 }));
      for (var k = 0; k < 60; k++) { var t = r() * 6.28, rr = 20 + r() * 90; kids.push(sv("circle", { cx: cx + Math.cos(t) * rr, cy: cy + Math.sin(t) * rr * flat, r: 0.8 + r(), fill: "#cfe0ff", opacity: 0.5, transform: "rotate(-18 " + cx + " " + cy + ")" })); }
    } else if (kind === "irregular") {
      for (var q = 0; q < 6; q++) kids.push(sv("ellipse", { cx: cx - 60 + r() * 120, cy: cy - 30 + r() * 60, rx: 30 + r() * 40, ry: 16 + r() * 22, fill: rg("i" + q, [[0, a[1], 0.7], [1, a[1], 0]]) }));
      kids.push(sv("circle", { cx: cx + 40, cy: cy - 10, r: 14, fill: rg("t", [[0, "#ff8fb6"], [1, "#ff8fb6", 0]]) }));
    } else if (kind === "nebula" || kind === "pillars") {
      a[1].forEach(function (c, j) { for (var q = 0; q < 4; q++) kids.push(sv("ellipse", { cx: 40 + r() * 240, cy: 20 + r() * 110, rx: 40 + r() * 60, ry: 25 + r() * 40, fill: rg("n" + j + q, [[0, c, 0.55], [1, c, 0]]) })); });
      if (kind === "pillars") [[110, 40, 26], [165, 25, 22], [215, 60, 18]].forEach(function (p) {
        kids.push(sv("path", { d: "M" + (p[0] - p[2]) + " " + H + " C" + (p[0] - p[2]) + " " + (p[1] + 40) + " " + (p[0] - 8) + " " + p[1] + " " + p[0] + " " + p[1] + " C" + (p[0] + 10) + " " + p[1] + " " + (p[0] + p[2] * 0.7) + " " + (p[1] + 40) + " " + (p[0] + p[2]) + " " + H + "Z", fill: "#2a1a12", opacity: 0.9 }));
      });
      if (kind === "nebula") kids.push(sv("circle", { cx: cx, cy: cy, r: 4, fill: "#fff" }));
    } else if (kind === "ring") {
      kids.push(sv("ellipse", { cx: cx, cy: cy, rx: 58, ry: 48, fill: rg("r", [[0, a[1][0], 0.15], [0.55, a[1][0], 0.45], [0.8, a[1][1], 0.7], [1, a[1][1], 0]]) }));
      kids.push(sv("circle", { cx: cx, cy: cy, r: 2.5, fill: "#fff" }));
    } else if (kind === "planet" || kind === "giant" || kind === "ringed") {
      var cols = a[1], pr = kind === "planet" ? 44 : 50;
      if (a[2]) kids.push(sv("circle", { cx: 40, cy: 30, r: 50, fill: rg("s", [[0, a[2], 0.9], [1, a[2], 0]]) }));
      defs.appendChild(sv("linearGradient", { id: id + "p", x1: 0, y1: 0, x2: 0, y2: 1 }, (kind === "giant" ? [0, 0.18, 0.3, 0.45, 0.6, 0.75, 1] : [0, 1]).map(function (o2, j) { return sv("stop", { offset: o2, "stop-color": cols[j % cols.length] }); })));
      if (kind === "ringed") kids.push(sv("ellipse", { cx: cx, cy: cy, rx: 100, ry: 22, fill: "none", stroke: "#d9c690", "stroke-width": 10, opacity: 0.45, transform: "rotate(-12 " + cx + " " + cy + ")" }));
      kids.push(sv("circle", { cx: cx, cy: cy, r: pr, fill: "url(#" + id + "p)" }));
      kids.push(sv("circle", { cx: cx, cy: cy, r: pr, fill: rg("sh", [[0, "#000", 0], [0.6, "#000", 0.1], [1, "#000", 0.75]], { cx: "0.35", cy: "0.35", r: "0.8" }) }));
      if (kind === "giant") kids.push(sv("ellipse", { cx: cx + 18, cy: cy + 14, rx: 9, ry: 5, fill: "#c0523a", opacity: 0.85 }));
      if (kind === "ringed") kids.push(sv("path", { d: "M" + (cx - 100) + " " + (cy + 18) + " A100 22 -12 0 0 " + (cx + 100) + " " + (cy - 18), fill: "none", stroke: "#e6d29a", "stroke-width": 7, opacity: 0.65, transform: "rotate(-12 " + cx + " " + cy + ")" }));
    } else if (kind === "bh") {
      kids.push(sv("ellipse", { cx: cx, cy: cy, rx: 130, ry: 20, fill: rg("d", [[0, a[1]], [0.5, a[1], 0.6], [1, a[1], 0]]) }));
      kids.push(sv("circle", { cx: cx, cy: cy, r: 48, fill: rg("ring", [[0, "#000"], [0.62, "#000"], [0.72, "#fff3d8"], [0.82, a[1], 0.8], [1, a[1], 0]]) }));
      kids.push(sv("circle", { cx: cx, cy: cy, r: 29, fill: "#000" }));
      kids.push(sv("path", { d: "M" + (cx - 120) + " " + (cy + 4) + " Q" + cx + " " + (cy + 26) + " " + (cx + 120) + " " + (cy + 4), stroke: a[1], "stroke-width": 3, fill: "none", opacity: 0.8 }));
    } else if (kind === "comet") {
      kids.push(sv("path", { d: "M220 60 L20 20 L30 50 L10 80 Z", fill: rg("tail", [[0, "#bfe9ff", 0.6], [1, "#bfe9ff", 0]], { cx: "1", cy: "0.6", r: "1" }) }));
      kids.push(sv("path", { d: "M222 62 L40 110", stroke: "#9b7bff", "stroke-width": 2, opacity: 0.5 }));
      kids.push(sv("circle", { cx: 224, cy: 62, r: 16, fill: rg("c", [[0, "#fff"], [0.4, "#bfe9ff", 0.8], [1, "#bfe9ff", 0]]) }));
    }
    return sv("svg", { viewBox: "0 0 " + W + " " + H, preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true" }, kids);
  }

  var st = { cat: "all", q: "" };
  var chips = $("cat-chips"), grid = $("catalog");
  CATS.forEach(function (c) {
    var n = c[0] === "all" ? OBJ.length : OBJ.filter(function (o) { return o.c === c[0]; }).length;
    chips.appendChild(h("button", { class: "x-chipbtn", type: "button", "data-cat": c[0], "aria-pressed": c[0] === "all" ? "true" : "false", onclick: function () { st.cat = c[0]; render(); } }, [c[1], h("i", { text: String(n) })]));
  });
  var cards = OBJ.map(function (o, i) {
    var acts = [];
    var exoName = o.exo;
    if (exoName && O.exoplanets && O.exoplanets.some(function (d) { return d.pl_name === exoName; })) acts.push(h("button", { class: "btn", type: "button", onclick: function () { O.exoSelect(exoName); } }, "Open in Exoplanet Explorer"));
    if (o.bh) acts.push(h("button", { class: "btn", type: "button", onclick: function () { O.emit("bh-mass", o.bh); O.go("#/lab/bh"); } }, "Weigh it in the Black Hole Lab"));
    if (o.n === "Jupiter" || o.n === "Saturn") acts.push(h("a", { class: "btn", href: "#/lab/solar" }, "See it orbit in 3D"));
    var dl = h("dl");
    o.m.forEach(function (m) { dl.appendChild(h("dt", { text: m[0] })); dl.appendChild(h("dd", { text: m[1] })); });
    var el = h("article", { class: "x-obj", id: "obj-" + i }, [
      h("div", { class: "x-obj__art" }, artFor(o, i)),
      h("div", { class: "x-obj__body" }, [
        h("p", { class: "x-obj__type", text: { star: "Star", galaxy: "Galaxy", nebula: "Nebula", exoplanet: "Exoplanet", blackhole: "Black hole", solar: "Solar System" }[o.c] }),
        h("h3", { text: o.n }),
        h("span", { class: "pill", style: "justify-self:start" }, o.t),
        h("p", { text: o.d }),
        dl,
        h("details", null, [h("summary", { text: "3 facts" }), h("ul", null, o.f.map(function (f) { return h("li", { text: f }); }))]),
        acts.length ? h("div", { class: "x-row" }, acts) : null,
        h("p", { class: "x-refs", text: "References: " + REF }),
      ]),
    ]);
    el._text = (o.n + " " + { star: "star stars", galaxy: "galaxy galaxies", nebula: "nebula nebulae", exoplanet: "exoplanet exoplanets planet", blackhole: "black hole black holes", solar: "solar system planet" }[o.c] + " " + o.t + " " + o.d + " " + o.f.join(" ") + " " + o.m.map(function (m) { return m.join(" "); }).join(" ")).toLowerCase();
    el._cat = o.c;
    grid.appendChild(el);
    return el;
  });
  function render() {
    var words = st.q.toLowerCase().split(/\s+/).filter(Boolean), n = 0;
    cards.forEach(function (el) {
      var show = (st.cat === "all" || el._cat === st.cat) && words.every(function (w) { return el._text.indexOf(w) >= 0; });
      el.hidden = !show; if (show) n++;
    });
    [].forEach.call(chips.children, function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-cat") === st.cat ? "true" : "false"); });
    $("cat-count").textContent = n ? "Showing " + n + " of " + OBJ.length + " objects." : "No objects match. Try another word or filter.";
  }
  $("cat-q").addEventListener("input", function (e) { st.q = e.target.value.trim(); render(); });
  O.on("catalog-search", function (q) { st.q = q; st.cat = "all"; $("cat-q").value = q; render(); });
  O.catalog = OBJ;
  render();
})();
