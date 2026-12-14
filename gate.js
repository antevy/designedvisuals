(function () {
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(pointer: fine)").matches;
  var root = document.documentElement;
  var gate = document.getElementById("gate");
  var stage = document.getElementById("gate-stage");
  var scene = document.getElementById("gate-scene");
  var head = document.getElementById("gate-head");
  var hint = document.getElementById("gate-hint");
  var hmm = document.getElementById("gate-hmm");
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

  var LETTERS = [
    { id: "D1", x: 14, y: 14, w: 134, h: 270 },
    { id: "E1", x: 148, y: 14, w: 100, h: 270 },
    { id: "S1", x: 248, y: 14, w: 100, h: 270 },
    { id: "I1", x: 348, y: 14, w: 52, h: 270 },
    { id: "G", x: 400, y: 14, w: 112, h: 270 },
    { id: "N", x: 512, y: 14, w: 124, h: 270 },
    { id: "E2", x: 636, y: 14, w: 94, h: 270 },
    { id: "D2", x: 730, y: 14, w: 126, h: 270 },
    { id: "V", x: 16, y: 288, w: 156, h: 292 },
    { id: "I2", x: 172, y: 288, w: 64, h: 292 },
    { id: "S2", x: 236, y: 288, w: 118, h: 292 },
    { id: "U", x: 354, y: 288, w: 70, h: 292 },
    { id: "A", x: 424, y: 288, w: 184, h: 292 },
    { id: "L", x: 608, y: 288, w: 74, h: 292 },
    { id: "S3", x: 682, y: 288, w: 166, h: 292 }
  ];
  var WORD = { x: 8, y: 32, w: 84, h: 60 };
  var TOP = { D1: 1, E1: 1, S1: 1, I1: 1, G: 1, N: 1, E2: 1, D2: 1 };
  var BOX = {};
  LETTERS.forEach(function (L) {
    var left = WORD.x + (L.x / 863) * WORD.w;
    var top = WORD.y + (L.y / 591) * WORD.h;
    var width = (L.w / 863) * WORD.w;
    var height = (L.h / 591) * WORD.h;
    BOX[L.id] = { left: left, top: top, w: width, h: height, cx: left + width / 2, cy: top + height / 2, right: left + width, bottom: top + height };
  });

  function n(v) { return Math.round(v * 10) / 10; }

  var ACTS = {
    sit: {
      hint: "These letters make a good bench.",
      x: 34, y: 8, h: 70,
      hands: "inset(36% 6% 48% 6%)",
      pose: { G: "scaleY(0.97)" },
      origin: { G: "50% 0" }
    },
    hang: {
      hint: "Don't look down.",
      x: 40, y: 4, h: 62,
      hands: "inset(34% 10% 52% 10%)",
      pose: { N: "rotate(3deg)" },
      origin: { N: "50% 0" }
    },
    coffee: {
      hint: "The D owes me a cup.",
      x: 2, y: 14, h: 58,
      hands: "inset(32% 0 50% 62%)",
      pose: { D1: "rotate(-4deg)" },
      origin: { D1: "80% 100%" }
    },
    climb: {
      hint: "Almost at the S.",
      x: 58, y: 6, h: 64,
      hands: "inset(18% 8% 62% 40%)"
    },
    paint: {
      hint: "This curve needs another coat.",
      x: 46, y: 10, h: 60,
      hands: "inset(30% 0 52% 55%)"
    },
    lasso: {
      hint: "Got the letter.",
      x: 0, y: 12, h: 62,
      hands: "inset(8% 0 70% 55%)",
      pose: { D1: "rotate(-5deg)" },
      origin: { D1: "70% 20%" }
    },
    fish: {
      hint: "The logo is biting.",
      x: 2, y: 6, h: 58,
      hands: "inset(6% 0 72% 48%)",
      pose: { D1: "translateY(-3%)" },
      origin: { D1: "50% 100%" }
    },
    saw: {
      hint: "This curve has to go.",
      x: 62, y: 16, h: 58,
      hands: "inset(28% 55% 48% 0)",
      pose: { S3: "rotate(2deg)" },
      origin: { S3: "80% 100%" }
    },
    frost: {
      hint: "A little icing on the V.",
      x: 4, y: 28, h: 58,
      hands: "inset(30% 8% 50% 55%)"
    },
    ticket: {
      hint: "The logo is double parked.",
      x: 1, y: 18, h: 56,
      hands: "inset(32% 0 48% 60%)"
    },
    coins: {
      hint: "One, two, three letters.",
      x: 36, y: 8, h: 66,
      hands: "inset(34% 8% 50% 8%)",
      pose: { N: "scaleY(0.97)" },
      origin: { N: "50% 0" }
    },
    wrench: {
      hint: "The G is loose.",
      x: 48, y: 12, h: 58,
      hands: "inset(30% 40% 50% 0)",
      pose: { G: "rotate(3deg)" },
      origin: { G: "50% 80%" }
    },
    knit: {
      hint: "A scarf for the A.",
      x: 28, y: 36, h: 56,
      hands: "inset(18% 12% 62% 12%)"
    },
    kite: {
      hint: "Tied on. Now we wait.",
      x: 48, y: 8, h: 64,
      hands: "inset(8% 0 70% 40%)",
      pose: { I1: "rotate(3deg)" },
      origin: { I1: "50% 0" }
    },
    sweep: {
      hint: "Dust on the baseline.",
      x: 8, y: 30, h: 58,
      hands: "inset(34% 0 46% 62%)"
    }
  };

  function fxFor(id, act) {
    var back = "";
    var front = "";
    if (act === "lasso" && id === "D1") {
      front = "";
    }
    if (act === "fish" && id === "D1") {
      front = '<svg class="fx line" viewBox="0 0 100 80" style="left:55%;top:8%;width:50%;height:40%"><path d="M4 8 C 30 20 48 36 62 58" fill="none" stroke="#000" stroke-width="4" stroke-linecap="round"/><circle cx="66" cy="62" r="5" fill="none" stroke="#000" stroke-width="3"/></svg>';
    }
    if (act === "paint" && id === "S1") {
      front = '<svg class="fx stroke" viewBox="0 0 100 100"><path d="M34 16 C 46 34 28 48 40 66" fill="none" stroke="#000" stroke-width="7" stroke-linecap="round"/><path d="M34 16 C 46 34 28 48 40 66" fill="none" stroke="#d4d4d4" stroke-width="3" stroke-linecap="round"/></svg>';
    }
    if (act === "frost" && id === "V") {
      front = '<svg class="fx" viewBox="0 0 100 100"><path class="drip" d="M46 6 C 44 28 58 40 48 70" fill="none" stroke="#000" stroke-width="6" stroke-linecap="round"/></svg>';
    }
    if (act === "knit" && id === "A") {
      back = '<svg class="fx" viewBox="0 0 100 100"><path d="M34 40 H66" fill="none" stroke="#000" stroke-width="4" stroke-linecap="round"/></svg>';
      front = '<svg class="fx" viewBox="0 0 100 100"><path d="M34 40 C 20 58 28 72 18 90" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"/></svg>';
    }
    if (act === "saw" && id === "S3") {
      front = '<svg class="fx" viewBox="0 0 70 22" style="left:48%;top:78%;width:46%;height:16%"><path d="M2 6 H68 L62 16 H8 Z" fill="#fff" stroke="#000" stroke-width="2"/><path d="M14 16 V20 M28 16 V20 M42 16 V20 M56 16 V20" stroke="#000" stroke-width="2"/></svg>';
    }
    if (act === "ticket" && id === "G") {
      front = '<svg class="fx ticket" viewBox="0 0 40 28" style="left:62%;top:8%;width:34%;height:18%"><rect x="2" y="3" width="36" height="22" rx="2" fill="#fff" stroke="#000" stroke-width="2"/><path d="M8 11 H32 M8 17 H20" stroke="#000" stroke-width="2"/></svg>';
    }
    if (act === "coffee" && id === "D1") {
      front = '<svg class="fx" viewBox="0 0 32 26" style="left:8%;top:18%;width:28%;height:16%"><path d="M4 6 H22 V16 A7 7 0 0 1 4 16 Z" fill="#fff" stroke="#000" stroke-width="2"/><path d="M22 9 H27 A4 4 0 0 1 22 16" fill="none" stroke="#000" stroke-width="2"/></svg>';
    }
    return { back: back, front: front };
  }

  function buildScene(combo) {
    var actId = combo.act;
    var act = ACTS[actId];
    var src = "assets/characters/" + combo.person.id + ".svg";
    var html = [];
    html.push('<img class="fig fig-back" data-x="' + act.x + '" data-y="' + act.y + '" data-h="' + act.h + '" src="' + src + '" alt="' + combo.person.name + '">');
    LETTERS.forEach(function (L) {
      var b = BOX[L.id];
      var fx = fxFor(L.id, actId);
      var poseT = act.pose && act.pose[L.id] ? act.pose[L.id] : "";
      var origin = act.origin && act.origin[L.id] ? act.origin[L.id] : "50% 55%";
      html.push('<div class="slot slot-' + L.id + '" style="left:' + n(b.left) + '%;top:' + n(b.top) + '%;width:' + n(b.w) + '%;height:' + n(b.h) + '%;z-index:5;transform-origin:' + origin + ';' + (poseT ? "transform:" + poseT + ";" : "") + '">' + fx.back + '<img src="assets/letters/' + L.id + '.png" alt="">' + fx.front + "</div>");
    });
    if (act.hands) {
      html.push('<img class="fig fig-front" data-x="' + act.x + '" data-y="' + act.y + '" data-h="' + act.h + '" src="' + src + '" alt="" style="clip-path:' + act.hands + '">');
    }
    scene.innerHTML = html.join("");
    var back = scene.querySelector(".fig-back");
    if (back) back.addEventListener("load", placeHead);
    stage.className = "gate-stage gag-" + actId + (reduced ? " is-still" : "");
    if (hint) hint.textContent = act.hint;
    if (nameEl) nameEl.textContent = combo.person.name + ". " + act.hint + " Activate to enter.";
    if (gate) gate.classList.add("is-ready");
    window.requestAnimationFrame(placeHead);
  }

  function layoutHeroes() {
    if (!stage || !scene) return;
    var s = stage.getBoundingClientRect();
    if (!s.height) return;
    scene.querySelectorAll(".fig").forEach(function (img) {
      img.style.left = (s.width * parseFloat(img.dataset.x) / 100) + "px";
      img.style.top = (s.height * parseFloat(img.dataset.y) / 100) + "px";
      img.style.height = (s.height * parseFloat(img.dataset.h) / 100) + "px";
    });
  }

  function placeHead() {
    layoutHeroes();
    var fig = scene && scene.querySelector(".fig-back");
    if (!stage || !head || !fig) return;
    var s = stage.getBoundingClientRect();
    var h = fig.getBoundingClientRect();
    if (!s.width || !h.width) return;
    var left = (h.left - s.left) / s.width * 100;
    var top = (h.top - s.top) / s.height * 100;
    var width = h.width / s.width * 100;
    var height = h.height / s.height * 100 * 0.34;
    head.style.left = left + "%";
    head.style.top = top + "%";
    head.style.width = width + "%";
    head.style.height = height + "%";
    if (hint) {
      hint.style.left = (left + width * 0.8) + "%";
      hint.style.top = (top + height * 0.05) + "%";
    }
    if (hmm) {
      hmm.style.left = (left + width * 0.72) + "%";
      hmm.style.top = (top - 2) + "%";
    }
    aimZoom();
  }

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

  function rollCombo() {
    var last = "";
    try { last = localStorage.getItem("dv-gate-combo") || ""; } catch (err) { last = ""; }
    var keys = Object.keys(ACTS);
    var choice = null;
    var guard = 0;
    while (!choice && guard < 12) {
      guard += 1;
      var pair = CAST[Math.floor(Math.random() * CAST.length)];
      var person = { id: pair[0], name: pair[1] };
      var act = keys[Math.floor(Math.random() * keys.length)];
      var key = person.id + "|" + act;
      if (key !== last) choice = { person: person, act: act, key: key };
    }
    if (!choice) choice = { person: { id: "kid", name: "Kite Kid" }, act: "kite", key: "kid|kite" };
    try { localStorage.setItem("dv-gate-combo", choice.key); } catch (err) { /* ignore */ }
    return choice;
  }

  function applyCombo(combo) {
    if (!scene) return;
    buildScene(combo);
  }

  window.addEventListener("resize", placeHead);

  if (gate && scene) applyCombo(rollCombo());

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
      if (reduced) return;
      var faceEl = scene.querySelector(".fig-back");
      if (!faceEl) return;
      var rect = head.getBoundingClientRect();
      var dx = (event.clientX - (rect.left + rect.width * 0.5)) / rect.width;
      faceEl.style.setProperty("--glance", (Math.max(-1, Math.min(1, dx)) * 8) + "deg");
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
