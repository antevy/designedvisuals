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
      var scale = fitScale(actor, pack.clip);
      var heightCap = Math.max(0.02, (metrics.sceneH * metrics.ground - metrics.topLimit) / Math.max(1, pack.clip.baselineY));
      scale = Math.min(scale, heightCap);
      var home = parseFloat(String(actor.style.getPropertyValue("--x") || "50").replace("%", ""));
      items.push({
        actor: actor,
        scale: scale,
        span: span,
        maxW: span.width,
        half: span.width * scale / 2,
        homePx: (home / 100) * sceneW,
        sheets: sheets
      });
    }
    items.sort(function (a, b) { return a.homePx - b.homePx; });
    var pad = 22;
    var travel = Math.max(56, Math.min(160, sceneW * 0.16));
    var splits = [pad];
    for (var s = 1; s < items.length; s++) splits.push((items[s - 1].homePx + items[s].homePx) / 2);
    splits.push(sceneW - pad);
    items.forEach(function (item, index) {
      var bandL = splits[index];
      var bandR = splits[index + 1];
      var room = Math.max(8, bandR - bandL);
      var fit = (room - travel) / item.maxW;
      if (fit < item.scale) item.scale = Math.max(0.02, fit);
      var left = item.span.left * item.scale;
      var right = item.span.right * item.scale;
      if (left + right > room - 8) {
        item.scale = Math.max(0.02, (room - 8) / item.maxW);
        left = item.span.left * item.scale;
        right = item.span.right * item.scale;
      }
      item.left = left;
      item.right = right;
      var minC = bandL + left;
      var maxC = bandR - right;
      if (minC > maxC) {
        var mid = (bandL + bandR) / 2;
        minC = mid;
        maxC = mid;
      }
      item.minX = (minC / sceneW) * 100;
      item.maxX = (maxC / sceneW) * 100;
      item.actor._band = item;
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
    var hr = clip.headRadius * scale + 12;
    var cap = scene.querySelector(".caption");
    var capB = cap ? cap.getBoundingClientRect().bottom + 6 : sr.top + 8;
    var attic = mr.top + Math.max(0, clip.headCenter.y - clip.headRadius) * scale;
    say.style.maxWidth = Math.min(sr.width * 0.4, 210) + "px";
    var bw = say.offsetWidth || 140;
    var bh = say.offsetHeight || 42;
    var rightRoom = sr.right - (hx + hr);
    var leftRoom = (hx - hr) - sr.left;
    var placeRight = rightRoom >= leftRoom;
    var left = placeRight ? hx + hr + 8 : hx - hr - bw - 8;
    var top = hy - bh * 0.35;
    if (top < attic && left < mr.right && left + bw > mr.left) top = Math.max(top, attic);
    if (top < capB) top = capB;
    if (top + bh > hy - hr && top < hy + hr) {
      left = placeRight ? hx + hr + 8 : hx - hr - bw - 8;
      top = hy - bh * 0.2;
    }
    left = Math.max(sr.left + 8, Math.min(left, sr.right - bw - 8));
    top = Math.max(capB, Math.min(top, sr.bottom - bh - 8));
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
      run.x = Math.max(band.minX, Math.min(band.maxX, home));
      run.dest = noFlip ? band.maxX : (band.maxX - run.x >= run.x - band.minX ? band.maxX : band.minX);
      if (Math.abs(run.dest - run.x) < 0.4) run.dest = run.dest === band.maxX ? band.minX : band.maxX;
      run.aimed = true;
    }
    if (band) {
      run.dest = Math.max(band.minX, Math.min(band.maxX, run.dest));
      run.x = Math.max(band.minX, Math.min(band.maxX, run.x));
    }
    if (!paused && band && (sheets.walkprop || sheets.walk)) {
      run.held += dt;
      if (run.phase === "walk") {
        var speed = 90 / Math.max(width, 1) * 100;
        var step = speed * dt;
        if (Math.abs(run.dest - run.x) <= step) {
          run.x = run.dest;
          run.phase = "action";
          run.held = 0;
        } else {
          run.x += run.dest > run.x ? step : -step;
        }
      } else if (run.phase === "action" && run.held > 2.3) {
        run.phase = "talk";
        run.held = 0;
      } else if (run.phase === "talk" && run.held > 2.4) {
        if (noFlip) {
          run.x = band.minX;
          run.dest = band.maxX;
        } else {
          run.dest = Math.abs(run.x - band.minX) < 0.4 ? band.maxX : band.minX;
        }
        run.phase = "walk";
        run.held = 0;
      }
    }
    if (noFlip && run.dest < run.x - 0.3) {
      run.x = band ? band.minX : run.x;
      run.dest = band ? band.maxX : run.dest;
    }
    var goingRightNow = run.dest >= run.x;
    var anim = "action";
    var face = 1;
    if (paused || reduced || !(sheets.walkprop || sheets.walk)) {
      anim = "action";
    } else if (run.phase === "walk") {
      anim = sheets.walkprop ? "walkprop" : "walk";
      face = noFlip ? 1 : (goingRightNow ? 1 : -1);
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
