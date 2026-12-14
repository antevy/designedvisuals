(function () {
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var director = window.DVDirector;
  var root = document.getElementById("build");
  if (!director || !root) return;

  var picked = [];
  var land = "";
  var story = "surprise";
  var seed = 1;
  var status = document.getElementById("play-status");

  function say(text) {
    if (status) status.textContent = text;
  }

  function cardPressed() {
    root.querySelectorAll("[data-cast]").forEach(function (button) {
      var on = picked.indexOf(button.getAttribute("data-cast")) !== -1;
      button.setAttribute("aria-pressed", on ? "true" : "false");
      button.classList.toggle("is-on", on);
    });
    var make = document.getElementById("play-make");
    if (make) make.disabled = picked.length < 2;
    say(picked.length < 2 ? "Pick two or three characters." : picked.length + " characters ready.");
  }

  root.querySelectorAll("[data-cast]").forEach(function (button) {
    button.addEventListener("click", function () {
      var id = button.getAttribute("data-cast");
      var index = picked.indexOf(id);
      if (index !== -1) picked.splice(index, 1);
      else if (picked.length >= 3) {
        say("Three is the whole picture. Unpick one first.");
        return;
      } else picked.push(id);
      cardPressed();
    });
  });

  root.querySelectorAll("[data-land]").forEach(function (button) {
    button.addEventListener("click", function () {
      land = button.getAttribute("data-land") || "";
      root.querySelectorAll("[data-land]").forEach(function (other) {
        var on = other === button;
        other.setAttribute("aria-pressed", on ? "true" : "false");
        other.classList.toggle("is-on", on);
      });
    });
  });

  root.querySelectorAll("[data-story]").forEach(function (button) {
    button.addEventListener("click", function () {
      story = button.getAttribute("data-story") || "surprise";
      root.querySelectorAll("[data-story]").forEach(function (other) {
        var on = other === button;
        other.setAttribute("aria-pressed", on ? "true" : "false");
        other.classList.toggle("is-on", on);
      });
    });
  });

  function plan() {
    return director.direct({ ids: picked.slice(), land: land, story: story, seed: seed });
  }

  function show(next) {
    var loader = document.getElementById("play-directing");
    if (loader) {
      loader.hidden = false;
      say("Directing…");
    }
    window.setTimeout(function () {
      if (loader) loader.hidden = true;
      if (window.dvPlayPlan) window.dvPlayPlan(next);
      else say("The player is not ready.");
    }, reduced ? 200 : 900);
  }

  var make = document.getElementById("play-make");
  if (make) {
    make.addEventListener("click", function () {
      if (picked.length < 2) return;
      seed = (Date.now() % 100000) + 1;
      show(plan());
    });
  }

  window.DVRemix = function () {
    seed = (seed + 17) >>> 0;
    if (!seed) seed = 1;
    return plan();
  };

  cardPressed();
})();
