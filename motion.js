(function () {
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;
  var manifest = { clips: [] };
  var LINES = {
    rancher: ["The rope has opinions.", "Yee. The quiet kind."],
    kid: ["Higher!", "The string is longer than my patience."],
    cop: ["Stop means stop. Mostly.", "The crosswalk is closed for joy."],
    baker: ["Fresh. Obviously.", "The street smells like a plan."],
    grandma: ["The scarf is winning.", "Sit. The hill can wait."],
    shopkeeper: ["Cart's full. Of course.", "Delivery is a lifestyle."],
    angler: ["Reeling…", "It's a fish. Or a compliment."],
    lumberjack: ["The pines started it.", "Gentle. Loud. Both."],
    banker: ["Counted. Smirked. Counted again.", "Interest is a feeling."],
    inventor: ["One bulb. Infinite trouble.", "It works on Tuesdays."]
  };

  function loadManifest() {
    var xhr = new XMLHttpRequest();
    xhr.open("GET", "assets/motion/motion.json");
    xhr.onload = function () {
      if (xhr.status < 200 || xhr.status >= 300) return;
      try {
        var data = JSON.parse(xhr.responseText);
        if (data && Array.isArray(data.clips)) manifest = data;
      } catch (err) { /* keep the empty manifest */ }
      applySheets();
    };
    xhr.send();
  }

  function clipFor(id, anim) {
    var found = null;
    (manifest.clips || []).forEach(function (clip) {
      if (clip.id === id && clip.anim === anim) found = clip;
    });
    return found;
  }

  function sheetStyle(clip) {
    var frames = Math.max(1, clip.frames || 1);
    var sheetW = frames * (clip.frameWidth || 1);
    return {
      backgroundImage: "url('" + clip.file + "')",
      backgroundSize: (frames * 100) + "% 100%",
      animation: "sprite-play " + (frames / Math.max(1, clip.fps || 8)) + "s steps(" + frames + ") infinite"
    };
  }

  function applySheets() {
    document.querySelectorAll(".actor").forEach(function (actor) {
      var id = actor.getAttribute("data-who");
      if (!id) return;
      ["walk", "idle", "action", "talk"].forEach(function (anim) {
        var clip = clipFor(id, anim);
        if (!clip) return;
        var host = actor.querySelector(".actor-inner");
        if (!host || host.querySelector(".sprite")) return;
        var sprite = document.createElement("span");
        sprite.className = "sprite sprite-" + anim;
        sprite.setAttribute("aria-hidden", "true");
        var style = sheetStyle(clip);
        sprite.style.backgroundImage = style.backgroundImage;
        sprite.style.backgroundSize = style.backgroundSize;
        sprite.style.animation = style.animation;
        host.appendChild(sprite);
        actor.classList.add("has-sheet");
      });
    });
  }

  function whoOf(actor) {
    var img = actor.querySelector("img");
    var src = img ? (img.getAttribute("src") || "") : "";
    var match = src.match(/characters\/([a-z]+)/);
    return match ? match[1] : "";
  }

  function bubble(actor) {
    var say = actor.querySelector(":scope > .say");
    if (!say) {
      say = document.createElement("span");
      say.className = "say";
      say.hidden = true;
      actor.appendChild(say);
    }
    return say;
  }

  function prep() {
    document.querySelectorAll(".actor").forEach(function (actor) {
      var id = whoOf(actor);
      actor.setAttribute("data-who", id);
      var img = actor.querySelector("img");
      actor.tabIndex = 0;
      actor.setAttribute("role", "button");
      if (img) actor.setAttribute("aria-label", (img.getAttribute("alt") || "Character") + ". Activate for a line.");
      actor.addEventListener("click", function () { poke(actor, id); });
      actor.addEventListener("keydown", function (event) {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        poke(actor, id);
      });
    });
  }

  function poke(actor, id) {
    var list = LINES[id] || ["Well."];
    var line = list[Math.floor(Math.random() * list.length)];
    var say = bubble(actor);
    say.hidden = false;
    say.textContent = line;
    var live = document.getElementById("fun-live");
    if (live) live.textContent = line;
    window.clearTimeout(actor._sayTimer);
    actor._sayTimer = window.setTimeout(function () { say.hidden = true; }, 2400);
  }

  var started = 0;
  function tick(now) {
    if (!started) started = now;
    var paused = reduced || root.classList.contains("is-paused");
    var t = paused ? 0 : ((now - started) / 1000) % 14;
    document.querySelectorAll(".scene.is-active .actor, .scene.is-caption .actor").forEach(function (actor, index) {
      var phase = (t + index * 1.6) % 14;
      var home = parseFloat((actor.style.getPropertyValue("--x") || "50%").replace("%", ""));
      var x = home;
      var mode = "idle";
      if (!paused) {
        if (phase < 4.2) {
          mode = "walk";
          var u = phase / 4.2;
          var eased = u * u * (3 - 2 * u);
          x = (home - 28) + 28 * eased;
        } else if (phase < 8.2) {
          mode = "talk";
          x = home;
        } else if (phase < 11.4) {
          mode = "action";
          x = home;
        } else {
          mode = "idle";
          x = home;
        }
      }
      actor.style.setProperty("--mx", x + "%");
      actor.setAttribute("data-move", mode);
      var say = actor.querySelector(":scope > .say");
      if (!say || actor._sayTimer) return;
      var id = actor.getAttribute("data-who");
      var list = LINES[id] || [];
      if (mode === "talk" && list.length && phase > 4.4 && phase < 7.6) {
        say.hidden = false;
        say.textContent = list[index % list.length];
      } else if (mode !== "talk") say.hidden = true;
    });
    window.requestAnimationFrame(tick);
  }

  prep();
  loadManifest();
  window.requestAnimationFrame(tick);
})();
