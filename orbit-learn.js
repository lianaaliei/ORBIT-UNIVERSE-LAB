/* ORBIT Learn Together: three paths with lessons and quizzes, progress saved in this browser, and a glossary. */
(function () {
  "use strict";
  var O = window.ORBIT, h = O.h, $ = O.$;
  var PATHS = [
    { id: "beginner", level: "Beginner", name: "Our Sky", lessons: [
      ["Why the sky moves", "Earth spins once a day, so the Sun, Moon and stars appear to rise in the east and set in the west. Over a year, Earth's trip around the Sun changes which stars are up at night. That is why Orion is a winter constellation in the north.", "#/discover", "Find Orion's stars in Discover"],
      ["The Moon's phases", "The Moon shines by reflected sunlight. As it orbits Earth every 29.5 days, we see different amounts of its sunlit half: new, crescent, quarter, gibbous, full. The Moon shows us the same face because it spins once per orbit (tidal locking)."],
      ["Planets and the Solar System", "Eight planets orbit the Sun: four small rocky ones close in, then the gas giants Jupiter and Saturn, and the ice giants Uranus and Neptune. The farther a planet is, the slower it moves and the longer its year.", "#/lab/solar", "Open the Solar System simulator"],
      ["Measuring space: light-years", "Distances are so large that we use light's travel time. One light-year is how far light goes in a year: about 9.46 trillion km. Proxima Centauri is 4.2 light-years away, so we see it as it was 4.2 years ago."],
    ], quiz: [
      ["Why do stars rise in the east?", ["Stars orbit Earth", "Earth spins toward the east", "The Sun pushes them"], 1],
      ["Why do we always see the same face of the Moon?", ["It doesn't spin", "It spins once per orbit", "Earth blocks the other side"], 1],
      ["A light-year measures…", ["Time", "Distance", "Brightness"], 1],
    ] },
    { id: "intermediate", level: "Intermediate", name: "Physics of Orbits", lessons: [
      ["Gravity and falling around", "Newton realised the Moon is falling toward Earth all the time, but moving sideways so fast that it keeps missing. An orbit is just endless falling. Gravity weakens with the square of distance: twice as far, a quarter of the pull."],
      ["Kepler's three laws", "1) Orbits are ellipses with the Sun at one focus. 2) A planet sweeps equal areas in equal times, so it moves fastest near the Sun. 3) The period squared is proportional to the size cubed: T² ∝ a³.", "#/studio", "Test law 3 with real data in the Studio"],
      ["Circular and escape speed", "At distance r from mass M, a circular orbit needs v = √(GM/r). Go √2 times faster, v = √(2GM/r), and you escape forever. In between you get an ellipse; above it, a hyperbola.", "#/lab/orbits", "Try it in the Orbital Mechanics sandbox"],
      ["Energy and gravity assists", "An orbit's specific energy, v²/2 − GM/r, is negative when bound and positive when escaping. Spacecraft steal a little of a planet's orbital energy by flying past it: a slingshot. Voyager used this to tour the outer planets."],
    ], quiz: [
      ["If you double your distance from a planet, its gravity becomes…", ["Half as strong", "A quarter as strong", "Twice as strong"], 1],
      ["Escape speed compared with circular speed at the same distance is…", ["The same", "√2 times bigger", "2 times bigger"], 1],
      ["A bound orbit has specific energy that is…", ["Negative", "Zero", "Positive"], 0],
    ] },
    { id: "advanced", level: "Advanced", name: "Stars and Cosmology", lessons: [
      ["How stars shine", "Stars are balls of gas held together by gravity and held up by heat from nuclear fusion, which turns hydrogen into helium in the core. The Sun converts about 4 million tonnes of mass into energy every second (E = mc²)."],
      ["Lives and deaths of stars", "Low-mass stars like the Sun swell into red giants and leave white dwarfs inside planetary nebulae. Stars above about 8 Suns explode as supernovae, leaving neutron stars or black holes.", "#/lab/bh", "Explore black holes in the Lab"],
      ["Exoplanets and how we find them", "Most exoplanets are found by the transit method (a planet dims its star a tiny amount) or the radial-velocity method (the star wobbles). The dip in brightness is (Rp/Rs)², so small planets around small stars are easiest.", "#/lab/exo", "Simulate a transit in the Explorer"],
      ["The expanding universe", "Distant galaxies are moving away from us, faster the farther they are: the universe is expanding. Running it backward gives the Big Bang about 13.8 billion years ago. JWST sees galaxies whose light left them over 13 billion years ago."],
    ], quiz: [
      ["What powers the Sun?", ["Burning coal-like chemistry", "Nuclear fusion of hydrogen", "Gravity alone"], 1],
      ["A planet with radius 0.1 of its star's gives a transit depth of…", ["10%", "1%", "0.1%"], 1],
      ["The universe is about how old?", ["4.6 billion years", "13.8 billion years", "100 billion years"], 1],
    ] },
  ];
  var GLOSS = [
    ["Astronomical unit (AU)", "The average Earth–Sun distance, about 149.6 million km."],
    ["Light-year", "The distance light travels in a year, about 9.46 trillion km."],
    ["Parsec (pc)", "About 3.26 light-years; the distance at which a star shifts by one arcsecond as Earth orbits the Sun."],
    ["Orbit", "The path one object follows around another, shaped by gravity."],
    ["Semi-major axis", "Half the longest width of an elliptical orbit; the orbit's average size."],
    ["Eccentricity", "How stretched an orbit is: 0 is a circle, close to 1 is a long thin ellipse."],
    ["Orbital period", "The time an object takes to complete one orbit."],
    ["Escape velocity", "The speed needed to leave a body's gravity for good, without further push."],
    ["Exoplanet", "A planet orbiting a star other than the Sun."],
    ["Transit", "When a planet passes in front of its star, blocking a little of its light."],
    ["Radial velocity", "Finding planets by the star's tiny back-and-forth wobble, seen as shifts in its light."],
    ["Habitable zone", "The range of distances from a star where liquid water could exist on a planet's surface."],
    ["Light curve", "A graph of an object's brightness over time."],
    ["Main sequence", "The long, stable stage of a star's life while it fuses hydrogen in its core."],
    ["Red dwarf", "A small, cool, dim star; the most common kind in the Milky Way."],
    ["Red giant", "A late-life star that has swelled up and cooled after using up core hydrogen."],
    ["White dwarf", "The hot, Earth-sized core left behind when a Sun-like star dies."],
    ["Supernova", "The explosion of a massive star, or of a white dwarf, briefly outshining a galaxy."],
    ["Neutron star", "The ultra-dense core left by some supernovae; a teaspoon would weigh billions of tonnes."],
    ["Black hole", "A region where gravity is so strong that nothing, not even light, can escape."],
    ["Event horizon", "The boundary of a black hole beyond which escape is impossible."],
    ["Schwarzschild radius", "The radius of a non-spinning black hole's event horizon: 2GM/c²."],
    ["Spaghettification", "The stretching of an object by extreme tidal forces near a black hole."],
    ["Nebula", "A cloud of gas and dust in space, where stars can form or that a dying star left."],
    ["Galaxy", "A huge system of stars, gas, dust and dark matter bound by gravity."],
  ];

  var done = {};   // item -> true
  var local = true;
  var msg = $("learn-msg");
  function fromData(d) {
    if (!d) return;
    local = false; done = {};
    (d.progress || []).forEach(function (i) { done[i] = true; });
    renderAll();
  }
  // The change shows at once; if the browser can't store it, it stays for this visit and a note says so.
  function setItem(item, on) {
    if (on) done[item] = true; else delete done[item];
    renderAll();
    var keep = Object.assign({}, done);
    O.api.run("set_progress", { item: item, done: on }).then(function (res) {
      if (res.outcome === "refused") { done = keep; renderAll(); O.say(msg, res.refusal + " Your progress is kept for this visit only.", "bad"); }
      else O.say(msg, O.api.mode === "device" ? "Progress saved on this device." : O.api.mode === "memory" ? "Progress kept for this visit only." : "Progress saved.", "good");
    }, function (e) { done = keep; renderAll(); O.say(msg, O.api.explain(e) + " Progress kept for this visit.", "bad"); });
  }

  var answers = {}; // path -> [chosen index]
  var box = $("paths"), els = {};
  PATHS.forEach(function (p) {
    var bar = h("i"), count = h("p", { class: "fineprint" });
    var lessons = h("div", { class: "x-lessons" });
    var lessonEls = p.lessons.map(function (l, i) {
      var id = p.id + "-" + (i + 1);
      var btn = h("button", { class: "btn", type: "button", onclick: function () { setItem(id, !done[id]); } });
      var det = h("details", { class: "x-lesson" }, [
        h("summary", null, h("span", { text: (i + 1) + ". " + l[0] })),
        h("div", { class: "x-lesson__body" }, [h("p", { text: l[1] }), h("div", { class: "x-row" }, [btn, l[2] ? h("a", { class: "btn", href: l[2] }, l[3]) : null])]),
      ]);
      lessons.appendChild(det);
      return { det: det, btn: btn, id: id };
    });
    var quiz = h("div", { class: "x-quiz" }), qres = h("p", { class: "x-note", "aria-live": "polite" });
    answers[p.id] = [];
    var qEls = p.quiz.map(function (q, qi) {
      var opts = q[1].map(function (o, oi) {
        return h("button", { class: "x-opt", type: "button", onclick: function () { answers[p.id][qi] = oi; grade(p); } }, o);
      });
      quiz.appendChild(h("div", { class: "x-q", role: "group", "aria-label": "Question " + (qi + 1) }, [h("p", { text: (qi + 1) + ". " + q[0] })].concat(opts)));
      return opts;
    });
    var retry = h("button", { class: "btn", type: "button", onclick: function () { answers[p.id] = []; grade(p); } }, "Retry quiz");
    var card = h("article", { class: "x-path", id: "path-" + p.id }, [
      h("p", { class: "x-obj__type", text: p.level }), h("h3", { text: p.name }),
      h("div", { class: "x-progress", role: "progressbar", "aria-label": p.name + " progress", "aria-valuemin": "0", "aria-valuemax": "5" }, bar), count,
      lessons,
      h("details", { class: "x-lesson" }, [h("summary", null, h("span", { text: "Quiz: 3 questions" })), h("div", { class: "x-lesson__body" }, [quiz, qres, retry])]),
    ]);
    box.appendChild(card);
    els[p.id] = { bar: bar, count: count, lessons: lessonEls, q: qEls, qres: qres, card: card, quizDet: card.lastChild };
  });
  function grade(p) {
    var e = els[p.id], a = answers[p.id], right = 0, answered = 0;
    p.quiz.forEach(function (q, qi) {
      e.q[qi].forEach(function (b, oi) {
        if (a[qi] == null) { b.removeAttribute("data-r"); b.disabled = false; return; }
        b.disabled = true;
        if (oi === q[2]) b.setAttribute("data-r", "right"); else if (oi === a[qi]) b.setAttribute("data-r", "wrong"); else b.removeAttribute("data-r");
      });
      if (a[qi] != null) { answered++; if (a[qi] === q[2]) right++; }
    });
    if (answered < p.quiz.length) { O.say(e.qres, answered ? right + " of " + answered + " right so far." : ""); return; }
    var pass = right === p.quiz.length;
    O.say(e.qres, pass ? "3 of 3: quiz passed!" : right + " of 3. Review the lessons and retry for a perfect score.", pass ? "good" : "bad");
    if (pass && !done[p.id + "-quiz"]) setItem(p.id + "-quiz", true);
  }
  function renderAll() {
    PATHS.forEach(function (p) {
      var e = els[p.id], n = 0;
      e.lessons.forEach(function (l) {
        var d = !!done[l.id]; if (d) n++;
        l.det.classList.toggle("is-done", d);
        l.btn.textContent = d ? "Completed ✓ (undo)" : "Mark as complete";
        l.btn.setAttribute("aria-pressed", d ? "true" : "false");
      });
      var q = !!done[p.id + "-quiz"], total = n + (q ? 1 : 0);
      e.quizDet.classList.toggle("is-done", q);
      e.bar.style.width = (total / 5) * 100 + "%";
      e.bar.parentNode.setAttribute("aria-valuenow", String(total));
      e.count.textContent = n + " of 4 lessons" + (q ? " · quiz passed" : " · quiz not passed yet");
    });
  }

  var gl = $("gloss");
  var gItems = GLOSS.map(function (g) { var d = h("div", null, [h("dt", { text: g[0] }), h("dd", { text: g[1] })]); gl.appendChild(d); d._t = (g[0] + " " + g[1]).toLowerCase(); return d; });
  var gEmpty = h("p", { class: "fineprint", text: "No terms match.", hidden: true }); gl.appendChild(gEmpty);
  $("gloss-q").addEventListener("input", function (e) {
    var q = e.target.value.trim().toLowerCase(), n = 0;
    gItems.forEach(function (d) { d.hidden = !!q && d._t.indexOf(q) < 0; if (!d.hidden) n++; });
    gEmpty.hidden = n > 0;
  });

  O.on("data", function (d) {
    if (d) fromData(d);
  });
  O.on("learn-open", function (id) {
    var e = els[id]; if (!e) return;
    setTimeout(function () { e.lessons[3].det.open = true; e.card.scrollIntoView({ behavior: O.settings.still ? "auto" : "smooth", block: "start" }); }, 120);
  });
  renderAll();
})();
