(function () {
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var theater = document.getElementById("theater");
  var stage = document.getElementById("play-stage");
  if (!theater) return;

  var DURATION = 18;
  var world = document.getElementById("theater-world");
  var sky = document.getElementById("theater-sky");
  var titleCard = document.getElementById("th-title-card");
  var endCard = document.getElementById("th-end-card");
  var episodeEl = document.getElementById("th-episode");
  var playBtn = document.getElementById("th-play");
  var seek = document.getElementById("th-seek");
  var board = document.getElementById("storyboard");
  var live = document.getElementById("th-live");
  var titleInput = document.getElementById("episode-title");

  var LINES = {
    rancher: { setup: ["This canyon is too quiet.", "Hold my rope."], gag: ["The rope caught a whole town."], payoff: ["Yee. The quiet kind."] },
    kid: { setup: ["The wind called in sick.", "I brought extra string."], gag: ["The kite filed a flight plan."], payoff: ["Higher. Always higher."] },
    cop: { setup: ["Nobody move. Especially the buildings.", "The crosswalk is under review."], gag: ["That was not a regulation entrance."], payoff: ["Stop means stop. Mostly."] },
    baker: { setup: ["Something smells like trouble.", "I brought bread. Obviously."], gag: ["The baguette is not a sword. Today."], payoff: ["Fresh. And slightly heroic."] },
    grandma: { setup: ["I knitted a cloud this morning.", "Sit down, the hill can wait."], gag: ["The balloon was not in the pattern."], payoff: ["The scarf is still winning."] },
    shopkeeper: { setup: ["The cart is full of plot.", "Delivery included."], gag: ["I do not sell sunsets. Usually."], payoff: ["Everything must go. Except the sea."] },
    angler: { setup: ["I came for a fish.", "The line is in."], gag: ["I reeled in a landscape."], payoff: ["It's a fish. Or a compliment."] },
    lumberjack: { setup: ["The pines started it.", "Stand back."], gag: ["Timber is a suggestion I accept."], payoff: ["Gentle. Loud. Both."] },
    banker: { setup: ["I counted the stars. Twice.", "These bills are props."], gag: ["The interest is emotional."], payoff: ["Smirk. Count. Done."] },
    inventor: { setup: ["Hold for the idea.", "The bulb is warm."], gag: ["I hung the moon. It fits."], payoff: ["It works. On Tuesdays."] },
    director: { setup: ["Places.", "Quiet on the set."], gag: ["Cut. Do it again, funnier."], payoff: ["Print it."] }
  };

  var story = null;
  var snap = null;
  var t = 0;
  var playing = false;
  var raf = 0;
  var last = 0;
  var nodes = [];
  var salt = 1;
  var NO_FLIP = { cop: 1, banker: 1 };
  var sheetBook = [];
  var sheetImg = {};

  function loadSheetBook() {
    var xhr = new XMLHttpRequest();
    xhr.open("GET", "assets/motion/motion.json");
    xhr.onload = function () {
      try { sheetBook = JSON.parse(xhr.responseText) || []; } catch (err) { sheetBook = []; }
      if (!Array.isArray(sheetBook)) sheetBook = [];
    };
    xhr.send();
  }
  loadSheetBook();

  function sheetClip(id, anim) {
    for (var i = 0; i < sheetBook.length; i++) {
      if (sheetBook[i].id === id && sheetBook[i].anim === anim) return sheetBook[i];
    }
    return null;
  }

  function sheetImage(clip) {
    if (!clip) return null;
    var key = clip.file;
    if (sheetImg[key]) return sheetImg[key].complete ? sheetImg[key] : null;
    var img = new Image();
    img.src = clip.file;
    sheetImg[key] = img;
    img.onerror = function () {
      if (clip.fallback) img.src = clip.fallback;
    };
    return null;
  }

  function sayLive(text) {
    if (live) live.textContent = text;
  }

  function rng() {
    salt = (salt * 16807 + 11) % 2147483647;
    return (salt % 1000) / 1000;
  }

  function pick(list) {
    return list[Math.floor(rng() * list.length)];
  }

  function readSnap() {
    var rect = stage.getBoundingClientRect();
    var items = Array.prototype.map.call(stage.querySelectorAll(".piece"), function (piece) {
      return {
        id: piece.dataset.id,
        kind: piece.dataset.kind,
        label: piece.dataset.label || piece.dataset.id,
        x: piece.offsetLeft / rect.width,
        y: piece.offsetTop / rect.height,
        w: piece.offsetWidth / rect.width,
        h: piece.offsetHeight / Math.max(rect.height, 1),
        rot: parseFloat(piece.dataset.rot) || 0,
        flip: piece.dataset.flip === "-1" ? -1 : 1,
        text: piece.dataset.text || "",
        html: (piece.querySelector(".piece-flip") || piece).innerHTML,
        z: parseInt(piece.style.zIndex, 10) || 1
      };
    });
    return {
      land: stage.dataset.land || "city",
      dark: stage.classList.contains("is-dark"),
      rain: document.querySelector('[data-sky="rain"]').getAttribute("aria-pressed") === "true",
      snow: document.querySelector('[data-sky="snow"]').getAttribute("aria-pressed") === "true",
      stars: document.querySelector('[data-sky="stars"]').getAttribute("aria-pressed") === "true",
      items: items
    };
  }

  function autoTitle(cast) {
    if (!cast.length) return "An Empty Street";
    if (cast.length === 1) return cast[0].label + " Steps Out";
    return cast[0].label + " and " + cast[1].label;
  }

  function compile(data) {
    var cast = data.items.filter(function (item) {
      return item.kind === "character" || item.kind === "secret";
    });
    var props = data.items.filter(function (item) {
      return item.kind === "prop" || item.id === "sign";
    });
    var user = data.items.filter(function (item) { return item.text; });
    var lines = [];
    user.forEach(function (item) {
      var who = cast.length ? cast.slice().sort(function (a, b) {
        return Math.abs(a.x - item.x) - Math.abs(b.x - item.x);
      })[0] : null;
      lines.push({ who: who ? who.id : "", text: item.text, phase: "setup", x: item.x, y: item.y });
    });
    cast.slice(0, 3).forEach(function (actor) {
      var bank = LINES[actor.id] || LINES.kid;
      lines.push({ who: actor.id, text: pick(bank.setup), phase: "setup" });
    });
    if (cast.length) {
      var gagWho = cast[cast.length - 1];
      var payWho = cast[0];
      lines.push({ who: gagWho.id, text: pick((LINES[gagWho.id] || LINES.kid).gag), phase: "gag" });
      lines.push({ who: payWho.id, text: pick((LINES[payWho.id] || LINES.kid).payoff), phase: "payoff" });
    } else {
      lines.push({ who: "", text: "The street kept the joke to itself.", phase: "gag" });
      lines.push({ who: "", text: "Still. A good place to stand.", phase: "payoff" });
    }
    var typed = titleInput && titleInput.value.trim();
    return {
      title: typed || autoTitle(cast),
      lines: lines,
      cast: cast,
      props: props,
      land: data.land,
      dark: data.dark,
      rain: data.rain,
      snow: data.snow,
      stars: data.stars
    };
  }

  function ease(u) {
    var x = Math.min(1, Math.max(0, u));
    return x * x * (3 - 2 * x);
  }

  function sample(time) {
    var cast = story.cast;
    var enter0 = 2.2;
    var enter1 = 5.2;
    var talk0 = 5.2;
    var talk1 = 13.2;
    var gag0 = 13.2;
    var gag1 = 15.2;
    var pay0 = 15.2;
    var pay1 = 16.4;
    var card = "scene";
    if (time < enter0) card = "title";
    else if (time >= 16.4) card = "end";

    var enterU = ease((time - enter0) / (enter1 - enter0));
    var gagU = ease((time - gag0) / (gag1 - gag0));
    if (time < gag0) gagU = 0;
    if (time > gag1) gagU = 1;

    var activeLine = null;
    var talkLines = story.lines.filter(function (line) { return line.phase !== "payoff"; });
    var payoff = story.lines.filter(function (line) { return line.phase === "payoff"; })[0];
    var slice = (talk1 - talk0) / Math.max(talkLines.length, 1);
    talkLines.forEach(function (line, index) {
      var a = talk0 + index * slice;
      var b = a + slice;
      if (time >= a && time < b) activeLine = line;
    });
    if (time >= pay0 && time < pay1 && payoff) activeLine = payoff;

    var focus = null;
    var actors = cast.map(function (actor, index) {
      var homeX = actor.x;
      var hop = 0;
      var speaking = activeLine && activeLine.who === actor.id;
      if (speaking && card === "scene") hop = Math.sin((time - talk0) * 7) * 0.012;
      if (time >= gag0 && time < gag1) hop += Math.sin(time * 8) * 0.008;
      var fromSide = index % 2 === 0 || NO_FLIP[actor.id];
      var startX = fromSide ? actor.x - 0.12 : actor.x + 0.12;
      var x = time < enter0 ? startX : startX + (homeX - startX) * Math.min(1, enterU);
      var face = 1;
      var anim = "action";
      if (speaking && focus === null) focus = actor;
      return {
        id: actor.id,
        html: actor.html,
        x: x,
        y: actor.y - hop,
        w: actor.w,
        h: actor.h,
        rot: actor.rot + (speaking ? Math.sin(time * 5) * 1.5 : 0),
        flip: face,
        anim: anim,
        z: actor.z,
        bubble: speaking ? activeLine.text : ""
      };
    });

    var props = story.props.map(function (prop) {
      var x = prop.x;
      var y = prop.y;
      var rot = prop.rot;
      var opacity = time >= gag0 && time < gag1 + 0.4 ? 1 : 0;
      if (prop.id === "kite") {
        x = prop.x + gagU * 0.35;
        y = prop.y - gagU * 0.28;
        rot = prop.rot + gagU * 25;
      } else if (prop.id === "balloon") {
        y = prop.y - gagU * 0.7;
        opacity = 1 - Math.max(0, gagU - 0.7) / 0.3;
      } else if (prop.id === "rod") {
        rot = prop.rot + Math.sin(gagU * Math.PI) * 48;
      } else if (prop.id === "sign") {
        y = prop.y - gagU * 0.05;
        rot = prop.rot + Math.sin(gagU * Math.PI) * -8;
      } else if (prop.id === "hat") {
        y = prop.y - Math.sin(gagU * Math.PI) * 0.08;
      }
      return { id: prop.id, html: prop.html, x: x, y: y, w: prop.w, h: prop.h, rot: rot, flip: prop.flip, opacity: opacity, z: prop.z, text: prop.text, bubble: "" };
    });

    var scale = 1;
    var ox = 50;
    var oy = 50;
    var shake = 0;

    return {
      card: card,
      title: story.title,
      camera: { scale: scale, ox: ox, oy: oy, shake: shake, time: time },
      actors: actors,
      props: props,
      line: activeLine ? activeLine.text : ""
    };
  }

  function ensureNodes() {
    world.innerHTML = "";
    nodes = [];
    story.props.concat(story.cast).forEach(function (item) {
      var el = document.createElement("div");
      el.className = item.kind === "character" || item.kind === "secret" ? "th-actor" : "th-prop";
      var sprite = document.createElement("span");
      sprite.className = "th-sprite";
      if (item.kind === "prop") el.innerHTML = item.html;
      el.appendChild(sprite);
      world.appendChild(el);
      nodes.push({ el: el, sprite: sprite, id: item.id, kind: item.kind });
    });
  }

  function applyNode(node, pose) {
    var stage = document.getElementById("theater-stage");
    var sw = stage ? stage.clientWidth : 960;
    var sh = stage ? stage.clientHeight : 540;
    node.el.style.zIndex = String(pose.z || 2);
    node.el.style.opacity = String(pose.opacity == null ? 1 : pose.opacity);
    node.el.style.transform = "rotate(" + (pose.rot || 0) + "deg)";
    var clip = node.kind === "character" || node.kind === "secret" ? sheetClip(pose.id, pose.anim || "idle") : null;
    if (clip && node.sprite) {
      var lay = spriteLayout(clip, pose, sw, sh);
      node.el.style.left = lay.feetX + "px";
      node.el.style.top = lay.top + "px";
      node.el.style.width = "0";
      node.sprite.style.top = "0";
      var boxW = Math.max(1, Math.round(lay.dispW));
      var boxH = Math.max(1, Math.round(lay.dispH));
      node.sprite.style.width = boxW + "px";
      node.sprite.style.height = boxH + "px";
      node.sprite.style.marginLeft = (-boxW / 2) + "px";
      Array.prototype.forEach.call(node.el.children, function (child) {
        if (child !== node.sprite) child.remove();
      });
      node.sprite.hidden = false;
      var strip = node.sprite.querySelector("img");
      if (!strip) {
        strip = document.createElement("img");
        strip.alt = "";
        node.sprite.appendChild(strip);
      }
      if (strip.getAttribute("src") !== clip.file) strip.setAttribute("src", clip.file);
      var frame = Math.floor(t * clip.fps) % clip.frames;
      strip.width = clip.frameWidth * clip.frames;
      strip.height = clip.frameHeight;
      strip.style.width = (clip.frames * boxW) + "px";
      strip.style.height = "auto";
      strip.style.marginLeft = (-frame * boxW) + "px";
      node.sprite.style.transform = "scaleX(" + lay.face + ")";
      node._head = { x: lay.headX, y: lay.headY, r: (clip.headRadius || 48) * lay.scale };
    } else if (node.kind !== "prop") {
      if (!node.el.querySelector("img")) node.el.insertAdjacentHTML("afterbegin", pose.html || "");
      var graphic = node.el.querySelector("img, svg");
      if (graphic) graphic.style.transform = "scaleX(" + (NO_FLIP[pose.id] ? 1 : (pose.flip || 1)) + ")";
      node.el.style.left = (pose.x * 100) + "%";
      node.el.style.top = (pose.y * 100) + "%";
      node.el.style.width = (pose.w * 100) + "%";
      node._head = { x: (pose.x + pose.w / 2) * sw, y: pose.y * sh };
    } else {
      node.el.style.left = (pose.x * 100) + "%";
      node.el.style.top = (pose.y * 100) + "%";
      node.el.style.width = (pose.w * 100) + "%";
    }
  }

  function spriteLayout(clip, pose, sw, sh) {
    var body = sheetClip(pose.id, "action") || sheetClip(pose.id, "idle") || clip;
    var person = Math.max(40, body.baselineY - (body.headCenter.y - body.headRadius));
    var scale = (pose.h * sh) / person;
    var margin = Math.max(8, sh * 0.03);
    var maxH = sh - margin * 2;
    if (clip.frameHeight * scale > maxH) scale = maxH / clip.frameHeight;
    if (clip.frameWidth * scale > sw - margin * 2) scale = (sw - margin * 2) / clip.frameWidth;
    var feetX = (pose.x + pose.w / 2) * sw;
    var feetY = (pose.y + pose.h) * sh;
    var half = clip.frameWidth * scale / 2;
    if (feetX - half < margin) feetX = half + margin;
    if (feetX + half > sw - margin) feetX = sw - margin - half;
    var top = feetY - clip.baselineY * scale;
    if (top < margin) feetY += margin - top;
    var bottom = feetY + (clip.frameHeight - clip.baselineY) * scale;
    if (bottom > sh - margin) feetY -= bottom - (sh - margin);
    var face = 1;
    return {
      scale: scale,
      face: face,
      feetX: feetX,
      feetY: feetY,
      dispW: clip.frameWidth * scale,
      dispH: clip.frameHeight * scale,
      top: feetY - clip.baselineY * scale,
      headX: feetX + (clip.headCenter.x - clip.frameWidth / 2) * face * scale,
      headY: feetY - clip.baselineY * scale + clip.headCenter.y * scale
    };
  }

  function placeLines(pose) {
    var host = document.getElementById("th-lines");
    var stage = document.getElementById("theater-stage");
    if (!host || !stage) return;
    host.innerHTML = "";
    if (pose.card !== "scene") return;
    var sw = stage.clientWidth;
    var sh = stage.clientHeight;
    var ox = (pose.camera.ox / 100) * sw;
    var oy = (pose.camera.oy / 100) * sh;
    var sc = pose.camera.scale || 1;
    var actorIndex = 0;
    nodes.forEach(function (node) {
      if (node.kind !== "character" && node.kind !== "secret") return;
      var actor = pose.actors[actorIndex++];
      if (!actor || !actor.bubble || !node._head) return;
      var hx = ox + (node._head.x - ox) * sc;
      var hy = oy + (node._head.y - oy) * sc;
      var div = document.createElement("div");
      div.className = "th-bubble";
      div.textContent = actor.bubble;
      host.appendChild(div);
      var maxW = Math.min(sw * 0.46, 320);
      div.style.maxWidth = maxW + "px";
      var box = div.getBoundingClientRect();
      var bw = Math.min(box.width, maxW);
      var bh = box.height || 48;
      var hr = (node._head.r || 36) * sc;
      var left = hx - bw / 2;
      var top = hy - hr - bh - 10;
      if (top < 8) {
        top = Math.max(8, Math.min(hy - bh * 0.35, sh - bh - 8));
        left = hx < sw / 2 ? hx + hr + 12 : hx - bw - hr - 12;
      }
      left = Math.max(10, Math.min(left, sw - bw - 10));
      top = Math.max(10, Math.min(top, sh - bh - 10));
      div.style.left = left + "px";
      div.style.top = top + "px";
    });
  }

  function render(time) {
    var pose = sample(time);
    titleCard.hidden = pose.card !== "title";
    endCard.hidden = pose.card !== "end";
    world.hidden = pose.card !== "scene";
    episodeEl.textContent = story.title;
    var shakeX = pose.camera.shake ? Math.sin(time * 45) * pose.camera.shake : 0;
    var shakeY = pose.camera.shake ? Math.cos(time * 38) * pose.camera.shake * 0.6 : 0;
    world.style.setProperty("--ox", pose.camera.ox + "%");
    world.style.setProperty("--oy", pose.camera.oy + "%");
    world.style.transform = "translate(" + shakeX + "px," + shakeY + "px) scale(" + pose.camera.scale + ")";
    var ai = 0;
    var pi = 0;
    nodes.forEach(function (node) {
      if (node.kind === "character" || node.kind === "secret") applyNode(node, pose.actors[ai++]);
      else applyNode(node, pose.props[pi++]);
    });
    placeLines(pose);
    if (pose.line && pose.card === "scene") sayLive(pose.line);
    else if (pose.card === "title") sayLive("A Designed Visuals Short. " + story.title);
    else if (pose.card === "end") sayLive("The End. Make your own at Designed Visuals.");
    if (seek && document.activeElement !== seek) seek.value = String(Math.round(time / DURATION * 1000));
  }

  function paintSky() {
    world.style.backgroundImage = "url('assets/landscapes/" + snap.land + ".webp')";
    sky.className = "theater-sky";
    if (snap.rain) sky.classList.add("rain");
    if (snap.snow) sky.classList.add("snow");
    if (snap.stars || snap.land === "night") sky.classList.add("stars");
    var shell = document.getElementById("theater");
    if (shell) shell.classList.toggle("is-night", snap.land === "night" || snap.dark);
  }

  function openShort(reshuffle) {
    if (!reshuffle || !snap) snap = readSnap();
    if (reshuffle) salt += 17;
    story = compile(snap);
    ensureNodes();
    paintSky();
    theater.hidden = false;
    document.body.classList.add("is-screening");
    t = 0;
    render(0);
    if (reduced) {
      buildBoard();
      playBtn.hidden = true;
      document.getElementById("th-video").hidden = true;
      sayLive("Storyboard. Motion is reduced, so the short is frames.");
    } else {
      board.hidden = true;
      playBtn.hidden = false;
      document.getElementById("th-video").hidden = false;
      playing = true;
      playBtn.textContent = "Pause";
      last = 0;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    }
    playBtn.focus();
  }

  function tick(now) {
    if (!playing) return;
    if (document.documentElement.classList.contains("is-paused")) {
      last = 0;
      return;
    }
    if (!last) last = now;
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    if (t >= DURATION) {
      t = DURATION;
      playing = false;
      playBtn.textContent = "Play";
      render(t);
      return;
    }
    render(t);
    raf = requestAnimationFrame(tick);
  }

  function buildBoard() {
    board.hidden = false;
    board.innerHTML = "";
    var frames = [
      [1.1, "Title"],
      [3.6, "Entrance"],
      [7.2, "Setup"],
      [13.2, "Gag"],
      [15.1, "Payoff"],
      [17.2, "The End"]
    ];
    frames.forEach(function (frame, index) {
      var button = document.createElement("button");
      button.type = "button";
      button.textContent = frame[1];
      if (index === 0) button.setAttribute("aria-current", "true");
      button.addEventListener("click", function () {
        board.querySelectorAll("button").forEach(function (b) { b.removeAttribute("aria-current"); });
        button.setAttribute("aria-current", "true");
        t = frame[0];
        render(t);
      });
      board.appendChild(button);
    });
  }

  playBtn.addEventListener("click", function () {
    if (reduced) return;
    if (t >= DURATION) {
      t = 0;
      playing = true;
    } else playing = !playing;
    playBtn.textContent = playing ? "Pause" : "Play";
    if (playing) {
      last = 0;
      raf = requestAnimationFrame(tick);
    }
  });

  document.getElementById("th-replay").addEventListener("click", function () {
    if (directed) {
      openPlan(directed);
      return;
    }
    if (!stage) return;
    snap = readSnap();
    story = compile(snap);
    ensureNodes();
    paintSky();
    t = 0;
    render(0);
    if (!reduced) {
      playing = true;
      playBtn.textContent = "Pause";
      last = 0;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    }
  });

  document.getElementById("th-shuffle").addEventListener("click", function () {
    if (window.DVRemix) {
      openPlan(window.DVRemix());
      sayLive("Remix. " + story.title);
      return;
    }
    salt += 29;
    if (titleInput) titleInput.value = "";
    if (!snap) return;
    story = compile(snap);
    t = reduced ? 1.1 : 0;
    render(t);
    sayLive("New story. Same scene. " + story.title);
    if (!reduced) {
      playing = true;
      playBtn.textContent = "Pause";
      last = 0;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    }
  });

  document.getElementById("th-full").addEventListener("click", function () {
    var el = theater;
    if (document.fullscreenElement) document.exitFullscreen();
    else if (el.requestFullscreen) el.requestFullscreen();
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
  });

  document.getElementById("th-close").addEventListener("click", closeTheater);
  document.addEventListener("dv-motion", function () {
    if (playing && !document.documentElement.classList.contains("is-paused")) {
      last = 0;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !theater.hidden && !document.fullscreenElement) closeTheater();
  });

  function closeTheater() {
    playing = false;
    cancelAnimationFrame(raf);
    theater.hidden = true;
    document.body.classList.remove("is-screening");
  }

  seek.addEventListener("input", function () {
    t = (Number(seek.value) / 1000) * DURATION;
    playing = false;
    playBtn.textContent = "Play";
    render(t);
  });

  document.getElementById("th-send").addEventListener("click", function () {
    var lines = story.lines.map(function (line) {
      var name = line.who ? ((LINES[line.who] && line.who) || line.who) : "Narrator";
      var label = story.cast.filter(function (c) { return c.id === line.who; })[0];
      return "- " + (label ? label.label : "Narrator") + ": " + line.text;
    }).join("\n");
    var idea = "Episode: " + story.title + ".\nPlace: " + snap.land + ".\nScript:\n" + lines;
    var field = document.getElementById("idea");
    var form = document.getElementById("idea-form");
    var thanks = document.getElementById("thanks");
    if (form) form.hidden = false;
    if (thanks) thanks.hidden = true;
    if (field) field.value = idea;
    closeTheater();
    var suggest = document.getElementById("suggest");
    if (suggest) suggest.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
    if (field) field.focus();
  });

  document.getElementById("th-video").addEventListener("click", function () {
    recordVideo();
  });

  function drawCover(ctx, img, w, h) {
    if (!img) return;
    var ir = img.naturalWidth / img.naturalHeight;
    var cr = w / h;
    var dw;
    var dh;
    var dx;
    var dy;
    if (ir > cr) {
      dh = h;
      dw = h * ir;
      dx = (w - dw) / 2;
      dy = 0;
    } else {
      dw = w;
      dh = w / ir;
      dx = 0;
      dy = (h - dh) / 2;
    }
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  function loadImage(src) {
    return new Promise(function (resolve) {
      var image = new Image();
      image.onload = function () { resolve(image); };
      image.onerror = function () { resolve(null); };
      image.src = src;
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawFrame(ctx, w, h, time, images, logo) {
    var pose = sample(time);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    if (pose.card === "title" || pose.card === "end") {
      if (logo) ctx.drawImage(logo, w * 0.28, h * 0.16, w * 0.44, w * 0.44 * (logo.naturalHeight / logo.naturalWidth));
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.font = "700 " + Math.round(h * 0.045) + "px sans-serif";
      ctx.fillText(pose.card === "title" ? "A DESIGNED VISUALS SHORT" : "MAKE YOUR OWN AT DESIGNED VISUALS", w / 2, h * 0.78);
      ctx.font = "800 " + Math.round(h * (pose.card === "end" ? 0.12 : 0.07)) + "px sans-serif";
      ctx.fillText(pose.card === "end" ? "The End" : pose.title, w / 2, h * 0.9);
      return;
    }
    ctx.save();
    var shakeX = pose.camera.shake ? Math.sin(time * 45) * pose.camera.shake : 0;
    var shakeY = pose.camera.shake ? Math.cos(time * 38) * pose.camera.shake * 0.5 : 0;
    ctx.translate(w / 2 + shakeX, h / 2 + shakeY);
    ctx.scale(pose.camera.scale, pose.camera.scale);
    ctx.translate(-w * pose.camera.ox / 100, -h * pose.camera.oy / 100);
    drawCover(ctx, images.land, w, h);
    if (snap.stars || snap.land === "night") {
      if (snap.land !== "night") {
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.fillRect(0, 0, w, h);
      }
      ctx.fillStyle = "#fff";
      for (var s = 0; s < 28; s += 1) {
        ctx.beginPath();
        ctx.arc((s * 90) % w, (s * 40) % (h * 0.55), 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    var sprites = pose.props.concat(pose.actors).sort(function (a, b) { return (a.z || 0) - (b.z || 0); });
    sprites.forEach(function (sprite) {
      var img = images[sprite.id];
      if (!img) {
        if (sprite.text) {
          ctx.save();
          ctx.fillStyle = "#fff";
          ctx.strokeStyle = "#000";
          ctx.lineWidth = 4;
          ctx.font = "800 " + Math.round(h * 0.06) + "px sans-serif";
          ctx.textAlign = "center";
          ctx.strokeText(sprite.text, sprite.x * w + sprite.w * w / 2, sprite.y * h);
          ctx.fillText(sprite.text, sprite.x * w + sprite.w * w / 2, sprite.y * h);
          ctx.restore();
        }
        return;
      }
      var clip = sprite.anim ? sheetClip(sprite.id, sprite.anim) : null;
      var sheet = sheetImage(clip);
      var face = NO_FLIP[sprite.id] ? 1 : (sprite.flip || 1);
      ctx.save();
      ctx.globalAlpha = sprite.opacity == null ? 1 : sprite.opacity;
      var headX = (sprite.x + sprite.w / 2) * w;
      var headY = sprite.y * h;
      if (sheet && clip) {
        var lay = spriteLayout(clip, sprite, w, h);
        var frame = Math.floor(time * clip.fps) % clip.frames;
        ctx.translate(lay.feetX, lay.top);
        ctx.scale(lay.face, 1);
        ctx.drawImage(sheet, frame * clip.frameWidth, 0, clip.frameWidth, clip.frameHeight, -lay.dispW / 2, 0, lay.dispW, lay.dispH);
        headX = lay.headX;
        headY = lay.headY;
      } else {
        var dw = sprite.w * w;
        var dh = sprite.h * h;
        ctx.translate((sprite.x + sprite.w / 2) * w, (sprite.y + sprite.h / 2) * h);
        ctx.rotate((sprite.rot || 0) * Math.PI / 180);
        ctx.scale(face, 1);
        ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
      }
      ctx.restore();
      if (sprite.bubble) {
        ctx.save();
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#fff";
        ctx.strokeStyle = "#000";
        ctx.lineWidth = 3;
        ctx.font = "700 22px sans-serif";
        var maxW = Math.min(w * 0.42, 340);
        var words = sprite.bubble.split(" ");
        var lines = [];
        var line = "";
        words.forEach(function (word) {
          var test = line ? line + " " + word : word;
          if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = word; }
          else line = test;
        });
        if (line) lines.push(line);
        var bh = lines.length * 28 + 18;
        var bw = 0;
        lines.forEach(function (row) { bw = Math.max(bw, ctx.measureText(row).width); });
        bw = Math.min(maxW, bw + 28);
        var bx = Math.max(8, Math.min(headX - bw / 2, w - bw - 8));
        var by = Math.max(8, Math.min(headY - bh - 12, h - bh - 8));
        roundRect(ctx, bx, by, bw, bh, 16);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#000";
        ctx.textAlign = "center";
        lines.forEach(function (row, li) { ctx.fillText(row, bx + bw / 2, by + 28 + li * 28); });
        ctx.restore();
      }
    });
    ctx.restore();
  }

  function recordVideo() {
    if (reduced || typeof MediaRecorder === "undefined") {
      sayLive("Video download needs the moving player. This browser can't record it.");
      return;
    }
    var mime = "";
    ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].some(function (type) {
      if (MediaRecorder.isTypeSupported(type)) {
        mime = type;
        return true;
      }
      return false;
    });
    if (!mime) {
      sayLive("This browser can't record a WebM. The short still plays on the page.");
      return;
    }
    sayLive("Recording the short. It takes about seventeen seconds.");
    var canvas = document.createElement("canvas");
    canvas.width = 1280;
    canvas.height = 720;
    var ctx = canvas.getContext("2d");
    var ids = {};
    story.cast.concat(story.props).forEach(function (item) { ids[item.id] = true; });
    var loads = [loadImage("assets/landscapes/" + snap.land + ".png"), loadImage("assets/logo.png")];
    var keys = Object.keys(ids);
    keys.forEach(function (id) {
      var character = story.cast.some(function (c) { return c.id === id; });
      loads.push(loadImage(character ? "assets/characters/" + id + ".svg" : "assets/logo.png"));
    });
    Promise.all([loadImage("assets/landscapes/" + snap.land + ".png"), loadImage("assets/logo.png")].concat(keys.map(function (id) {
      var character = story.cast.some(function (c) { return c.id === id; });
      if (!character && id !== "director") return Promise.resolve(null);
      return loadImage("assets/characters/" + (id === "director" ? "rancher" : id) + ".svg");
    }))).then(function (loaded) {
      var images = { land: loaded[0] };
      keys.forEach(function (id, index) { images[id] = loaded[index + 2]; });
      var stream = canvas.captureStream(12);
      var rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2800000 });
      var chunks = [];
      rec.ondataavailable = function (event) { if (event.data && event.data.size) chunks.push(event.data); };
      rec.onstop = function () {
        var blob = new Blob(chunks, { type: "video/webm" });
        var link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "designed-visuals-short.webm";
        link.click();
        sayLive("Video saved as WebM.");
      };
      rec.start();
      var fps = 12;
      var frame = 0;
      var total = Math.round(DURATION * fps);
      function step() {
        drawFrame(ctx, 1280, 720, Math.min(DURATION, frame / fps), images, loaded[1]);
        frame += 1;
        if (frame <= total) window.setTimeout(step, 1000 / fps);
        else rec.stop();
      }
      step();
    }).catch(function () {
      sayLive("The recording didn't start.");
    });
  }

  var directed = null;

  function openPlan(plan) {
    directed = plan;
    snap = {
      land: plan.land,
      dark: !!plan.dark,
      rain: false,
      snow: false,
      stars: !!plan.stars,
      items: []
    };
    story = {
      title: plan.title,
      lines: plan.lines,
      cast: plan.cast,
      props: plan.props,
      land: plan.land,
      dark: !!plan.dark,
      rain: false,
      snow: false,
      stars: !!plan.stars
    };
    ensureNodes();
    paintSky();
    theater.hidden = false;
    document.body.classList.add("is-screening");
    t = 0;
    render(0);
    if (reduced) {
      buildBoard();
      playBtn.hidden = true;
      document.getElementById("th-video").hidden = true;
      sayLive("Storyboard. Motion is reduced, so the short is frames.");
    } else {
      board.hidden = true;
      playBtn.hidden = false;
      document.getElementById("th-video").hidden = false;
      playing = true;
      playBtn.textContent = "Pause";
      last = 0;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    }
    playBtn.focus();
  }

  window.dvPlayPlan = openPlan;

  window.dvPlayShort = function () {
    if (directed) openPlan(directed);
  };

  theater.seekTo = function (time) {
    t = time;
    playing = false;
    playBtn.textContent = "Play";
    render(t);
  };
})();
