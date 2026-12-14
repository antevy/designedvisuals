(function () {
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;
  var NO_FLIP = { cop: 1, banker: 1 };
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
    var width = mover.offsetWidth || 1;
    mover.style.backgroundImage = "url('" + src + "')";
    mover.style.backgroundSize = (clip.frames * width) + "px " + mover.offsetHeight + "px";
    mover.style.backgroundPosition = (-frame * width) + "px 0";
  }

  function fitScale(actor, clip) {
    var idle = clipFor(whoOf(actor), "idle") || clip;
    var img = actor.querySelector("img");
    var target = img ? img.getBoundingClientRect().height : 0;
    if (target < 40) target = window.innerHeight * 0.5;
    var scene = actor.closest(".scene");
    var sceneH = scene ? scene.clientHeight : window.innerHeight;
    var ground = 0.8;
    if (scene) {
      var raw = scene.style.getPropertyValue("--ground") || "";
      var n = parseFloat(raw);
      if (n > 1) ground = n / 100;
      else if (n > 0) ground = n;
    }
    var header = document.querySelector(".site-header");
    var headerH = header ? header.getBoundingClientRect().height : 64;
    var feetFromTop = sceneH * ground;
    var available = Math.max(180, feetFromTop - headerH - 18);
    var scale = target / personPx(idle);
    var maxScale = available / Math.max(1, clip.baselineY);
    return Math.min(scale, maxScale);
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
    ["walk", "idle", "talk", "action"].forEach(function (anim) {
      var clip = clipFor(id, anim);
      if (!clip) return;
      chooseSrc(clip).then(function (src) {
        if (!src) return;
        actor._sheets[anim] = { clip: clip, src: src };
        actor._sheetReady = true;
      });
    });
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
      for (var i = 0; i < actors.length; i++) stepActor(actors[i], i, width, dt, paused);
    }
    window.requestAnimationFrame(tick);
  }

  function stepActor(actor, index, width, dt, paused) {
    var id = whoOf(actor);
    if (!id) return;
    if (ready) loadActor(actor);
    var home = parseFloat(String(actor.style.getPropertyValue("--x") || "50").replace("%", ""));
    if (!actor._run) {
      var fromRight = index % 2 === 1 && !NO_FLIP[id];
      actor._run = {
        home: home,
        x: fromRight ? Math.min(92, home + 36) : Math.max(6, home - 36),
        dir: fromRight ? -1 : 1,
        mode: "walk",
        held: 0
      };
    }
    var run = actor._run;
    var sheets = actor._sheets || {};
    var anim = "idle";
    var face = 1;
    var bodyH = 200;
    var pic = actor.querySelector("img");
    if (pic) bodyH = pic.getBoundingClientRect().height || bodyH;
    if (!paused && sheets.walk) {
      if (run.mode === "walk") {
        var cycle = sheets.walk.clip.frames / sheets.walk.clip.fps;
        var speed = (0.46 * bodyH / Math.max(width, 1)) * 100 / cycle;
        if (speed > 16) speed = 16;
        var leftward = run.dir < 0;
        if (NO_FLIP[id] && leftward) {
          anim = "idle";
          face = 1;
        } else {
          anim = "walk";
          face = leftward ? -1 : 1;
        }
        run.x += run.dir * speed * dt;
        var arrived = run.dir > 0 ? run.x >= run.home : run.x <= run.home;
        if (arrived) {
          run.x = run.home;
          run.mode = "idle";
          run.held = 0;
        }
      } else {
        run.x = run.home;
        run.held += dt;
        face = 1;
        if (run.mode === "idle" && run.held > 2.1) { run.mode = "talk"; run.held = 0; }
        else if (run.mode === "talk" && run.held > 3.1) { run.mode = "action"; run.held = 0; }
        else if (run.mode === "action" && run.held > 3.4) {
          run.mode = "walk";
          run.held = 0;
          var leftRoom = run.home - 34;
          if (NO_FLIP[id] || leftRoom < 8) {
            run.dir = 1;
            run.x = Math.max(34, run.home - 14);
          } else {
            run.dir = -1;
            run.x = Math.min(88, run.home + 14);
          }
        }
        anim = run.mode;
      }
    } else {
      run.x = run.home;
      anim = "idle";
      face = 1;
    }
    if (NO_FLIP[id]) face = 1;
    actor.style.setProperty("--mx", run.x + "%");
    actor.setAttribute("data-move", anim);
    var pack = (paused ? sheets.idle : (sheets[anim] || sheets.idle)) || sheets.walk;
    var mover = actor._mover || (pack ? arm(actor) : null);
    if (mover && pack) {
      if (!mover._sized || mover._anim !== pack.clip.anim) {
        sizeMover(actor, mover, pack.clip);
        mover._sized = true;
        mover._anim = pack.clip.anim;
      }
      var frame = 0;
      if (!paused) frame = Math.floor((anim === "walk" ? performance.now() / 1000 : run.held) * pack.clip.fps) % pack.clip.frames;
      paintFrame(mover, pack.clip, pack.src, frame);
      mover.style.transform = "scaleX(" + face + ")";
    }
    var say = ensureBubble(actor);
    if (anim === "talk" && !paused) {
      var list = LINES[id] || ["Hello."];
      say.hidden = false;
      say.textContent = list[index % list.length];
    } else if (!actor._heldLine) say.hidden = true;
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
