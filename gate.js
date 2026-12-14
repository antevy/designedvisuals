(function () {
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(pointer: fine)").matches;
  var root = document.documentElement;
  var gate = document.getElementById("gate");
  var stage = document.getElementById("gate-stage");
  var scene = document.getElementById("gate-scene");
  var head = document.getElementById("gate-head");
  var hint = document.getElementById("gate-hint");
  var hmm = document.getElementById("gate-hmm");
  var nameEl = document.getElementById("gate-name");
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

  var CAST = [
    ["rancher", "The Rancher"],
    ["kid", "Kite Kid"],
    ["cop", "Officer Halt"],
    ["baker", "The Baker"],
    ["grandma", "Grandma Purl"],
    ["shopkeeper", "The Shopkeeper"],
    ["banker", "The Banker"],
    ["lumberjack", "The Lumberjack"],
    ["inventor", "The Inventor"],
    ["angler", "The Angler"]
  ];

  var LETTERS = [
    { id: "D1", x: 14, y: 14, w: 134, h: 270 },
    { id: "E1", x: 148, y: 14, w: 100, h: 270 },
    { id: "S1", x: 248, y: 14, w: 100, h: 270 },
    { id: "I1", x: 348, y: 14, w: 52, h: 270 },
    { id: "G", x: 400, y: 14, w: 112, h: 270 },
    { id: "N", x: 512, y: 14, w: 124, h: 270 },
    { id: "E2", x: 636, y: 14, w: 94, h: 270 },
    { id: "D2", x: 730, y: 14, w: 126, h: 270 },
    { id: "V", x: 16, y: 288, w: 156, h: 292 },
    { id: "I2", x: 172, y: 288, w: 64, h: 292 },
    { id: "S2", x: 236, y: 288, w: 118, h: 292 },
    { id: "U", x: 354, y: 288, w: 70, h: 292 },
    { id: "A", x: 424, y: 288, w: 184, h: 292 },
    { id: "L", x: 608, y: 288, w: 74, h: 292 },
    { id: "S3", x: 682, y: 288, w: 166, h: 292 }
  ];
  var WORD = { x: 0.5, y: 17, w: 99, h: 79 };
  var TOP = { D1: 1, E1: 1, S1: 1, I1: 1, G: 1, N: 1, E2: 1, D2: 1 };
  var BOX = {};
  LETTERS.forEach(function (L) {
    var left = WORD.x + (L.x / 863) * WORD.w;
    var top = WORD.y + (L.y / 591) * WORD.h;
    var width = (L.w / 863) * WORD.w;
    var height = (L.h / 591) * WORD.h;
    BOX[L.id] = { left: left, top: top, w: width, h: height, cx: left + width / 2, cy: top + height / 2, right: left + width, bottom: top + height };
  });

  function face(back, front) {
    return '<svg viewBox="0 0 80 98">' + (back || "") +
      '<circle cx="40" cy="62" r="28" fill="#fff" stroke="#000" stroke-width="3"/>' +
      '<path d="M24 58 Q31 51 37 58" fill="none" stroke="#000" stroke-width="2.5" stroke-linecap="round"/>' +
      '<path d="M43 58 Q49 51 56 58" fill="none" stroke="#000" stroke-width="2.5" stroke-linecap="round"/>' +
      '<path d="M30 74 Q40 81 50 74" fill="none" stroke="#000" stroke-width="2.5" stroke-linecap="round"/>' +
      (front || "") + "</svg>";
  }

  var HEADS = {
    baker: face(
      '<path d="M14 58 Q18 28 40 26 Q62 28 66 58 Q58 48 40 48 Q22 48 14 58" fill="#d4d4d4" stroke="#000" stroke-width="3"/>',
      ""
    ),
    kid: face(
      '<path d="M16 50 Q40 18 64 50 L60 64 Q40 54 20 64 Z" fill="#fff" stroke="#000" stroke-width="3"/>',
      '<path d="M18 52 H62" stroke="#000" stroke-width="2"/>'
    ),
    cop: face(
      "",
      '<path d="M12 40 H68 L64 28 H16 Z" fill="#111" stroke="#000" stroke-width="3"/><rect x="36" y="28" width="8" height="8" fill="#fff" stroke="#000" stroke-width="2"/><path d="M28 70 H38 Q36 76 30 74 Z" fill="#111"/>'
    ),
    grandma: face(
      '<circle cx="40" cy="30" r="8" fill="#d4d4d4" stroke="#000" stroke-width="3"/><path d="M16 56 Q40 34 64 56" fill="none" stroke="#d4d4d4" stroke-width="10" stroke-linecap="round"/>',
      '<circle cx="31" cy="60" r="8" fill="none" stroke="#000" stroke-width="2.4"/><circle cx="49" cy="60" r="8" fill="none" stroke="#000" stroke-width="2.4"/><path d="M39 60 H41" stroke="#000" stroke-width="2"/>'
    ),
    rancher: face(
      "",
      '<path d="M8 46 H72" stroke="#000" stroke-width="3"/><path d="M18 40 H62 L56 26 H28 Z" fill="#d4d4d4" stroke="#000" stroke-width="3"/><path d="M30 72 Q40 78 50 72 Q40 76 30 72" fill="#111"/>'
    ),
    angler: face(
      "",
      '<ellipse cx="40" cy="36" rx="30" ry="8" fill="#fff" stroke="#000" stroke-width="3"/><rect x="16" y="28" width="48" height="10" rx="2" fill="#fff" stroke="#000" stroke-width="3"/><rect x="18" y="30" width="44" height="4" fill="#d4d4d4"/>'
    ),
    shopkeeper: face(
      "",
      '<path d="M22 36 H58 L54 24 H26 Z" fill="#fff" stroke="#000" stroke-width="3"/><rect x="36" y="24" width="8" height="6" fill="#111"/>'
    ),
    banker: face(
      "",
      '<path d="M18 42 Q40 20 62 42 L58 48 Q40 36 22 48 Z" fill="#111"/><rect x="24" y="44" width="32" height="6" fill="#d4d4d4" stroke="#000" stroke-width="2"/>'
    ),
    lumberjack: face(
      "",
      '<path d="M20 34 H60 L56 22 H24 Z" fill="#d4d4d4" stroke="#000" stroke-width="3"/><path d="M28 78 Q40 88 52 78 Q40 84 28 78" fill="#111"/>'
    ),
    inventor: face(
      "",
      '<circle cx="30" cy="58" r="10" fill="none" stroke="#000" stroke-width="3"/><circle cx="50" cy="58" r="10" fill="none" stroke="#000" stroke-width="3"/><path d="M40 58 H40.1" stroke="#000" stroke-width="3"/><rect x="22" y="24" width="36" height="8" rx="2" fill="#d4d4d4" stroke="#000" stroke-width="2"/>'
    ),
    director: face(
      "",
      '<path d="M18 40 H62 L52 22 H28 Z" fill="#111" stroke="#000" stroke-width="3"/>'
    )
  };

  function prop(name) {
    var svg = {
      cup: '<svg class="prop prop-cup" viewBox="0 0 32 26"><path d="M4 6 H22 V16 A7 7 0 0 1 4 16 Z" fill="#fff" stroke="#000" stroke-width="2"/><path d="M22 9 H27 A4 4 0 0 1 22 16" fill="none" stroke="#000" stroke-width="2"/></svg>',
      brush: '<svg class="prop prop-brush" viewBox="0 0 20 48"><rect x="7" y="14" width="6" height="28" fill="#fff" stroke="#000" stroke-width="2"/><path d="M4 16 H16 L12 2 H8 Z" fill="#d4d4d4" stroke="#000" stroke-width="2"/></svg>',
      broom: '<svg class="prop prop-broom" viewBox="0 0 24 70"><path d="M12 0 V44" stroke="#000" stroke-width="3"/><path d="M3 44 H21 L17 68 H7 Z" fill="#fff" stroke="#000" stroke-width="2"/></svg>',
      wrench: '<svg class="prop prop-wrench" viewBox="0 0 40 40"><path d="M8 16 A7 7 0 0 1 22 12 L32 22 L26 28 L16 18" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"/><path d="M26 28 L34 36" stroke="#000" stroke-width="3"/></svg>',
      rod: '<svg class="prop prop-rod" viewBox="0 0 90 16"><path d="M2 12 C 30 12 50 4 88 2" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"/></svg>',
      saw: '<svg class="prop prop-saw" viewBox="0 0 70 22"><path d="M2 6 H68 L62 16 H8 Z" fill="#fff" stroke="#000" stroke-width="2"/><path d="M12 16 V20 M24 16 V20 M36 16 V20 M48 16 V20 M60 16 V20" stroke="#000" stroke-width="2"/></svg>',
      bag: '<svg class="prop prop-brush" viewBox="0 0 28 48"><path d="M6 2 H22 L16 40 L12 40 Z" fill="#fff" stroke="#000" stroke-width="2"/></svg>',
      mega: '<svg class="prop prop-mega" viewBox="0 0 48 28"><path d="M4 10 H14 L40 2 V26 L14 18 H4 Z" fill="#fff" stroke="#000" stroke-width="2"/></svg>',
      needles: '<svg class="prop needle" viewBox="0 0 36 16"><path d="M2 4 H34 M2 12 H34" stroke="#000" stroke-width="2"/><circle cx="6" cy="4" r="2" fill="#fff" stroke="#000"/><circle cx="30" cy="12" r="2" fill="#fff" stroke="#000"/></svg>'
    };
    return svg[name] || "";
  }

  var ACTS = {
    sit: { hint: "These letters make a good bench.", letter: "G", mode: "low", pose: { G: "scaleY(0.78) translateY(8%)" }, origin: { G: "50% 0" } },
    hang: { hint: "Don't look down.", letter: "N", mode: "below", armBack: "both", grip: "N", pose: { N: "rotate(6deg) translateY(2%)" }, origin: { N: "50% 8%" } },
    coffee: { hint: "The D owes me a cup.", letter: "D1", mode: "left", armBack: "R", grip: "D1", handL: "cup", pose: { D1: "rotate(-9deg)" }, origin: { D1: "20% 100%" }, lean: -14 },
    climb: { hint: "Almost at the S.", letter: "E2", mode: "right", hand: "", pose: {}, lean: 8 },
    paint: { hint: "This curve needs another coat.", letter: "S1", mode: "left", hand: "brush" },
    lasso: { hint: "Got the letter.", letter: "D1", mode: "in", pose: { D1: "rotate(-22deg) translate(4%, 6%)" }, origin: { D1: "80% 30%" } },
    fish: { hint: "The logo is biting.", letter: "D1", mode: "in", hand: "rod", pose: { D1: "translateY(-14%) rotate(-4deg)" }, origin: { D1: "50% 80%" } },
    saw: { hint: "This curve has to go.", letter: "A", mode: "right", handL: "saw", cover: ["A"] },
    frost: { hint: "A little icing on the V.", letter: "V", mode: "over", hand: "bag" },
    ticket: { hint: "The logo is double parked.", letter: "G", mode: "left" },
    coins: { hint: "One, two, three letters.", letter: "N", mode: "low", front: ["N"], back: ["A", "L", "S3", "U"], pose: { N: "scaleY(0.9) translateY(3%)" }, origin: { N: "50% 0" } },
    wrench: { hint: "The G is loose.", letter: "G", mode: "right", handL: "wrench", pose: { G: "rotate(0deg)" }, origin: { G: "50% 80%" } },
    knit: { hint: "A scarf for the A.", letter: "A", mode: "left", hand: "needles", cover: ["A"] },
    kite: { hint: "Tied on. Now we wait.", letter: "I1", mode: "left", pose: { I1: "rotate(6deg)" }, origin: { I1: "50% 0" } },
    sweep: { hint: "Dust on the baseline.", letter: "S2", mode: "low", hand: "broom", lean: 10 },
    director: { hint: "Hold for the look.", letter: "I1", mode: "left", hand: "mega" }
  };

  function fxFor(id, act) {
    var back = "";
    var front = "";
    if (act === "fish" && id === "D1") {
      front = '<svg class="fx line" viewBox="0 0 100 100" style="left:18%;top:8%;width:70%;height:55%"><path d="M8 6 C 30 20 48 34 62 58" fill="none" stroke="#000" stroke-width="7" stroke-linecap="round"/><path d="M8 6 C 30 20 48 34 62 58" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="66" cy="64" r="8" fill="#fff" stroke="#000" stroke-width="3"/><path d="M58 70 L66 84 L76 68" fill="none" stroke="#000" stroke-width="3"/></svg>';
    }
    if (act === "lasso" && id === "D1") {
      front = '<svg class="fx rope" viewBox="-110 0 210 110" style="left:-90%;width:210%;height:120%"><path d="M-100 86 C -40 10 0 0 52 22" fill="none" stroke="#000" stroke-width="8" stroke-linecap="round"/><path d="M-100 86 C -40 10 0 0 52 22" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><ellipse cx="62" cy="50" rx="40" ry="30" fill="none" stroke="#000" stroke-width="8"/><ellipse cx="62" cy="50" rx="40" ry="30" fill="none" stroke="#fff" stroke-width="3.5"/></svg>';
    }
    if (act === "paint" && id === "S1") {
      front = '<svg class="fx stroke" viewBox="0 0 100 100"><path d="M28 18 C 48 36 22 52 40 70 C 52 82 34 90 48 96" fill="none" stroke="#000" stroke-width="14" stroke-linecap="round"/><path d="M28 18 C 48 36 22 52 40 70 C 52 82 34 90 48 96" fill="none" stroke="#d4d4d4" stroke-width="8" stroke-linecap="round"/></svg>';
    }
    if (act === "frost" && id === "V") {
      front = '<svg class="fx" viewBox="0 0 100 100"><g class="drip"><path d="M48 8 C 46 36 62 48 50 92" fill="none" stroke="#000" stroke-width="12" stroke-linecap="round"/><path d="M48 8 C 46 36 62 48 50 92" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="94" r="6" fill="#fff" stroke="#000" stroke-width="2"/></g></svg>';
    }
    if (act === "knit" && id === "A") {
      back = '<svg class="fx" viewBox="0 0 100 100"><path d="M4 44 H96" fill="none" stroke="#000" stroke-width="14" stroke-linecap="round"/><path d="M4 44 H96" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/></svg>';
      front = '<svg class="fx" viewBox="0 0 100 100"><path d="M8 44 C -6 70 20 84 4 104" fill="none" stroke="#000" stroke-width="12" stroke-linecap="round"/><path d="M8 44 C -6 70 20 84 4 104" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M92 44 C 110 72 76 88 100 106" fill="none" stroke="#000" stroke-width="12" stroke-linecap="round"/><path d="M92 44 C 110 72 76 88 100 106" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/></svg>';
    }
    if (act === "ticket" && id === "G") {
      front = '<svg class="fx ticket" viewBox="0 0 40 28" style="left:58%;top:28%;width:42%;height:24%"><rect x="2" y="3" width="36" height="22" rx="2" fill="#fff" stroke="#000" stroke-width="2"/><path d="M8 11 H32 M8 17 H22" stroke="#000" stroke-width="2"/></svg>';
    }
    if (act === "coins" && id === "N") {
      front = '<svg class="fx" viewBox="0 0 80 30" style="left:18%;top:-6%;width:70%;height:18%"><circle class="coin" cx="16" cy="16" r="10" fill="#fff" stroke="#000" stroke-width="2"/><circle class="coin" cx="40" cy="12" r="10" fill="#fff" stroke="#000" stroke-width="2"/><circle class="coin" cx="64" cy="16" r="10" fill="#fff" stroke="#000" stroke-width="2"/></svg>';
    }
    if (act === "wrench" && id === "G") {
      front = '<svg class="fx" viewBox="0 0 30 30" style="left:62%;top:18%;width:28%;height:22%"><circle cx="15" cy="15" r="6" fill="#d4d4d4" stroke="#000" stroke-width="2"/><path d="M15 9 V21 M9 15 H21" stroke="#000" stroke-width="2"/></svg>';
    }
    if (act === "kite" && id === "I1") {
      back = '<svg class="fx" viewBox="0 0 40 80" style="left:20%;top:10%;width:60%;height:80%"><path d="M20 8 V70" fill="none" stroke="#fff" stroke-width="3"/></svg>';
      front = '<svg class="fx kite" viewBox="0 0 50 70" style="left:-10%;top:-55%;width:120%;height:70%"><path d="M25 4 L46 28 L25 48 L4 28 Z" fill="#fff" stroke="#000" stroke-width="2"/><path d="M25 48 L20 66" stroke="#000" stroke-width="2"/></svg>';
    }
    if (act === "director" && id === "I1") {
      front = '<svg class="fx" viewBox="0 0 40 24" style="left:-20%;top:42%;width:140%;height:16%"><rect x="1" y="2" width="38" height="18" fill="#fff" stroke="#000" stroke-width="2"/><path d="M1 2 L10 11 H1 M10 2 L20 11 L10 2 M20 2 L30 11 L20 2 M30 2 L38 8" fill="#111"/></svg>';
    }
    return { back: back, front: front };
  }

  function hipFor(act) {
    var b = BOX[act.letter];
    if (act.mode === "below") return { x: b.cx, y: Math.min(90, b.bottom + 14) };
    if (act.mode === "left") return { x: b.left + b.w * 0.15, y: b.top + b.h * 0.62 };
    if (act.mode === "right") return { x: b.right - b.w * 0.2, y: b.top + b.h * 0.22 };
    if (act.mode === "over") return { x: b.cx, y: b.top + b.h * 0.22 };
    if (act.mode === "in") return { x: b.cx, y: b.top + b.h * 0.48 };
    return { x: b.cx, y: b.bottom - b.h * 0.18 };
  }

  var POSE = {
    sit: { aul: -78, all: 96, aur: 82, alr: -92, lul: -14, lll: 42, lur: 12, llr: -46 },
    hang: { aul: 175, all: 22, aur: -175, alr: -18, lul: -10, lll: 28, lur: 12, llr: -30 },
    coffee: { aul: -55, all: 80, aur: 48, alr: -86, lul: -8, lll: 20, lur: 6, llr: -16 },
    climb: { aul: -168, all: 48, aur: 42, alr: -76, lul: -22, lll: 36, lur: 24, llr: -40 },
    paint: { aul: -30, all: 34, aur: 96, alr: -42, lul: -10, lll: 18, lur: 12, llr: -20 },
    lasso: { aul: -40, all: 70, aur: 108, alr: -58, lul: -12, lll: 24, lur: 10, llr: -20 },
    fish: { aul: -36, all: 48, aur: 118, alr: -18, lul: -10, lll: 22, lur: 8, llr: -24 },
    saw: { aul: -110, all: 62, aur: -72, alr: 54, lul: -12, lll: 26, lur: 14, llr: -28 },
    frost: { aul: -16, all: 22, aur: 52, alr: -58, lul: -14, lll: 24, lur: 12, llr: -22 },
    ticket: { aul: -28, all: 30, aur: 78, alr: -32, lul: -8, lll: 16, lur: 10, llr: -18 },
    coins: { aul: -36, all: 84, aur: 32, alr: -78, lul: -20, lll: 48, lur: 16, llr: -54 },
    wrench: { aul: -70, all: 46, aur: 18, alr: -20, lul: -8, lll: 18, lur: 8, llr: -16 },
    knit: { aul: -28, all: 82, aur: 22, alr: -76, lul: -8, lll: 14, lur: 10, llr: -16 },
    kite: { aul: -26, all: 20, aur: -158, alr: 26, lul: -10, lll: 18, lur: 8, llr: -20 },
    sweep: { aul: -14, all: 16, aur: 62, alr: -24, lul: -6, lll: 12, lur: 8, llr: -14 },
    director: { aul: -12, all: 16, aur: 70, alr: -24, lul: -6, lll: 14, lur: 6, llr: -12 }
  };

  function n(v) { return Math.round(v * 10) / 10; }

  function joint(cls, rest, z, inner, pos) {
    var style = "--rest:" + rest + "deg;z-index:" + z;
    if (pos) style = "left:" + n(pos.x) + "%;top:" + n(pos.y) + "%;" + style;
    return '<div class="joint ' + cls + '" style="' + style + '">' + inner + "</div>";
  }

  function arm(side, x, y, up, low, z, tool) {
    var upCls = side === "L" ? "j-aul gag-shoulder" : "j-aur gag-shoulder";
    var lowCls = side === "L" ? "j-all gag-arm" : "j-alr gag-arm";
    var elbow = joint(lowCls, low, 1, '<i class="bone fore"></i><i class="hand">' + (tool || "") + "</i>");
    return joint(upCls, up, z, '<i class="bone arm"></i>' + elbow, { x: x, y: y });
  }

  function leg(side, x, y, up, low) {
    var upCls = side === "L" ? "j-lul" : "j-lur";
    var lowCls = side === "L" ? "j-lll" : "j-llr";
    var shin = joint(lowCls, low, 1, '<i class="bone shin"></i><i class="shoe"></i>');
    return joint(upCls, up, 4, '<i class="bone thigh"></i>' + shin, { x: x, y: y });
  }

  function buildScene(combo) {
    var actId = combo.act;
    var act = ACTS[actId];
    var who = combo.person.id;
    var pose = POSE[actId];
    var hip = hipFor(act);
    var shoulderY = hip.y - 22;
    var headTop = shoulderY - 17;
    var html = [];
    LETTERS.forEach(function (L) {
      var b = BOX[L.id];
      var z = TOP[L.id] ? 9 : 3;
      if (act.cover && act.cover.indexOf(L.id) !== -1) z = 9;
      if (act.open && act.open.indexOf(L.id) !== -1) z = 3;
      var fx = fxFor(L.id, actId);
      var poseT = act.pose && act.pose[L.id] ? act.pose[L.id] : "";
      var origin = act.origin && act.origin[L.id] ? act.origin[L.id] : "50% 55%";
      var img = (actId === "saw" && L.id === "A")
        ? '<img class="half-top" src="assets/letters/A.png" alt="" style="transform:rotate(-9deg)"><img class="half-bot" src="assets/letters/A.png" alt="">'
        : '<img src="assets/letters/' + L.id + '.png" alt="">';
      var grips = "";
      if (act.grip === L.id) {
        grips = '<i class="grip" style="left:22%"></i><i class="grip" style="left:58%"></i>';
      }
      html.push('<div class="slot slot-' + L.id + '" style="left:' + n(b.left) + '%;top:' + n(b.top) + '%;width:' + n(b.w) + '%;height:' + n(b.h) + '%;z-index:' + z + ';transform-origin:' + origin + ';' + (poseT ? "transform:" + poseT + ";" : "") + '">' + fx.back + img + grips + fx.front + "</div>");
    });
    var lean = act.lean || 0;
    html.push('<div class="torso" style="left:' + n(hip.x) + '%;top:' + n(shoulderY) + '%;z-index:3;--rest:' + lean + 'deg"><i class="chest"></i></div>');
    var zL = act.armBack === "L" || act.armBack === "both" ? 8 : 14;
    var zR = act.armBack === "R" || act.armBack === "both" ? 8 : 14;
    html.push(arm("L", hip.x - 7, shoulderY + 2, pose.aul, pose.all, zL, prop(act.handL)));
    html.push(arm("R", hip.x + 7, shoulderY + 2, pose.aur, pose.alr, zR, prop(act.hand)));
    html.push(leg("L", hip.x - 4.5, hip.y, pose.lul, pose.lll));
    html.push(leg("R", hip.x + 4.5, hip.y, pose.lur, pose.llr));
    html.push('<div class="head" style="left:' + n(hip.x) + '%;top:' + n(headTop) + '%">' + (HEADS[who] || HEADS.kid) + "</div>");
    if (actId === "saw") {
      var aBox = BOX.A;
      html.push('<svg class="prop-saw" viewBox="0 0 70 22" style="position:absolute;left:' + n(aBox.left + aBox.w * 0.08) + '%;top:' + n(aBox.top + aBox.h * 0.46) + '%;width:' + n(aBox.w * 0.84) + '%;height:7%;z-index:15"><path d="M2 6 H68 L62 16 H8 Z" fill="#fff" stroke="#000" stroke-width="2"/><path d="M12 16 V20 M24 16 V20 M36 16 V20 M48 16 V20 M60 16 V20" stroke="#000" stroke-width="2"/></svg>');
    }
    if (actId === "sweep") {
      for (var i = 0; i < 7; i++) html.push('<i class="dust" style="left:' + (16 + i * 11) + '%;animation-delay:' + (i * -0.25) + 's"></i>');
    }
    scene.innerHTML = html.join("");
    stage.className = "gate-stage gag-" + actId + " who-" + who + (reduced ? " is-still" : "");
    if (hint) hint.textContent = act.hint;
    if (nameEl) nameEl.textContent = combo.person.name + ". " + act.hint + " Activate to enter.";
    if (gate) gate.classList.add("is-ready");
    window.requestAnimationFrame(placeHead);
  }

  function placeHead() {
    var faceEl = scene && scene.querySelector(".head");
    if (!stage || !head || !faceEl) return;
    var s = stage.getBoundingClientRect();
    var h = faceEl.getBoundingClientRect();
    if (!s.width || !h.width) return;
    var left = (h.left - s.left) / s.width * 100;
    var top = (h.top - s.top) / s.height * 100;
    var width = h.width / s.width * 100;
    var height = h.height / s.height * 100;
    head.style.left = left + "%";
    head.style.top = top + "%";
    head.style.width = width + "%";
    head.style.height = height + "%";
    if (hint) {
      hint.style.left = (left + width * 0.8) + "%";
      hint.style.top = (top + height * 0.05) + "%";
    }
    if (hmm) {
      hmm.style.left = (left + width * 0.72) + "%";
      hmm.style.top = (top - 2) + "%";
    }
    aimZoom();
  }

  function aimZoom() {
    var cluster = document.getElementById("gate-cluster");
    var cloud = document.querySelector(".gate-cloud");
    if (!cluster || !head) return;
    var c = cluster.getBoundingClientRect();
    var h = head.getBoundingClientRect();
    if (!c.width || !h.width) return;
    var x = ((h.left + h.width / 2 - c.left) / c.width) * 100;
    var y = ((h.top + h.height / 2 - c.top) / c.height) * 100;
    cluster.style.transformOrigin = x.toFixed(1) + "% " + y.toFixed(1) + "%";
    if (cloud) {
      cloud.style.left = x.toFixed(1) + "%";
      cloud.style.top = y.toFixed(1) + "%";
    }
  }

  function rollCombo() {
    var last = "";
    try { last = localStorage.getItem("dv-gate-combo") || ""; } catch (err) { last = ""; }
    var keys = Object.keys(ACTS).filter(function (k) { return k !== "director"; });
    var choice = null;
    var guard = 0;
    while (!choice && guard < 12) {
      guard += 1;
      var person = Math.random() < 0.08
        ? { id: "director", name: "The Director" }
        : (function () {
          var pair = CAST[Math.floor(Math.random() * CAST.length)];
          return { id: pair[0], name: pair[1] };
        })();
      var act = person.id === "director" ? "director" : keys[Math.floor(Math.random() * keys.length)];
      var key = person.id + "|" + act;
      if (key !== last) choice = { person: person, act: act, key: key };
    }
    if (!choice) choice = { person: { id: "kid", name: "Kite Kid" }, act: "kite", key: "kid|kite" };
    try { localStorage.setItem("dv-gate-combo", choice.key); } catch (err) { /* ignore */ }
    return choice;
  }

  function applyCombo(combo) {
    if (!scene) return;
    buildScene(combo);
  }

  if (gate && scene) applyCombo(rollCombo());

  function showGate() {
    window.scrollTo(0, 0);
    setInert(true);
    if (gate) gate.classList.remove("is-zoom", "is-reveal");
    applyCombo(rollCombo());
    root.classList.add("is-gated");
    if (head) head.focus();
  }

  if (root.classList.contains("is-gated")) setInert(true);

  if (head) {
    head.addEventListener("click", function () { enterSite(true); });
    head.addEventListener("mousemove", function (event) {
      if (reduced) return;
      var faceEl = scene.querySelector(".head");
      if (!faceEl) return;
      var rect = head.getBoundingClientRect();
      var dx = (event.clientX - (rect.left + rect.width * 0.5)) / rect.width;
      faceEl.style.setProperty("--glance", (Math.max(-1, Math.min(1, dx)) * 8) + "deg");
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
