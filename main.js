(function () {
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mobileQuery = window.matchMedia("(max-width: 760px)");
  var root = document.documentElement;

  function setVH() {
    root.style.setProperty("--vh", window.innerHeight + "px");
  }

  setVH();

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
  if (journey) initJourney(journey);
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
        var list = visibleScenes();
        var index = Number(button.getAttribute("data-i"));
        if (!list.length || index < 0 || index >= list.length) return;
        var scrollable = section.offsetHeight - window.innerHeight;
        var top = section.offsetTop + ((index + 0.02) / list.length) * scrollable;
        window.scrollTo({ top: top, behavior: reduced ? "auto" : "smooth" });
      });
    });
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
    var fade = 0.14;
    var dominant = index;
    var best = -1;

    var stage = journey.querySelector(".stage");
    var stageRect = stage.getBoundingClientRect();
    var inView = stageRect.top < window.innerHeight * 0.45 && stageRect.bottom > window.innerHeight * 0.55;

    scenes.forEach(function (scene, i) {
      var opacity = 0;
      if (reduced) {
        opacity = i === index ? 1 : 0;
      } else if (i === index) {
        opacity = 1;
        if (i < count - 1) {
          var out = (local - (1 - fade)) / fade;
          if (out > 0) opacity = 1 - smooth(out);
        }
      } else if (i === index + 1) {
        var inn = (local - (1 - fade)) / fade;
        if (inn > 0) opacity = smooth(Math.min(inn, 1));
      }
      scene.style.setProperty("--fade", String(opacity));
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

      if (!idea) {
        error.textContent = "Add the idea first.";
        error.hidden = false;
        form.querySelector("#idea").focus();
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
          form.hidden = true;
          thanks.hidden = false;
          thanks.focus();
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
