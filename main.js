(function () {
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mobileQuery = window.matchMedia("(max-width: 760px)");
  var root = document.documentElement;

  function setVH() {
    root.style.setProperty("--vh", window.innerHeight + "px");
  }

  setVH();

  var bar = document.querySelector(".site-header .bar");
  if (bar && !document.getElementById("motion-toggle")) {
    var motionBtn = document.createElement("button");
    motionBtn.type = "button";
    motionBtn.className = "motion-toggle";
    motionBtn.id = "motion-toggle";
    function paintMotion(paused) {
      root.classList.toggle("is-paused", paused);
      motionBtn.setAttribute("aria-pressed", paused ? "true" : "false");
      motionBtn.textContent = paused ? "Play motion" : "Pause motion";
    }
    paintMotion(reduced);
    if (reduced) {
      motionBtn.textContent = "Motion reduced";
      motionBtn.setAttribute("aria-disabled", "true");
      motionBtn.title = "Animations stay off because this browser asked for reduced motion.";
    }
    motionBtn.addEventListener("click", function () {
      if (reduced) return;
      paintMotion(!root.classList.contains("is-paused"));
      document.dispatchEvent(new CustomEvent("dv-motion"));
    });
    bar.appendChild(motionBtn);
  }

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("primary-nav");

  function closeNav() {
    if (!toggle || !nav) return;
    nav.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.textContent = "Menu";
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.textContent = open ? "Close" : "Menu";
    });
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeNav();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeNav();
    });
  }

  var journey = document.getElementById("journey");
  initDialog();
  initForm();

  var resizeTimer = 0;
  window.addEventListener("resize", function () {
    setVH();
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      if (journey) {
        layoutAll();
        update();
      }
    }, 80);
  });

  function visibleScenes() {
    return Array.prototype.filter.call(journey.querySelectorAll(".scene"), function (scene) {
      return getComputedStyle(scene).display !== "none";
    });
  }

  var scenes = [];
  var announcer = document.getElementById("scene-announcer");
  var bar = document.getElementById("scene-progress");
  var lastAnnounced = "";
  var nextBtn = null;
  var stepping = false;

  var WIPES = {
    "city>farm": "truck",
    "farm>desert": "kite",
    "desert>seaside": "lasso",
    "seaside>forest": "reel",
    "forest>night": "chop"
  };
  var WIPE_LABEL = {
    truck: "A truck drives across and wipes into the next scene.",
    kite: "Kite Kid is pulled across, and Grandma Purl floats up on a balloon.",
    lasso: "The Rancher's rope yanks the next scene in.",
    reel: "The Angler reels the next scene in like a fish.",
    chop: "The Lumberjack fells a tree, and the moon is hung for night."
  };
  var WIPE_HTML = {
    truck: '<svg class="truck" viewBox="0 0 170 80" aria-hidden="true"><rect x="8" y="22" width="92" height="34" fill="#fff" stroke="#000" stroke-width="3"/><path d="M100 30 H132 L156 46 V56 H100 Z" fill="#fff" stroke="#000" stroke-width="3"/><circle cx="38" cy="60" r="11" fill="#fff" stroke="#000" stroke-width="3"/><circle cx="126" cy="60" r="11" fill="#fff" stroke="#000" stroke-width="3"/></svg>',
    kite: '<svg class="kite-fly" viewBox="0 0 90 120" aria-hidden="true"><path d="M45 6 L84 48 L45 78 L6 48 Z" fill="#fff" stroke="#000" stroke-width="3"/><path d="M45 78 C34 96 58 108 36 118" fill="none" stroke="#000" stroke-width="3"/><circle cx="28" cy="108" r="7" fill="#fff" stroke="#000" stroke-width="3"/></svg><svg class="gram-float" viewBox="0 0 80 170" aria-hidden="true"><circle cx="40" cy="26" r="22" fill="#fff" stroke="#000" stroke-width="3"/><path d="M40 48 V86" stroke="#000" stroke-width="2"/><circle cx="40" cy="100" r="16" fill="#fff" stroke="#000" stroke-width="3"/><path d="M40 116 V150 M24 132 H56 M28 150 L40 128 L52 150" fill="none" stroke="#000" stroke-width="3"/></svg>',
    lasso: '<svg class="lasso" viewBox="0 0 200 80" aria-hidden="true"><path d="M8 40 H70" fill="none" stroke="#000" stroke-width="3"/><ellipse cx="130" cy="40" rx="58" ry="28" fill="none" stroke="#000" stroke-width="3"/></svg>',
    reel: '<span class="reel-line"></span><svg class="reel-fish" viewBox="0 0 90 40" aria-hidden="true"><ellipse cx="40" cy="20" rx="28" ry="14" fill="#fff" stroke="#000" stroke-width="3"/><path d="M68 20 L86 8 V32 Z" fill="#fff" stroke="#000" stroke-width="3"/></svg>',
    chop: '<svg class="tree" viewBox="0 0 90 150" aria-hidden="true"><path d="M45 6 L82 78 H8 Z" fill="#fff" stroke="#000" stroke-width="3"/><rect x="38" y="78" width="14" height="62" fill="#fff" stroke="#000" stroke-width="3"/></svg><span class="moon"></span>'
  };

  if (journey) initJourney(journey);

  function landId(scene) {
    var bg = scene && scene.querySelector(".scene-bg");
    var src = bg ? (bg.getAttribute("src") || "") : "";
    if (src.indexOf("farm") !== -1) return "farm";
    if (src.indexOf("city") !== -1) return "city";
    if (src.indexOf("desert") !== -1) return "desert";
    if (src.indexOf("seaside") !== -1) return "seaside";
    if (src.indexOf("forest") !== -1) return "forest";
    if (src.indexOf("night") !== -1) return "night";
    return "";
  }

  function ensureWipe() {
    if (wipeEl || !journey) return;
    var stage = journey.querySelector(".stage");
    if (!stage) return;
    wipeEl = document.createElement("div");
    wipeEl.className = "wipe";
    wipeEl.id = "scene-wipe";
    wipeEl.hidden = true;
    wipeEl.setAttribute("aria-hidden", "true");
    stage.appendChild(wipeEl);
  }

  function applyWipe(outScene, inScene, type, t) {
    ensureWipe();
    scenes.forEach(function (scene) {
      scene.style.clipPath = "";
      scene.style.transform = "";
    });
    if (!wipeEl) return;
    if (!type || reduced) {
      wipeEl.hidden = true;
      if (!type) lastWipe = "";
      return;
    }
    if (wipeEl.dataset.type !== type) {
      wipeEl.dataset.type = type;
      wipeEl.innerHTML = WIPE_HTML[type] || "";
    }
    wipeEl.hidden = false;
    wipeEl.style.setProperty("--t", String(t));
    if (type === "truck" && inScene) {
      inScene.style.clipPath = "inset(0 " + ((1 - t) * 100).toFixed(2) + "% 0 0)";
      if (outScene) outScene.style.setProperty("--fade", "1");
      inScene.style.setProperty("--fade", "1");
    } else if (type === "kite" && inScene) {
      inScene.style.transform = "translateY(" + ((1 - t) * 28).toFixed(2) + "%)";
      if (outScene) outScene.style.setProperty("--fade", "1");
      inScene.style.setProperty("--fade", String(Math.min(1, 0.35 + t)));
    } else if (type === "lasso" && inScene) {
      inScene.style.transform = "translateX(" + ((1 - t) * 72).toFixed(2) + "%)";
      if (outScene) outScene.style.setProperty("--fade", "1");
      inScene.style.setProperty("--fade", "1");
    } else if (type === "reel" && inScene) {
      var scale = 0.28 + t * 0.72;
      inScene.style.transform = "translate(" + ((1 - t) * 46).toFixed(2) + "%, " + ((1 - t) * -8).toFixed(2) + "%) scale(" + scale.toFixed(3) + ")";
      inScene.style.transformOrigin = "80% 70%";
      if (outScene) outScene.style.setProperty("--fade", "1");
      inScene.style.setProperty("--fade", "1");
    } else if (type === "chop") {
      if (outScene) outScene.style.setProperty("--fade", String(1 - t * 0.85));
      if (inScene) inScene.style.setProperty("--fade", String(Math.min(1, t + 0.05)));
    }
    if (type !== lastWipe && announcer) {
      lastWipe = type;
      announcer.textContent = WIPE_LABEL[type] || "";
    }
  }

  function initJourney(section) {
    scenes = visibleScenes();
    layoutAll();
    update();
    mobileQuery.addEventListener("change", function () {
      scenes = visibleScenes();
      layoutAll();
      update();
    });

    var ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        update();
        ticking = false;
      });
    }, { passive: true });

    section.querySelectorAll(".scene-bg").forEach(function (img) {
      img.addEventListener("load", function () {
        layoutAll();
        update();
      });
    });

    section.querySelectorAll(".dots button").forEach(function (button) {
      button.addEventListener("click", function () {
        jumpScene(Number(button.getAttribute("data-i")), button);
      });
    });

    var stageEl = section.querySelector(".stage");
    if (stageEl && !document.getElementById("scene-next")) {
      nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.id = "scene-next";
      nextBtn.className = "scene-next";
      nextBtn.innerHTML = '<span class="sr-only">Next scene</span>';
      nextBtn.addEventListener("click", function () { stepScene(1, nextBtn); });
      stageEl.appendChild(nextBtn);
      stageEl.addEventListener("wheel", function (event) {
        var rect = stageEl.getBoundingClientRect();
        if (rect.top > 40 || rect.bottom < window.innerHeight * 0.55) return;
        if (Math.abs(event.deltaY) < 16) return;
        event.preventDefault();
        stepScene(event.deltaY > 0 ? 1 : -1, nextBtn);
      }, { passive: false });
      var touchY = 0;
      stageEl.addEventListener("touchstart", function (event) {
        touchY = event.changedTouches[0].clientY;
      }, { passive: true });
      stageEl.addEventListener("touchend", function (event) {
        var dy = touchY - event.changedTouches[0].clientY;
        if (Math.abs(dy) < 48) return;
        stepScene(dy > 0 ? 1 : -1, nextBtn);
      }, { passive: true });
    }
    document.addEventListener("keydown", function (event) {
      if (!stageEl) return;
      var tag = event.target && event.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (event.key !== "ArrowDown" && event.key !== "ArrowRight" && event.key !== "ArrowUp" && event.key !== "ArrowLeft") return;
      var rect = stageEl.getBoundingClientRect();
      if (rect.bottom < 80 || rect.top > window.innerHeight * 0.8) return;
      event.preventDefault();
      stepScene(event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : -1, nextBtn);
    });
  }

  function currentIndex() {
    scenes = visibleScenes();
    if (!scenes.length || !journey) return 0;
    var scrollable = journey.offsetHeight - window.innerHeight;
    var scrolled = Math.min(Math.max(-journey.getBoundingClientRect().top, 0), Math.max(scrollable, 0));
    return Math.min(scenes.length - 1, Math.floor((scrolled / Math.max(scrollable, 1)) * scenes.length));
  }

  function sceneTop(index) {
    var scrollable = journey.offsetHeight - window.innerHeight;
    return journey.offsetTop + ((index + 0.02) / Math.max(scenes.length, 1)) * Math.max(scrollable, 0);
  }

  function jumpScene(index, origin) {
    scenes = visibleScenes();
    if (!scenes.length || index < 0 || index >= scenes.length) return;
    if (index === currentIndex()) return;
    if (stepping || (window.DVIris && window.DVIris.busy())) return;
    function go() {
      document.documentElement.style.scrollBehavior = "auto";
      window.scrollTo(0, sceneTop(index));
      update();
      var scene = scenes[index];
      return new Promise(function (resolve) {
        var tries = 0;
        function ready() {
          tries += 1;
          var bg = scene.querySelector(".scene-bg");
          var actors = scene.querySelectorAll(".actor");
          var ok = !bg || bg.complete;
          for (var i = 0; i < actors.length && ok; i++) {
            var img = actors[i].querySelector(".strip-a");
            if (!img || !img.complete || !img.naturalWidth) ok = false;
          }
          if (ok || tries > 45) requestAnimationFrame(function () { requestAnimationFrame(resolve); });
          else window.setTimeout(ready, 16);
        }
        requestAnimationFrame(ready);
      });
    }
    if (!window.DVIris) {
      go();
      return;
    }
    stepping = true;
    window.DVIris.play(origin || nextBtn, go).then(function () { stepping = false; });
  }

  function stepScene(dir, origin) {
    var index = currentIndex();
    var next = index + dir;
    if (next < 0) return;
    if (next >= scenes.length) next = 0;
    jumpScene(next, origin);
  }

  function layoutAll() {
    scenes = visibleScenes();
    var stage = journey.querySelector(".stage");
    if (!stage) return;
    var rect = stage.getBoundingClientRect();
    var width = rect.width || window.innerWidth;
    var height = rect.height || window.innerHeight;
    scenes.forEach(function (scene) {
      layoutScene(scene, width, height);
    });
  }

  function layoutScene(scene, width, height) {
    var img = scene.querySelector(".scene-bg");
    if (!img || !img.naturalWidth) return;
    var wide = scene.getAttribute("data-wide") === "true";
    var cover = Math.max(width / img.naturalWidth, height / img.naturalHeight);
    var scale = wide ? height / img.naturalHeight : cover * 1.08;
    var dw = img.naturalWidth * scale;
    var dh = img.naturalHeight * scale;
    if (wide && dw < width) {
      scale = width / img.naturalWidth;
      dw = width;
      dh = img.naturalHeight * scale;
    }
    img.style.width = dw + "px";
    img.style.height = dh + "px";
    var left = wide ? 0 : (width - dw) / 2;
    var top = (height - dh) / 2;
    img.dataset.baseLeft = String(left);
    img.dataset.baseTop = String(top);
    img.dataset.extraX = String(Math.max(0, dw - width));
    img.dataset.extraY = String(Math.max(0, dh - height));
    img.style.left = left + "px";
    img.style.top = top + "px";
    var ground = parseFloat(scene.getAttribute("data-ground"));
    var feet = top + ground * dh;
    scene.style.setProperty("--ground", (feet / height) * 100 + "%");
  }

  function smooth(t) {
    var x = Math.min(1, Math.max(0, t));
    return x * x * (3 - 2 * x);
  }

  function update() {
    scenes = visibleScenes();
    var count = scenes.length;
    if (!count) return;
    var rect = journey.getBoundingClientRect();
    var scrollable = journey.offsetHeight - window.innerHeight;
    var scrolled = Math.min(Math.max(-rect.top, 0), Math.max(scrollable, 0));
    var progress = scrollable <= 0 ? 0 : scrolled / scrollable;
    var scaled = progress * count;
    var index = Math.min(count - 1, Math.floor(scaled));
    var local = scaled - index;
    if (progress >= 1) {
      index = count - 1;
      local = 1;
    }
    var dominant = index;
    var best = -1;

    var stage = journey.querySelector(".stage");
    var stageRect = stage.getBoundingClientRect();
    var inView = stageRect.top < window.innerHeight * 0.45 && stageRect.bottom > window.innerHeight * 0.55;

    scenes.forEach(function (scene, i) {
      var opacity = i === index ? 1 : 0;
      scene.style.setProperty("--fade", String(opacity));
      scene.style.clipPath = "";
      scene.style.transform = "";
      var active = opacity > 0.42 && inView;
      if (active !== scene.classList.contains("is-active")) {
        scene.classList.toggle("is-active", active);
      }
      if (opacity > best) {
        best = opacity;
        dominant = i;
      }
      var img = scene.querySelector(".scene-bg");
      if (!img || reduced) {
        if (img) img.style.transform = "none";
        return;
      }
      var sceneLocal = i === index ? local : i === index + 1 ? 0 : 0.5;
      var extraX = parseFloat(img.dataset.extraX || "0");
      var extraY = parseFloat(img.dataset.extraY || "0");
      var wide = scene.getAttribute("data-wide") === "true";
      var px = wide ? -Math.min(extraX, extraX * 0.22) * sceneLocal : 0;
      var py = wide ? 0 : (sceneLocal - 0.5) * Math.min(28, extraY * 0.45);
      img.style.transform = "translate3d(" + px.toFixed(2) + "px," + py.toFixed(2) + "px,0)";
    });

    scenes.forEach(function (scene, i) {
      scene.classList.toggle("is-caption", i === dominant);
    });
    var current = scenes[dominant];
    var dotColor = current && current.classList.contains("scene-dark") ? "#fff" : "#000";
    document.querySelectorAll(".dots").forEach(function (list) {
      list.style.color = dotColor;
      if (getComputedStyle(list).display === "none") return;
      list.querySelectorAll("button").forEach(function (button, i) {
        if (i === dominant) button.setAttribute("aria-current", "true");
        else button.removeAttribute("aria-current");
      });
    });

    if (bar && current) {
      var pct = Math.round(progress * 100);
      bar.style.transform = "scaleX(" + progress + ")";
      bar.classList.toggle("scene-dark-bar", current.classList.contains("scene-dark"));
      bar.setAttribute("aria-valuenow", String(pct));
    }

    if (announcer && current && inView) {
      var text = current.getAttribute("data-announce") || "";
      if (text && text !== lastAnnounced) {
        lastAnnounced = text;
        announcer.textContent = text;
      }
    }
    if (nextBtn) {
      var upcoming = index < count - 1 ? scenes[index + 1] : scenes[0];
      var label = upcoming ? (upcoming.getAttribute("data-announce") || "Next scene") : "Next scene";
      nextBtn.querySelector(".sr-only").textContent = index < count - 1 ? "Next scene. " + label : "Back to the first scene. " + label;
      nextBtn.classList.toggle("is-light", !!(current && current.classList.contains("scene-dark")));
    }
  }

  function initDialog() {
    var dialog = document.getElementById("character-dialog");
    if (!dialog) return;
    var figure = document.getElementById("dialog-figure");
    var nameEl = document.getElementById("dialog-name");
    var actionEl = document.getElementById("dialog-action");
    var bioEl = document.getElementById("dialog-bio");
    var placeEl = document.getElementById("dialog-place");

    document.querySelectorAll(".cast button").forEach(function (button) {
      button.addEventListener("click", function () {
        figure.src = button.getAttribute("data-full");
        figure.alt = button.getAttribute("data-alt") || button.getAttribute("data-name");
        nameEl.textContent = button.getAttribute("data-name");
        actionEl.textContent = button.getAttribute("data-action");
        bioEl.textContent = button.getAttribute("data-bio");
        placeEl.textContent = button.getAttribute("data-place");
        if (typeof dialog.showModal === "function") dialog.showModal();
        else dialog.setAttribute("open", "");
      });
    });

    dialog.querySelector(".dialog-close").addEventListener("click", function () {
      dialog.close();
    });

    dialog.addEventListener("click", function (event) {
      var rect = dialog.getBoundingClientRect();
      var inside = event.clientX >= rect.left && event.clientX <= rect.right &&
        event.clientY >= rect.top && event.clientY <= rect.bottom;
      if (!inside) dialog.close();
    });
  }

  function initForm() {
    var form = document.getElementById("idea-form");
    if (!form) return;
    var thanks = document.getElementById("thanks");
    var error = document.getElementById("form-error");
    var button = form.querySelector("button[type='submit']");

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      error.hidden = true;
      var data = new FormData(form);
      var honey = (data.get("_honey") || "").toString().trim();
      var idea = (data.get("idea") || "").toString().trim();
      var name = (data.get("name") || "").toString().trim();
      var email = (data.get("email") || "").toString().trim();

      form.querySelectorAll("[aria-invalid]").forEach(function (field) {
        field.removeAttribute("aria-invalid");
      });
      if (!idea) {
        error.textContent = "Add the idea first.";
        error.hidden = false;
        var ideaField = form.querySelector("#idea");
        ideaField.setAttribute("aria-invalid", "true");
        ideaField.focus();
        return;
      }
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        error.textContent = "That email does not look complete. Use name@example.com, or leave it blank.";
        error.hidden = false;
        var emailField = form.querySelector("#email");
        emailField.setAttribute("aria-invalid", "true");
        emailField.focus();
        return;
      }

      if (honey) {
        form.hidden = true;
        thanks.hidden = false;
        return;
      }

      var payload = {
        idea: idea,
        _subject: "Video idea for Designed Visuals",
        _template: "table",
        _captcha: "false"
      };
      if (name) payload.name = name;
      if (email) {
        payload.email = email;
        payload._replyto = email;
      }

      button.disabled = true;
      fetch(form.action.replace("formsubmit.co/", "formsubmit.co/ajax/"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify(payload)
      }).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (body) {
          return { ok: response.ok, body: body };
        });
      }).then(function (result) {
        var message = (result.body && result.body.message) || "";
        var success = result.body && (result.body.success === true || result.body.success === "true");
        var pending = /activat/i.test(message);
        if ((success && result.ok) || pending) {
          var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          var plane = document.getElementById("paper-plane");
          function showThanks() {
            form.classList.remove("is-folding");
            form.hidden = true;
            thanks.hidden = false;
            thanks.focus();
          }
          if (reducedMotion || !plane) {
            showThanks();
            return;
          }
          form.classList.add("is-folding");
          plane.hidden = false;
          plane.classList.add("is-flying");
          window.setTimeout(function () {
            plane.classList.remove("is-flying");
            plane.hidden = true;
            showThanks();
          }, 900);
          return;
        }
        throw new Error(message || "send failed");
      }).catch(function () {
        error.innerHTML = 'That did not send. Email the idea to <a href="mailto:designedvisualsteam@gmail.com">designedvisualsteam@gmail.com</a>.';
        error.hidden = false;
      }).then(function () {
        button.disabled = false;
      });
    });
  }

  window.addEventListener("load", function () {
    if (journey) {
      layoutAll();
      update();
    }
  });
})();
