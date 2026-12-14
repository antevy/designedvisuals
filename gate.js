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
  var WORD_TOP = 13 / 591;
  var SOLE = {
    rancher: 0.9921, kid: 0.9883, cop: 0.9911, baker: 0.9911, grandma: 0.9911,
    shopkeeper: 0.9921, banker: 0.9921, lumberjack: 0.9911, inventor: 0.9921, angler: 0.9921
  };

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
    function reveal() {
      scrollToJourney(journey);
      finishGate();
    }
    if (!zoom || reduced || !window.DVIris) {
      if (gate) gate.classList.add("is-reveal");
      window.setTimeout(reveal, reduced ? 180 : 280);
      return;
    }
    window.DVIris.play(head, reveal);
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

  // Each letter is cut out on its own (assets/letters), so a letter can move
  // without dragging pieces of its neighbours along.
  var LETTERS = [
    { id: "D1", x: 12, y: 8, w: 149, h: 286 },
    { id: "E1", x: 146, y: 10, w: 111, h: 275 },
    { id: "S1", x: 240, y: 8, w: 121, h: 277 },
    { id: "I1", x: 347, y: 8, w: 69, h: 277 },
    { id: "G", x: 400, y: 9, w: 126, h: 274 },
    { id: "N", x: 513, y: 8, w: 133, h: 277 },
    { id: "E2", x: 636, y: 13, w: 108, h: 272 },
    { id: "D2", x: 729, y: 10, w: 128, h: 277 },
    { id: "V", x: 14, y: 280, w: 169, h: 303 },
    { id: "I2", x: 170, y: 281, w: 78, h: 299 },
    { id: "S2", x: 236, y: 280, w: 136, h: 299 },
    { id: "U", x: 356, y: 280, w: 144, h: 298 },
    { id: "A", x: 476, y: 280, w: 159, h: 299 },
    { id: "L", x: 611, y: 280, w: 126, h: 297 },
    { id: "S3", x: 707, y: 280, w: 142, h: 300 }
  ];
  // The padding around each cut-out (outline halo plus a few pixels).
  var LETTER_PAD = 11;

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
      footY: footY,
      sole: SOLE[who] || footY
    };
  }

  function wordTop(logo) {
    return logo.y + logo.h * WORD_TOP;
  }

  function plantFeet(fig, pose, logo) {
    fig.y = wordTop(logo) - (pose.sole || pose.footY) * fig.h;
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

  // Top-row letters whose inked part sits under any of these x positions.
  function lettersUnder(logo, xs) {
    var hits = [];
    var pad = (LETTER_PAD / LOGO_W) * logo.w;
    LETTERS.forEach(function (L) {
      if (L.y > LOGO_H * 0.3) return;
      var b = uLetter(logo, L.id);
      for (var i = 0; i < xs.length; i++) {
        if (xs[i] >= b.x + pad && xs[i] <= b.x + b.w - pad) { hits.push(b); return; }
      }
    });
    return hits;
  }

  // The letter on the near edge of the logo at height y (left or right side).
  function edgeLetter(logo, side, y) {
    var top = (y - logo.y) / logo.h < 0.49;
    var id = side === "right" ? (top ? "D2" : "S3") : (top ? "D1" : "V");
    return uLetter(logo, id);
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
    var extraLetters = [];
    var pin = null;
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
      var cut = Math.min(70, Math.max(54, elbow.y * 100 + 8));
      clips = { wave: [0, 0, 100 - cut, 0], lower: [cut - 5, 0, 0, 0] };
      origin = { x: elbow.x * 100, y: elbow.y * 100 };
      motion = "lean";
      entrance = "slide";
      fromX = combo.side === "right" ? "22%" : "-22%";
      var elbowY = fig.y + elbow.y * fig.h;
      var box = edgeLetter(logo, combo.side, elbowY);
      var inset = (LETTER_PAD / LOGO_W) * logo.w + logo.w * 0.012;
      // Put the elbow right on the letter's outer edge.
      var edgeAt = combo.side === "right" ? box.x + box.w - inset : box.x + inset;
      fig.x = edgeAt - ex * fig.w;
      var pull = combo.side === "right" ? 1 : -1;
      letter = {
        box: box,
        anim: "press",
        // Tip from the bottom corner under the elbow; the letter then follows the elbow.
        origin: combo.side === "right" ? "100% 100%" : "0% 100%",
        z: 5,
        a0: (1 * pull) + "deg",
        a1: (4 * pull) + "deg"
      };
      pin = { follow: "letter", x: elbow.x, y: elbow.y };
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
        // Hang below the logo with the whole head clear of the letters.
        // Only the fists reach up and grip the bottom edge from behind.
        var crown = Math.max(0, hatTop(pose) - 0.01);
        var logoBottom = logo.y + logo.h * 0.975;
        fig.y = logoBottom + logo.h * 0.035 - crown * fig.h;
        target = (logoBottom - fig.y) / fig.h;
        var topCut = 18;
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
      fig.x = seatX - pose.seat.x * fig.w;
      plantFeet(fig, pose, logo);
      var seatPct = pose.seat.y * 100;
      clips = {
        body: [0, 0, Math.max(0, 100 - (seatPct + 3)), 0],
        legs: [Math.max(0, seatPct - 1), 0, 0, 0]
      };
      motion = "sit";
      entrance = "drop";
      origin = { x: pose.seat.x * 100, y: pose.seat.y * 100 };
      var feetXs = pose.feet.map(function (f) { return fig.x + f.x * fig.w; });
      var benches = lettersUnder(logo, feetXs.concat([seatX]));
      if (!benches.length) benches = [letterAt(logo, seatX, logo.y + logo.h * 0.18)];
      letter = { box: benches[0], anim: "squash", origin: "50% 100%", z: 4 };
      extraLetters = benches.slice(1).map(function (b) {
        return { box: b, anim: "squash", origin: "50% 100%", z: 4 };
      });
      pin = { follow: "fig", x: pose.seat.x, y: pose.sole || pose.footY };
      hintText = "These letters make a good bench.";
    } else if (sceneKind === "lasso") {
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
      var loopRight = fig.x + 0.99 * fig.w;
      var clear = logo.x - logo.w * 0.02;
      if (loopRight > clear) fig.x -= loopRight - clear;
      // The rope runs from the raised hand and its loop catches the D.
      // Both ends are tracked live, so the rope stays on the hand and the letter.
      rope = {
        x1: fig.x + hand.x * fig.w,
        y1: fig.y + hand.y * fig.h,
        x2: target.x + target.w * 0.5,
        y2: target.y + target.h * 0.42,
        hand: { x: hand.x, y: hand.y }
      };
      hintText = "Got the letter.";
    } else if (sceneKind === "fish") {
      placeSize(0.78, hatTop(pose), pose.footY);
      fig.y = (logo.y + logo.h * 0.92) - pose.footY * fig.h;
      // The fish on the line bites the nearest letter, which then hangs off the hook.
      var bite = { x: 0.975, y: 0.515 };
      var biteY = fig.y + bite.y * fig.h;
      var hooked = edgeLetter(logo, "left", biteY);
      var biteX = hooked.x + (LETTER_PAD / LOGO_W) * logo.w + logo.w * 0.012;
      fig.x = biteX - bite.x * fig.w;
      motion = "reel";
      entrance = "slide";
      fromX = "-12%";
      clips = { full: [0, 0, 0, 0] };
      letter = { box: hooked, anim: "lift", origin: "0% 50%", z: 5 };
      pin = { follow: "letter", x: bite.x, y: bite.y, inSlice: true };
      hintText = "The logo is biting.";
    } else if (sceneKind === "chop") {
      placeSize(0.78, hatTop(pose), pose.footY);
      fig.y = (logo.y + logo.h * 0.94) - pose.footY * fig.h;
      // The axe blade rests on the letter's edge, so each swing lands on it.
      var blade = { x: 0.945, y: 0.3 };
      var bladeY = fig.y + blade.y * fig.h;
      var mark = edgeLetter(logo, "left", bladeY);
      var bladeX = mark.x + (LETTER_PAD / LOGO_W) * logo.w + logo.w * 0.006;
      fig.x = bladeX - blade.x * fig.w;
      motion = "chop";
      entrance = "slide";
      fromX = "-10%";
      clips = { full: [0, 0, 0, 0] };
      letter = { box: mark, anim: "wobble", origin: "100% 100%", z: 4 };
      hintText = "This curve has to go.";
    } else {
      var frac = sceneKind === "knit" ? 0.76 : 0.8;
      placeSize(frac, hatTop(pose), pose.footY);
      var seats = [0.16, 0.3, 0.44, 0.56, 0.7, 0.84];
      var seatFrac = seats[(combo.seat || 0) % seats.length];
      if (sceneKind === "lasso") seatFrac = 0.3;
      if (sceneKind === "knit") seatFrac = 0.62;
      var seatX = logo.x + logo.w * seatFrac;
      fig.x = seatX - pose.seat.x * fig.w;
      plantFeet(fig, pose, logo);
      clips = { full: [0, 0, 0, 0] };
      motion = "sit";
      entrance = "drop";
      origin = { x: pose.seat.x * 100, y: pose.seat.y * 100 };
      var footXs = pose.feet.map(function (f) { return fig.x + f.x * fig.w; });
      var unders = lettersUnder(logo, footXs.concat([seatX]));
      if (!unders.length) unders = [letterAt(logo, seatX, logo.y + logo.h * 0.16)];
      letter = { box: unders[0], anim: "squash", origin: "50% 100%", z: 4 };
      extraLetters = unders.slice(1).map(function (b) {
        return { box: b, anim: "squash", origin: "50% 100%", z: 4 };
      });
      pin = { follow: "fig", x: pose.seat.x, y: pose.sole || pose.footY };
      hintText = "These letters make a good bench.";
      if (sceneKind === "knit") {
        hintText = "Knitting with a view.";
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
        rope = null;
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
    var fitW = mobile ? 90 : 96;
    var fitH = mobile ? 86 : 94;
    if (contentW > fitW || contentH > fitH) {
      pxPerUnit *= Math.min(fitW / contentW, fitH / contentH);
      contentW = mw(bw);
      contentH = mh(bh);
    }
    var left = (100 - contentW) / 2;
    var top = (100 - contentH) / 2;
    var marginX = mobile ? 4 : 1.5;
    var marginY = mobile ? 5 : 2;
    if (left < marginX) left = marginX;
    if (left + contentW > 100 - marginX) left = 100 - marginX - contentW;
    if (top < marginY) top = marginY;
    if (top + contentH > 100 - marginY) top = 100 - marginY - contentH;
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
      extraLetters: extraLetters.map(function (bit) {
        return { box: boxOf(bit.box), anim: bit.anim, origin: bit.origin, z: bit.z, a0: "0deg", a1: "0deg", pull: "0%" };
      }),
      pin: pin,
      restFig: { x: mx(fig.x), y: my(fig.y), w: mw(fig.w), h: mh(fig.h) },
      rope: rope ? { x1: mx(rope.x1), y1: my(rope.y1), x2: mx(rope.x2), y2: my(rope.y2), hand: rope.hand } : null,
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
        slices.push('<div class="gate-slice motion-bob" style="' + clipStyle(clips.body) + ";--ox:" + n(pose.seat.x * 100) + "%;--oy:" + n(pose.seat.y * 100) + '%"><img class="gate-photo" alt="" src="' + pose.file + '"></div>');
      }
      if (clips.wave) {
        slices.push('<div class="gate-slice motion-' + layout.motion + '" style="' + clipStyle(clips.wave) + ";--ox:" + n(layout.origin.x) + "%;--oy:" + n(layout.origin.y) + '%"><img class="gate-photo" alt="" src="' + pose.file + '"></div>');
      }
      if (clips.legs) {
        slices.push('<div class="gate-slice" style="' + clipStyle(clips.legs) + ';--ox:' + n(pose.seat.x * 100) + '%;--oy:' + n(pose.seat.y * 100) + '%"><img class="gate-photo" alt="" src="' + pose.file + '"></div>');
      }
      if (clips.lower && layout.motion !== "chop") {
        slices.push('<div class="gate-slice" style="' + clipStyle(clips.lower) + '"><img class="gate-photo" alt="" src="' + pose.file + '"></div>');
      }
      if (clips.lower && layout.motion === "chop") {
        slices.push('<div class="gate-slice" style="' + clipStyle(clips.lower) + '"><img class="gate-photo" alt="" src="' + pose.file + '"></div>');
      }
    }
    if (!slices.length) return "";
    if (layer === "front" && layout.pin && layout.pin.follow) {
      var dot = '<i class="pin-dot" data-pin="fig" style="left:' + n(layout.pin.x * 100) + "%;top:" + n(layout.pin.y * 100) + '%"></i>';
      if (layout.pin.inSlice && clips.full) {
        slices[slices.length - 1] = slices[slices.length - 1].replace(/<\/div>$/, dot + "</div>");
      } else {
        slices.push(dot);
      }
    }
    if (layer === "front" && layout.rope && layout.rope.hand && clips.full) {
      var handDot = '<i class="pin-dot" data-rope="hand" style="left:' + n(layout.rope.hand.x * 100) + "%;top:" + n(layout.rope.hand.y * 100) + '%"></i>';
      slices[slices.length - 1] = slices[slices.length - 1].replace(/<\/div>$/, handDot + "</div>");
    }
    var hx = layout.fig.flip < 0 ? (1 - pose.head.x) : pose.head.x;
    return '<div class="gate-fig gate-fig-' + layer + " " + enter + '" data-hx="' + hx + '" data-hy="' + pose.head.y + '" data-hr="' + pose.headRadius + '" data-fallback="' + pose.fallback + '" style="left:' + n(fig.x) + "%;top:" + n(fig.y) + "%;width:" + n(fig.w) + "%;height:" + n(fig.h) + "%;--from:" + layout.fromX + '"><div class="gate-pin"><div class="gate-motion' + pendulum + '" style="--flip:' + layout.fig.flip + ";--ox:" + n(layout.origin.x) + "%;--oy:" + n(layout.origin.y) + '%">' + slices.join("") + "</div></div></div>";
  }

  function letterPart(layout, bit, i) {
    var b = bit.box;
    var logo = layout.logo;
    var vars = "--a0:" + bit.a0 + ";--a1:" + bit.a1 + ";--pull:" + bit.pull + ";";
    var place = "left:" + n(b.x) + "%;top:" + n(b.y) + "%;width:" + n(b.w) + "%;height:" + n(b.h) + "%;";
    var inner = "";
    var hole = "";
    var cut = b.id && b.id !== "band";
    if (cut) {
      var src = "assets/letters/" + b.id + ".png";
      // A black copy of the letter hides the original, so nothing else is covered.
      hole = '<img class="letter-hole" alt="" src="' + src + '" style="' + place + "z-index:" + (bit.z - 1) + '">';
      inner = '<img class="letter-cut" alt="" src="' + src + '">';
    } else {
      var imgLeft = (logo.x - b.x) / b.w * 100;
      var imgTop = (logo.y - b.y) / b.h * 100;
      var imgW = logo.w / b.w * 100;
      var imgH = logo.h / b.h * 100;
      hole = '<div class="letter-mask" style="' + place + "z-index:" + (bit.z - 1) + '"></div>';
      inner = '<div class="letter-clip"><img alt="" src="assets/logo.webp" style="left:' + n(imgLeft) + "%;top:" + n(imgTop) + "%;width:" + n(imgW) + "%;height:" + n(imgH) + '%"></div>';
    }
    var extra = "";
    if (i === 0 && layout.pin && layout.pin.follow) {
      var f = layout.fig;
      var px = layout.fig.flip < 0 ? 1 - layout.pin.x : layout.pin.x;
      var ax = (f.x + px * f.w - b.x) / b.w * 100;
      var ay = (f.y + layout.pin.y * f.h - b.y) / b.h * 100;
      extra += '<i class="pin-dot" data-pin="letter" style="left:' + n(ax) + "%;top:" + n(ay) + '%"></i>';
    }
    if (i === 0 && layout.rope) {
      var lx = (layout.rope.x2 - b.x) / b.w * 100;
      var ly = (layout.rope.y2 - b.y) / b.h * 100;
      var loopH = Math.max(6, b.h * 0.72) / b.h * 100;
      extra += '<span class="lasso-loop" style="left:' + n(lx) + "%;top:" + n(ly) + "%;height:" + n(loopH) + '%;aspect-ratio:1"><i></i></span>' +
        '<i class="pin-dot" data-rope="loop" style="left:' + n(lx) + "%;top:" + n(ly) + '%"></i>';
    }
    return hole + '<div class="letter-spin react-' + bit.anim + (i === 0 ? " is-lead" : "") + '" style="' + place + "z-index:" + bit.z + ";transform-origin:" + bit.origin + ";" + vars + '">' + inner + extra + "</div>";
  }

  function letterHTML(layout) {
    if (!layout.letter) return "";
    var parts = [letterPart(layout, layout.letter, 0)];
    (layout.extraLetters || []).forEach(function (bit, i) { parts.push(letterPart(layout, bit, i + 1)); });
    return parts.join("");
  }

  function ropeHTML(rope) {
    if (!rope) return "";
    return '<span class="lasso-line" data-rope="line"></span>';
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
    html.push(ropeHTML(layout.rope));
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
    startPin(layout);
  }

  // Keep the character and the letter touching while both animate.
  // One of them follows: each frame it is nudged so its contact point
  // sits exactly on the other's. The rope is redrawn between its two ends.
  var pinRun = 0;
  function startPin(layout) {
    var run = ++pinRun;
    var figDot = scene.querySelector('[data-pin="fig"]');
    var letDot = scene.querySelector('[data-pin="letter"]');
    var hand = scene.querySelector('[data-rope="hand"]');
    var loop = scene.querySelector('[data-rope="loop"]');
    var line = scene.querySelector('[data-rope="line"]');
    var follow = layout.pin && layout.pin.follow;
    var movers = follow === "fig" ? Array.prototype.slice.call(scene.querySelectorAll(".gate-pin")) :
      (follow === "letter" ? [scene.querySelector(".letter-spin.is-lead")] : []);
    var hasPin = figDot && letDot && movers.length && movers[0];
    if (!hasPin && !(hand && loop && line)) return;
    var off = { x: 0, y: 0 };
    var settle = 0;
    function centre(el) {
      var r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }
    function tick() {
      if (run !== pinRun || !scene.isConnected) return;
      if (!root.classList.contains("is-gated")) return;
      if (hasPin) {
        var a = centre(figDot);
        var b = centre(letDot);
        var dx = follow === "fig" ? b.x - a.x : a.x - b.x;
        var dy = follow === "fig" ? b.y - a.y : a.y - b.y;
        // Ease in over the first frames so nothing jumps after the entrance.
        var k = settle < 1 ? (settle += 0.12) : 1;
        off.x += dx * Math.min(1, k);
        off.y += dy * Math.min(1, k);
        movers.forEach(function (el) { el.style.translate = off.x.toFixed(2) + "px " + off.y.toFixed(2) + "px"; });
      }
      if (hand && loop && line) {
        var s0 = stage.getBoundingClientRect();
        var h = centre(hand);
        var l = centre(loop);
        var ring = loop.parentNode.querySelector(".lasso-loop");
        var rr = ring ? ring.getBoundingClientRect().width / 2 : 0;
        var ddx = l.x - h.x;
        var ddy = l.y - h.y;
        var len = Math.max(0, Math.hypot(ddx, ddy) - rr);
        line.style.left = (h.x - s0.left) + "px";
        line.style.top = (h.y - s0.top) + "px";
        line.style.width = len + "px";
        line.style.rotate = Math.atan2(ddy, ddx) + "rad";
      }
      window.requestAnimationFrame(tick);
    }
    // Start once the character has finished arriving.
    window.setTimeout(function () { window.requestAnimationFrame(tick); }, reduced ? 0 : 760);
    if (hand && loop && line) window.requestAnimationFrame(function () {
      if (run !== pinRun) return;
      var s0 = stage.getBoundingClientRect();
      var h = centre(hand);
      var l = centre(loop);
      line.style.left = (h.x - s0.left) + "px";
      line.style.top = (h.y - s0.top) + "px";
      line.style.width = Math.hypot(l.x - h.x, l.y - h.y) + "px";
      line.style.rotate = Math.atan2(l.y - h.y, l.x - h.x) + "rad";
    });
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

  document.querySelectorAll(".site-header .nav a[href^='#']").forEach(function (link) {
    link.addEventListener("click", function (event) {
      var id = link.getAttribute("href");
      var target = document.querySelector(id);
      if (!target || !window.DVIris) return;
      event.preventDefault();
      window.DVIris.play(link, function () {
        var headerH = document.querySelector(".site-header").offsetHeight;
        var top = target.getBoundingClientRect().top + window.scrollY;
        if (id !== "#journey") top -= headerH;
        window.scrollTo(0, top);
      });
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
