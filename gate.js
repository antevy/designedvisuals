(function () {
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(pointer: fine)").matches;
  var root = document.documentElement;
  var gate = document.getElementById("gate");
  var head = document.getElementById("gate-head");
  var actor = document.getElementById("gate-actor");
  var figure = document.getElementById("gate-figure");
  var prop = document.getElementById("gate-prop");
  var hint = document.getElementById("gate-hint");
  var nameEl = document.getElementById("gate-name");
  var header = document.querySelector(".site-header");
  var main = document.getElementById("content");
  var busy = false;

  function remember() {
    try { sessionStorage.setItem("dv-gate", "1"); } catch (err) { /* private mode */ }
  }

  function setInert(on) {
    if (header) header.inert = on;
    if (main) main.inert = on;
  }

  function finishGate() {
    root.classList.remove("is-gated");
    if (gate) gate.classList.remove("is-zoom", "is-reveal");
    setInert(false);
    remember();
    busy = false;
  }

  function enterSite(zoom) {
    if (busy) return;
    busy = true;
    var journey = document.getElementById("journey");
    if (!zoom || reduced) {
      if (gate) gate.classList.add("is-reveal");
      window.setTimeout(function () {
        if (journey) window.scrollTo(0, journey.offsetTop);
        finishGate();
      }, reduced ? 280 : 360);
      return;
    }
    gate.classList.add("is-zoom");
    window.setTimeout(function () {
      if (journey) window.scrollTo(0, journey.offsetTop);
      gate.classList.add("is-reveal");
    }, 1150);
    window.setTimeout(finishGate, 1600);
  }

  var CAST = [
    ["rancher", "The Rancher"],
    ["kid", "Kite Kid"],
    ["cop", "Officer Halt"],
    ["baker", "The Baker"],
    ["grandma", "Grandma Purl"],
    ["shopkeeper", "The Shopkeeper"],
    ["banker", "The Banker"],
    ["lumberjack", "The Lumberjack"],
    ["inventor", "The Inventor"],
    ["angler", "The Angler"]
  ];
  var ACTS = {
    sit: { hint: "These letters make a good bench.", prop: "" },
    hang: { hint: "Don't look down.", prop: "" },
    coffee: { hint: "The D owes me a cup.", prop: "<svg class='prop-cup' viewBox='0 0 32 28'><path d='M6 6 H22 V16 A8 8 0 0 1 6 16 Z' fill='#fff' stroke='#000' stroke-width='2'/><path d='M22 9 H26 A4 4 0 0 1 22 15' fill='none' stroke='#000' stroke-width='2'/></svg>" },
    climb: { hint: "Almost at the S.", prop: "" },
    paint: { hint: "This curve needs another coat.", prop: "<svg class='prop-brush' viewBox='0 0 24 48'><rect x='9' y='16' width='6' height='26' fill='#fff' stroke='#000' stroke-width='2'/><path d='M6 16 H18 L14 4 H10 Z' fill='#fff' stroke='#000' stroke-width='2'/></svg>" },
    lasso: { hint: "Got the letter.", prop: "<svg class='prop-rope' viewBox='0 0 200 80'><path d='M10 50 C40 10 120 0 160 30' fill='none' stroke='#fff' stroke-width='3'/><ellipse cx='150' cy='36' rx='36' ry='18' fill='none' stroke='#fff' stroke-width='3'/></svg>" },
    fish: { hint: "The logo is biting.", prop: "<svg class='prop-rod' viewBox='0 0 140 40'><path d='M4 34 C40 34 80 8 132 6' fill='none' stroke='#fff' stroke-width='3'/><circle cx='132' cy='6' r='3' fill='#fff'/></svg>" },
    saw: { hint: "This curve has to go.", prop: "<svg class='prop-saw' viewBox='0 0 70 24'><path d='M4 8 H66 L60 16 H10 Z' fill='#fff' stroke='#000' stroke-width='2'/><path d='M12 16 V20 M24 16 V20 M36 16 V20 M48 16 V20' stroke='#000' stroke-width='2'/></svg>" },
    frost: { hint: "A little icing on the V.", prop: "<svg class='prop-bag' viewBox='0 0 36 48'><path d='M8 4 H28 L20 40 L16 40 Z' fill='#fff' stroke='#000' stroke-width='2'/></svg>" },
    ticket: { hint: "The logo is double parked.", prop: "<svg class='prop-ticket' viewBox='0 0 36 28'><rect x='2' y='4' width='32' height='20' rx='2' fill='#fff' stroke='#000' stroke-width='2'/><path d='M8 12 H28 M8 17 H20' stroke='#000' stroke-width='2'/></svg>" },
    coins: { hint: "One, two, three letters.", prop: "<svg class='prop-coins' viewBox='0 0 64 28'><circle cx='16' cy='16' r='10' fill='#fff' stroke='#000' stroke-width='2'/><circle cx='32' cy='12' r='10' fill='#fff' stroke='#000' stroke-width='2'/><circle cx='48' cy='16' r='10' fill='#fff' stroke='#000' stroke-width='2'/></svg>" },
    wrench: { hint: "The G is loose.", prop: "<svg class='prop-wrench' viewBox='0 0 40 40'><path d='M8 14 A8 8 0 0 1 22 10 L30 18 L24 24 L14 14' fill='none' stroke='#fff' stroke-width='3'/><path d='M24 24 L34 34' stroke='#fff' stroke-width='3'/></svg>" },
    knit: { hint: "A scarf for the U.", prop: "<svg class='prop-scarf' viewBox='0 0 120 36'><path d='M4 10 H90 C100 10 108 18 108 26' fill='none' stroke='#fff' stroke-width='6'/><path d='M90 26 V34 M100 26 V34' stroke='#fff' stroke-width='3'/></svg>" },
    kite: { hint: "Tied on. Now we wait.", prop: "<svg class='prop-kite' viewBox='0 0 50 70'><path d='M25 4 L46 28 L25 48 L4 28 Z' fill='#fff' stroke='#000' stroke-width='2'/></svg><span class='prop-string'></span>" },
    sweep: { hint: "Dust on the baseline.", prop: "<svg class='prop-broom' viewBox='0 0 28 64'><path d='M14 2 V40' stroke='#fff' stroke-width='3'/><path d='M4 40 H24 L20 60 H8 Z' fill='#fff' stroke='#000' stroke-width='2'/></svg>" }
  };
  var DIRECTOR = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 120'><circle cx='40' cy='28' r='16' fill='#fff' stroke='#000' stroke-width='3'/><path d='M24 22 H56 L50 10 H30 Z' fill='#000'/><path d='M40 44 V78 M40 56 H18 M40 56 H62' fill='none' stroke='#000' stroke-width='3'/><path d='M28 78 L22 112 M52 78 L58 112' fill='none' stroke='#000' stroke-width='3'/></svg>";

  function rollCombo() {
    var last = "";
    try { last = localStorage.getItem("dv-gate-combo") || ""; } catch (err) { last = ""; }
    var keys = Object.keys(ACTS);
    var choice = null;
    var guard = 0;
    while (!choice && guard < 12) {
      guard += 1;
      var person = Math.random() < 0.08
        ? { id: "director", name: "The Director" }
        : (function () {
          var pair = CAST[Math.floor(Math.random() * CAST.length)];
          return { id: pair[0], name: pair[1] };
        })();
      var act = keys[Math.floor(Math.random() * keys.length)];
      var key = person.id + "|" + act;
      if (key !== last) choice = { person: person, act: act, key: key };
    }
    if (!choice) choice = { person: { id: "kid", name: "Kite Kid" }, act: "kite", key: "kid|kite" };
    try { localStorage.setItem("dv-gate-combo", choice.key); } catch (err) { /* ignore */ }
    return choice;
  }

  function applyCombo(combo) {
    if (!actor || !figure) return;
    actor.className = "gate-actor act-" + combo.act;
    if (combo.person.id === "director") {
      figure.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(DIRECTOR);
    } else {
      figure.src = "assets/characters/" + combo.person.id + ".svg";
    }
    figure.alt = combo.person.name;
    if (prop) prop.innerHTML = ACTS[combo.act].prop;
    if (hint) hint.textContent = ACTS[combo.act].hint;
    if (nameEl) nameEl.textContent = combo.person.name + ". " + ACTS[combo.act].hint + " Activate to enter.";
    if (gate) gate.classList.add("is-ready");
    figure.addEventListener("load", aimZoom, { once: true });
    window.requestAnimationFrame(aimZoom);
  };

  function aimZoom() {
    var cluster = document.getElementById("gate-cluster");
    var cloud = document.querySelector(".gate-cloud");
    if (!cluster || !head) return;
    var c = cluster.getBoundingClientRect();
    var h = head.getBoundingClientRect();
    if (!c.width || !h.width) return;
    var x = ((h.left + h.width / 2 - c.left) / c.width) * 100;
    var y = ((h.top + h.height / 2 - c.top) / c.height) * 100;
    cluster.style.transformOrigin = x.toFixed(1) + "% " + y.toFixed(1) + "%";
    if (cloud) {
      cloud.style.left = x.toFixed(1) + "%";
      cloud.style.top = y.toFixed(1) + "%";
    }
  }

  if (gate && figure) applyCombo(rollCombo());

  function showGate() {
    window.scrollTo(0, 0);
    setInert(true);
    if (gate) gate.classList.remove("is-zoom", "is-reveal");
    applyCombo(rollCombo());
    root.classList.add("is-gated");
    if (head) head.focus();
  }

  if (root.classList.contains("is-gated")) setInert(true);

  if (head) {
    head.addEventListener("click", function () { enterSite(true); });
    head.addEventListener("mousemove", function (event) {
      if (reduced || !figure) return;
      var rect = head.getBoundingClientRect();
      var dx = (event.clientX - (rect.left + rect.width * 0.5)) / rect.width;
      figure.style.setProperty("--glance", (Math.max(-1, Math.min(1, dx)) * 8) + "deg");
    });
  }

  var enter = document.querySelector(".gate-enter");
  if (enter) {
    enter.addEventListener("click", function (event) {
      event.preventDefault();
      enterSite(false);
      var journey = document.getElementById("journey");
      if (journey) window.scrollTo(0, journey.offsetTop);
    });
  }

  var brand = document.querySelector(".site-header .brand");
  if (brand && gate) {
    brand.addEventListener("click", function (event) {
      event.preventDefault();
      showGate();
    });
  }

  var ink = document.getElementById("ink");
  document.querySelectorAll(".site-header .nav a[href^='#']").forEach(function (link) {
    link.addEventListener("click", function (event) {
      if (reduced || !ink) return;
      var id = link.getAttribute("href");
      var target = document.querySelector(id);
      if (!target) return;
      event.preventDefault();
      ink.hidden = false;
      ink.classList.remove("is-on");
      void ink.offsetWidth;
      ink.classList.add("is-on");
      window.setTimeout(function () {
        var headerH = document.querySelector(".site-header").offsetHeight;
        var top = target.getBoundingClientRect().top + window.scrollY;
        if (id !== "#journey") top -= headerH;
        window.scrollTo(0, top);
      }, 230);
      window.setTimeout(function () {
        ink.classList.remove("is-on");
        ink.hidden = true;
      }, 640);
    });
  });

  var canvas = document.getElementById("pencil");
  if (canvas && fine && !reduced) {
    var ctx = canvas.getContext("2d");
    var points = [];
    var running = false;
    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);
    var last = null;
    window.addEventListener("pointermove", function (event) {
      if (event.pointerType && event.pointerType !== "mouse") return;
      if (last && Math.hypot(event.clientX - last.x, event.clientY - last.y) < 8) return;
      last = { x: event.clientX, y: event.clientY };
      points.push({ x: event.clientX, y: event.clientY, a: 0.45 });
      if (points.length > 36) points.shift();
      if (!running) {
        running = true;
        drawTrail();
      }
    }, { passive: true });
    function drawTrail() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      var alive = false;
      points.forEach(function (point) {
        point.a -= 0.035;
        if (point.a <= 0) return;
        alive = true;
        ctx.fillStyle = "rgba(255,255,255," + point.a + ")";
        ctx.beginPath();
        ctx.arc(point.x, point.y, 1.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0," + point.a + ")";
        ctx.lineWidth = 0.6;
        ctx.stroke();
      });
      points = points.filter(function (point) { return point.a > 0; });
      if (alive) requestAnimationFrame(drawTrail);
      else {
        running = false;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
  }
})();
