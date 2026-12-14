(function () {
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;
  var iris = document.createElement("div");
  iris.id = "iris";
  iris.className = "iris";
  iris.hidden = true;
  iris.setAttribute("aria-hidden", "true");
  document.body.appendChild(iris);
  var busy = false;

  function pointOf(el) {
    if (!el || !el.getBoundingClientRect) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    var rect = el.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }

  function place(dot) {
    iris.style.setProperty("--ix", dot.x + "px");
    iris.style.setProperty("--iy", dot.y + "px");
  }

  function wait(ms) {
    return new Promise(function (resolve) { window.setTimeout(resolve, ms); });
  }

  function play(origin, atCover) {
    if (busy) return Promise.resolve();
    busy = true;
    var dot = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    place(dot);
    iris.hidden = false;
    root.classList.add("is-iris");
    if (reduced || root.classList.contains("is-paused")) {
      iris.className = "iris is-fade";
      return wait(20).then(function () {
        iris.classList.add("is-faded");
        return wait(280);
      }).then(function () {
        if (atCover) atCover();
        return wait(40);
      }).then(function () {
        iris.classList.remove("is-faded");
        return wait(280);
      }).then(function () {
        iris.hidden = true;
        iris.className = "iris";
        root.classList.remove("is-iris");
        busy = false;
      });
    }
    iris.className = "iris is-dot";
    return wait(30).then(function () {
      iris.classList.add("is-covered");
      return wait(1080);
    }).then(function () {
      iris.className = "iris is-hold";
      var job = atCover ? atCover() : null;
      return Promise.resolve(job);
    }).then(function () {
      return wait(40);
    }).then(function () {
      iris.style.transition = "none";
      iris.className = "iris is-hole";
      void iris.offsetWidth;
      return wait(48);
    }).then(function () {
      iris.style.transition = "";
      iris.classList.add("is-open");
      return wait(1160);
    }).then(function () {
      iris.hidden = true;
      iris.className = "iris";
      root.classList.remove("is-iris");
      busy = false;
    });
  }

  window.DVIris = {
    play: play,
    busy: function () { return busy; }
  };
})();
