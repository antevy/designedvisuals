(function () {
  var CAST = [
    { id: "rancher", name: "The Rancher", short: "Rancher", trait: "a rope and a squint", aspect: 461 / 800, land: "desert" },
    { id: "kid", name: "Kite Kid", short: "Kid", trait: "a string longer than the hill", aspect: 595 / 800, land: "farm" },
    { id: "cop", name: "Officer Halt", short: "Halt", trait: "one paddle and zero chill", aspect: 515 / 800, land: "city" },
    { id: "baker", name: "The Baker", short: "Baker", trait: "bread that wakes the street", aspect: 606 / 800, land: "city" },
    { id: "grandma", name: "Grandma Purl", short: "Grandma", trait: "a scarf that will not end", aspect: 726 / 800, land: "farm" },
    { id: "shopkeeper", name: "The Shopkeeper", short: "Shopkeeper", trait: "a cart that goes anywhere", aspect: 817 / 800, land: "seaside" },
    { id: "banker", name: "The Banker", short: "Banker", trait: "a second count and a smirk", aspect: 733 / 800, land: "night" },
    { id: "lumberjack", name: "The Lumberjack", short: "Lumberjack", trait: "an axe and a soft voice", aspect: 523 / 800, land: "forest" },
    { id: "inventor", name: "The Inventor", short: "Inventor", trait: "one warm lightbulb", aspect: 481 / 800, land: "night" },
    { id: "angler", name: "The Angler", short: "Angler", trait: "a line in the water", aspect: 966 / 800, land: "seaside" }
  ];

  var GROUND = { city: 0.78, farm: 0.8, desert: 0.78, seaside: 0.82, forest: 0.82, night: 0.84 };

  var STORIES = [
    {
      id: "heist",
      label: "A heist at the bank",
      land: "night",
      title: "The Quiet Heist",
      fx: "SHH!",
      prop: "balloon",
      lines: [
        { role: 0, phase: "setup", text: "{name} counts the doors. Twice." },
        { role: 1, phase: "setup", text: "I brought {trait}. That is the whole plan." },
        { role: 0, phase: "gag", text: "Nobody told the moon we were closed." },
        { role: 2, phase: "payoff", text: "We leave the smirk. We take the quiet." }
      ]
    },
    {
      id: "fishing",
      label: "The big fishing contest",
      land: "seaside",
      title: "The Big Contest",
      fx: "REEL!",
      prop: "rod",
      lines: [
        { role: 0, phase: "setup", text: "{name} has the good spot. Obviously." },
        { role: 1, phase: "setup", text: "I don't trust this wave, not with {trait}." },
        { role: 0, phase: "gag", text: "I reeled in the pier's opinion." },
        { role: 1, phase: "payoff", text: "First prize is a compliment. I'll take it." }
      ]
    },
    {
      id: "bakeoff",
      label: "Bake-off disaster",
      land: "city",
      title: "Bake-Off Disaster",
      fx: "POOF!",
      prop: "hat",
      lines: [
        { role: 0, phase: "setup", text: "I can smell the trouble from here." },
        { role: 1, phase: "setup", text: "I brought {trait}. The oven brought drama." },
        { role: 0, phase: "gag", text: "That was not a regulation rise." },
        { role: 2, phase: "payoff", text: "Fresh. Slightly heroic. Still warm." }
      ]
    },
    {
      id: "kite",
      label: "Runaway kite",
      land: "farm",
      title: "Runaway Kite",
      fx: "WHOOSH!",
      prop: "kite",
      lines: [
        { role: 0, phase: "setup", text: "{name} lets out more string. On purpose." },
        { role: 1, phase: "setup", text: "Hold my {prop}. The wind just quit." },
        { role: 0, phase: "gag", text: "The kite filed a flight plan without us." },
        { role: 1, phase: "payoff", text: "Higher. Always higher. Bring it home." }
      ]
    },
    {
      id: "lasso",
      label: "Lasso rodeo",
      land: "desert",
      title: "Lasso Rodeo",
      fx: "YANK!",
      prop: "lasso",
      lines: [
        { role: 0, phase: "setup", text: "{name} squints at a canyon that squints back." },
        { role: 1, phase: "setup", text: "I only brought {trait}." },
        { role: 0, phase: "gag", text: "The rope caught a whole afternoon." },
        { role: 2, phase: "payoff", text: "Yee. The quiet kind." }
      ]
    },
    {
      id: "invention",
      label: "The invention goes wrong",
      land: "night",
      title: "The Invention",
      fx: "ZAP!",
      prop: "bulb",
      lines: [
        { role: 0, phase: "setup", text: "{name} says the bulb is only warm." },
        { role: 1, phase: "setup", text: "I am here with {trait}. That should help." },
        { role: 0, phase: "gag", text: "It works. The room would like a word." },
        { role: 1, phase: "payoff", text: "Print it. On a Tuesday." }
      ]
    }
  ];

  function byId(id) {
    for (var i = 0; i < CAST.length; i++) if (CAST[i].id === id) return CAST[i];
    return CAST[0];
  }

  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function pick(rand, list) {
    return list[Math.floor(rand() * list.length)];
  }

  function propOf(trait) {
    return String(trait || "").replace(/^(a|an|the)\s+/i, "");
  }

  function fill(text, person) {
    var prop = propOf(person.trait);
    return text
      .replace(/\{name\}/g, person.name)
      .replace(/\{trait\}/g, person.trait)
      .replace(/\{prop\}/g, prop);
  }

  function figure(person, xCenter, ground) {
    var h = 0.56;
    var w = Math.min(0.42, h * person.aspect * 0.62);
    return {
      id: person.id,
      label: person.name,
      kind: "character",
      html: '<img alt="" src="assets/characters/' + person.id + '.svg">',
      x: xCenter - w / 2,
      y: ground - h,
      w: w,
      h: h,
      rot: 0,
      flip: 1,
      z: 4
    };
  }

  function propMarkup(kind) {
    if (kind === "kite") return '<svg viewBox="0 0 80 110" aria-hidden="true"><path d="M40 4 L76 40 L40 70 L4 40 Z" fill="#fff" stroke="#000" stroke-width="3"/><path d="M40 70 C28 88 54 98 32 108" fill="none" stroke="#000" stroke-width="3"/></svg>';
    if (kind === "balloon") return '<svg viewBox="0 0 70 120" aria-hidden="true"><ellipse cx="35" cy="32" rx="24" ry="28" fill="#fff" stroke="#000" stroke-width="3"/><path d="M35 60 V108" stroke="#000" stroke-width="3"/></svg>';
    if (kind === "rod") return '<svg viewBox="0 0 140 40" aria-hidden="true"><path d="M8 28 C40 8 90 8 132 20" fill="none" stroke="#000" stroke-width="4"/><circle cx="132" cy="20" r="5" fill="#fff" stroke="#000" stroke-width="3"/></svg>';
    if (kind === "lasso") return '<svg viewBox="0 0 120 70" aria-hidden="true"><path d="M6 40 H40" fill="none" stroke="#000" stroke-width="3"/><ellipse cx="74" cy="36" rx="36" ry="22" fill="none" stroke="#000" stroke-width="3"/></svg>';
    if (kind === "bulb") return '<svg viewBox="0 0 60 90" aria-hidden="true"><circle cx="30" cy="28" r="22" fill="#fff" stroke="#000" stroke-width="3"/><rect x="20" y="50" width="20" height="16" fill="#fff" stroke="#000" stroke-width="3"/><path d="M22 74 H38 M24 82 H36" stroke="#000" stroke-width="3"/></svg>';
    return '<svg viewBox="0 0 70 40" aria-hidden="true"><ellipse cx="35" cy="20" rx="28" ry="14" fill="#fff" stroke="#000" stroke-width="3"/></svg>';
  }

  function direct(opts) {
    var seed = (opts.seed || 1) >>> 0;
    var rand = rng(seed);
    var story = null;
    if (!opts.story || opts.story === "surprise") story = pick(rand, STORIES);
    else {
      for (var i = 0; i < STORIES.length; i++) if (STORIES[i].id === opts.story) story = STORIES[i];
      if (!story) story = pick(rand, STORIES);
    }
    var ids = (opts.ids || []).slice(0, 3);
    if (ids.length < 2) {
      var pool = CAST.map(function (c) { return c.id; });
      while (ids.length < 2) {
        var next = pick(rand, pool);
        if (ids.indexOf(next) === -1) ids.push(next);
      }
    }
    var people = ids.map(byId);
    var land = opts.land || story.land;
    if (OPTS_LANDS.indexOf(land) === -1) land = story.land;
    var ground = GROUND[land] || 0.8;
    var marks = people.length === 2 ? [0.34, 0.66] : [0.22, 0.5, 0.76];
    var cast = people.map(function (person, index) {
      return figure(person, marks[index], ground);
    });
    var lines = story.lines.filter(function (line) {
      return line.role < people.length;
    }).map(function (line) {
      var person = people[line.role];
      return { who: person.id, text: fill(line.text, person), phase: line.phase };
    });
    if (!lines.length) {
      lines.push({ who: people[0].id, text: people[0].name + " looks at the horizon.", phase: "setup" });
      lines.push({ who: people[0].id, text: "And that is the picture.", phase: "payoff" });
    }
    var prop = {
      id: story.prop,
      label: story.fx,
      kind: "prop",
      html: propMarkup(story.prop) + '<b class="th-fx">' + story.fx + "</b>",
      x: 0.78,
      y: 0.06,
      w: 0.1,
      h: 0.12,
      rot: -8,
      flip: 1,
      z: 3,
      text: story.fx
    };
    return {
      seed: seed,
      story: story.id,
      title: story.title,
      land: land,
      dark: land === "night",
      rain: false,
      snow: false,
      stars: land === "night",
      cast: cast,
      props: [prop],
      lines: lines
    };
  }

  var OPTS_LANDS = ["city", "farm", "desert", "seaside", "forest", "night"];

  window.DVDirector = {
    cast: CAST,
    stories: STORIES.map(function (story) {
      return { id: story.id, label: story.label };
    }).concat([{ id: "surprise", label: "Surprise me" }]),
    lands: [
      { id: "", label: "Let the story pick" },
      { id: "city", label: "Main Street" },
      { id: "farm", label: "Rolling Farmland" },
      { id: "desert", label: "Canyon Country" },
      { id: "seaside", label: "The Pier" },
      { id: "forest", label: "Pine Peaks" },
      { id: "night", label: "Rooftop Night" }
    ],
    direct: direct
  };
})();
