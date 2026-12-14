(function () {
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(pointer: fine)").matches;
  var root = document.documentElement;
  var gate = document.getElementById("gate");
  var kid = document.getElementById("gate-kid");
  var header = document.querySelector(".site-header");
  var main = document.getElementById("content");
  var busy = false;

  function remember() {
    try { sessionStorage.setItem("dv-gate", "1"); } catch (err) { /* private mode */ }
  }

  function setInert(on) {
    if (header) header.inert = on;
    if (main) main.inert = on;
  }

  function finishGate() {
    root.classList.remove("is-gated");
    if (gate) gate.classList.remove("is-zoom", "is-reveal");
    setInert(false);
    remember();
    busy = false;
  }

  function enterSite(zoom) {
    if (busy) return;
    busy = true;
    var journey = document.getElementById("journey");
    if (!zoom || reduced) {
      if (gate) gate.classList.add("is-reveal");
      window.setTimeout(function () {
        if (journey) window.scrollTo(0, journey.offsetTop);
        finishGate();
      }, reduced ? 280 : 360);
      return;
    }
    gate.classList.add("is-zoom");
    window.setTimeout(function () {
      if (journey) window.scrollTo(0, journey.offsetTop);
      gate.classList.add("is-reveal");
    }, 1150);
    window.setTimeout(finishGate, 1600);
  }

  function showGate() {
    window.scrollTo(0, 0);
    setInert(true);
    if (gate) gate.classList.remove("is-zoom", "is-reveal");
    root.classList.add("is-gated");
    if (kid) kid.focus();
  }

  if (root.classList.contains("is-gated")) setInert(true);

  if (kid) {
    kid.addEventListener("click", function () { enterSite(true); });
    kid.addEventListener("mousemove", function (event) {
      if (reduced) return;
      var rect = kid.getBoundingClientRect();
      var dx = (event.clientX - (rect.left + rect.width * 0.5)) / rect.width;
      kid.style.setProperty("--glance", (Math.max(-1, Math.min(1, dx)) * 7) + "deg");
    });
  }

  var enter = document.querySelector(".gate-enter");
  if (enter) {
    enter.addEventListener("click", function (event) {
      event.preventDefault();
      enterSite(false);
      var journey = document.getElementById("journey");
      if (journey) window.scrollTo(0, journey.offsetTop);
    });
  }

  var brand = document.querySelector(".site-header .brand");
  if (brand && gate) {
    brand.addEventListener("click", function (event) {
      event.preventDefault();
      showGate();
    });
  }

  var ink = document.getElementById("ink");
  document.querySelectorAll(".site-header .nav a[href^='#']").forEach(function (link) {
    link.addEventListener("click", function (event) {
      if (reduced || !ink) return;
      var id = link.getAttribute("href");
      var target = document.querySelector(id);
      if (!target) return;
      event.preventDefault();
      ink.hidden = false;
      ink.classList.remove("is-on");
      void ink.offsetWidth;
      ink.classList.add("is-on");
      window.setTimeout(function () {
        var headerH = document.querySelector(".site-header").offsetHeight;
        var top = target.getBoundingClientRect().top + window.scrollY;
        if (id !== "#journey") top -= headerH;
        window.scrollTo(0, top);
      }, 230);
      window.setTimeout(function () {
        ink.classList.remove("is-on");
        ink.hidden = true;
      }, 640);
    });
  });

  var canvas = document.getElementById("pencil");
  if (canvas && fine && !reduced) {
    var ctx = canvas.getContext("2d");
    var points = [];
    var running = false;
    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);
    var last = null;
    window.addEventListener("pointermove", function (event) {
      if (event.pointerType && event.pointerType !== "mouse") return;
      if (last && Math.hypot(event.clientX - last.x, event.clientY - last.y) < 8) return;
      last = { x: event.clientX, y: event.clientY };
      points.push({ x: event.clientX, y: event.clientY, a: 0.45 });
      if (points.length > 36) points.shift();
      if (!running) {
        running = true;
        drawTrail();
      }
    }, { passive: true });
    function drawTrail() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      var alive = false;
      points.forEach(function (point) {
        point.a -= 0.035;
        if (point.a <= 0) return;
        alive = true;
        ctx.fillStyle = "rgba(255,255,255," + point.a + ")";
        ctx.beginPath();
        ctx.arc(point.x, point.y, 1.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0," + point.a + ")";
        ctx.lineWidth = 0.6;
        ctx.stroke();
      });
      points = points.filter(function (point) { return point.a > 0; });
      if (alive) requestAnimationFrame(drawTrail);
      else {
        running = false;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
  }
})();
