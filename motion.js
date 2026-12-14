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
    var sceneW = metrics.sceneW;
    var items = [];
    for (var i = 0; i < actors.length; i++) {
      var actor = actors[i];
      if (ready) loadActor(actor);
      var sheets = actor._sheets || {};
      var pack = sheets.walkprop || sheets.action || sheets.walk || sheets.idle;
      if (!pack) continue;
      var span = widestSpan(sheets, !lockedFacing(whoOf(actor)));
      var person = personPx(pack.clip);
      var home = parseFloat(String(actor.style.getPropertyValue("--x") || "50").replace("%", ""));
      items.push({
        actor: actor,
        span: span,
        person: person,
        baseline: pack.clip.baselineY,
        homePx: (home / 100) * sceneW,
        sheets: sheets
      });
    }
    if (!items.length) return;
    var space = Math.max(80, metrics.sceneH * metrics.ground - metrics.topLimit);
    var mobile = sceneW < 760;
    var body = mobile ? 340 * (metrics.sceneH / 844) : metrics.sceneH * 0.44;
    items.forEach(function (item) {
      body = Math.min(body, space * item.person / Math.max(1, item.baseline));
      body = Math.min(body, (sceneW - 24) * item.person / Math.max(1, item.span.width));
    });
    body = Math.max(mobile ? 120 : 70, body);
    items.sort(function (a, b) { return a.homePx - b.homePx; });
    items.forEach(function (item, index) {
      var scale = body / item.person;
      item.scale = scale;
      item.left = item.span.left * scale;
      item.right = item.span.right * scale;
      var minC = item.left + 10;
      var maxC = sceneW - item.right - 10;
      var homePx = item.homePx;
      if (minC <= maxC) homePx = Math.max(minC, Math.min(maxC, homePx));
      else homePx = sceneW / 2;
      item.homePx = homePx;
      item.pace = !lockedFacing(whoOf(item.actor));
      item.leftX = (Math.min(minC, maxC) / sceneW) * 100;
      item.rightX = (Math.max(minC, maxC) / sceneW) * 100;
      item.offLeft = -item.right - 24;
      item.offRight = sceneW + item.left + 24;
      item.enterRight = false;
      item.minX = (item.offLeft / sceneW) * 100;
      item.maxX = (item.offRight / sceneW) * 100;
      item.homeX = (homePx / sceneW) * 100;
      item.actor._band = item;
      item.actor.style.zIndex = String(3 + index);
    });
    for (var p = 1; p < items.length; p++) {
      var prev = items[p - 1];
      var gap = prev.homePx + prev.right + 28 + items[p].left;
      if (items[p].homePx < gap) items[p].homePx = gap;
    }
    items.forEach(function (item, index) {
      item.homeX = (item.homePx / sceneW) * 100;
      item.enterRight = index === items.length - 1 && items.length > 1 && !lockedFacing(whoOf(item.actor));
      item.minX = (item.offLeft / sceneW) * 100;
      item.maxX = (item.offRight / sceneW) * 100;
    });
  }

  function spriteHits(actor, centerPx, sceneW) {
    var band = actor._band;
    if (!band) return false;
    var left = centerPx - band.left;
    var right = centerPx + band.right;
    var scene = actor.closest(".scene");
    if (!scene) return false;
    var others = scene.querySelectorAll(".actor");
    for (var i = 0; i < others.length; i++) {
      var other = others[i];
      if (other === actor || !other._band || !other._run) continue;
      var ox = (other._run.x / 100) * sceneW;
      var ol = ox - other._band.left;
      var orr = ox + other._band.right;
      if (orr < -8 || ol > sceneW + 8) continue;
      if (left < orr - 8 && right > ol + 8) return true;
    }
    return false;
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
      actor._run = { home: home, x: home, dest: home, phase: "walk", held: index * 0.2, aimed: false };
    }
    var run = actor._run;
    if (band && !run.aimed) {
      if (band.pace) {
        run.x = band.leftX;
        run.dest = band.rightX;
      } else {
        run.x = band.minX;
        run.dest = band.homeX;
      }
      run.phase = "walk";
      run.held = 0;
      run.aimed = true;
    }
    if (!paused && band && (sheets.walkprop || sheets.walk)) {
      run.held += dt;
      var speed = 220 / Math.max(width, 1) * 100;
      var step = speed * dt;
      if (run.phase === "walk") {
        if (Math.abs(run.dest - run.x) <= step) {
          run.x = run.dest;
          if (band.pace) {
            run.phase = "action";
          } else if (Math.abs(run.dest - band.homeX) < 0.5) {
            run.phase = "action";
          } else {
            run.phase = "hold";
          }
          run.held = 0;
        } else {
          var dir = run.dest > run.x ? 1 : -1;
          var next = run.x + dir * step;
          if (band.pace) {
            next = Math.max(band.leftX, Math.min(band.rightX, next));
          }
          var nextPx = (next / 100) * width;
          if (!spriteHits(actor, nextPx, width)) run.x = next;
        }
      } else if (run.phase === "hold" && run.held > 0.12) {
        run.x = band.minX;
        run.dest = band.homeX;
        run.phase = "walk";
        run.held = 0;
      } else if (run.phase === "action" && run.held > 2.1) {
        run.phase = "talk";
        run.held = 0;
      } else if (run.phase === "talk" && run.held > 2.2) {
        run.phase = band.pace ? "turn" : "idle";
        run.held = 0;
      } else if (run.phase === "idle" && run.held > 1.1) {
        run.dest = band.maxX;
        run.phase = "walk";
        run.held = 0;
      } else if (run.phase === "turn" && run.held > 0.35) {
        run.dest = Math.abs(run.x - band.leftX) < Math.abs(run.x - band.rightX) ? band.rightX : band.leftX;
        run.phase = "walk";
        run.held = 0;
      }
    }
    if (band && band.pace) run.x = Math.max(band.leftX, Math.min(band.rightX, run.x));
    var anim = "action";
    var face = 1;
    if (paused || reduced || !(sheets.walkprop || sheets.walk)) {
      anim = sheets.action ? "action" : "idle";
    } else if (run.phase === "walk" || run.phase === "hold") {
      anim = sheets.walkprop ? "walkprop" : "walk";
      face = noFlip ? 1 : (run.dest >= run.x ? 1 : -1);
    } else if (run.phase === "idle" || run.phase === "turn") {
      anim = sheets.idle ? "idle" : "action";
      face = noFlip ? 1 : (run.dest >= run.x ? 1 : -1);
    } else anim = "action";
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
