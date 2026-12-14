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
  var STAGE = 1.5;
  var LOGO_W = 863;
  var LOGO_H = 591;

  try {
    if (new URLSearchParams(location.search).get("scene")) root.classList.add("is-gated");
  } catch (err) { /* old browsers */ }

  function remember() {
    try { sessionStorage.setItem("dv-gate", "1"); } catch (err) { /* private mode */ }
  }

  function setInert(on) {
    if (header) header.inert = on;
    if (main) main.inert = on;
    var footer = document.querySelector(".site-footer");
    var skip = document.querySelector(".skip");
    if (footer) footer.inert = on;
    if (skip) skip.inert = on;
  }

  function finishGate() {
    root.classList.remove("is-gated");
    root.style.overflow = "";
    root.style.scrollBehavior = "";
    if (gate) gate.classList.remove("is-zoom", "is-reveal");
    setInert(false);
    remember();
    busy = false;
  }

  function scrollToJourney(journey) {
    if (!journey) return;
    root.style.overflow = "auto";
    root.style.scrollBehavior = "auto";
    document.scrollingElement.scrollTop = journey.offsetTop;
  }

  function enterSite(zoom) {
    if (busy) return;
    busy = true;
    var journey = document.getElementById("journey");
    if (!zoom || reduced) {
      if (gate) gate.classList.add("is-reveal");
      window.setTimeout(function () {
        scrollToJourney(journey);
        finishGate();
      }, reduced ? 280 : 360);
      return;
    }
    gate.classList.add("is-zoom");
    window.setTimeout(function () {
      scrollToJourney(journey);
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

  var POSE_BOOK = null;
  var shown = null;

  function personById(id) {
    for (var i = 0; i < CAST.length; i++) {
      if (CAST[i][0] === id) return { id: CAST[i][0], name: CAST[i][1] };
    }
    return null;
  }

  function n(v) { return Math.round(v * 100) / 100; }

  function asPoint(value) {
    if (!value) return null;
    if (typeof value.x === "number") return { x: +value.x, y: +value.y };
    if (Array.isArray(value) && typeof value[0] === "number") return { x: +value[0], y: +value[1] };
    return null;
  }

  function asList(value) {
    if (!value) return [];
    if (Array.isArray(value) && typeof value[0] === "number") {
      var one = asPoint(value);
      return one ? [one] : [];
    }
    if (!Array.isArray(value)) return [];
    var out = [];
    value.forEach(function (item) {
      var point = asPoint(item);
      if (point) out.push(point);
    });
    return out;
  }

  function poseSrc(file) {
    if (!file) return "";
    if (file.indexOf("assets/") === 0 || file.indexOf("/") === 0) return file;
    return "assets/poses/" + file.replace(/^\/+/, "");
  }

  function readPose(raw, who) {
    var points = raw.points || raw;
    var size = raw.size || [800, 1000];
    var headPt = asPoint(points.head) || { x: 0.5, y: 0.25 };
    var feet = asList(points.feet);
    var hands = asList(points.hands);
    var grips = asList(points.grips);
    var footY = feet.length ? Math.max.apply(null, feet.map(function (p) { return p.y; })) : 0.98;
    var file = poseSrc(raw.file || raw.src || "");
    return {
      file: file || ("assets/characters/" + who + ".svg"),
      fallback: poseSrc(raw.svg) || ("assets/characters/" + who + ".svg"),
      w: size[0],
      h: size[1],
      aspect: size[0] / size[1],
      seat: asPoint(points.seat) || { x: 0.5, y: 0.84 },
      head: headPt,
      headRadius: +(points.headRadius || 0.22),
      hands: hands,
      feet: feet,
      elbows: asList(points.elbows),
      leanElbow: asPoint(points.leanElbow),
      grips: grips.length ? grips : hands,
      footY: footY
    };
  }

  function findPose(who, kind) {
    var list = POSE_BOOK && (POSE_BOOK.poses || (Array.isArray(POSE_BOOK) ? POSE_BOOK : null));
    var found = null;
    if (list) {
      for (var i = 0; i < list.length; i++) {
        var item = list[i];
        var id = item.id || item.character || item.rigId;
        if (id !== who) continue;
        if ((item.pose || item.kind) === kind) return readPose(item, who);
      }
    }
    if (kind !== "sit") found = findPose(who, "sit");
    if (found) return found;
    return readPose({
      file: "assets/characters/" + who + ".svg",
      size: [560, 800],
      points: {
        seat: { x: 0.5, y: 0.84 },
        head: { x: 0.5, y: 0.27 },
        headRadius: 0.28,
        hands: [{ x: 0.2, y: 0.5 }, { x: 0.8, y: 0.5 }],
        feet: [{ x: 0.32, y: 0.98 }, { x: 0.68, y: 0.98 }],
        elbows: [{ x: 0.12, y: 0.55 }, { x: 0.88, y: 0.55 }],
        leanElbow: { x: 0.12, y: 0.55 },
        grips: [{ x: 0.06, y: 0.26 }, { x: 0.94, y: 0.25 }]
      }
    }, who);
  }

  function hatTop(pose) {
    return Math.max(0.02, pose.head.y - pose.headRadius * pose.aspect);
  }

  function highHand(pose) {
    var best = pose.hands[0] || { x: 0.7, y: 0.4 };
    pose.hands.forEach(function (h) { if (h.y < best.y) best = h; });
    return best;
  }

  function sideHand(pose, side) {
    var best = pose.hands[0] || { x: 0.2, y: 0.6 };
    pose.hands.forEach(function (h) {
      if (side === "left" ? h.x < best.x : h.x > best.x) best = h;
    });
    return best;
  }

  function outerElbow(pose) {
    if (pose.leanElbow) return pose.leanElbow;
    var best = pose.elbows[0] || { x: 0.12, y: 0.55 };
    pose.elbows.forEach(function (e) { if (e.x < best.x) best = e; });
    return best;
  }

  function gripCenter(pose) {
    var g = pose.grips.length ? pose.grips : [{ x: 0.5, y: 0.25 }];
    var x = 0;
    var y = 0;
    g.forEach(function (p) { x += p.x; y += p.y; });
    return { x: x / g.length, y: y / g.length };
  }

  function logoBox() {
    return { x: 0, y: 0, w: 100 * (LOGO_W / LOGO_H), h: 100 };
  }

  function uLetter(logo, id) {
    var L = LETTERS[0];
    for (var i = 0; i < LETTERS.length; i++) if (LETTERS[i].id === id) L = LETTERS[i];
    return {
      id: L.id,
      x: logo.x + (L.x / LOGO_W) * logo.w,
      y: logo.y + (L.y / LOGO_H) * logo.h,
      w: (L.w / LOGO_W) * logo.w,
      h: (L.h / LOGO_H) * logo.h
    };
  }

  function letterAt(logo, x, y) {
    var best = null;
    var bestD = 1e9;
    LETTERS.forEach(function (L) {
      var b = uLetter(logo, L.id);
      var cx = b.x + b.w / 2;
      var cy = b.y + b.h / 2;
      var d = (cx - x) * (cx - x) + (cy - y) * (cy - y);
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) d *= 0.02;
      if (d < bestD) { bestD = d; best = b; }
    });
    return best;
  }

  function sizeSpan(pose, logoH, frac, y0, y1) {
    var span = Math.max(0.25, y1 - y0);
    var imgH = (frac * logoH) / span;
    return { h: imgH, w: imgH * pose.aspect };
  }

  function compose(combo, pose) {
    var logo = logoBox();
    var fig = { x: 0, y: 0, w: 40, h: 40, flip: 1 };
    var sceneKind = combo.scene;
    var motion = "sit";
    var entrance = "drop";
    var fromX = "0%";
    var origin = { x: 50, y: 40 };
    var clips = null;
    var arms = null;
    var letter = null;
    var rope = null;
    var yarns = [];
    var hintText = "These letters make a good bench.";
    var extras = [];

    function placeSize(frac, y0, y1) {
      var sized = sizeSpan(pose, logo.h, frac, y0, y1);
      fig.w = sized.w;
      fig.h = sized.h;
    }

    if (sceneKind === "lean") {
      placeSize(0.86, hatTop(pose), pose.footY);
      var flip = combo.side === "left";
      fig.flip = flip ? -1 : 1;
      var elbow = outerElbow(pose);
      var ex = flip ? (1 - elbow.x) : elbow.x;
      var edgeX = combo.side === "right" ? logo.x + logo.w : logo.x;
      fig.y = (logo.y + logo.h) - pose.footY * fig.h;
      fig.x = edgeX - ex * fig.w;
      fig.x += (combo.side === "right" ? -1 : 1) * logo.w * 0.05;
      var cut = Math.min(70, Math.max(54, elbow.y * 100 + 8));
      clips = { wave: [0, 0, 100 - cut, 0], lower: [cut - 5, 0, 0, 0] };
      origin = { x: elbow.x * 100, y: elbow.y * 100 };
      motion = "lean";
      entrance = "slide";
      fromX = combo.side === "right" ? "22%" : "-22%";
      var elbowY = fig.y + elbow.y * fig.h;
      var rel = (elbowY - logo.y) / logo.h;
      var lid = combo.side === "right" ? (rel < 0.52 ? "D2" : "S3") : (rel < 0.52 ? "D1" : "V");
      var box = uLetter(logo, lid);
      var pull = combo.side === "right" ? 1 : -1;
      letter = {
        box: box,
        anim: "press",
        origin: combo.side === "right" ? "0% 50%" : "100% 50%",
        z: 5,
        a0: (-3 * pull) + "deg",
        a1: (-8 * pull) + "deg"
      };
      hintText = "Mind if I lean here?";
    } else if (sceneKind === "hang") {
      var grip = gripCenter(pose);
      var grips = pose.grips.length ? pose.grips : [grip];
      var handY = grips[0].y;
      grips.forEach(function (p) { if (p.y < handY) handY = p.y; });
      var ry = pose.headRadius * pose.aspect;
      if (combo.edge === "bottom") {
        var pair = grips.slice().sort(function (a, b) { return a.x - b.x; });
        var leftG = pair[0];
        var rightG = pair[pair.length - 1];
        var target = 0.09;
        var showFrom = 0.16;
        var showSpan = Math.max(0.62, pose.footY - showFrom);
        var imgH = (0.8 * logo.h) / showSpan;
        fig.h = imgH;
        fig.w = imgH * pose.aspect;
        fig.x = logo.x + (logo.w - fig.w) / 2;
        var gripLine = logo.y + (578 / LOGO_H) * logo.h;
        var peek = logo.h * 0.006;
        fig.y = gripLine + peek - target * fig.h;
        var topCut = 17;
        var hip = Math.min(84, Math.max(68, pose.seat.y * 100 - 4));
        function pct(v) { return n(v) + "%"; }
        clips = {
          hangHat: "polygon(22% 0, 78% 0, 78% " + pct(topCut + 4) + ", 22% " + pct(topCut + 4) + ")",
          hangBody: "polygon(" +
            "23% " + pct(topCut) + ", 77% " + pct(topCut) + ", 77% 42%, 72% 50%, 72% " + pct(hip + 4) +
            ", 28% " + pct(hip + 4) + ", 28% 50%, 23% 42%)",
          hangLegs: [Math.max(0, hip - 6), 0, 0, 0]
        };
        var mitt = combo.person.id === "lumberjack";
        var gripY = target * 100;
        var hold = [{ x: 9, y: gripY, src: leftG }, { x: 91, y: gripY, src: rightG }];
        var shoulders = [{ x: 32, y: 50 }, { x: 68, y: 50 }];
        var gear = [];
        hold.forEach(function (g, i) {
          var s = shoulders[i];
          var dx = (g.x - s.x) / 100;
          var dy = (g.y - s.y) / 100;
          var ang = Math.atan2(dy, dx * pose.aspect) * 180 / Math.PI;
          var len = Math.hypot(dx, dy / pose.aspect) * 100 + (mitt ? 7 : 5.5);
          var thick = (mitt ? 0.07 : 0.05) * pose.aspect * 100;
          gear.push({
            kind: "bone",
            x: s.x,
            y: s.y - thick / 2,
            len: len,
            ang: ang,
            thick: thick,
            mitt: mitt
          });
          var size = mitt ? 13 : 11;
          gear.push({
            kind: "fist",
            x: g.x,
            y: g.y,
            w: size,
            h: size * pose.aspect,
            mitt: mitt
          });
        });
        arms = { gear: gear };
        var bandTop = 288 / LOGO_H;
        letter = {
          box: {
            id: "band",
            x: logo.x,
            y: logo.y + bandTop * logo.h,
            w: logo.w,
            h: (1 - bandTop) * logo.h
          },
          anim: "dip",
          origin: "50% 0%",
          z: 6,
          a0: "0deg",
          a1: "0deg"
        };
        motion = "hang-bottom";
        entrance = "rise";
        hintText = "Nice view from down here.";
        origin = { x: 50, y: target * 100 };
      } else {
        var showTo = Math.min(0.58, Math.max(pose.head.y + ry + 0.06, 0.46));
        var imgHTop = (0.5 * logo.h) / showTo;
        fig.h = imgHTop;
        fig.w = imgHTop * pose.aspect;
        fig.x = logo.x + (logo.w - fig.w) / 2;
        fig.y = logo.y - showTo * fig.h + logo.h * 0.018;
        clips = { hangFront: [0, 0, Math.max(0, 100 - showTo * 100), 0] };
        motion = "hang";
        entrance = "drop";
        hintText = "Don't look down.";
        origin = { x: 50, y: showTo * 100 };
      }
    } else if (sceneKind === "sit") {
      var bodySpan = Math.max(0.45, pose.footY - hatTop(pose));
      var imgSit = (0.92 * logo.h) / bodySpan;
      fig.h = imgSit;
      fig.w = imgSit * pose.aspect;
      var seats = [0.22, 0.36, 0.5, 0.64, 0.78];
      var seatX = logo.x + logo.w * seats[(combo.seat || 0) % seats.length];
      var seatY = logo.y;
      fig.x = seatX - pose.seat.x * fig.w;
      fig.y = seatY - pose.seat.y * fig.h;
      var seatPct = pose.seat.y * 100;
      clips = {
        body: [0, 0, Math.max(0, 100 - (seatPct + 3)), 0],
        legs: [Math.max(0, seatPct - 1), 0, 0, 0]
      };
      motion = "sit";
      entrance = "drop";
      origin = { x: pose.seat.x * 100, y: pose.seat.y * 100 };
      var bench = letterAt(logo, seatX, logo.y + logo.h * 0.18);
      letter = { box: bench, anim: "squash", origin: "50% 0%", z: 4 };
      hintText = "These letters make a good bench.";
    } else if (sceneKind === "lasso" && combo.spot !== "top") {
      placeSize(0.9, hatTop(pose), pose.footY);
      fig.y = (logo.y + logo.h) - pose.footY * fig.h;
      var hand = highHand(pose);
      var target = uLetter(logo, "D1");
      var handX = logo.x - logo.w * 0.04;
      fig.x = handX - hand.x * fig.w;
      motion = "sit";
      entrance = "slide";
      fromX = "-18%";
      clips = { full: [0, 0, 0, 0] };
      letter = {
        box: target,
        anim: "yank",
        origin: "100% 28%",
        z: 5,
        a0: "-3deg",
        a1: "-12deg",
        pull: "-3%"
      };
      rope = {
        x1: fig.x + hand.x * fig.w,
        y1: fig.y + Math.max(0.04, hand.y - 0.14) * fig.h,
        x2: target.x + target.w * 0.58,
        y2: target.y + target.h * 0.42
      };
      hintText = "Got the letter.";
    } else if (sceneKind === "fish") {
      placeSize(0.84, hatTop(pose), pose.footY);
      fig.y = (logo.y + logo.h) - pose.footY * fig.h;
      var rodX = 0.94;
      var rodY = 0.28;
      var fishX = logo.x + logo.w * 0.86;
      fig.x = fishX - rodX * fig.w;
      motion = "reel";
      entrance = "slide";
      fromX = "-16%";
      clips = { full: [0, 0, 0, 0] };
      var tip = { x: fig.x + rodX * fig.w, y: fig.y + rodY * fig.h };
      var hooked = letterAt(logo, tip.x - logo.w * 0.06, tip.y + logo.h * 0.08);
      letter = { box: hooked, anim: "lift", origin: "50% 100%", z: 8 };
      hintText = "The logo is biting.";
    } else if (sceneKind === "chop") {
      placeSize(0.86, hatTop(pose), pose.footY);
      fig.y = (logo.y + logo.h) - pose.footY * fig.h;
      var axe = { x: 0.9, y: 0.32 };
      var mark = uLetter(logo, "N");
      fig.x = (mark.x + mark.w * 0.55) - axe.x * fig.w;
      motion = "chop";
      entrance = "slide";
      fromX = "-14%";
      var upper = 46;
      clips = { wave: [0, 0, 100 - upper, 0], lower: [upper - 3, 0, 0, 0] };
      letter = { box: mark, anim: "wobble", origin: "50% 80%", z: 4 };
      hintText = "This curve has to go.";
    } else {
      var frac = sceneKind === "knit" ? 0.76 : 0.8;
      placeSize(frac, hatTop(pose), pose.footY);
      var seats = [0.16, 0.3, 0.44, 0.56, 0.7, 0.84];
      var seatFrac = seats[(combo.seat || 0) % seats.length];
      if (sceneKind === "lasso") seatFrac = 0.3;
      if (sceneKind === "knit") seatFrac = 0.62;
      var seatX = logo.x + logo.w * seatFrac;
      var seatY = logo.y + logo.h * 0.012;
      fig.x = seatX - pose.seat.x * fig.w;
      fig.y = seatY - pose.seat.y * fig.h;
      clips = { full: [0, 0, 0, 0] };
      motion = "sit";
      entrance = "drop";
      origin = { x: pose.seat.x * 100, y: pose.seat.y * 100 };
      var under = letterAt(logo, seatX, logo.y + logo.h * 0.16);
      letter = { box: under, anim: "squash", origin: "50% 0%", z: 4 };
      hintText = "These letters make a good bench.";
      if (sceneKind === "knit") {
        var hand = sideHand(pose, "left");
        var hx = fig.x + hand.x * fig.w;
        var hy = fig.y + hand.y * fig.h;
        var scarf = letterAt(logo, hx, logo.y + logo.h * 0.62);
        letter = { box: scarf, anim: "drape", origin: "50% 0%", z: 4, a0: "-2deg", a1: "4deg" };
        yarns.push({ x1: hx, y1: hy, x2: scarf.x + scarf.w * 0.5, y2: scarf.y + scarf.h * 0.22 });
        yarns.push({
          x1: scarf.x + scarf.w * 0.5,
          y1: scarf.y + scarf.h * 0.22,
          x2: scarf.x + scarf.w * 0.42,
          y2: scarf.y + scarf.h + logo.h * 0.1
        });
        hintText = "A scarf for the letters.";
      }
      if (sceneKind === "lasso") {
        var raised = highHand(pose);
        var caught = letterAt(logo, fig.x + raised.x * fig.w + logo.w * 0.08, logo.y + logo.h * 0.2);
        letter = {
          box: caught,
          anim: "yank",
          origin: "80% 20%",
          z: 5,
          a0: "-2deg",
          a1: "-11deg",
          pull: "-2%"
        };
        rope = {
          x1: fig.x + raised.x * fig.w,
          y1: fig.y + Math.max(0.04, raised.y - 0.14) * fig.h,
          x2: caught.x + caught.w * 0.5,
          y2: caught.y + caught.h * 0.3
        };
        hintText = "Got the letter.";
      }
    }

    extras.push(logo, fig);
    if (rope) extras.push({ x: rope.x1, y: rope.y1, w: 0, h: 0 }, { x: rope.x2, y: rope.y2, w: 0, h: 0 });
    yarns.forEach(function (seg) {
      extras.push({ x: seg.x1, y: seg.y1, w: 0, h: 0 }, { x: seg.x2, y: seg.y2, w: 0, h: 0 });
    });

    var minX = Infinity;
    var minY = Infinity;
    var maxX = -Infinity;
    var maxY = -Infinity;
    extras.forEach(function (b) {
      minX = Math.min(minX, b.x);
      minY = Math.min(minY, b.y);
      maxX = Math.max(maxX, b.x + (b.w || 0));
      maxY = Math.max(maxY, b.y + (b.h || 0));
    });
    var bw = Math.max(1, maxX - minX);
    var bh = Math.max(1, maxY - minY);
    var view = stage ? stage.getBoundingClientRect() : { width: 1440, height: 900 };
    var vw = view.width || 1440;
    var vh = view.height || 900;
    var aspect = LOGO_W / LOGO_H;
    var mobile = vw < 760;
    var logoWpx = mobile ? vw * 0.85 : vw * 0.45;
    var logoHpx = logoWpx / aspect;
    var heightCap = mobile ? vh * 0.42 : vh * 0.5;
    if (logoHpx > heightCap) {
      logoHpx = heightCap;
      logoWpx = logoHpx * aspect;
    }
    var pxPerUnit = logoHpx / logo.h;
    function mw(u) { return u * pxPerUnit / vw * 100; }
    function mh(u) { return u * pxPerUnit / vh * 100; }
    var contentW = mw(bw);
    var contentH = mh(bh);
    var left = (100 - contentW) / 2;
    var top = (100 - contentH) / 2;
    if (contentW <= 97) {
      if (left < 1.5) left = 1.5;
      if (left + contentW > 98.5) left = 98.5 - contentW;
    }
    if (contentH <= 96) {
      if (top < 2) top = 2;
      if (top + contentH > 98) top = 98 - contentH;
    }
    function mx(u) { return left + mw(u - minX); }
    function my(u) { return top + mh(u - minY); }
    function boxOf(b) {
      return { x: mx(b.x), y: my(b.y), w: mw(b.w), h: mh(b.h), id: b.id };
    }

    return {
      logo: boxOf(logo),
      fig: { x: mx(fig.x), y: my(fig.y), w: mw(fig.w), h: mh(fig.h), flip: fig.flip },
      clips: clips,
      arms: arms,
      motion: motion,
      entrance: entrance,
      fromX: fromX,
      origin: origin,
      letter: letter ? {
        box: boxOf(letter.box),
        anim: letter.anim,
        origin: letter.origin,
        z: letter.z,
        a0: letter.a0 || "-3deg",
        a1: letter.a1 || "-8deg",
        pull: letter.pull || "0%"
      } : null,
      rope: rope ? { x1: mx(rope.x1), y1: my(rope.y1), x2: mx(rope.x2), y2: my(rope.y2) } : null,
      yarns: yarns.map(function (seg) {
        return { x1: mx(seg.x1), y1: my(seg.y1), x2: mx(seg.x2), y2: my(seg.y2) };
      }),
      hint: hintText
    };
  }

  function lineGeom(x1, y1, x2, y2) {
    var ratio = 1.6;
    if (stage) {
      var box = stage.getBoundingClientRect();
      if (box.height) ratio = box.width / box.height;
    }
    var dx = (x2 - x1) * ratio;
    var dy = y2 - y1;
    var len = Math.hypot(dx, dy) / STAGE;
    var ang = Math.atan2(dy, dx) * 180 / Math.PI;
    return { x: x1, y: y1, len: len, ang: ang };
  }

  function clipStyle(parts) {
    if (typeof parts === "string") return "clip-path:" + parts;
    return "clip-path:inset(" + n(parts[0]) + "% " + n(parts[1]) + "% " + n(parts[2]) + "% " + n(parts[3]) + "%)";
  }

  function photoSlice(pose, cls, style) {
    return '<div class="gate-slice' + (cls || "") + '"' + (style ? ' style="' + style + '"' : "") + '><img class="gate-photo" alt="" src="' + pose.file + '"></div>';
  }

  function hangGear(pose, layout) {
    var gear = layout.arms && layout.arms.gear;
    if (!gear) return "";
    return gear.map(function (bit) {
      if (bit.kind === "bone") {
        return '<i class="hang-bone' + (bit.mitt ? " mitt" : "") + '" aria-hidden="true" style="left:' + n(bit.x) + "%;top:" + n(bit.y) + "%;width:" + n(bit.len) + "%;height:" + n(bit.thick) + "%;transform:rotate(" + n(bit.ang) + 'deg)"></i>';
      }
      return '<i class="hang-fist' + (bit.mitt ? " mitt" : "") + '" aria-hidden="true" style="left:' + n(bit.x) + "%;top:" + n(bit.y) + "%;width:" + n(bit.w) + "%;height:" + n(bit.h) + '%"></i>';
    }).join("");
  }

  function actorHTML(pose, layout, layer) {
    var fig = layout.fig;
    var clips = layout.clips || {};
    var enter = "enter-" + layout.entrance;
    var slices = [];
    var swing = layout.motion === "hang" ? " motion-hang" : "";
    var pendulum = layout.motion === "hang-bottom" ? " motion-hang-bottom" : "";
    if (layer === "back") {
      if (clips.hip) slices.push(photoSlice(pose, "", clipStyle(clips.hip)));
      if (clips.hangBack) {
        slices.push(photoSlice(pose, swing, clipStyle(clips.hangBack) + ";--ox:" + n(layout.origin.x) + "%;--oy:" + n(layout.origin.y) + "%"));
      }
      if (clips.hangHat) slices.push(photoSlice(pose, "", clipStyle(clips.hangHat)));
      if (layout.arms) slices.push(hangGear(pose, layout));
    } else {
      if (clips.hangFront) {
        slices.push(photoSlice(pose, swing, clipStyle(clips.hangFront) + ";--ox:" + n(layout.origin.x) + "%;--oy:" + n(layout.origin.y) + "%"));
      }
      if (clips.hangBody) slices.push(photoSlice(pose, "", clipStyle(clips.hangBody)));
      if (clips.hangLegs) {
        slices.push(photoSlice(pose, " motion-hang-legs", clipStyle(clips.hangLegs) + ";--ox:50%;--oy:" + n(pose.seat.y * 100) + "%"));
      }
      if (clips.hangFeet) {
        slices.push(photoSlice(pose, swing, clipStyle(clips.hangFeet) + ";--ox:" + n(layout.origin.x) + "%;--oy:" + n(layout.origin.y) + "%"));
      }
      if (clips.full) {
        slices.push('<div class="gate-slice motion-' + layout.motion + '" style="--ox:' + n(layout.origin.x) + '%;--oy:' + n(layout.origin.y) + '%"><img class="gate-photo" alt="" src="' + pose.file + '"></div>');
      }
      if (clips.body) {
        slices.push('<div class="gate-slice motion-bob" style="' + clipStyle(clips.body) + '"><img class="gate-photo" alt="" src="' + pose.file + '"></div>');
      }
      if (clips.wave) {
        slices.push('<div class="gate-slice motion-' + layout.motion + '" style="' + clipStyle(clips.wave) + ";--ox:" + n(layout.origin.x) + "%;--oy:" + n(layout.origin.y) + '%"><img class="gate-photo" alt="" src="' + pose.file + '"></div>');
      }
      if (clips.legs) {
        slices.push('<div class="gate-slice motion-kick" style="' + clipStyle(clips.legs) + ';--ox:' + n(pose.seat.x * 100) + '%;--oy:' + n(pose.seat.y * 100) + '%"><img class="gate-photo" alt="" src="' + pose.file + '"></div>');
      }
      if (clips.lower && layout.motion !== "chop") {
        slices.push('<div class="gate-slice" style="' + clipStyle(clips.lower) + '"><img class="gate-photo" alt="" src="' + pose.file + '"></div>');
      }
      if (clips.lower && layout.motion === "chop") {
        slices.push('<div class="gate-slice" style="' + clipStyle(clips.lower) + '"><img class="gate-photo" alt="" src="' + pose.file + '"></div>');
      }
    }
    if (!slices.length) return "";
    var hx = layout.fig.flip < 0 ? (1 - pose.head.x) : pose.head.x;
    return '<div class="gate-fig gate-fig-' + layer + " " + enter + '" data-hx="' + hx + '" data-hy="' + pose.head.y + '" data-hr="' + pose.headRadius + '" data-fallback="' + pose.fallback + '" style="left:' + n(fig.x) + "%;top:" + n(fig.y) + "%;width:" + n(fig.w) + "%;height:" + n(fig.h) + "%;--from:" + layout.fromX + '"><div class="gate-motion' + pendulum + '" style="--flip:' + layout.fig.flip + ";--ox:" + n(layout.origin.x) + "%;--oy:" + n(layout.origin.y) + '%">' + slices.join("") + "</div></div>";
  }

  function letterHTML(layout) {
    var bit = layout.letter;
    if (!bit) return "";
    var b = bit.box;
    var logo = layout.logo;
    var imgLeft = (logo.x - b.x) / b.w * 100;
    var imgTop = (logo.y - b.y) / b.h * 100;
    var imgW = logo.w / b.w * 100;
    var imgH = logo.h / b.h * 100;
    var vars = "--a0:" + bit.a0 + ";--a1:" + bit.a1 + ";--pull:" + bit.pull + ";";
    return '<div class="letter-mask" style="left:' + n(b.x) + "%;top:" + n(b.y) + "%;width:" + n(b.w) + "%;height:" + n(b.h) + "%;z-index:" + (bit.z - 1) + '"></div>' +
      '<div class="letter-spin react-' + bit.anim + '" style="left:' + n(b.x) + "%;top:" + n(b.y) + "%;width:" + n(b.w) + "%;height:" + n(b.h) + "%;z-index:" + bit.z + ";transform-origin:" + bit.origin + ";" + vars + '"><div class="letter-clip"><img alt="" src="assets/logo.webp" style="left:' + n(imgLeft) + "%;top:" + n(imgTop) + "%;width:" + n(imgW) + "%;height:" + n(imgH) + '%"></div></div>';
  }

  function ropeHTML(rope, letter) {
    if (!rope) return "";
    var g = lineGeom(rope.x1, rope.y1, rope.x2, rope.y2);
    var loop = letter ? Math.max(6, letter.box.h * 0.62) : 8;
    return '<span class="lasso-line tug" style="left:' + n(g.x) + "%;top:" + n(g.y) + "%;width:" + n(g.len) + "%;--ang:" + n(g.ang) + 'deg"></span>' +
      '<span class="lasso-loop" style="left:' + n(rope.x2) + "%;top:" + n(rope.y2) + "%;height:" + n(loop) + "%;width:" + n(loop / STAGE) + '%"><i></i></span>';
  }

  function yarnHTML(yarns) {
    if (!yarns || !yarns.length) return "";
    return yarns.map(function (seg, i) {
      var g = lineGeom(seg.x1, seg.y1, seg.x2, seg.y2);
      return '<span class="yarn-pivot yarn-sway" style="transform-origin:' + n(g.x) + "% " + n(g.y) + "%;animation-delay:" + (i * 0.12) + 's"><i class="yarn-line" style="left:' + n(g.x) + "%;top:" + n(g.y) + "%;width:" + n(g.len) + "%;--ang:" + n(g.ang) + 'deg"></i></span>';
    }).join("");
  }

  function buildScene(combo) {
    var kind = combo.scene === "lean" ? "lean" : (combo.scene === "hang" ? "hang" : (combo.scene === "sit" ? "sit" : "sit_activity"));
    var pose = findPose(combo.person.id, kind);
    var layout = compose(combo, pose);
    var html = [];
    html.push(actorHTML(pose, layout, "back"));
    html.push('<img class="logo-lock" src="assets/logo.webp" alt="" style="left:' + n(layout.logo.x) + "%;top:" + n(layout.logo.y) + "%;width:" + n(layout.logo.w) + "%;height:" + n(layout.logo.h) + '%">');
    html.push(letterHTML(layout));
    html.push(actorHTML(pose, layout, "front"));
    html.push(ropeHTML(layout.rope, layout.letter));
    html.push(yarnHTML(layout.yarns));
    scene.innerHTML = html.join("");
    var front = scene.querySelector(".gate-fig-front .gate-photo");
    if (front) {
      front.alt = combo.person.name;
      front.addEventListener("load", placeHead);
      front.addEventListener("error", function () {
        var host = scene.querySelector(".gate-fig-front");
        var fb = host && host.dataset.fallback;
        if (!fb) return;
        scene.querySelectorAll(".gate-photo").forEach(function (img) {
          if (img.getAttribute("src") !== fb) img.src = fb;
        });
      });
    }
    var edgeClass = combo.scene === "hang" && combo.edge === "bottom" ? " edge-bottom" : "";
    stage.className = "gate-stage scene-" + combo.scene + edgeClass + " who-" + combo.person.id + (reduced ? " is-still" : "");
    if (hint) hint.textContent = layout.hint;
    if (nameEl) nameEl.textContent = combo.person.name + ". " + layout.hint + " Activate to enter.";
    if (gate) gate.classList.add("is-ready");
    window.requestAnimationFrame(placeHead);
  }

  function placeHead() {
    var fig = scene && scene.querySelector(".gate-fig-front");
    if (!stage || !head || !fig) return;
    var left0 = parseFloat(fig.style.left);
    var top0 = parseFloat(fig.style.top);
    var w = parseFloat(fig.style.width);
    var h = parseFloat(fig.style.height);
    if (!w || !h) return;
    var hx = parseFloat(fig.dataset.hx || "0.5");
    var hy = parseFloat(fig.dataset.hy || "0.25");
    var hr = parseFloat(fig.dataset.hr || "0.2");
    var width = hr * w * 1.45;
    var height = width * STAGE;
    var left = left0 + w * hx - width / 2;
    var top = top0 + h * hy - height / 2;
    head.style.left = left + "%";
    head.style.top = top + "%";
    head.style.width = width + "%";
    head.style.height = height + "%";
    if (hint) {
      hint.style.left = (left + width * 0.85) + "%";
      hint.style.top = Math.max(1, top - 1) + "%";
    }
    if (hmm) {
      hmm.style.left = (left + width * 0.7) + "%";
      hmm.style.top = Math.max(0.5, top - 3) + "%";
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

  function pickType() {
    var bag = [
      { scene: "sit", w: 5 },
      { scene: "lean", w: 5 },
      { scene: "hang", w: 5 },
      { scene: "lasso", w: 3, who: "rancher" },
      { scene: "fish", w: 2, who: "angler" },
      { scene: "chop", w: 2, who: "lumberjack" },
      { scene: "knit", w: 2, who: "grandma" }
    ];
    var total = 0;
    bag.forEach(function (b) { total += b.w; });
    var r = Math.random() * total;
    for (var i = 0; i < bag.length; i++) {
      r -= bag[i].w;
      if (r <= 0) return bag[i];
    }
    return bag[0];
  }

  function forcedCombo() {
    var params;
    try { params = new URLSearchParams(location.search); } catch (err) { return null; }
    var sceneName = params.get("scene");
    if (!sceneName) return null;
    var known = { sit: 1, lean: 1, hang: 1, lasso: 1, fish: 1, chop: 1, knit: 1 };
    if (!known[sceneName]) sceneName = "sit";
    var who = params.get("who");
    if (sceneName === "lasso") who = "rancher";
    if (sceneName === "fish") who = "angler";
    if (sceneName === "chop") who = "lumberjack";
    if (sceneName === "knit") who = "grandma";
    var person = personById(who) || personById("baker");
    var seat = parseInt(params.get("seat") || "2", 10);
    if (isNaN(seat)) seat = 2;
    return {
      person: person,
      scene: sceneName,
      side: params.get("side") === "left" ? "left" : "right",
      edge: params.get("edge") === "bottom" ? "bottom" : "top",
      spot: params.get("spot") === "top" ? "top" : "ground",
      seat: seat,
      key: "forced"
    };
  }

  function rollCombo() {
    var forced = forcedCombo();
    if (forced) return forced;
    var last = "";
    try { last = localStorage.getItem("dv-gate-combo") || ""; } catch (err) { last = ""; }
    var choice = null;
    var guard = 0;
    while (!choice && guard < 16) {
      guard += 1;
      var type = pickType();
      var person = personById(type.who) || CAST.map(function (pair) {
        return { id: pair[0], name: pair[1] };
      })[Math.floor(Math.random() * CAST.length)];
      if (!type.who) {
        var pair = CAST[Math.floor(Math.random() * CAST.length)];
        person = { id: pair[0], name: pair[1] };
      }
      var combo = {
        person: person,
        scene: type.scene,
        side: Math.random() < 0.5 ? "left" : "right",
        edge: Math.random() < 0.5 ? "top" : "bottom",
        spot: Math.random() < 0.62 ? "ground" : "top",
        seat: Math.floor(Math.random() * 6),
        key: ""
      };
      combo.key = [person.id, combo.scene, combo.side, combo.edge, combo.spot, combo.seat].join("|");
      if (combo.key !== last) choice = combo;
    }
    if (!choice) {
      choice = {
        person: personById("kid"),
        scene: "sit",
        side: "right",
        edge: "top",
        spot: "ground",
        seat: 2,
        key: "kid|sit|right|top|ground|2"
      };
    }
    try { localStorage.setItem("dv-gate-combo", choice.key); } catch (err) { /* ignore */ }
    return choice;
  }

  function applyCombo(combo) {
    if (!scene || !POSE_BOOK) return;
    shown = combo;
    buildScene(combo);
  }

  window.addEventListener("resize", function () {
    if (shown && POSE_BOOK) buildScene(shown);
    else placeHead();
  });

  function bootGate() {
    if (!shown) shown = rollCombo();
    applyCombo(shown);
  }

  function loadPoses() {
    var xhr = new XMLHttpRequest();
    xhr.open("GET", "assets/poses/poses.json");
    xhr.onload = function () {
      if (xhr.status >= 200 && xhr.status < 300) {
        try { POSE_BOOK = JSON.parse(xhr.responseText); } catch (err) { POSE_BOOK = { poses: [] }; }
      } else {
        POSE_BOOK = { poses: [] };
      }
      if (!shown) shown = rollCombo();
      applyCombo(shown);
    };
    xhr.onerror = function () {
      POSE_BOOK = { poses: [] };
      if (!shown) shown = rollCombo();
      applyCombo(shown);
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

  if (gate) {
    gate.addEventListener("keydown", function (event) {
      if (!root.classList.contains("is-gated")) return;
      if (event.key === "Escape") {
        event.preventDefault();
        enterSite(false);
        return;
      }
      if (event.key !== "Tab") return;
      var items = [document.querySelector(".gate-enter"), head].filter(Boolean);
      if (!items.length) return;
      var index = items.indexOf(document.activeElement);
      if (event.shiftKey) {
        if (index <= 0) {
          event.preventDefault();
          items[items.length - 1].focus();
        }
      } else if (index === -1 || index === items.length - 1) {
        event.preventDefault();
        items[0].focus();
      }
    });
  }

  if (head) {
    head.addEventListener("click", function () { enterSite(true); });
    head.addEventListener("mousemove", function (event) {
      if (reduced) return;
      var faceEl = scene.querySelector(".gate-fig-front");
      if (!faceEl) return;
      var rect = head.getBoundingClientRect();
      var dx = (event.clientX - (rect.left + rect.width * 0.5)) / rect.width;
      faceEl.style.setProperty("--glance", (Math.max(-1, Math.min(1, dx)) * 3.5) + "deg");
    });
  }

  var enter = document.querySelector(".gate-enter");
  if (enter) {
    enter.addEventListener("click", function (event) {
      event.preventDefault();
      enterSite(false);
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
      if (document.documentElement.classList.contains("is-paused")) return;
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
