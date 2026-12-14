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
    { id: "D1", x: 14, y: 14, w: 136, h: 270 },
    { id: "E1", x: 146, y: 14, w: 104, h: 270 },
    { id: "S1", x: 246, y: 14, w: 104, h: 270 },
    { id: "I1", x: 346, y: 14, w: 56, h: 270 },
    { id: "G", x: 398, y: 14, w: 116, h: 270 },
    { id: "N", x: 510, y: 14, w: 128, h: 270 },
    { id: "E2", x: 634, y: 14, w: 98, h: 270 },
    { id: "D2", x: 728, y: 14, w: 128, h: 270 },
    { id: "V", x: 16, y: 288, w: 158, h: 292 },
    { id: "I2", x: 170, y: 288, w: 68, h: 292 },
    { id: "S2", x: 234, y: 288, w: 122, h: 292 },
    { id: "U", x: 352, y: 288, w: 74, h: 292 },
    { id: "A", x: 422, y: 288, w: 188, h: 292 },
    { id: "L", x: 606, y: 288, w: 78, h: 292 },
    { id: "S3", x: 680, y: 288, w: 168, h: 292 }
  ];
  var WORD = { x: 18, y: 40, w: 64, h: 50 };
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

  var ASPECT = {
    angler: 1.208, baker: 0.758, banker: 0.916, cop: 0.644, grandma: 0.907,
    inventor: 0.601, kid: 0.744, lumberjack: 0.654, rancher: 0.576, shopkeeper: 1.021
  };
  var STAGE = 1.5;
  var POSE_KIND = {
    sit: "sit", coins: "sit",
    hang: "hang", climb: "hang",
    coffee: "lean", paint: "lean", ticket: "lean", wrench: "lean", sweep: "lean", frost: "lean",
    lasso: "sit_activity", fish: "sit_activity", saw: "sit_activity", knit: "sit_activity", kite: "sit_activity"
  };
  var POSE_BOOK = null;

  var ACTS = {
    sit: { hint: "These letters make a good bench.", letter: "G", mode: "perch", pose: { G: "scaleY(0.97)" }, origin: { G: "50% 0" } },
    hang: { hint: "Don't look down.", letter: "N", mode: "perch" },
    coffee: { hint: "The D owes me a cup.", letter: "D1", mode: "beside-left", pose: { D1: "rotate(-3deg)" }, origin: { D1: "80% 100%" } },
    climb: { hint: "Almost at the S.", letter: "D2", mode: "beside-right" },
    paint: { hint: "This curve needs another coat.", letter: "S1", mode: "beside-left" },
    lasso: { hint: "Got the letter.", letter: "D1", mode: "beside-left", pose: { D1: "rotate(-3deg)" }, origin: { D1: "30% 20%" } },
    fish: { hint: "The logo is biting.", letter: "D2", mode: "perch-right" },
    saw: { hint: "This curve has to go.", letter: "N", mode: "perch" },
    frost: { hint: "A little icing on the V.", letter: "V", mode: "perch" },
    ticket: { hint: "The logo is double parked.", letter: "E1", mode: "beside-left" },
    coins: { hint: "One, two, three letters.", letter: "N", mode: "perch", pose: { N: "scaleY(0.97)" }, origin: { N: "50% 0" } },
    wrench: { hint: "The G is loose.", letter: "G", mode: "beside-right", pose: { G: "rotate(2deg)" }, origin: { G: "50% 80%" } },
    knit: { hint: "A scarf for the E.", letter: "D1", mode: "perch-right" },
    kite: { hint: "Tied on. Now we wait.", letter: "I1", mode: "beside-right", pose: { I1: "rotate(2deg)" }, origin: { I1: "50% 0" } },
    sweep: { hint: "Dust on the baseline.", letter: "V", mode: "beside-left" }
  };

  function logoSpan() {
    var top = WORD.y + (14 / 591) * WORD.h;
    var bot = WORD.y + (580 / 591) * WORD.h;
    return { top: top, bottom: bot, h: bot - top };
  }

  function asPoint(value) {
    if (!value) return null;
    if (Array.isArray(value)) {
      if (typeof value[0] === "number") return { x: +value[0], y: +value[1], r: value[2] };
      return null;
    }
    if (typeof value.x === "number") return { x: value.x, y: value.y, r: value.r || value.radius };
    return null;
  }

  function asList(value) {
    if (!value) return [];
    if (Array.isArray(value) && typeof value[0] === "number") return [asPoint(value)];
    if (!Array.isArray(value)) return [];
    var out = [];
    value.forEach(function (item) {
      var point = asPoint(item);
      if (point) out.push(point);
    });
    return out;
  }

  function poseSrc(raw) {
    var file = raw.file || raw.src || raw.image;
    if (!file) return "";
    if (file.indexOf("assets/") === 0) return file;
    return "assets/poses/" + file.replace(/^\/+/, "");
  }

  function readPose(raw) {
    var points = raw.points || raw;
    var head = asPoint(points.head || points.headCenter);
    var seat = asPoint(points.seat);
    var feet = asList(points.feet);
    var footY = feet.length ? Math.max.apply(null, feet.map(function (p) { return p.y; })) : 0.96;
    return {
      file: poseSrc(raw),
      aspect: raw.aspect || (raw.width && raw.height ? raw.width / raw.height : null),
      seat: seat || { x: 0.5, y: 0.62 },
      head: head || { x: 0.5, y: 0.18 },
      headRadius: +(points.headRadius || (head && head.r) || 0.12),
      footY: footY
    };
  }

  function findPose(character, actId) {
    if (!POSE_BOOK) return null;
    var kind = POSE_KIND[actId] || actId;
    var list = POSE_BOOK.poses || (Array.isArray(POSE_BOOK) ? POSE_BOOK : null);
    var loose = null;
    if (list) {
      for (var i = 0; i < list.length; i++) {
        var item = list[i];
        if (item.character !== character) continue;
        var name = item.pose || item.activity || item.kind;
        if (name === actId) return readPose(item);
        if (name === kind) loose = loose || item;
      }
    }
    var owned = POSE_BOOK.characters && POSE_BOOK.characters[character];
    if (owned) {
      if (owned[actId]) return readPose(owned[actId]);
      if (owned[kind]) return readPose(owned[kind]);
    }
    return loose ? readPose(loose) : null;
  }

  function fxFor(id, act) {
    var front = "";
    if (act === "paint" && id === "S1") {
      front = '<svg class="fx" viewBox="0 0 100 100"><path d="M40 8 C 55 22 30 36 48 52" fill="none" stroke="#000" stroke-width="5" stroke-linecap="round"/></svg>';
    }
    if (act === "frost" && id === "V") {
      front = '<svg class="fx" viewBox="0 0 100 40"><path d="M48 2 C 46 14 60 18 50 36" fill="none" stroke="#000" stroke-width="4" stroke-linecap="round"/></svg>';
    }
    if (act === "knit" && id === "E1") {
      front = '<svg class="fx" viewBox="0 0 100 36"><path d="M4 8 H96" fill="none" stroke="#000" stroke-width="4" stroke-linecap="round"/><path d="M88 8 C 104 18 80 28 96 36" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"/></svg>';
    }
    if (act === "ticket" && id === "E1") {
      front = '<svg class="fx" viewBox="0 0 40 28" style="left:18%;top:22%;width:46%;height:22%"><rect x="2" y="3" width="36" height="22" rx="2" fill="#fff" stroke="#000" stroke-width="2"/><path d="M8 11 H32 M8 17 H20" stroke="#000" stroke-width="2"/></svg>';
    }
    if (act === "coffee" && id === "D1") {
      front = '<svg class="fx" viewBox="0 0 32 26" style="left:58%;top:6%;width:34%;height:18%"><path d="M4 6 H22 V16 A7 7 0 0 1 4 16 Z" fill="#fff" stroke="#000" stroke-width="2"/><path d="M22 9 H27 A4 4 0 0 1 22 16" fill="none" stroke="#000" stroke-width="2"/></svg>';
    }
    if (act === "saw" && id === "D2") {
      front = "";
    }
    return front;
  }

  function layoutFigure(who, act, pose) {
    var aspect = (pose && pose.aspect) || ASPECT[who] || 0.7;
    var logo = logoSpan();
    var letter = BOX[act.letter];
    var seat = pose ? pose.seat : { x: 0.5, y: 0.9 };
    var head = pose ? pose.head : { x: aspect > 0.85 ? 0.42 : 0.5, y: 0.16 };
    var footY = pose ? pose.footY : 0.96;
    var span = Math.max(0.5, footY - head.y);
    var imgH = (0.9 * logo.h) / span;
    var imgW = imgH * aspect / STAGE;
    if (imgW > 70) {
      var fit = 70 / imgW;
      imgW *= fit;
      imgH *= fit;
    }
    var left;
    var top;
    if (act.mode === "beside-left") {
      left = letter.left - imgW * 0.8;
      top = logo.top + (logo.h - imgH) * 0.42;
    } else if (act.mode === "beside-right") {
      left = letter.right - imgW * 0.22;
      top = logo.top + (logo.h - imgH) * 0.42;
    } else if (act.mode === "perch-right") {
      var sx = letter.right - letter.w * 0.2;
      var sy = letter.top + 0.8;
      left = sx - seat.x * imgW;
      top = sy - seat.y * imgH;
    } else {
      var py = letter.top + 0.8;
      left = letter.cx - seat.x * imgW;
      top = py - seat.y * imgH;
    }
    if (imgH > 78) {
      var down = 78 / imgH;
      imgW *= down;
      imgH = 78;
    }
    if (top < 1) top = 1;
    if (top + imgH > 97) top = Math.max(1, 97 - imgH);
    if (left < 0) left = 0;
    if (left + imgW > 99) left = Math.max(0, 99 - imgW);
    return {
      x: left, y: top, h: imgH,
      hx: head.x, hy: head.y, hr: pose ? pose.headRadius : 0.14,
      src: (pose && pose.file) || ("assets/characters/" + who + ".svg"),
      fallback: "assets/characters/" + who + ".svg"
    };
  }

  function buildScene(combo) {
    var actId = combo.act;
    var act = ACTS[actId];
    var pose = findPose(combo.person.id, actId);
    var spot = layoutFigure(combo.person.id, act, pose);
    var html = [];
    html.push('<img class="logo-lock" src="assets/logo.webp" alt="" style="left:' + WORD.x + '%;top:' + WORD.y + '%;width:' + WORD.w + '%;height:' + WORD.h + '%">');
    LETTERS.forEach(function (L) {
      var b = BOX[L.id];
      var fx = fxFor(L.id, actId);
      var poseT = act.pose && act.pose[L.id] ? act.pose[L.id] : "";
      var origin = act.origin && act.origin[L.id] ? act.origin[L.id] : "50% 55%";
      if (!fx && !poseT) return;
      html.push('<div class="slot slot-' + L.id + '" style="left:' + n(b.left) + '%;top:' + n(b.top) + '%;width:' + n(b.w) + '%;height:' + n(b.h) + '%;transform-origin:' + origin + ';' + (poseT ? "transform:" + poseT + ";" : "") + '">' + fx + "</div>");
    });
    html.push('<img class="fig fig-back" data-x="' + n(spot.x) + '" data-y="' + n(spot.y) + '" data-h="' + n(spot.h) + '" data-hx="' + spot.hx + '" data-hy="' + spot.hy + '" data-hr="' + spot.hr + '" data-fallback="' + spot.fallback + '" src="' + spot.src + '" alt="' + combo.person.name + '">');
    scene.innerHTML = html.join("");
    var back = scene.querySelector(".fig-back");
    if (back) {
      back.addEventListener("load", placeHead);
      back.addEventListener("error", function () {
        if (back.getAttribute("src") !== back.dataset.fallback) back.src = back.dataset.fallback;
      });
    }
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
    var hx = parseFloat(fig.dataset.hx || "0.5");
    var hy = parseFloat(fig.dataset.hy || "0.16");
    var hr = parseFloat(fig.dataset.hr || "0.14");
    var width = h.width / s.width * 100 * hr * 2.4;
    var height = h.height / s.height * 100 * hr * 2.4;
    var left = (h.left - s.left) / s.width * 100 + (h.width / s.width * 100) * hx - width / 2;
    var top = (h.top - s.top) / s.height * 100 + (h.height / s.height * 100) * hy - height / 2;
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
    shown = combo;
    buildScene(combo);
  }

  window.addEventListener("resize", placeHead);

  var shown = null;
  function bootGate() {
    if (!shown) shown = rollCombo();
    applyCombo(shown);
  }

  function loadPoses() {
    var xhr = new XMLHttpRequest();
    xhr.open("GET", "assets/poses/poses.json");
    xhr.onload = function () {
      if (xhr.status >= 200 && xhr.status < 300) {
        try { POSE_BOOK = JSON.parse(xhr.responseText); } catch (err) { POSE_BOOK = null; }
        if (shown) applyCombo(shown);
      }
    };
    xhr.send();
  }

  if (gate && scene) bootGate();
  loadPoses();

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
