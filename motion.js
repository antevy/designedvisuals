(function () {
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;
  var NO_FLIP = { cop: 1, banker: 1, shopkeeper: 1 };
  var book = [];
  var ready = false;
  var urls = {};
  var LINES = {
    rancher: ["The rope has opinions.", "Yee. The quiet kind."],
    kid: ["Higher! The string can take it.", "Wind, you're hired."],
    cop: ["Stop means stop. Mostly.", "The crosswalk is closed for joy."],
    baker: ["Fresh. Obviously.", "The street smells like a plan."],
    grandma: ["The scarf is still winning.", "Sit. The hill can wait."],
    shopkeeper: ["The cart is full, of course.", "Delivery is a lifestyle."],
    angler: ["Reeling, still reeling.", "It's a fish. Or a compliment."],
    lumberjack: ["The pines started it.", "Gentle. Loud. Both."],
    banker: ["Counted. Smirked. Counted again.", "Interest is a feeling."],
    inventor: ["One bulb. Infinite trouble.", "It works on Tuesdays."]
  };

  function clipFor(id, anim) {
    for (var i = 0; i < book.length; i++) {
      if (book[i].id === id && book[i].anim === anim) return book[i];
    }
    return null;
  }

  function loadUrl(src) {
    if (!src) return Promise.resolve("");
    if (urls[src]) return urls[src];
    urls[src] = new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () { resolve(src); };
      img.onerror = function () { resolve(""); };
      img.src = src;
    });
    return urls[src];
  }

  function chooseSrc(clip) {
    return loadUrl(clip.file).then(function (ok) {
      if (ok) return ok;
      return loadUrl(clip.fallback);
    });
  }

  function whoOf(actor) {
    var known = actor.getAttribute("data-who");
    if (known) return known;
    var img = actor.querySelector("img");
    var src = img ? (img.getAttribute("src") || "") : "";
    var match = src.match(/characters\/([a-z]+)/);
    return match ? match[1] : "";
  }

  function ensureBubble(actor) {
    var say = actor.querySelector(":scope > .say");
    if (!say) {
      say = document.createElement("span");
      say.className = "say";
      say.hidden = true;
      actor.appendChild(say);
    }
    return say;
  }

  function personPx(clip) {
    var top = clip.headCenter.y - clip.headRadius;
    return Math.max(40, clip.baselineY - top);
  }

  function paintFrame(mover, clip, src, frame) {
    var img = mover.querySelector("img");
    if (!img) {
      img = document.createElement("img");
      img.alt = "";
      mover.appendChild(img);
    }
    if (img.getAttribute("src") !== src) img.setAttribute("src", src);
    var width = mover.clientWidth || parseFloat(mover.style.width) || 1;
    var height = mover.clientHeight || parseFloat(mover.style.height) || 1;
    img.width = clip.frameWidth * clip.frames;
    img.height = clip.frameHeight;
    img.style.width = (clip.frames * width) + "px";
    img.style.height = "auto";
    img.style.marginLeft = (-frame * width) + "px";
  }

  function fitScale(actor, clip) {
    var bodyClip = clipFor(whoOf(actor), "action") || clipFor(whoOf(actor), "idle") || clip;
    var poseImg = actor.querySelector("picture img");
    var target = poseImg ? poseImg.getBoundingClientRect().height : 0;
    if (target < 40) target = window.innerHeight * 0.42;
    var scene = actor.closest(".scene");
    var sceneRect = scene ? scene.getBoundingClientRect() : { top: 0, left: 0, width: window.innerWidth, height: window.innerHeight };
    var sceneH = sceneRect.height || window.innerHeight;
    var sceneW = sceneRect.width || window.innerWidth;
    var ground = 0.8;
    if (scene) {
      var raw = scene.style.getPropertyValue("--ground") || "";
      var n = parseFloat(raw);
      if (n > 1) ground = n / 100;
      else if (n > 0) ground = n;
    }
    var feetFromTop = sceneH * ground;
    var topLimit = 12;
    var caption = scene ? scene.querySelector(".caption") : null;
    if (caption) topLimit = Math.max(topLimit, caption.getBoundingClientRect().bottom - sceneRect.top + 8);
    var header = document.querySelector(".site-header");
    if (header) topLimit = Math.max(topLimit, header.getBoundingClientRect().bottom - sceneRect.top + 6);
    var maxScaleTop = Math.max(0.02, (feetFromTop - topLimit) / Math.max(1, clip.baselineY));
    var home = parseFloat(String(actor.style.getPropertyValue("--x") || "50").replace("%", "")) / 100;
    var center = sceneW * home;
    var side = Math.max(16, Math.min(center, sceneW - center) - 8);
    var maxScaleW = (side * 2) / Math.max(1, clip.frameWidth);
    var scale = target / personPx(bodyClip);
    return Math.max(0.02, Math.min(scale, maxScaleTop, maxScaleW));
  }

  function sizeMover(actor, mover, clip) {
    var scale = fitScale(actor, clip);
    var dispH = clip.frameHeight * scale;
    var dispW = clip.frameWidth * scale;
    mover.style.width = dispW + "px";
    mover.style.height = dispH + "px";
    mover.style.marginLeft = (-dispW / 2) + "px";
    mover.style.bottom = ((clip.baselineY - clip.frameHeight) * scale) + "px";
    mover._scale = scale;
  }

  function arm(actor) {
    var id = whoOf(actor);
    actor.setAttribute("data-who", id);
    if (actor._mover) return actor._mover;
    var mover = document.createElement("span");
    mover.className = "mover";
    mover.setAttribute("aria-hidden", "true");
    var inner = actor.querySelector(".actor-inner") || actor;
    inner.appendChild(mover);
    actor._mover = mover;
    actor.classList.add("has-mover");
    return mover;
  }

  function loadActor(actor) {
    var id = whoOf(actor);
    if (!id || actor._sheets) return;
    actor._sheets = {};
    ["walk", "walkprop", "idle", "talk", "action"].forEach(function (anim) {
      var clip = clipFor(id, anim);
      if (!clip) return;
      chooseSrc(clip).then(function (src) {
        if (!src) return;
        actor._sheets[anim] = { clip: clip, src: src };
        actor._sheetReady = true;
      });
    });
  }

  function sheetSpan(clip) {
    var existingW = clip.existingFrame && clip.existingFrame.frameWidth ? clip.existingFrame.frameWidth : clip.frameWidth;
    var ax = clip.anchorOffset && clip.anchorOffset.x ? clip.anchorOffset.x : 0;
    var left = ax + existingW / 2;
    return { left: left, right: clip.frameWidth - left, existingW: existingW, ax: ax };
  }

  function lockedFacing(id) {
    var clip = clipFor(id, "walkprop");
    if (clip && clip.mirrorSafeForLeft === false) return true;
    return !!NO_FLIP[id];
  }

  function widestSpan(sheets, allowFlip) {
    var left = 1;
    var right = 1;
    Object.keys(sheets).forEach(function (key) {
      if (key !== "walkprop" && key !== "action" && key !== "walk") return;
      var pack = sheets[key];
      if (!pack) return;
      var span = sheetSpan(pack.clip);
      var L = span.left;
      var R = span.right;
      if (allowFlip) {
        var m = Math.max(L, R);
        L = m;
        R = m;
      }
      if (L > left) left = L;
      if (R > right) right = R;
    });
    return { left: left, right: right, width: left + right };
  }

  function sceneMetrics(scene) {
    var sceneH = scene.clientHeight || window.innerHeight;
    var sceneW = scene.clientWidth || window.innerWidth;
    var ground = 0.8;
    var raw = scene.style.getPropertyValue("--ground") || "";
    var n = parseFloat(raw);
    if (n > 1) ground = n / 100;
    else if (n > 0) ground = n;
    var topLimit = 12;
    var caption = scene.querySelector(".caption");
    var sceneRect = scene.getBoundingClientRect();
    if (caption) topLimit = Math.max(topLimit, caption.getBoundingClientRect().bottom - sceneRect.top + 8);
    var header = document.querySelector(".site-header");
    if (header) topLimit = Math.max(topLimit, header.getBoundingClientRect().bottom - sceneRect.top + 6);
    return { sceneW: sceneW, sceneH: sceneH, ground: ground, topLimit: topLimit };
  }

  function sceneActors(scene) {
    return scene ? scene.querySelectorAll(".actor") : [];
  }

  function activeScenes() {
    var list = document.querySelectorAll(".scene.is-active, .scene.is-caption");
    if (list.length) return list;
    return document.querySelectorAll(".scene.is-first");
  }

  var last = 0;
  function tick(now) {
    var paused = reduced || root.classList.contains("is-paused");
    if (!last) last = now;
    var dt = paused ? 0 : Math.min(0.05, (now - last) / 1000);
    last = now;
    var scenes = activeScenes();
    for (var s = 0; s < scenes.length; s++) {
      var scene = scenes[s];
      if (window.getComputedStyle(scene).display === "none") continue;
      var width = scene.clientWidth || window.innerWidth;
      var actors = sceneActors(scene);
      assignBands(scene, actors);
      for (var i = 0; i < actors.length; i++) stepActor(actors[i], i, width, dt, paused);
    }
    window.requestAnimationFrame(tick);
  }

  function assignBands(scene, actors) {
    var metrics = sceneMetrics(scene);
    var sceneW = Math.max(1, metrics.sceneW);
    if (!ready) return;
    var items = [];
    for (var i = 0; i < actors.length; i++) {
      var actor = actors[i];
      loadActor(actor);
      var who = whoOf(actor);
      var allow = !lockedFacing(who);
      var left = 1;
      var right = 1;
      var person = 0;
      var baseline = 0;
      ["walkprop", "action", "walk"].forEach(function (anim) {
        var clip = clipFor(who, anim);
        if (!clip) return;
        var span = sheetSpan(clip);
        var L = span.left;
        var R = span.right;
        if (allow) {
          var side = Math.max(L, R);
          L = side;
          R = side;
        }
        if (L > left) left = L;
        if (R > right) right = R;
        if (!person || anim === "walkprop") {
          person = personPx(clip);
          baseline = clip.baselineY;
        }
      });
      if (!person) continue;
      var home = parseFloat(String(actor.style.getPropertyValue("--x") || "50").replace("%", ""));
      items.push({
        actor: actor,
        span: { left: left, right: right, width: left + right },
        person: person,
        baseline: baseline,
        homePx: (home / 100) * sceneW,
        wrap: !allow
      });
    }
    if (!items.length) return;
    items.sort(function (a, b) { return a.homePx - b.homePx; });
    var n = items.length;
    var mobile = sceneW < 760;
    var space = Math.max(80, metrics.sceneH * metrics.ground - metrics.topLimit);
    var lanes = [];
    if (n === 1) {
      lanes.push({ left: 8, right: sceneW - 8, edgeL: true, edgeR: true });
    } else {
      var laneW = sceneW * 0.45;
      var gap = sceneW * 0.1;
      if (n > 2) {
        gap = sceneW * 0.06;
        laneW = (sceneW - gap * (n - 1)) / n;
      }
      var cursor = 0;
      for (var L = 0; L < n; L++) {
        var rightEdge = L === n - 1 ? sceneW : cursor + laneW;
        lanes.push({
          left: cursor,
          right: rightEdge,
          edgeL: cursor <= 1,
          edgeR: rightEdge >= sceneW - 1
        });
        cursor = rightEdge + gap;
      }
    }
    var body;
    if (mobile) {
      var walkNeed = sceneW * 0.35;
      body = Math.max(90, sceneW - walkNeed - 16) / 1.38;
    } else {
      body = metrics.sceneH * 0.4;
    }
    items.forEach(function (item) {
      body = Math.min(body, space * item.person / Math.max(1, item.baseline));
    });
    var minTravel = mobile ? Math.max(sceneW * 0.35, 70) : 150;
    if (mobile && n > 1) minTravel = 80;
    items.forEach(function (item, index) {
      var lane = lanes[Math.min(index, lanes.length - 1)];
      var room = Math.max(40, lane.right - lane.left);
      var cap = (room - minTravel) * item.person / Math.max(1, item.span.width);
      if (cap > 64) body = Math.min(body, cap);
    });
    items.forEach(function (item, index) {
      var lane = lanes[Math.min(index, lanes.length - 1)];
      var scale = body / item.person;
      item.scale = scale;
      item.left = item.span.left * scale;
      item.right = item.span.right * scale;
      var minC = lane.left + item.left;
      var maxC = lane.right - item.right;
      if (minC > maxC) {
        var mid = (lane.left + lane.right) / 2;
        minC = mid;
        maxC = mid;
      }
      var bothEdges = lane.edgeL && lane.edgeR;
      item.mode = item.wrap ? (bothEdges ? "wrap" : "fade") : "pace";
      item.leftX = (minC / sceneW) * 100;
      item.rightX = (maxC / sceneW) * 100;
      item.offLeft = ((-item.right - 36) / sceneW) * 100;
      item.offRight = ((sceneW + item.left + 36) / sceneW) * 100;
      item.actor._band = item;
      item.actor.dataset.body = String(Math.round(body));
      item.actor.dataset.mode = item.mode;
      item.actor.style.zIndex = String(3 + index);
    });
  }

  function walkPack(sheets) {
    return sheets.walkprop || sheets.walk || sheets.action || sheets.idle;
  }

  function ensureStrips(mover) {
    var front = mover.querySelector(".strip-a");
    var back = mover.querySelector(".strip-b");
    if (!front) {
      front = document.createElement("img");
      front.className = "strip-a";
      front.alt = "";
      back = document.createElement("img");
      back.className = "strip-b";
      back.alt = "";
      mover.appendChild(front);
      mover.appendChild(back);
    }
    return { front: front, back: back };
  }

  function paintStrip(img, clip, src, frame, boxW) {
    if (!img) return;
    if (img.getAttribute("src") !== src) img.setAttribute("src", src);
    img.width = clip.frameWidth * clip.frames;
    img.height = clip.frameHeight;
    img.style.width = (clip.frames * boxW) + "px";
    img.style.height = "auto";
    img.style.marginLeft = (-frame * boxW) + "px";
  }

  function placeBubble(actor, mover, clip) {
    var say = actor.querySelector(":scope > .say");
    if (!say || say.hidden || !mover || !clip) return;
    var scene = actor.closest(".scene");
    if (!scene) return;
    var sr = scene.getBoundingClientRect();
    var mr = mover.getBoundingClientRect();
    var scale = mover._scale || 1;
    var flipped = mover.style.transform.indexOf("-1") !== -1;
    var hx = flipped ? mr.right - clip.headCenter.x * scale : mr.left + clip.headCenter.x * scale;
    var hy = mr.top + clip.headCenter.y * scale;
    var hr = clip.headRadius * scale + 16;
    var cap = scene.querySelector(".caption");
    var capB = cap ? cap.getBoundingClientRect().bottom + 8 : sr.top + 8;
    var bodies = [];
    var movers = scene.querySelectorAll(".mover");
    for (var b = 0; b < movers.length; b++) {
      var br = movers[b].getBoundingClientRect();
      if (br.width < 2) continue;
      bodies.push({ left: br.left - 10, right: br.right + 10, top: br.top - 16, bottom: br.bottom + 6 });
    }
    say.style.maxWidth = Math.min(sr.width * 0.32, 200) + "px";
    say.style.fontSize = "0.92rem";
    var bw = say.offsetWidth || 150;
    var bh = say.offsetHeight || 40;
    var spots = [
      { left: hx - bw / 2, top: Math.max(capB, hy - hr - bh - 18) },
      { left: sr.left + 12, top: capB },
      { left: sr.right - bw - 12, top: capB },
      { left: hx - bw - hr - 16, top: capB },
      { left: hx + hr + 16, top: capB }
    ];
    var left = spots[0].left;
    var top = spots[0].top;
    var placed = false;
    for (var s = 0; s < spots.length; s++) {
      var sl = Math.max(sr.left + 8, Math.min(spots[s].left, sr.right - bw - 8));
      var st = Math.max(capB, Math.min(spots[s].top, sr.bottom - bh - 8));
      var hit = false;
      for (var k = 0; k < bodies.length; k++) {
        var body = bodies[k];
        if (sl < body.right && sl + bw > body.left && st < body.bottom && st + bh > body.top) hit = true;
      }
      if (!hit) { left = sl; top = st; placed = true; break; }
    }
    if (!placed) { left = Math.max(sr.left + 8, Math.min(hx - bw / 2, sr.right - bw - 8)); top = capB; }
    var ar = actor.getBoundingClientRect();
    say.style.left = (left - ar.left) + "px";
    say.style.top = (top - ar.top) + "px";
    say.style.bottom = "auto";
    say.style.right = "auto";
    say.style.transform = "none";
  }

  function stepActor(actor, index, width, dt, paused) {
    var id = whoOf(actor);
    if (!id) return;
    var band = actor._band;
    var sheets = actor._sheets || {};
    var home = parseFloat(String(actor.style.getPropertyValue("--x") || "50").replace("%", ""));
    var noFlip = lockedFacing(id);
    if (!actor._run) {
      actor._run = { home: home, x: home, dest: home, phase: "walk", held: 0, aimed: false };
    }
    var run = actor._run;
    if (band && !run.aimed) {
      run.x = band.leftX;
      run.dest = band.rightX;
      run.phase = "walk";
      run.held = index * 0.15;
      run.aimed = true;
    }
    if (!paused && band && (sheets.walkprop || sheets.walk)) {
      run.held += dt;
      var speed = 96 / Math.max(width, 1) * 100;
      var step = speed * dt;
      var pace = band.mode === "pace";
      if (band.mode !== "wrap" && (run.phase === "walk" || run.phase === "turn" || run.phase === "fadein")) {
        if (run.dest > band.rightX) run.dest = band.rightX;
        if (run.dest < band.leftX) run.dest = band.leftX;
      }
      if (run.phase === "walk") {
        if (Math.abs(run.dest - run.x) <= step) {
          run.x = run.dest;
          var leaving = band.mode === "wrap" && run.dest > band.rightX + 0.4;
          var entering = band.mode === "wrap" && run.dest <= band.leftX + 0.4 && run.dest < band.rightX;
          run.phase = leaving ? "hold" : "action";
          if (entering) run.phase = "action";
          run.held = 0;
        } else {
          var dir = run.dest > run.x ? 1 : -1;
          var next = run.x + dir * step;
          if (pace || band.mode === "fade") next = Math.max(band.leftX, Math.min(band.rightX, next));
          run.x = next;
        }
      } else if (run.phase === "hold" && run.held > 0.5) {
        run.x = band.offLeft;
        run.dest = band.leftX;
        run.phase = "walk";
        run.held = 0;
      } else if (run.phase === "action" && run.held > 2.1) {
        run.phase = "talk";
        run.held = 0;
      } else if (run.phase === "talk" && run.held > 2.2) {
        run.phase = pace ? "turn" : "idle";
        run.held = 0;
      } else if (run.phase === "idle" && run.held > 0.9) {
        if (band.mode === "wrap") {
          run.dest = band.offRight;
          run.phase = "walk";
        } else {
          run.phase = "fadeout";
        }
        run.held = 0;
      } else if (run.phase === "turn" && run.held > 0.35) {
        run.dest = Math.abs(run.x - band.leftX) <= Math.abs(run.x - band.rightX) ? band.rightX : band.leftX;
        run.phase = "walk";
        run.held = 0;
      } else if (run.phase === "fadeout" && run.held > 0.16) {
        run.x = band.leftX;
        run.dest = band.rightX;
        run.phase = "faded";
        run.held = 0;
      } else if (run.phase === "faded" && run.held > 0.5) {
        run.phase = "fadein";
        run.held = 0;
      } else if (run.phase === "fadein" && run.held > 0.16) {
        run.phase = "walk";
        run.dest = band.rightX;
        run.held = 0;
      }
    }
    if (band && (band.mode === "pace" || band.mode === "fade")) {
      if (run.phase !== "faded") run.x = Math.max(band.leftX, Math.min(band.rightX, run.x));
    }
    var anim = "action";
    var face = 1;
    var fading = run.phase === "fadeout" || run.phase === "faded" || run.phase === "fadein";
    if (paused || reduced || !(sheets.walkprop || sheets.walk)) {
      anim = sheets.action ? "action" : "idle";
    } else if (run.phase === "walk" || run.phase === "hold") {
      anim = sheets.walkprop ? "walkprop" : "walk";
      face = noFlip ? 1 : (run.dest >= run.x ? 1 : -1);
    } else if (run.phase === "idle" || run.phase === "turn" || fading) {
      anim = sheets.idle ? "idle" : "action";
      face = noFlip ? 1 : (run.dest >= run.x ? 1 : -1);
    } else anim = "action";
    var op = 1;
    if (run.phase === "fadeout") op = Math.max(0, 1 - run.held / 0.16);
    else if (run.phase === "faded") op = 0;
    else if (run.phase === "fadein") op = Math.min(1, run.held / 0.16);
    var offstage = !!(band && band.mode === "wrap" && (run.x < band.leftX - 0.25 || run.x > band.rightX + 0.25));
    actor.dataset.off = (op < 0.2 || offstage) ? "1" : "0";
    actor.style.setProperty("--mx", run.x + "%");
    actor.setAttribute("data-move", anim);
    var pack = sheets[anim] || sheets.action || sheets.idle || sheets.walk;
    var mover = actor._mover || (pack ? arm(actor) : null);
    if (mover && pack && band) {
      var placed = sheetSpan(pack.clip);
      var boxW = Math.max(1, pack.clip.frameWidth * band.scale);
      var boxH = Math.max(1, pack.clip.frameHeight * band.scale);
      mover.style.width = boxW + "px";
      mover.style.height = boxH + "px";
      mover.style.marginLeft = (-placed.left * band.scale) + "px";
      mover.style.bottom = ((pack.clip.baselineY - pack.clip.frameHeight) * band.scale) + "px";
      mover.style.transformOrigin = ((placed.left / pack.clip.frameWidth) * 100) + "% 100%";
      mover._scale = band.scale;
      var frame = 0;
      if (!paused) frame = Math.floor(performance.now() / 1000 * pack.clip.fps) % pack.clip.frames;
      var strips = ensureStrips(mover);
      paintStrip(strips.front, pack.clip, pack.src, frame, boxW);
      strips.front.style.opacity = "1";
      strips.back.style.opacity = "0";
      mover._src = pack.src;
      mover.style.transform = "scaleX(" + face + ")";
      mover.style.opacity = String(op);
    }
    var say = ensureBubble(actor);
    if (run.phase === "talk" && !paused && sheets.action) {
      var list = LINES[id] || ["Hello."];
      say.hidden = false;
      say.textContent = list[index % list.length];
    } else if (!actor._heldLine) say.hidden = true;
    if (!say.hidden && pack) placeBubble(actor, mover, pack.clip);
  }

  document.querySelectorAll(".actor").forEach(function (actor) {
    var id = whoOf(actor);
    actor.setAttribute("data-who", id);
    var img = actor.querySelector("img");
    actor.tabIndex = 0;
    actor.setAttribute("role", "button");
    if (img) actor.setAttribute("aria-label", (img.getAttribute("alt") || "Character") + ". Activate for a line.");
    actor.addEventListener("click", function () {
      var list = LINES[id] || ["Hello."];
      var say = ensureBubble(actor);
      say.hidden = false;
      say.textContent = list[Math.floor(Math.random() * list.length)];
      actor._heldLine = true;
      window.clearTimeout(actor._sayTimer);
      actor._sayTimer = window.setTimeout(function () {
        actor._heldLine = false;
        say.hidden = true;
      }, 2600);
      var live = document.getElementById("fun-live");
      if (live) live.textContent = say.textContent;
    });
    actor.addEventListener("keydown", function (event) {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      actor.click();
    });
  });

  var xhr = new XMLHttpRequest();
  xhr.open("GET", "assets/motion/motion.json");
  xhr.onload = function () {
    try { book = JSON.parse(xhr.responseText) || []; } catch (err) { book = []; }
    if (!Array.isArray(book)) book = book.clips || [];
    ready = true;
    window.DVMotion = { book: book, clipFor: clipFor, noFlip: NO_FLIP, personPx: personPx };
  };
  xhr.send();
  window.requestAnimationFrame(tick);
})();
