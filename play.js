(function () {
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var live = document.getElementById("fun-live");

  function announce(text) {
    if (live) live.textContent = text;
    var status = document.getElementById("play-status");
    if (status) status.textContent = text;
  }

  var LINES = {
    rancher: ["The rope has opinions.", "Yee. The quiet kind.", "Don't blink. The canyon does."],
    kid: ["Higher!", "The string is longer than my patience.", "Wind, you're hired."],
    cop: ["Stop means stop. Mostly.", "Papers? I meant pastries.", "The crosswalk is closed for joy."],
    baker: ["Fresh. Obviously.", "That's a baguette, not a sword.", "The street smells like a plan."],
    grandma: ["The scarf is winning.", "I knitted that cloud.", "Sit. The hill isn't going anywhere."],
    shopkeeper: ["Cart's full. Of course.", "Everything's for sale except the sea.", "Delivery is a lifestyle."],
    angler: ["Reeling… reeling…", "It's a fish. Or a compliment.", "The pier owes me one."],
    lumberjack: ["The pines started it.", "Timber is a suggestion.", "Gentle. Loud. Both."],
    banker: ["Counted. Smirked. Counted again.", "These are prop bills. I checked.", "Interest is a feeling."],
    inventor: ["Don't look directly at the idea.", "One bulb. Infinite trouble.", "It works on Tuesdays."],
    director: ["Action. Louder.", "Cut. Do it again, funnier.", "Hold for the scarf."]
  };

  function quip(id) {
    var list = LINES[id] || ["Well."];
    return list[Math.floor(Math.random() * list.length)];
  }

  function egg() {
    var n = Number(sessionStorage.getItem("dv-eggs") || "0") + 1;
    try { sessionStorage.setItem("dv-eggs", String(n)); } catch (err) { n = 3; }
    if (n >= 3) unlockDirector();
  }

  function unlockDirector() {
    var token = document.getElementById("director-token");
    if (!token || !token.hidden) return;
    token.hidden = false;
    announce("The Director climbed out of the margin.");
  }

  try {
    if (Number(sessionStorage.getItem("dv-eggs") || "0") >= 3) unlockDirector();
  } catch (err) { /* storage off */ }

  function bubbleFor(host) {
    var bubble = host.querySelector(":scope > .say");
    if (!bubble) {
      bubble = document.createElement("span");
      bubble.className = "say";
      host.appendChild(bubble);
    }
    return bubble;
  }

  function say(host, text) {
    var bubble = bubbleFor(host);
    bubble.hidden = false;
    bubble.textContent = text;
    announce(text);
    window.clearTimeout(host._sayTimer);
    host._sayTimer = window.setTimeout(function () {
      bubble.hidden = true;
    }, 2600);
  }

  function poke(actor, id) {
    actor.classList.remove("is-jump", "is-wobble", "is-tug", "is-reel");
    void actor.offsetWidth;
    if (id === "kid") actor.classList.add("is-tug");
    else if (id === "angler") {
      actor.classList.add("is-reel");
      if (!actor.querySelector(".fish")) {
        var fish = document.createElement("span");
        fish.className = "fish";
        fish.setAttribute("aria-hidden", "true");
        actor.appendChild(fish);
      }
    } else if (id === "grandma" || id === "cop") actor.classList.add("is-wobble");
    else actor.classList.add("is-jump");
    say(actor, quip(id));
    egg();
  }

  document.querySelectorAll(".actor").forEach(function (actor) {
    var img = actor.querySelector("img");
    if (!img) return;
    var match = (img.getAttribute("src") || "").match(/characters\/([a-z]+)/);
    var id = match ? match[1] : "";
    actor.tabIndex = 0;
    actor.setAttribute("role", "button");
    actor.setAttribute("aria-label", (img.getAttribute("alt") || "Character") + ". Activate for a line.");
    actor.addEventListener("click", function () { poke(actor, id); });
    actor.addEventListener("keydown", function (event) {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      poke(actor, id);
    });
  });

  document.querySelectorAll(".scene").forEach(function (scene) {
    var bg = scene.querySelector(".scene-bg");
    if (!bg || (bg.getAttribute("src") || "").indexOf("farm") === -1) return;
    var button = document.createElement("button");
    button.type = "button";
    button.className = "hotspot windmill";
    button.setAttribute("aria-label", "Spin the windmill");
    button.innerHTML = '<span class="mill" aria-hidden="true"></span>';
    button.addEventListener("click", function (event) {
      event.stopPropagation();
      button.classList.remove("is-spin");
      void button.offsetWidth;
      button.classList.add("is-spin");
      announce("The windmill takes the hint.");
      egg();
    });
    scene.appendChild(button);
  });

  var dangle = document.getElementById("dangle");
  var dangleLine = document.getElementById("dangle-line");
  var dropped = false;
  if (dangle) {
    dangle.addEventListener("click", function () {
      if (!dropped) {
        dropped = true;
        dangle.classList.add("is-dropped");
        var lines = ["Whee.", "The rope filed a complaint.", "Again. I dare you.", "Next scene. I insist."];
        dangleLine.textContent = lines[Math.floor(Math.random() * lines.length)];
        announce(dangleLine.textContent);
        egg();
        return;
      }
      dropped = false;
      dangle.classList.remove("is-dropped");
      dangleLine.textContent = "click me!";
      var journey = document.getElementById("journey");
      if (!journey) return;
      var scenes = Array.prototype.filter.call(journey.querySelectorAll(".scene"), function (scene) {
        return getComputedStyle(scene).display !== "none";
      });
      var count = Math.max(scenes.length, 1);
      var scrollable = journey.offsetHeight - window.innerHeight;
      var into = Math.min(Math.max(-journey.getBoundingClientRect().top, 0), scrollable);
      var index = Math.min(count - 1, Math.floor((into / Math.max(scrollable, 1)) * count));
      var next = Math.min(count - 1, index + 1);
      var top = journey.offsetTop + ((next + 0.08) / count) * scrollable;
      window.scrollTo({ top: top, behavior: reduced ? "auto" : "smooth" });
      announce("Onward.");
    });
  }

  var buddy = document.getElementById("buddy");
  var buddyLine = document.getElementById("buddy-line");
  var lastAt = Date.now();
  var walkX = 0;
  if (buddy) {
    buddy.addEventListener("click", function () {
      if (buddy.classList.contains("is-asleep")) {
        buddy.classList.remove("is-asleep");
        buddyLine.textContent = "I'm up. I'm up.";
        announce(buddyLine.textContent);
        return;
      }
      window.scrollBy({ top: Math.round(window.innerHeight * 0.82), behavior: reduced ? "auto" : "smooth" });
    });
  }

  function parkGuides() {
    var build = document.getElementById("build");
    if (!build || !dangle || !buddy) return;
    var rect = build.getBoundingClientRect();
    var on = rect.top < window.innerHeight * 0.62 && rect.bottom > 140;
    dangle.classList.toggle("is-away", on);
    buddy.classList.toggle("is-away", on);
    if (on) buddy.style.transform = "";
  }

  window.addEventListener("scroll", function () {
    lastAt = Date.now();
    if (buddy && !buddy.classList.contains("is-away")) {
      buddy.classList.remove("is-asleep");
      if (!reduced) buddy.classList.add("is-walking");
      walkX = (walkX + 6) % 64;
      buddy.style.transform = "translateX(" + walkX + "px)";
      buddyLine.textContent = "this way!";
    }
    parkGuides();
  }, { passive: true });

  window.setInterval(function () {
    if (reduced || !buddy || buddy.classList.contains("is-away")) return;
    if (Date.now() - lastAt > 2400) {
      buddy.classList.add("is-asleep");
      buddy.classList.remove("is-walking");
      buddy.style.transform = "";
      buddyLine.textContent = "zzz";
    }
  }, 500);

  var stage = document.getElementById("play-stage");
  if (!stage) return;

  var GROUND = { city: 0.8, farm: 0.86, desert: 0.82, seaside: 0.9, forest: 0.9, night: 0.92 };
  var LAND_NAME = {
    city: "Main Street",
    farm: "Rolling Farmland",
    desert: "Canyon Country",
    seaside: "The Pier",
    forest: "Pine Peaks",
    night: "Rooftop Night"
  };
  var CAST = [
    ["rancher", "Rancher"],
    ["kid", "Kid"],
    ["cop", "Halt"],
    ["baker", "Baker"],
    ["grandma", "Purl"],
    ["shopkeeper", "Shop"],
    ["banker", "Banker"],
    ["lumberjack", "Jack"],
    ["inventor", "Inventor"],
    ["angler", "Angler"]
  ];
  var NAMES = {
    rancher: "The Rancher",
    kid: "Kite Kid",
    cop: "Officer Halt",
    baker: "The Baker",
    grandma: "Grandma Purl",
    shopkeeper: "The Shopkeeper",
    banker: "The Banker",
    lumberjack: "The Lumberjack",
    inventor: "The Inventor",
    angler: "The Angler",
    director: "The Director",
    kite: "a kite",
    balloon: "a balloon",
    rod: "a rod",
    hat: "a hat",
    sign: "a sign",
    bubble: "a speech bubble"
  };

  var land = "city";
  var snapOn = true;
  var selected = null;
  var zTop = 6;
  var empty = document.getElementById("play-empty");
  var rotateInput = document.getElementById("play-rotate");
  var lineInput = document.getElementById("play-line");
  var lineField = document.getElementById("play-line-field");
  var selectedLabel = document.getElementById("play-selected");

  CAST.forEach(function (pair) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "token";
    button.dataset.add = pair[0];
    button.innerHTML = '<img src="assets/characters/' + pair[0] + '.svg" alt=""><span>' + pair[1] + "</span>";
    document.getElementById("cast-tray").appendChild(button);
  });

  function setLand(id) {
    land = id;
    stage.dataset.land = id;
    stage.style.backgroundImage = "url('assets/landscapes/" + id + ".webp')";
    document.querySelectorAll(".land").forEach(function (button) {
      var on = button.dataset.land === id;
      button.classList.toggle("is-on", on);
      button.setAttribute("aria-pressed", on ? "true" : "false");
    });
    syncDark();
    if (snapOn) pieces().forEach(snapPiece);
    if (empty && !pieces().length) empty.textContent = "The " + LAND_NAME[id].toLowerCase() + " is empty. Drop someone in.";
  }

  function starsOn() {
    var button = document.querySelector('[data-sky="stars"]');
    return button && button.getAttribute("aria-pressed") === "true";
  }

  function syncDark() {
    stage.classList.toggle("is-dark", land === "night" || starsOn());
  }

  function pieces() {
    return Array.prototype.slice.call(stage.querySelectorAll(".piece"));
  }

  function propMarkup(kind) {
    if (kind === "kite") return '<svg viewBox="0 0 80 110" aria-hidden="true"><path d="M40 6 L74 48 L40 78 L6 48 Z" fill="#fff" stroke="#000" stroke-width="3"/><path d="M40 78 C36 90 44 100 32 108" fill="none" stroke="#000" stroke-width="3"/></svg>';
    if (kind === "balloon") return '<svg viewBox="0 0 70 110" aria-hidden="true"><ellipse cx="35" cy="32" rx="24" ry="28" fill="#fff" stroke="#000" stroke-width="3"/><path d="M35 60 L35 100" fill="none" stroke="#000" stroke-width="3"/></svg>';
    if (kind === "rod") return '<svg viewBox="0 0 120 40" aria-hidden="true"><path d="M6 30 C40 30 70 8 114 10" fill="none" stroke="#000" stroke-width="3"/><circle cx="114" cy="10" r="3" fill="#000"/></svg>';
    if (kind === "hat") return '<svg viewBox="0 0 90 40" aria-hidden="true"><path d="M8 28 H82 L70 28 C68 12 22 12 20 28 Z" fill="#d4d4d4" stroke="#000" stroke-width="3"/></svg>';
    if (kind === "director") return '<svg viewBox="0 0 80 120" aria-hidden="true"><circle cx="40" cy="28" r="16" fill="#fff" stroke="#000" stroke-width="3"/><path d="M24 22 H56 L50 10 H30 Z" fill="#000"/><path d="M40 44 V78 M40 56 H18 M40 56 H70 L78 48" fill="none" stroke="#000" stroke-width="3"/><path d="M28 78 L22 112 M52 78 L58 112" fill="none" stroke="#000" stroke-width="3"/></svg>';
    return "";
  }

  function addPiece(kind, x, y) {
    var piece = document.createElement("div");
    piece.className = "piece";
    piece.tabIndex = 0;
    piece.dataset.kind = (CAST.some(function (pair) { return pair[0] === kind; }) || kind === "director") ? (kind === "director" ? "secret" : "character") : (kind === "bubble" || kind === "sign" ? "text" : "prop");
    piece.dataset.id = kind;
    piece.dataset.rot = "0";
    piece.dataset.flip = "1";
    piece.dataset.label = NAMES[kind] || kind;
    piece.style.zIndex = String(++zTop);
    var widths = { bubble: "9rem", sign: "8rem", rod: "24%", balloon: "11%", kite: "13%", hat: "16%", director: "15%" };
    piece.style.width = widths[kind] || "20%";
    var inner = document.createElement("div");
    inner.className = "piece-bob";
    var flip = document.createElement("div");
    flip.className = "piece-flip";
    if (piece.dataset.kind === "character" || kind === "director") {
      if (kind === "director") flip.innerHTML = propMarkup("director");
      else {
        var img = document.createElement("img");
        img.src = "assets/characters/" + kind + ".svg";
        img.alt = NAMES[kind];
        flip.appendChild(img);
      }
    } else if (kind === "bubble") {
      flip.innerHTML = '<div class="bubble-body">Well, hello.</div>';
      piece.dataset.text = "Well, hello.";
    } else if (kind === "sign") {
      flip.innerHTML = '<div class="sign-board"><span class="sign-text">this way</span></div><div class="sign-pole"></div>';
      piece.dataset.text = "this way";
    } else {
      flip.innerHTML = propMarkup(kind);
    }
    inner.appendChild(flip);
    piece.appendChild(inner);
    var resize = document.createElement("button");
    resize.type = "button";
    resize.className = "grip grip-resize";
    resize.setAttribute("aria-label", "Resize");
    var turn = document.createElement("button");
    turn.type = "button";
    turn.className = "grip grip-turn";
    turn.setAttribute("aria-label", "Rotate");
    resize.addEventListener("keydown", function (event) {
      var width = piece.offsetWidth || 80;
      var next = width;
      if (event.key === "ArrowRight" || event.key === "ArrowUp") next = width + 12;
      else if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = Math.max(48, width - 12);
      else return;
      piece.style.width = next + "px";
      event.preventDefault();
      event.stopPropagation();
    });
    turn.addEventListener("keydown", function (event) {
      var rot = parseFloat(piece.dataset.rot || "0");
      if (event.key === "ArrowRight" || event.key === "ArrowUp") rot += 15;
      else if (event.key === "ArrowLeft" || event.key === "ArrowDown") rot -= 15;
      else return;
      piece.dataset.rot = String(rot);
      if (rotateInput) rotateInput.value = String(rot);
      applyTransform(piece);
      event.preventDefault();
      event.stopPropagation();
    });
    piece.appendChild(resize);
    piece.appendChild(turn);
    stage.appendChild(piece);
    var width = piece.offsetWidth || stage.clientWidth * 0.18;
    piece.style.left = Math.max(0, x - width / 2) + "px";
    piece.style.top = Math.max(0, y) + "px";
    wirePiece(piece);
    snapPiece(piece);
    var picture = piece.querySelector("img");
    if (picture && !picture.complete) {
      picture.addEventListener("load", function () { snapPiece(piece); });
    }
    select(piece);
    piece.classList.add("is-dropped");
    window.setTimeout(function () { piece.classList.remove("is-dropped"); }, 500);
    greet(piece);
    if (empty) empty.hidden = true;
    return piece;
  }

  function greet(piece) {
    if (piece.dataset.kind !== "character" && piece.dataset.kind !== "secret") return;
    var near = pieces().some(function (other) {
      if (other === piece || (other.dataset.kind !== "character" && other.dataset.kind !== "secret")) return false;
      var dx = other.offsetLeft - piece.offsetLeft;
      var dy = other.offsetTop - piece.offsetTop;
      return Math.hypot(dx, dy) < stage.clientWidth * 0.22;
    });
    say(piece, near ? "Oh. Hi." : quip(piece.dataset.id));
  }

  function snapPiece(piece) {
    if (!snapOn) return;
    if (piece.dataset.kind !== "character" && piece.dataset.kind !== "secret") return;
    var ground = (GROUND[land] || 0.85) * stage.clientHeight - piece.offsetHeight;
    piece.style.top = Math.max(0, ground) + "px";
  }

  function select(piece) {
    pieces().forEach(function (item) { item.classList.remove("is-selected"); });
    selected = piece;
    if (!piece) {
      selectedLabel.textContent = "Tap someone in the scene to nudge them.";
      lineField.hidden = true;
      return;
    }
    piece.classList.add("is-selected");
    selectedLabel.textContent = piece.dataset.label + ". Arrows nudge. Delete removes.";
    rotateInput.value = piece.dataset.rot || "0";
    var textual = piece.dataset.id === "bubble" || piece.dataset.id === "sign";
    lineField.hidden = !textual;
    if (textual) lineInput.value = piece.dataset.text || "";
    piece.focus();
  }

  function applyTransform(piece) {
    piece.style.transform = "rotate(" + (piece.dataset.rot || 0) + "deg)";
    var flip = piece.querySelector(".piece-flip");
    if (flip) flip.style.transform = "scaleX(" + (piece.dataset.flip || 1) + ")";
  }

  function wirePiece(piece) {
    piece.addEventListener("pointerdown", function (event) {
      if (event.target.closest(".grip")) return;
      select(piece);
      var startX = event.clientX;
      var startY = event.clientY;
      var origL = piece.offsetLeft;
      var origT = piece.offsetTop;
      piece.setPointerCapture(event.pointerId);
      function move(ev) {
        piece.style.left = origL + ev.clientX - startX + "px";
        piece.style.top = origT + ev.clientY - startY + "px";
      }
      function up() {
        piece.removeEventListener("pointermove", move);
        piece.removeEventListener("pointerup", up);
        snapPiece(piece);
        greet(piece);
      }
      piece.addEventListener("pointermove", move);
      piece.addEventListener("pointerup", up);
    });

    piece.querySelector(".grip-resize").addEventListener("pointerdown", function (event) {
      event.stopPropagation();
      select(piece);
      var startX = event.clientX;
      var orig = piece.offsetWidth;
      event.currentTarget.setPointerCapture(event.pointerId);
      function move(ev) {
        piece.style.width = Math.max(48, orig + ev.clientX - startX) + "px";
      }
      function up() {
        event.currentTarget.removeEventListener("pointermove", move);
        event.currentTarget.removeEventListener("pointerup", up);
        snapPiece(piece);
      }
      event.currentTarget.addEventListener("pointermove", move);
      event.currentTarget.addEventListener("pointerup", up);
    });

    piece.querySelector(".grip-turn").addEventListener("pointerdown", function (event) {
      event.stopPropagation();
      select(piece);
      var rect = piece.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      event.currentTarget.setPointerCapture(event.pointerId);
      function move(ev) {
        var angle = Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180 / Math.PI + 90;
        piece.dataset.rot = String(Math.round(angle));
        rotateInput.value = piece.dataset.rot;
        applyTransform(piece);
      }
      function up() {
        event.currentTarget.removeEventListener("pointermove", move);
        event.currentTarget.removeEventListener("pointerup", up);
      }
      event.currentTarget.addEventListener("pointermove", move);
      event.currentTarget.addEventListener("pointerup", up);
    });

    piece.addEventListener("keydown", function (event) {
      var step = event.shiftKey ? 24 : 8;
      if (event.key === "ArrowLeft") piece.style.left = piece.offsetLeft - step + "px";
      else if (event.key === "ArrowRight") piece.style.left = piece.offsetLeft + step + "px";
      else if (event.key === "ArrowUp") piece.style.top = piece.offsetTop - step + "px";
      else if (event.key === "ArrowDown") piece.style.top = piece.offsetTop + step + "px";
      else if (event.key === "Delete" || event.key === "Backspace") removePiece(piece);
      else if (event.key === "f" || event.key === "F") flipPiece(piece);
      else return;
      event.preventDefault();
    });
  }

  function flipPiece(piece) {
    piece.dataset.flip = piece.dataset.flip === "-1" ? "1" : "-1";
    applyTransform(piece);
  }

  function removePiece(piece) {
    if (selected === piece) select(null);
    piece.remove();
    if (empty) empty.hidden = pieces().length > 0;
  }

  function clearPieces() {
    pieces().forEach(function (piece) { piece.remove(); });
    select(null);
    if (empty) {
      empty.hidden = false;
      empty.textContent = "Cleared. The " + LAND_NAME[land].toLowerCase() + " is listening.";
    }
  }

  document.querySelectorAll(".land").forEach(function (button) {
    button.addEventListener("click", function () { setLand(button.dataset.land); });
  });

  document.querySelectorAll(".sky").forEach(function (button) {
    button.addEventListener("click", function () {
      var on = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed", on ? "true" : "false");
      var layer = stage.querySelector(".play-sky." + button.dataset.sky);
      if (layer) layer.hidden = !on;
      syncDark();
      announce(on ? button.textContent + " drifts in." : button.textContent + " lets up.");
    });
  });

  var suppressClick = false;
  document.querySelector(".play-tools").addEventListener("pointerdown", function (event) {
    var token = event.target.closest("[data-add]");
    if (!token || token.hidden) return;
    var id = token.dataset.add;
    var startX = event.clientX;
    var startY = event.clientY;
    var moved = false;
    var ghost = null;
    function move(ev) {
      if (!moved && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 6) return;
      moved = true;
      if (!ghost) {
        ghost = token.cloneNode(true);
        ghost.style.position = "fixed";
        ghost.style.zIndex = "40";
        ghost.style.pointerEvents = "none";
        ghost.style.width = "4.2rem";
        document.body.appendChild(ghost);
      }
      ghost.style.left = ev.clientX + 8 + "px";
      ghost.style.top = ev.clientY + 8 + "px";
    }
    function up(ev) {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", up);
      if (ghost) ghost.remove();
      var rect = stage.getBoundingClientRect();
      var inside = ev.clientX >= rect.left && ev.clientX <= rect.right && ev.clientY >= rect.top && ev.clientY <= rect.bottom;
      if (moved && inside) {
        suppressClick = true;
        addPiece(id, ev.clientX - rect.left, ev.clientY - rect.top);
      }
    }
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", up);
  });

  document.querySelector(".play-tools").addEventListener("click", function (event) {
    var token = event.target.closest("[data-add]");
    if (!token || token.hidden) return;
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    var rect = stage.getBoundingClientRect();
    var count = pieces().length;
    var high = token.dataset.add === "balloon" || token.dataset.add === "kite";
    addPiece(token.dataset.add, rect.width * (0.18 + (count % 4) * 0.22), rect.height * (high ? 0.16 : 0.34));
  });

  document.getElementById("play-clear").addEventListener("click", clearPieces);
  document.getElementById("play-snap").addEventListener("click", function () {
    snapOn = !snapOn;
    this.setAttribute("aria-pressed", snapOn ? "true" : "false");
    if (snapOn) pieces().forEach(snapPiece);
    announce(snapOn ? "Feet on the ground." : "Float if you must.");
  });

  rotateInput.addEventListener("input", function () {
    if (!selected) return;
    selected.dataset.rot = rotateInput.value;
    applyTransform(selected);
  });

  lineInput.addEventListener("input", function () {
    if (!selected) return;
    selected.dataset.text = lineInput.value;
    var board = selected.querySelector(".sign-text, .bubble-body");
    if (board) board.textContent = lineInput.value || "…";
  });

  document.getElementById("play-inspector").addEventListener("click", function (event) {
    var act = event.target.closest("[data-act]");
    if (!act || !selected) return;
    if (act.dataset.act === "flip") flipPiece(selected);
    if (act.dataset.act === "delete") removePiece(selected);
    if (act.dataset.act === "forward") selected.style.zIndex = String(++zTop);
    if (act.dataset.act === "back") selected.style.zIndex = String(Math.max(2, zTop - pieces().length));
  });

  document.getElementById("play-random").addEventListener("click", function () {
    var lands = Object.keys(LAND_NAME);
    setLand(lands[Math.floor(Math.random() * lands.length)]);
    clearPieces();
    var rect = stage.getBoundingClientRect();
    var count = 2 + Math.floor(Math.random() * 2);
    for (var i = 0; i < count; i += 1) {
      var id = CAST[Math.floor(Math.random() * CAST.length)][0];
      addPiece(id, rect.width * (0.18 + i * 0.28), rect.height * 0.4);
    }
    addPiece(Math.random() > 0.5 ? "kite" : "balloon", rect.width * 0.72, rect.height * 0.22);
    announce("A scene wandered in.");
  });

  document.getElementById("play-talk").addEventListener("click", function () {
    var cast = pieces().filter(function (piece) {
      return piece.dataset.kind === "character" || piece.dataset.kind === "secret";
    });
    if (cast.length < 2) {
      announce(cast.length === 1 ? "They need someone to answer." : "Nobody's here to talk.");
      if (cast[0]) say(cast[0], "Hello? Anyone?");
      return;
    }
    var a = cast[Math.floor(Math.random() * cast.length)];
    var b = cast.filter(function (piece) { return piece !== a; })[0];
    say(a, quip(a.dataset.id));
    window.setTimeout(function () { say(b, quip(b.dataset.id)); }, 700);
  });

  document.getElementById("play-run").addEventListener("click", function () {
    if (!pieces().length) {
      announce("Add someone before the scene can play.");
      return;
    }
    if (window.dvPlayShort) window.dvPlayShort();
    else announce("The short player is still loading.");
  });

  document.getElementById("play-send").addEventListener("click", function () {
    var cast = pieces().filter(function (piece) {
      return piece.dataset.kind === "character" || piece.dataset.kind === "secret";
    }).map(function (piece) { return piece.dataset.label; });
    var lines = pieces().filter(function (piece) { return piece.dataset.text; }).map(function (piece) {
      return piece.dataset.text;
    });
    var idea = "Scene on " + LAND_NAME[land] + ".";
    if (cast.length) idea += " With " + cast.join(", ") + ".";
    if (lines.length) idea += " Lines: " + lines.join(" / ") + ".";
    if (starsOn()) idea += " Stars overhead.";
    var rain = document.querySelector('[data-sky="rain"]');
    if (rain && rain.getAttribute("aria-pressed") === "true") idea += " Ink rain.";
    var field = document.getElementById("idea");
    var form = document.getElementById("idea-form");
    var thanks = document.getElementById("thanks");
    if (form) form.hidden = false;
    if (thanks) thanks.hidden = true;
    if (field) {
      field.value = idea;
      field.focus();
    }
    var suggest = document.getElementById("suggest");
    if (suggest) suggest.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
    announce("The idea is waiting in the suggestion box.");
  });

  document.getElementById("play-save").addEventListener("click", function () {
    exportPng();
  });

  var staple = document.getElementById("staple");
  if (staple) {
    staple.addEventListener("click", function () {
      unlockDirector();
      announce("The staple was a hinge.");
    });
  }

  function loadImage(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function svgUrl(markup) {
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(markup);
  }

  function drawCover(ctx, img, w, h) {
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

  function wrap(ctx, text, max) {
    var words = (text || "").split(/\s+/);
    var lines = [];
    var line = "";
    words.forEach(function (word) {
      var test = line ? line + " " + word : word;
      if (ctx.measureText(test).width > max && line) {
        lines.push(line);
        line = word;
      } else line = test;
    });
    if (line) lines.push(line);
    return lines.slice(0, 5);
  }

  function exportPng() {
    var width = 1600;
    var height = 900;
    var canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    var ctx = canvas.getContext("2d");
    var scale = width / stage.clientWidth;
    announce("Drawing the picture…");
    loadImage("assets/landscapes/" + land + ".png").then(function (bg) {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, width, height);
      if (bg) drawCover(ctx, bg, width, height);
      if (starsOn() || land === "night") {
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        if (land !== "night") ctx.fillRect(0, 0, width, height);
        if (starsOn()) {
          ctx.fillStyle = "#fff";
          for (var s = 0; s < 40; s += 1) {
            ctx.beginPath();
            ctx.arc((s * 97) % width, (s * 53) % (height * 0.6), s % 3 === 0 ? 2.2 : 1.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      var rainOn = document.querySelector('[data-sky="rain"]').getAttribute("aria-pressed") === "true";
      var snowOn = document.querySelector('[data-sky="snow"]').getAttribute("aria-pressed") === "true";
      if (rainOn) {
        ctx.strokeStyle = stage.classList.contains("is-dark") ? "#fff" : "#000";
        ctx.lineWidth = 2;
        for (var r = 0; r < 80; r += 1) {
          var rx = (r * 47) % width;
          var ry = (r * 71) % height;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx + 10, ry + 22);
          ctx.stroke();
        }
      }
      if (snowOn) {
        ctx.fillStyle = stage.classList.contains("is-dark") ? "#fff" : "#000";
        for (var n = 0; n < 50; n += 1) {
          ctx.beginPath();
          ctx.arc((n * 61) % width, (n * 43) % height, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      var ordered = pieces().sort(function (a, b) {
        return (parseInt(a.style.zIndex, 10) || 0) - (parseInt(b.style.zIndex, 10) || 0);
      });
      return Promise.all(ordered.map(function (piece) {
        return drawPiece(ctx, piece, scale);
      })).then(function () {
        ctx.fillStyle = "#000";
        ctx.font = "700 22px sans-serif";
        ctx.fillText("DESIGNED VISUALS", 36, height - 32);
        var link = document.createElement("a");
        link.href = canvas.toDataURL("image/png");
        link.download = "designed-visuals-scene.png";
        link.click();
        announce("Picture saved.");
      });
    }).catch(function () {
      announce("The picture didn't draw. Try again.");
    });
  }

  function drawPiece(ctx, piece, scale) {
    var x = piece.offsetLeft * scale;
    var y = piece.offsetTop * scale;
    var w = piece.offsetWidth * scale;
    var h = piece.offsetHeight * scale;
    var rot = (parseFloat(piece.dataset.rot) || 0) * Math.PI / 180;
    var flip = piece.dataset.flip === "-1" ? -1 : 1;
    var kind = piece.dataset.id;
    if (kind === "bubble" || kind === "sign") {
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(rot);
      ctx.scale(flip, 1);
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 4;
      roundRect(ctx, -w / 2, -h / 2, w, h * 0.72, kind === "sign" ? 4 : 24);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#000";
      ctx.font = "700 " + Math.max(16, w * 0.08) + "px sans-serif";
      var lines = wrap(ctx, piece.dataset.text || "", w * 0.8);
      lines.forEach(function (text, index) {
        ctx.fillText(text, -w * 0.4, -h * 0.2 + index * (w * 0.09));
      });
      ctx.restore();
      return Promise.resolve();
    }
    var src = (piece.dataset.kind === "character")
      ? "assets/characters/" + kind + ".svg"
      : svgUrl(propMarkup(kind));
    return loadImage(src).then(function (img) {
      if (!img) return;
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(rot);
      ctx.scale(flip, 1);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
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

  setLand("city");
  window.addEventListener("resize", function () {
    if (snapOn) pieces().forEach(snapPiece);
  });
})();
