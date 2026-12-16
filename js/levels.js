/* Web of Wonders: the chambers.

   Every chamber (level) is one plain object in the list at the bottom of this file.
   To add your own, copy one and change it. The fields:

     id          short name, used in the address bar (play.html?chamber=id)
     act         which act it belongs to (see WOW_ACTS)
     requires    ids of the chambers that must be finished before this one opens
                 (only what it really builds on, so players can choose their own path)
     title       the chamber's name
     relic       the 88x31 button the player wins: { top, bottom, bg, fg }
     story       what Wisp says when you arrive (HTML)
     lesson      the teaching part (HTML; spell() makes a code block, c() inline code)
     objectives  [{ text, check(t) }]; check returns true, or a string saying what's wrong.
                 `t` is a toolkit for peeking inside the player's page, see js/engine.js
     hints       revealed one at a time
     starter     the code the grimoire starts with
     solution    one working answer (test.html checks that it passes)
     victory     what Wisp says when you win
*/
(function () {
  'use strict';

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // A block of example code inside a lesson.
  function spell(s) {
    return '<pre class="spell"><code>' + esc(s.replace(/^\n+/, '').replace(/\s+$/, '')) + '</code></pre>';
  }

  // A little bit of inline code.
  function c(s) {
    return '<code>' + esc(s) + '</code>';
  }

  // Act I borrows Wisp's stylesheet (style.css, in the project root) so the page isn't bare.
  var CLOAK = '  <link rel="stylesheet" href="style.css">\n';

  function indent(s, n) {
    var pad = ' '.repeat(n);
    return s.split('\n').map(function (line) { return line ? pad + line : line; }).join('\n');
  }

  // Indents everything between <body> and </body> by two spaces, to match the head.
  function indentBody(html) {
    return html.replace(/(<body>\n)([\s\S]*)(\n<\/body>)/, function (m, open, inner, close) {
      return open + indent(inner, 2) + close;
    });
  }

  // A bare page: everything a real index.html has, with the player's bit inside <body>.
  function skeleton(body) {
    return indentBody('<!DOCTYPE html>\n<html>\n<head>\n  <meta charset="utf-8">\n  <title></title>\n' + CLOAK + '</head>\n<body>\n\n' +
      body + '\n</body>\n</html>\n');
  }

  // ---------------------------------------------------------------------------
  // The Hollow Moon: the example site that grows as the chambers go on.
  // ---------------------------------------------------------------------------

  var JQUERY = '<script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>\n';
  var FONTS = '  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Pirata+One&display=swap">\n';

  function page(o) {
    return indentBody('<!DOCTYPE html>\n<html>\n<head>\n  <meta charset="utf-8">\n' +
      '  <title>' + (o.title || 'The Hollow Moon') + '</title>\n' +
      (o.head || '') +
      '  <style>\n' + o.css + '  </style>\n</head>\n<body>\n' + o.body + '\n</body>\n</html>\n');
  }

  function css() {
    return Array.prototype.slice.call(arguments).map(function (block) {
      return block.replace(/^\n/, '');
    }).join('\n');
  }

  var R = {
    body6: `
    body {
      background-color: #0b0710;
      color: #e8dcc0;
    }
`,
    body: `
    body {
      background-color: #0b0710;
      color: #e8dcc0;
      font-family: Georgia, serif;
    }
`,
    a: `
    a {
      color: #8fd16a;
    }
`,
    h1: `
    h1 {
      font-family: "Pirata One", Georgia, serif;
      font-size: 48px;
      text-align: center;
      text-shadow: 0 0 8px #b3142e;
    }
`,
    main: `
    main {
      border: 3px double #6e4f8a;
      padding: 20px;
      max-width: 600px;
      margin: 20px auto;
    }
`,
    cursed: `
    .cursed {
      color: #e0435c;
      font-style: italic;
    }
`,
    omen: `
    #omen {
      background-color: #2a1238;
      padding: 8px;
    }
`,
    navA: `
    nav a {
      text-decoration: none;
    }
`,
    nav: `
    header {
      text-align: center;
      margin-bottom: 12px;
    }

    nav {
      text-align: center;
      padding: 8px;
      background-color: #1c1326;
      border: 1px solid #3d2d4d;
    }

    nav a {
      margin: 0 10px;
      text-decoration: none;
    }
`,
    containerStart: `
    /* The centering moved here, so the sidebar and main travel together */
    .container {
      max-width: 800px;
      margin: 20px auto;
    }
`,
    container: `
    .container {
      max-width: 800px;
      margin: 20px auto;
      display: flex;
      gap: 16px;
    }
`,
    asideStart: `
    aside {
      border: 1px dashed #6e4f8a;
      padding: 10px;
    }
`,
    aside: `
    aside {
      width: 200px;
      border: 1px dashed #6e4f8a;
      padding: 10px;
    }
`,
    mainBox: `
    main {
      border: 3px double #6e4f8a;
      padding: 20px;
    }
`,
    mainFlex: `
    main {
      flex: 1;
      border: 3px double #6e4f8a;
      padding: 20px;
    }
`,
    hover: `
    a:hover {
      color: #f2c14e;
      text-shadow: 0 0 6px #f2c14e;
      cursor: crosshair;
    }
`,
    flicker: `
    @keyframes flicker {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.6; }
    }

    h1 {
      animation: flicker 3s infinite;
    }

    /* Be kind: some visitors get dizzy from moving things */
    @media (prefers-reduced-motion: reduce) {
      h1 { animation: none; }
    }
`,
    awake: `
    h1.awake {
      color: #f2c14e;
      letter-spacing: 4px;
    }
`,
    secret: `
    #secret {
      display: none;
    }
`,
    counter: `
    #visits {
      font-family: "Courier New", monospace;
      background-color: #000;
      color: #8fd16a;
      border: 1px solid #3d2d4d;
      padding: 2px 6px;
      letter-spacing: 2px;
    }
`
  };

  var CSS6 = css(R.body6, R.a);
  var CSS7 = css(R.body, R.a, R.h1);
  var CSS8 = css(R.body, R.a, R.h1, R.main);
  var CSS9 = css(R.body, R.a, R.h1, R.main, R.cursed, R.omen, R.navA);
  var CSS10_START = css(R.body, R.a, R.h1, R.cursed, R.omen, R.nav, R.containerStart, R.asideStart, R.mainBox);
  var CSS10 = css(R.body, R.a, R.h1, R.cursed, R.omen, R.nav, R.container, R.aside, R.mainFlex);
  var CSS11 = css(R.body, R.a, R.h1, R.cursed, R.omen, R.nav, R.container, R.aside, R.mainFlex, R.hover, R.flicker);
  var CSS13 = css(R.body, R.a, R.h1, R.cursed, R.omen, R.nav, R.container, R.aside, R.mainFlex, R.hover, R.flicker, R.awake);
  var CSS14_START = css(R.body, R.a, R.h1, R.cursed, R.omen, R.nav, R.container, R.aside, R.mainFlex, R.hover, R.flicker, R.awake,
    '\n    /* Hide #secret until it has been earned */\n');
  var CSS14 = css(R.body, R.a, R.h1, R.cursed, R.omen, R.nav, R.container, R.aside, R.mainFlex, R.hover, R.flicker, R.awake, R.secret);
  var CSS16 = css(R.body, R.a, R.h1, R.cursed, R.omen, R.nav, R.container, R.aside, R.mainFlex, R.hover, R.flicker, R.awake, R.secret, R.counter);

  function siteBody(o) {
    o = o || {};
    var main = '<main>\n' +
      '  <p>Welcome, traveller, to my little crypt on the web.</p>\n' +
      '  <img src="img/gifs/skull-blue-eyes.gif" alt="A grinning skull whose blue eyes follow you around the room" width="90">\n\n' +
      '  <h2>Things that haunt me</h2>\n' +
      '  <ul>\n' +
      '    <li>Thunderstorms at 3am</li>\n' +
      '    <li>Old forums nobody posts on anymore</li>\n' +
      '    <li>Moths</li>\n' +
      '  </ul>\n';
    if (o.omens) {
      var marked = o.omens === 'marked';
      main += '\n  <h2>Latest omens</h2>\n' +
        '  <p' + (marked ? ' class="cursed"' : '') + '>The moths have gathered at the window again.</p>\n' +
        '  <p' + (marked ? ' class="cursed"' : '') + '>Someone signed the guestbook with a single word: "soon".</p>\n' +
        '  <p' + (marked ? ' id="omen"' : '') + '>The hit counter went backwards last night.</p>\n';
    }
    if (o.door) {
      main += '\n  <h2>The door in the hill</h2>\n' +
        '  <button id="knock">Knock</button>\n' +
        '  <p id="count">Knocks: 0</p>\n' +
        '  <div id="secret">\n' +
        '    <p>The door creaks open. A staircase of candles leads down into the dark...</p>\n' +
        '  </div>\n';
    }
    if (o.skull) {
      main += '\n  <h2>Ask the skull</h2>\n' +
        '  <img src="img/skull.svg" alt="A grinning skull" width="90">\n' +
        '  <p><button id="ask">Ask a question</button></p>\n' +
        '  <p id="fortune">The skull is silent.</p>\n';
    }
    main += '</main>\n';

    var s = '\n<header>\n  <h1>The Hollow Moon</h1>\n' +
      '</header>\n\n' +
      '<nav>\n' +
      '  <a href="index.html">Home</a>\n' +
      '  <a href="about.html">About</a>\n' +
      '  <a href="shrines.html">Shrines</a>\n' +
      '</nav>\n\n';
    if (o.layout) {
      var aside = '<aside>\n' +
        '  <h2>Status</h2>\n' +
        '  <p id="status">Nothing stirs...</p>\n' +
        '  <p>Listening to: rain on the gutters</p>\n' +
        (o.counter ? '  <p>Your visits: <span id="visits">0</span></p>\n  <p><button id="forget">Forget me</button></p>\n' : '') +
        '</aside>\n';
      s += '<div class="container">\n' + indent(aside, 2) + '\n' + indent(main, 2) + '</div>\n';
    } else {
      s += main;
    }
    s += '\n<footer>\n  <p>Made by hand, by candlelight.</p>\n</footer>\n';
    if (o.script) s += '\n' + o.script;
    return s;
  }

  function jq(parts) {
    return JQUERY + '<script>\n  $(function () {\n' + parts.join('\n') + '  });\n</script>\n';
  }

  var JS = {
    wake: `    $("#status").text("The spirits are listening.");
    $("h1").addClass("awake");
`,
    knockStart: `    let knocks = 0;

    // When #knock is clicked: add 1 to knocks, show the count in #count,
    // and when knocks reaches 3, fade in #secret.

`,
    knock: `    let knocks = 0;

    $("#knock").on("click", function () {
      knocks = knocks + 1;
      $("#count").text("Knocks: " + knocks);

      if (knocks === 3) {
        $("#secret").fadeIn(800);
      }
    });
`,
    skullStart: `    const fortunes = [
      // Put at least three fortunes here, like "Yes, but only at midnight.",
    ];

    // When #ask is clicked, pick a random fortune and show it in #fortune.

`,
    skull: `    const fortunes = [
      "Yes, but only at midnight.",
      "The moths say no.",
      "Ask again when the candle burns low.",
      "It is already written in the guestbook."
    ];

    $("#ask").on("click", function () {
      const i = Math.floor(Math.random() * fortunes.length);
      $("#fortune").text(fortunes[i]);
    });
`,
    counterStart: `    // The hit counter:
    // 1. Read the visit count from localStorage. On the very first visit there isn't one yet.
    // 2. Add 1, write it back, and show it in #visits.
    // 3. When #forget is clicked, remove the count from localStorage.

`,
    counter: `    let visits = Number(localStorage.getItem("visits"));
    visits = visits + 1;
    localStorage.setItem("visits", visits);
    $("#visits").text(visits);

    $("#forget").on("click", function () {
      localStorage.removeItem("visits");
      $("#visits").text(0);
    });
`
  };

  var BODY5 = siteBody();
  var BODY10 = siteBody({ omens: 'marked', layout: true });
  var SCRIPT12 = '<script>\n' +
    '  const keeper = "Morrow";\n' +
    '  console.log("The crypt awakens for " + keeper);\n' +
    '  document.querySelector("#status").textContent = keeper + " is awake.";\n' +
    '</script>\n';
  var FINAL = page({
    head: FONTS,
    css: CSS16,
    body: siteBody({ omens: 'marked', layout: true, door: true, skull: true, counter: true,
      script: jq([JS.wake, JS.knock, JS.skull, JS.counter]) })
  });

  // ---------------------------------------------------------------------------
  // Act IV pages: new rooms for the site, each with its own small page.
  // ---------------------------------------------------------------------------

  var ARTS_BASE = `
    body {
      background-color: #0b0710;
      color: #e8dcc0;
      font-family: Georgia, serif;
      margin: 0;
      padding: 20px;
    }

    h1 {
      font-family: "Pirata One", Georgia, serif;
      font-size: 48px;
      text-align: center;
    }

    a {
      color: #8fd16a;
    }
`;

  var GALLERY_BODY = `
<header>
  <h1>The Gallery of the Departed</h1>
</header>

<main>
  <p>Former residents of the graveyard. Hover over a portrait to wake them.</p>

  <div class="gallery">
    <figure>
      <img src="img/ghost.svg" alt="A shy little ghost">
      <figcaption>Ottoline, who haunts the stairs</figcaption>
    </figure>
    <figure>
      <img src="img/bat.svg" alt="A bat with red eyes">
      <figcaption>Sir Flaps, night watchman</figcaption>
    </figure>
    <figure>
      <img src="img/skull.svg" alt="A grinning skull">
      <figcaption>Old Grin, the oracle</figcaption>
    </figure>
    <figure>
      <img src="img/candle.svg" alt="A dripping candle">
      <figcaption>Wick, who never goes out</figcaption>
    </figure>
  </div>
</main>
`;

  var GALLERY_START_CSS = css(ARTS_BASE, `
    figure {
      margin: 0;
      text-align: center;
    }

    .gallery img {
      width: 100%;
      max-width: 160px;
    }
`, '\n    /* Lay out the gallery, and drain the life from the portraits... */\n');

  var GALLERY_CSS = css(ARTS_BASE, `
    figure {
      margin: 0;
      text-align: center;
    }

    .gallery {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 20px;
    }

    .gallery img {
      width: 100%;
      max-width: 160px;
      filter: grayscale(100%) sepia(60%) brightness(0.8);
      transition: filter 0.6s ease;
    }

    .gallery img:hover {
      filter: grayscale(0%) drop-shadow(0 0 10px #8fd16a);
    }
`);

  var WALL_BODY = `
<header>
  <h1>The Crypt Wall</h1>
  <p>Where the guestbook used to be.</p>
</header>

<main>
  <h2>Names scratched into the stone</h2>
  <p>Before guestbooks had databases, visitors left their names here.</p>
  <ul>
    <li>a moth, 2003: "nice site!!"</li>
    <li>xX_raven_Xx: "linked u from my shrine"</li>
    <li>someone: "is this still updated?"</li>
  </ul>
</main>
`;

  var WALL_START_CSS = css(ARTS_BASE, `
    header {
      padding: 20px;
      text-align: center;
    }

    main {
      max-width: 600px;
      margin: 20px auto;
      padding: 20px;
    }
`, '\n    /* Paper the walls */\n');

  var WALL_CSS = css(ARTS_BASE.replace('      margin: 0;\n      padding: 20px;\n', `      margin: 0;
      padding: 20px;
      background-image:
        url(img/cobweb.svg),
        linear-gradient(rgba(11, 7, 16, 0.2), rgba(11, 7, 16, 0.9)),
        url(img/tile-bricks.svg);
      background-repeat: no-repeat, no-repeat, repeat;
      background-position: top right, 0 0, 0 0;
      background-attachment: fixed;
`), `
    header {
      padding: 20px;
      text-align: center;
      background-image: linear-gradient(to right, #3a0c16, #0b0710, #3a0c16);
    }

    main {
      max-width: 600px;
      margin: 20px auto;
      padding: 20px;
      background-color: rgba(11, 7, 16, 0.85);
    }
`);

  var SIGILS_BODY = `
<header>
  <h1>Cursors &amp; Sigils</h1>
</header>

<nav>
  <a href="index.html">Home</a>
  <a href="gallery.html">Gallery</a>
  <a href="wall.html">The Wall</a>
</nav>

<main>
  <p>Move your mouse around. The crypt should feel different under your hand.</p>
  <p>Hover the links, then try the button below.</p>
  <p><button id="forbidden" disabled>Do not press</button></p>
</main>
`;

  var SIGILS_CSS = css(ARTS_BASE, `
    body {
      cursor: url(img/cursor-wand.png) 7 7, auto;
    }

    a {
      cursor: url(img/cursor-blood.png) 2 2, pointer;
    }

    #forbidden {
      cursor: not-allowed;
    }
`);

  var BELLS_BODY = function (script) {
    return `
<header>
  <h1>The Bell Tower</h1>
</header>

<main>
  <h2>Ambience</h2>
  <p>For visitors who want the full experience. They choose, not you:</p>
  ` + (script ? '<audio controls loop src="sounds/drone.wav"></audio>' : '<!-- An <audio> player for sounds/drone.wav goes here -->') + `

  <h2>The bell</h2>
  <p>
    <button id="ring">Ring the bell</button>
    <button id="mute">Mute</button>
  </p>
</main>

` + JQUERY + '<script>\n  $(function () {\n' + (script || '    // Ring the bell. Kindly.\n\n') + '  });\n</script>\n';
  };

  var BELLS_JS = `    const bell = new Audio("sounds/bell.wav");
    bell.volume = 0.4;
    let muted = false;

    $("#ring").on("click", function () {
      if (muted) {
        return;
      }
      bell.currentTime = 0;
      bell.play();
    });

    $("#mute").on("click", function () {
      muted = !muted;
      $(this).text(muted ? "Unmute" : "Mute");
    });
`;

  var WITCHING_START = indentBody(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>The Witching Hour</title>
  <style>
    body {
      background-color: #05030a;
      color: #e8dcc0;
      font-family: Georgia, serif;
      text-align: center;
    }

    /* Everything else is up to you. */
  </style>
</head>
<body>

<h1>The Witching Hour</h1>
<img id="idol" src="img/skull.svg" alt="A grinning skull on an altar" width="160">
<p><button id="ritual">Begin the ritual</button></p>

<script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>
<script>
  $(function () {
    // The ritual is yours to write.

  });
</script>

</body>
</html>
`);

  var WITCHING = indentBody(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>The Witching Hour</title>
  <style>
    body {
      background-color: #05030a;
      background-image: radial-gradient(circle at 50% 20%, #2a1238, #05030a 70%);
      color: #e8dcc0;
      font-family: Georgia, serif;
      text-align: center;
      min-height: 100vh;
      margin: 0;
    }

    #idol {
      filter: drop-shadow(0 0 12px #8fd16a);
      transition: filter 1s;
    }

    body.possessed {
      background-image: radial-gradient(circle at 50% 20%, #5e0b19, #05030a 70%);
      cursor: url(img/cursor-blood.png) 2 2, crosshair;
    }

    body.possessed #idol {
      filter: invert(1) hue-rotate(180deg) drop-shadow(0 0 20px #b3142e);
    }
  </style>
</head>
<body>

<h1>The Witching Hour</h1>
<img id="idol" src="img/skull.svg" alt="A grinning skull on an altar" width="160">
<p><button id="ritual">Begin the ritual</button></p>

<script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>
<script>
  $(function () {
    const thunder = new Audio("sounds/thunder.wav");
    thunder.volume = 0.5;
    const drone = new Audio("sounds/drone.wav");
    drone.loop = true;
    drone.volume = 0.3;

    $("#ritual").on("click", function () {
      $("body").toggleClass("possessed");

      if ($("body").hasClass("possessed")) {
        thunder.currentTime = 0;
        thunder.play();
        drone.play();
        $(this).text("End the ritual");
      } else {
        drone.pause();
        $(this).text("Begin the ritual");
      }
    });
  });
</script>

</body>
</html>
`);

  var FILTERS = /(grayscale|sepia|blur|brightness|contrast|hue-rotate|invert|opacity|saturate|drop-shadow)\(/g;

  function countFilters(value) {
    return (value.match(FILTERS) || []).length;
  }

  function audible(sound) {
    return sound && !sound.muted && sound.volume > 0;
  }

  // Small helpers several checks share.
  function scriptChanged(t, sel) {
    var live = t.q(sel);
    var before = t.static.querySelector(sel);
    if (!live || !before) return 'Keep the element ' + sel + ' in your HTML. The spell needs something to work on.';
    if (!t.text(live)) return sel + ' is empty now. Give it some words.';
    if (t.text(live) === t.text(before)) return sel + ' still says "' + t.text(before) + '". Change it with JavaScript (not by editing the HTML).';
    return true;
  }

  // ---------------------------------------------------------------------------
  // The acts
  // ---------------------------------------------------------------------------

  window.WOW_ACTS = [
    { id: 'bones', name: 'The Bones', numeral: 'I', blurb: 'HTML: the skeleton every page is built on.' },
    { id: 'skin', name: 'The Skin', numeral: 'II', blurb: 'CSS: colour, type and layout, wrapped over the bones.' },
    { id: 'spirit', name: 'The Spirit', numeral: 'III', blurb: 'JavaScript and jQuery: the ghost that makes a page move.' },
    { id: 'arts', name: 'The Forbidden Arts', numeral: 'IV', forbidden: true,
      blurb: 'Advanced spells: filters, textures, cursors, sigils and sound. Harder tasks, fewer hints, and Wisp won\'t hold your hand.' }
  ];

  // ---------------------------------------------------------------------------
  // The chambers
  // ---------------------------------------------------------------------------

  window.WOW_LEVELS = [

    // ======================= ACT I: THE BONES (HTML) =======================

    {
      id: 'gravestone',
      act: 'bones',
      requires: [],
      title: 'The Name on the Gravestone',
      relic: { top: 'HTML', bottom: '4 THE DEAD', bg: '#1b1424', fg: '#e8dcc0' },
      story: '<p>You wake in a graveyard of forgotten websites. Every headstone is a homepage that went dark when its keeper stopped updating it.</p>' +
        '<p>A small green light bobs over to you. <em>"Evening. I\'m Wisp. I kept a homepage here once, back in 2004. That blank stone over there is yours, if you want it. Carve a name and the dead web will know you."</em></p>',
      lesson: '<p>Every web page is written in <strong>HTML</strong>. HTML is made of <strong>elements</strong>, and you write an element with <strong>tags</strong>: an opening tag, some content, and a closing tag with a slash.</p>' +
        spell('<h1>The Hollow Moon</h1>') +
        '<p>' + c('<h1>') + ' is the biggest heading. There are six sizes, ' + c('<h1>') + ' down to ' + c('<h6>') + '. Use one ' + c('<h1>') + ' per page, for its name.</p>' +
        '<p>For ordinary writing, use a paragraph:</p>' +
        spell('<p>Welcome, traveller, to my little crypt on the web.</p>') +
        '<p>Anything between ' + c('<!--') + ' and ' + c('-->') + ' is a <strong>comment</strong>. The browser ignores it, so you can leave notes to yourself.</p>' +
        '<p>Your grimoire already holds a page <strong>skeleton</strong>, the same one every real ' + c('index.html') + ' has: ' + c('<html>') + ', a ' + c('<head>') + ' and a ' + c('<body>') + '. Everything visitors see goes inside ' + c('<body>') + ', where the "Your code here" comment is. Don\'t worry about the rest yet; we\'ll dissect those bones in Chamber V.</p>' +
        '<p>One line in the head, ' + c('<link rel="stylesheet" href="style.css">') + ', borrows Wisp\'s stylesheet, which is why your page already looks spooky. (<a href="style.css" target="_blank" rel="noopener">Peek inside style.css</a>. In Act II you\'ll write your own.)</p>' +
        '<p class="aside-note">Type into the <strong>grimoire</strong> and watch the <strong>scrying mirror</strong> update. When you think you\'re done, press <strong>Cast the spell</strong>.</p>',
      objectives: [
        {
          text: 'An ' + c('<h1>') + ' heading carved with your site\'s name',
          check: function (t) {
            var h1 = t.q('h1');
            if (!h1) return 'No <h1> yet. It looks like this: <h1>Your Site Name</h1>';
            if (/<h1[\s>]/i.test(t.code) && !/<\/h1>/i.test(t.code)) return 'Your <h1> is never closed. End it with </h1>, slash and all.';
            if (!t.text(h1)) return 'Your <h1> is there, but empty. Put your site\'s name between the tags.';
            return true;
          }
        },
        {
          text: 'A ' + c('<p>') + ' paragraph of at least five words',
          check: function (t) {
            var ps = t.qa('p');
            if (!ps.length) return 'No <p> yet. Write a sentence between <p> and </p>.';
            if (!ps.some(function (p) { return t.words(p) >= 5; })) return 'Your paragraph needs at least five words. Tell the dead who you are.';
            return true;
          }
        }
      ],
      hints: [
        'Start with the opening tag ' + c('<h1>') + ', type a name, then close it with ' + c('</h1>') + '.',
        'Put the paragraph on the next line: ' + c('<p>') + ' your words ' + c('</p>') + '.',
        'Check the slashes. Closing tags have a ' + c('/') + ' right after the ' + c('<') + '.'
      ],
      starter: skeleton('<!-- This is a comment. The browser ignores it. -->\n<!-- Your code here: carve your site\'s name in an <h1>, then add a <p> -->\n\n'),
      solution: skeleton('<h1>The Hollow Moon</h1>\n<p>Welcome, traveller, to my little crypt on the web.</p>\n'),
      victory: 'The letters burn into the stone and glow faintly. "There. Now you exist," Wisp says. "Mostly."'
    },

    {
      id: 'doorways',
      act: 'bones',
      requires: ['gravestone'],
      title: 'Doors Between the Graves',
      relic: { top: 'LINK BACK', bottom: 'OR ELSE', bg: '#0f2416', fg: '#8fd16a' },
      story: '<p>Between the headstones, faint paths lead off into the fog. Wisp hums.</p>' +
        '<p><em>"The old web was never one place. Every site pointed at its neighbours, and the neighbours pointed back. A homepage with no links is a grave with no path to it. Nobody visits."</em></p>',
      lesson: '<p>Links are made with the ' + c('<a>') + ' element (the "a" is for <em>anchor</em>). Where the link goes is set by an <strong>attribute</strong>: an extra bit of information written inside the opening tag.</p>' +
        spell('<a href="https://neocities.org">Neocities</a>') +
        '<p>' + c('href') + ' is the address. The words between the tags are what visitors click on.</p>' +
        '<p>There are two kinds of address:</p>' +
        '<ul><li><strong>Full addresses</strong> go to other websites and start with ' + c('https://') + '.</li>' +
        '<li><strong>Relative addresses</strong> go to another page on <em>your</em> site, like ' + c('about.html') + '.</li></ul>' +
        spell('<p>Visit my <a href="about.html">about page</a>.</p>') +
        '<p>Links can sit inside a paragraph, like above. Add ' + c('target="_blank"') + ' if you want a link to open in a new tab.</p>',
      objectives: [
        {
          text: 'At least two links made with ' + c('<a href="...">'),
          check: function (t) {
            var all = t.qa('a');
            var real = all.filter(function (a) { return (a.getAttribute('href') || '').trim(); });
            if (all.length > real.length) return 'One of your <a> tags has no href="...", so it leads nowhere.';
            if (real.length < 2) return 'Found ' + real.length + ' link' + (real.length === 1 ? '' : 's') + ' so far. You need at least two.';
            return true;
          }
        },
        {
          text: 'At least one link leads to another website (its address starts with ' + c('https://') + ')',
          check: function (t) {
            var outside = t.qa('a[href]').some(function (a) { return /^https?:\/\/\S+/i.test(a.getAttribute('href').trim()); });
            return outside || 'Point one link at another site, like https://neocities.org. The https:// part matters.';
          }
        },
        {
          text: 'Every link has words to click on',
          check: function (t) {
            var links = t.qa('a');
            if (!links.length) return 'No links yet.';
            var empty = links.filter(function (a) { return !t.text(a) && !a.querySelector('img'); });
            return !empty.length || 'One of your links is invisible. Put some words between <a ...> and </a>.';
          }
        }
      ],
      hints: [
        'Copy the Neocities example from the lesson, then make a second link to ' + c('about.html') + '.',
        'Watch the quotes. The address goes in quotes: ' + c('href="about.html"') + '.',
        'Each link needs its closing ' + c('</a>') + ', or everything after it turns into one giant link.'
      ],
      starter: skeleton('<h1>The Hollow Moon</h1>\n<p>Welcome, traveller, to my little crypt on the web.</p>\n\n<h2>Neighbours in the graveyard</h2>\n<!-- Your code here: add at least two links -->\n\n'),
      solution: skeleton('<h1>The Hollow Moon</h1>\n<p>Welcome, traveller, to my little crypt on the web.</p>\n\n<h2>Neighbours in the graveyard</h2>\n<p><a href="https://neocities.org">Neocities</a>, where the old web still lives.</p>\n<p><a href="about.html">About the keeper of this crypt</a></p>\n'),
      victory: 'A path of pale stones appears in the grass, leading off to somebody else\'s grave. "Neighbours," Wisp says happily. "Don\'t forget to wave."'
    },

    {
      id: 'portrait',
      act: 'bones',
      requires: ['gravestone'],
      title: 'The Portrait That Watches',
      relic: { top: 'ALT TEXT', bottom: 'ENJOYER', bg: '#2a1238', fg: '#d8c8ff' },
      story: '<p>Inside the mausoleum there is an empty frame on the wall. Wisp drifts close to it.</p>' +
        '<p><em>"Every proper crypt has a portrait. Something to watch the visitors. Hang one, but describe it too. Not every visitor has eyes. Some of them are ghosts, some use screen readers, and some just have slow internet."</em></p>',
      lesson: '<p>Pictures use the ' + c('<img>') + ' element. It is an <strong>empty element</strong>: it has no closing tag, because there is nothing to put inside it.</p>' +
        spell('<img src="img/gifs/skull-blue-eyes.gif" alt="A grinning skull whose blue eyes follow you around the room" width="90">') +
        '<ul><li>' + c('src') + ' is where the picture lives. The crypt has a few gifs ready: ' + c('img/gifs/skull-blue-eyes.gif') + ', ' + c('img/gifs/skull-jewelled.gif') + ', ' + c('img/gifs/ghost-small.gif') + ', ' + c('img/gifs/tombstone-rip.gif') + ' or ' + c('img/gifs/coffin-purple.gif') + '.</li>' +
        '<li>' + c('alt') + ' describes the picture. Screen readers read it aloud, and it appears if the picture ever fails to load.</li>' +
        '<li>' + c('width') + ' sets the size in pixels. The height follows along, so the picture keeps its shape.</li></ul>' +
        '<p class="aside-note"><strong>Webmaster manners:</strong> on your real site, upload your own pictures. Don\'t <em>hotlink</em>, which means pointing ' + c('src') + ' at a picture on someone else\'s site and using up their bandwidth. Download it, upload it to your site, and credit the artist. These gifs come from <em>The Horror GIF Necronomicon</em> (horrorgifs.neocities.org), saved and uploaded here just like that.</p>',
      objectives: [
        {
          text: 'An ' + c('<img>') + ' whose ' + c('src') + ' leads to a real picture',
          check: function (t) {
            var img = t.q('img');
            if (!img) return 'No <img> yet. Try <img src="img/gifs/skull-blue-eyes.gif">';
            var src = (img.getAttribute('src') || '').trim();
            if (!src) return 'Your <img> has no src, so it doesn\'t know which picture to show.';
            if (!img.complete || !img.naturalWidth) return 'The picture at "' + src + '" couldn\'t be found. Check the spelling, e.g. img/gifs/skull-blue-eyes.gif';
            return true;
          }
        },
        {
          text: 'An ' + c('alt') + ' that describes the picture',
          check: function (t) {
            var img = t.q('img');
            if (!img) return 'No <img> yet.';
            var alt = (img.getAttribute('alt') || '').trim();
            if (alt.length < 3) return 'Add alt="..." with a few words saying what the picture shows.';
            return true;
          }
        },
        {
          text: 'The picture is between 40 and 200 pixels wide',
          check: function (t) {
            var img = t.q('img');
            if (!img) return 'No <img> yet.';
            var w = Math.round(img.getBoundingClientRect().width);
            if (w > 200) return 'Your picture is ' + w + 'px wide, which is a lot of portrait. Add width="90" to the tag.';
            if (w < 40) return 'Your picture is only ' + w + 'px wide. Hardly a portrait! Make it at least 40.';
            return true;
          }
        }
      ],
      hints: [
        'Start with ' + c('<img src="img/gifs/skull-blue-eyes.gif">') + ' and see if a skull appears in the mirror.',
        'Attributes all go inside the one tag, separated by spaces: ' + c('<img src="..." alt="..." width="...">') + '.',
        'Write the width as a plain number with no "px": ' + c('width="90"') + '.'
      ],
      starter: skeleton('<h1>The Hollow Moon</h1>\n<p>Welcome, traveller, to my little crypt on the web.</p>\n\n<h2>A portrait</h2>\n<!-- Your code here: hang a picture. Try img/gifs/skull-blue-eyes.gif, img/gifs/ghost-small.gif or img/gifs/tombstone-rip.gif -->\n\n'),
      solution: skeleton('<h1>The Hollow Moon</h1>\n<p>Welcome, traveller, to my little crypt on the web.</p>\n\n<h2>A portrait</h2>\n<img src="img/gifs/skull-blue-eyes.gif" alt="A grinning skull whose blue eyes follow you around the room" width="90">\n'),
      victory: 'The portrait settles into its frame. Its eyes follow you around the room. "Perfect," says Wisp. "Very welcoming."'
    },

    {
      id: 'bones',
      act: 'bones',
      requires: ['gravestone'],
      title: 'Counting the Bones',
      relic: { top: 'LISTS', bottom: 'OF BONES', bg: '#e8dcc0', fg: '#1b1424' },
      story: '<p>An ossuary: shelves and shelves of bones, all neatly labelled. Wisp sighs.</p>' +
        '<p><em>"Old homepages loved lists. Things I like, things I hate, what I\'m listening to, my favourite bugs. People can skim a list in two seconds. It\'s the most honest kind of writing."</em></p>',
      lesson: '<p>A list is two kinds of element working together: the list itself, and the items inside it.</p>' +
        spell('<ul>\n  <li>Thunderstorms at 3am</li>\n  <li>Moths</li>\n  <li>Old forums</li>\n</ul>') +
        '<ul><li>' + c('<ul>') + ' is an <em>unordered</em> list, shown with bullet points.</li>' +
        '<li>' + c('<ol>') + ' is an <em>ordered</em> list, numbered 1, 2, 3.</li>' +
        '<li>' + c('<li>') + ' is one list item. It must always live inside a ' + c('<ul>') + ' or ' + c('<ol>') + '.</li></ul>' +
        '<p>Putting one element inside another is called <strong>nesting</strong>. The indenting (the spaces before each ' + c('<li>') + ') is just for you. The browser doesn\'t care, but it makes the nesting easy to see.</p>',
      objectives: [
        {
          text: 'A ' + c('<ul>') + ' or ' + c('<ol>') + ' with at least three ' + c('<li>') + ' items',
          check: function (t) {
            var uls = t.qa('ul, ol');
            if (!uls.length) return 'No list yet. Start with <ul> (or <ol> for a numbered one), put your items inside, end with </ul>.';
            var most = Math.max.apply(null, uls.map(function (u) { return u.querySelectorAll(':scope > li').length; }));
            if (most < 3) return 'Your list has ' + most + ' item' + (most === 1 ? '' : 's') + '. Three bones at least!';
            return true;
          }
        },
        {
          text: 'Every ' + c('<li>') + ' lives inside a ' + c('<ul>') + ' or ' + c('<ol>'),
          check: function (t) {
            var lis = t.qa('li');
            if (!lis.length) return 'No <li> items yet.';
            var stray = lis.filter(function (li) { return !/^(UL|OL|MENU)$/.test(li.parentElement.tagName); });
            return !stray.length || 'An <li> is wandering outside its list: "' + t.text(stray[0]) + '". Move it inside a <ul> or <ol>.';
          }
        }
      ],
      hints: [
        'Write ' + c('<ul>') + ' on one line and ' + c('</ul>') + ' a few lines below it. The items go in between.',
        'Each item is ' + c('<li>something</li>') + '.'
      ],
      starter: skeleton('<h1>The Hollow Moon</h1>\n<p>Welcome, traveller, to my little crypt on the web.</p>\n<img src="img/gifs/skull-blue-eyes.gif" alt="A grinning skull whose blue eyes follow you around the room" width="90">\n\n<h2>Things that haunt me</h2>\n<!-- Your code here: a list of at least three things -->\n\n'),
      solution: skeleton('<h1>The Hollow Moon</h1>\n<p>Welcome, traveller, to my little crypt on the web.</p>\n<img src="img/gifs/skull-blue-eyes.gif" alt="A grinning skull whose blue eyes follow you around the room" width="90">\n\n<h2>Things that haunt me</h2>\n<ul>\n  <li>Thunderstorms at 3am</li>\n  <li>Old forums nobody posts on anymore</li>\n  <li>Moths</li>\n</ul>\n'),
      victory: 'The bones rattle and rearrange themselves into a tidy column. Wisp counts them twice, just to be sure.'
    },

    {
      id: 'crypt',
      act: 'bones',
      requires: ['doorways', 'portrait', 'bones'],
      title: 'The Crypt\'s Floorplan',
      relic: { top: 'SEMANTIC', bottom: 'SPECTRE', bg: '#3a0c16', fg: '#f2c14e' },
      story: '<p>The pieces of your crypt are lying all over the floor: a name here, some doors there, a portrait leaning on a wall.</p>' +
        '<p><em>"Time to give it rooms,"</em> Wisp says. <em>"A proper page tells the browser what each part <strong>is</strong>: this is the top, this is the way around, this is the main bit, this is the bottom. Screen readers use it, and later we\'ll hang all the CSS off it."</em></p>',
      lesson: '<p>You\'ve been writing inside a skeleton since the first chamber. Time to learn what its bones do:</p>' +
        spell('<!DOCTYPE html>\n<html>\n<head>\n  <meta charset="utf-8">\n  <title>The Hollow Moon</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  ...everything visible goes here...\n</body>\n</html>') +
        '<ul><li>' + c('<!DOCTYPE html>') + ' says "this is modern HTML". Without it, browsers fall into an old "quirks mode".</li>' +
        '<li>' + c('<head>') + ' holds information <em>about</em> the page. ' + c('<title>') + ' is the name shown on the browser tab.</li>' +
        '<li>' + c('<meta charset="utf-8">') + ' tells the browser how to read the letters, so ✝ and é don\'t turn into garbage.</li>' +
        '<li>' + c('<link rel="stylesheet">') + ' pulls in a separate CSS file. Wisp\'s ' + c('style.css') + ' already knows how to dress a header, nav, main and footer, so watch the mirror as you add each room.</li>' +
        '<li>' + c('<body>') + ' holds everything visitors see.</li></ul>' +
        '<p>Inside the body, divide your page into rooms with these elements:</p>' +
        spell('<header>  the top: your site\'s name  </header>\n<nav>     the links around your site  </nav>\n<main>    the actual content  </main>\n<footer>  the bottom: credits, small print  </footer>') +
        '<p>You may also see ' + c('<div>') + ' in old tutorials. It\'s a box with no meaning, useful for grouping, but use the named rooms where they fit.</p>',
      objectives: [
        {
          text: 'Name the page in its ' + c('<title>') + ' (and keep ' + c('<!DOCTYPE html>') + ' at the top)',
          check: function (t) {
            if (!t.doc.doctype) return 'The very first line should be <!DOCTYPE html>.';
            if (!t.doc.title.trim()) return 'Your <title> is empty. Name the tab: <title>The Hollow Moon</title>';
            return true;
          }
        },
        {
          text: 'A ' + c('<header>') + ' holding your ' + c('<h1>'),
          check: function (t) {
            var header = t.q('header');
            if (!header) return 'No <header> yet. Wrap your <h1> in <header> ... </header>.';
            return !!header.querySelector('h1') || 'Your <header> is there, but the <h1> isn\'t inside it.';
          }
        },
        {
          text: 'A ' + c('<nav>') + ' holding at least two links',
          check: function (t) {
            var nav = t.q('nav');
            if (!nav) return 'No <nav> yet. Wrap the three links in <nav> ... </nav>.';
            var n = nav.querySelectorAll('a[href]').length;
            return n >= 2 || 'Your <nav> only has ' + n + ' link' + (n === 1 ? '' : 's') + ' inside it.';
          }
        },
        {
          text: 'A ' + c('<main>') + ' holding your content',
          check: function (t) {
            var main = t.q('main');
            if (!main) return 'No <main> yet. Wrap the welcome, the portrait and the list in <main> ... </main>.';
            return !!(main.querySelector('p') && main.querySelector('ul')) || 'Your <main> should hold the welcome paragraph and the list.';
          }
        },
        {
          text: 'A ' + c('<footer>') + ' at the bottom',
          check: function (t) {
            var footer = t.q('footer');
            if (!footer) return 'No <footer> yet. Wrap the last paragraph in <footer> ... </footer>.';
            if (!t.text(footer)) return 'Your <footer> is empty.';
            return true;
          }
        }
      ],
      hints: [
        'You don\'t have to retype anything. Add the opening tag above each piece and the closing tag below it.',
        'The order is header, nav, main, footer, all inside ' + c('<body>') + '.',
        'Fill in the empty ' + c('<title></title>') + ' up in the head too.'
      ],
      starter: indentBody('<!DOCTYPE html>\n<html>\n<head>\n  <meta charset="utf-8">\n  <title></title>\n' + CLOAK + '</head>\n<body>\n\n' +
        '<!-- Wrap these pieces in <header>, <nav>, <main> and <footer> -->\n\n' +
        '<h1>The Hollow Moon</h1>\n\n' +
        '<a href="index.html">Home</a>\n<a href="about.html">About</a>\n<a href="shrines.html">Shrines</a>\n\n' +
        '<p>Welcome, traveller, to my little crypt on the web.</p>\n' +
        '<img src="img/gifs/skull-blue-eyes.gif" alt="A grinning skull whose blue eyes follow you around the room" width="90">\n\n' +
        '<h2>Things that haunt me</h2>\n<ul>\n  <li>Thunderstorms at 3am</li>\n  <li>Old forums nobody posts on anymore</li>\n  <li>Moths</li>\n</ul>\n\n' +
        '<p>Made by hand, by candlelight.</p>\n\n</body>\n</html>\n'),
      solution: indentBody('<!DOCTYPE html>\n<html>\n<head>\n  <meta charset="utf-8">\n  <title>The Hollow Moon</title>\n' + CLOAK + '</head>\n<body>\n' + BODY5 + '\n</body>\n</html>\n'),
      victory: 'The stones lift themselves into walls, an arch, a little roof. It\'s a crypt now, a proper one. Act I is done, and Wisp does a slow, proud loop overhead.'
    },

    // ======================= ACT II: THE SKIN (CSS) =======================

    {
      id: 'paint',
      act: 'skin',
      requires: ['crypt'],
      title: 'Paint It Black',
      relic: { top: 'BEST VIEWED', bottom: 'IN THE DARK', bg: '#000000', fg: '#8fd16a' },
      story: '<p>Wisp tugs the ' + c('<link>') + ' line out of your head, and their borrowed stylesheet slides off the crypt like an old cloak. Underneath, it\'s… white. Blinding, office-paper white. Something in the shadows hisses.</p>' +
        '<p><em>"Sorry. That cloak was mine,"</em> Wisp says, shielding their glow. <em>"The bones are good, but you need your own skin. That\'s CSS: colours, fonts, shapes, layout. HTML says what things are, and CSS says what they look like."</em></p>',
      lesson: '<p>There are two ways to give a page CSS:</p>' +
        '<ul><li>A <strong>linked stylesheet</strong>: a separate ' + c('.css') + ' file, pulled in with ' + c('<link rel="stylesheet" href="style.css">') + '. Every page on your site can share it, which is what real sites do.</li>' +
        '<li>A ' + c('<style>') + ' element right in the ' + c('<head>') + '. Everything stays in one file, which is handy while learning, so that\'s what your grimoire uses from now on.</li></ul>' +
        '<p>The CSS itself is the same either way. It\'s made of <strong>rules</strong>:</p>' +
        spell('body {\n  background-color: #0b0710;\n  color: #e8dcc0;\n}') +
        '<ul><li>The <strong>selector</strong> (' + c('body') + ') picks which elements the rule applies to.</li>' +
        '<li>Inside the curly brackets are <strong>declarations</strong>: ' + c('property: value;') + ', each ending in a semicolon.</li>' +
        '<li>' + c('background-color') + ' paints behind, ' + c('color') + ' paints the text.</li></ul>' +
        '<p>Colours can be names (' + c('black') + ', ' + c('crimson') + ', ' + c('rebeccapurple') + '), or <strong>hex codes</strong> like ' + c('#0b0710') + ', which give the amount of red, green and blue from 00 to ff.</p>' +
        spell('a {\n  color: #8fd16a;  /* ectoplasm green */\n}') +
        '<p>Notice that CSS comments look different: ' + c('/* like this */') + '.</p>' +
        '<p class="aside-note">Dark backgrounds need light text, and vice versa. Low contrast is the real horror: it\'s unreadable for lots of people.</p>',
      objectives: [
        {
          text: 'A dark page background',
          check: function (t) {
            var bg = t.bg(t.doc.body);
            if (t.lum(bg) > 0.08) return 'The page is still too bright for the dead. Give body a dark background-color, like #0b0710 or black.';
            return true;
          }
        },
        {
          text: 'Light, readable text on top of it',
          check: function (t) {
            var bg = t.bg(t.doc.body);
            var fg = t.css(t.q('p') || t.doc.body, 'color');
            var ratio = t.contrast(fg, bg);
            if (ratio < 4.5) return 'Your text is hard to read (contrast ' + ratio.toFixed(1) + ':1; aim for 4.5 or more). Set body\'s color to something light, like #e8dcc0.';
            return true;
          }
        },
        {
          text: 'Links in their own colour, still easy to read',
          check: function (t) {
            var a = t.q('a');
            if (!a) return 'Where did the links go?';
            var col = t.css(a, 'color');
            if (col === t.base('a', 'color')) return 'Your links are still default blue, which is murky on a dark background. Add a rule for a { color: ... }';
            var ratio = t.contrast(col, t.bg(a));
            if (ratio < 3) return 'Your links are too dim to see (contrast ' + ratio.toFixed(1) + ':1). Choose a lighter colour.';
            return true;
          }
        }
      ],
      hints: [
        'Write your rules between ' + c('<style>') + ' and ' + c('</style>') + ', replacing the comment.',
        'Two rules: one for ' + c('body') + ' (background-color and color), and one for ' + c('a') + ' (color).',
        'Forgot a semicolon or a curly bracket? CSS quietly ignores broken rules, so check each one.'
      ],
      starter: page({ css: '    /* Write your CSS here */\n', body: BODY5 }),
      solution: page({ css: CSS6, body: BODY5 }),
      victory: 'Night pours down the walls of the crypt like ink. The hissing stops. "Ahh," says Wisp. "Much better. You can see me properly now."'
    },

    {
      id: 'runes',
      act: 'skin',
      requires: ['paint'],
      title: 'Runes & Glyphs',
      relic: { top: 'FONT', bottom: 'FIEND', bg: '#2a0a10', fg: '#ff9aa8' },
      story: '<p>Your name is on the stone, but it\'s written in the same plain letters as a tax form.</p>' +
        '<p><em>"A name needs runes,"</em> Wisp says. <em>"Something spiky. Something that glows a bit. Back in my day we had eleven fonts and we made them all work."</em></p>',
      lesson: '<p>' + c('font-family') + ' chooses the typeface. Give a list: if the first isn\'t available, the browser tries the next one.</p>' +
        spell('body {\n  font-family: Georgia, serif;\n}') +
        '<p>Fonts every computer already has are called <strong>web-safe</strong>: Georgia, "Times New Roman", "Courier New", Verdana, "Trebuchet MS". Names with spaces need quotes.</p>' +
        '<p>For something spookier, borrow a font from Google Fonts by adding a ' + c('<link>') + ' to the head, then use its name:</p>' +
        spell('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Pirata+One&display=swap">') +
        spell('h1 {\n  font-family: "Pirata One", Georgia, serif;\n  font-size: 48px;\n  text-align: center;\n  text-shadow: 0 0 8px #b3142e;\n}') +
        '<p>' + c('text-shadow') + ' takes a sideways offset, a downward offset, a blur, and a colour. With 0 offsets and some blur, you get a <em>glow</em>. Try some other fonts too: "UnifrakturMaguntia", "Creepster", "IM Fell English".</p>',
      objectives: [
        {
          text: 'Your ' + c('h1') + ' wears a font other than the browser default',
          check: function (t) {
            var h1 = t.q('h1');
            if (!h1) return 'Where did your <h1> go?';
            return t.css(h1, 'font-family') !== t.base('h1', 'font-family') || 'The <h1> still has the default font. Add font-family to an h1 { } rule.';
          }
        },
        {
          text: 'The ' + c('h1') + ' glows with a ' + c('text-shadow'),
          check: function (t) {
            var h1 = t.q('h1');
            return (h1 && t.css(h1, 'text-shadow') !== 'none') || 'No glow yet. Try text-shadow: 0 0 8px red;';
          }
        },
        {
          text: 'The ' + c('h1') + ' is centred',
          check: function (t) {
            var h1 = t.q('h1');
            return (h1 && /center/.test(t.css(h1, 'text-align'))) || 'Centre it with text-align: center;';
          }
        }
      ],
      hints: [
        'Make a new rule that starts with ' + c('h1 {') + ' and ends with ' + c('}') + '.',
        'The font\'s ' + c('<link>') + ' is already in the head. Use it with ' + c('font-family: "Pirata One", serif;') + '.',
        'Put all three declarations in the same ' + c('h1 { }') + ' rule.'
      ],
      starter: page({ head: FONTS, css: css(R.body6, R.a, '\n    /* Now give your h1 some runes... */\n'), body: BODY5 }),
      solution: page({ head: FONTS, css: CSS7, body: BODY5 }),
      victory: 'The letters of your name twist into sharp, glowing runes. A crow lands on the gravestone to read them. "Showing off now," Wisp says approvingly.'
    },

    {
      id: 'coffin',
      act: 'skin',
      requires: ['paint'],
      title: 'The Coffin\'s Box',
      relic: { top: 'BOXED &', bottom: 'BURIED', bg: '#3b2414', fg: '#f2c14e' },
      story: '<p>Wisp raps on the lid of a coffin. It sounds hollow.</p>' +
        '<p><em>"Here\'s the big secret of CSS: everything is a box. Every heading, every paragraph, every link is a rectangle. Once you can see the boxes, you can arrange anything."</em></p>',
      lesson: '<p>Every element is a box with four layers, from the inside out:</p>' +
        '<ol><li><strong>content</strong>: the text or picture itself</li>' +
        '<li><strong>padding</strong>: space inside the box, around the content</li>' +
        '<li><strong>border</strong>: the line around the box</li>' +
        '<li><strong>margin</strong>: space outside the box, pushing other things away</li></ol>' +
        spell('main {\n  border: 3px double #6e4f8a;\n  padding: 20px;\n  max-width: 600px;\n  margin: 20px auto;\n}') +
        '<ul><li>' + c('border') + ' takes a width, a style (' + c('solid') + ', ' + c('dashed') + ', ' + c('dotted') + ', ' + c('double') + ', ' + c('ridge') + '), and a colour.</li>' +
        '<li>' + c('max-width') + ' stops the box from getting wider than that.</li>' +
        '<li>' + c('margin: 20px auto') + ' means 20px above and below, and <em>automatic</em> left and right. Equal automatic space on both sides centres the box. This is the classic trick.</li></ul>' +
        '<p class="aside-note">Try ' + c('border-radius: 12px;') + ' for rounded corners, or ' + c('outline: 1px solid #333;') + ' on anything to see where its box is.</p>',
      objectives: [
        {
          text: 'Your ' + c('main') + ' has a visible border',
          check: function (t) {
            var m = t.q('main');
            if (!m) return 'Where did <main> go?';
            var has = ['top', 'right', 'bottom', 'left'].some(function (side) {
              return t.css(m, 'border-' + side + '-style') !== 'none' && parseFloat(t.css(m, 'border-' + side + '-width')) > 0;
            });
            return has || 'No border on main yet. Try border: 3px double #6e4f8a;';
          }
        },
        {
          text: 'It has at least 10px of padding',
          check: function (t) {
            var m = t.q('main');
            var top = parseFloat(t.css(m, 'padding-top'));
            var left = parseFloat(t.css(m, 'padding-left'));
            return (top >= 10 && left >= 10) || 'The words are pressed up against the walls. Give main some padding, like padding: 20px;';
          }
        },
        {
          text: 'It\'s narrower than the page and centred',
          check: function (t) {
            var m = t.q('main');
            var r = m.getBoundingClientRect();
            var w = t.doc.documentElement.clientWidth;
            if (r.width > w - 40) return 'main still stretches across the whole page. Give it a max-width, like 600px.';
            if (Math.abs(r.left - (w - r.right)) > 4) return 'main is narrower now, but it\'s not centred. Use margin: 20px auto;';
            return true;
          }
        }
      ],
      hints: [
        'Write a ' + c('main { }') + ' rule. All three objectives go in it.',
        'The centring needs two things together: a ' + c('max-width') + ', and ' + c('auto') + ' left/right margins.'
      ],
      starter: page({ head: FONTS, css: css(R.body, R.a, R.h1, '\n    /* Shape the coffin: style main */\n'), body: BODY5 }),
      solution: page({ head: FONTS, css: CSS8, body: BODY5 }),
      victory: 'The content settles into a neat, bordered box, like a well-made coffin. "Snug," says Wisp. "The dead appreciate good joinery."'
    },

    {
      id: 'names',
      act: 'skin',
      requires: ['paint'],
      title: 'Naming the Spirits',
      relic: { top: '.CURSED', bottom: '{ }', bg: '#4a0a18', fg: '#ffd0d8' },
      story: '<p>Strange things have been happening around your crypt, and you\'ve started writing them down as omens.</p>' +
        '<p><em>"Some of those are worse than others,"</em> Wisp says nervously. <em>"You\'ll want to mark them. In CSS you can give elements names, and then style just the ones you named."</em></p>',
      lesson: '<p>A <strong>class</strong> is a label you can put on as many elements as you like. In CSS, select it with a dot:</p>' +
        spell('<p class="cursed">The moths have gathered again.</p>') +
        spell('.cursed {\n  color: #e0435c;\n  font-style: italic;\n}') +
        '<p>An <strong>id</strong> is a name for <em>one</em> special element. Only one element per page may have each id. Select it with a hash:</p>' +
        spell('<p id="omen">The hit counter went backwards.</p>') +
        spell('#omen {\n  background-color: #2a1238;\n}') +
        '<p>Selectors can also be <strong>combined</strong>. A space means "inside", so this styles only the links inside the nav:</p>' +
        spell('nav a {\n  text-decoration: none;  /* no underline */\n}'),
      objectives: [
        {
          text: 'At least two elements with ' + c('class="cursed"') + ', coloured differently from normal text',
          check: function (t) {
            var cursed = t.qa('.cursed');
            if (cursed.length < 2) return 'Found ' + cursed.length + ' element' + (cursed.length === 1 ? '' : 's') + ' with class="cursed". Mark at least two.';
            var normal = t.css(t.doc.body, 'color');
            var plain = cursed.filter(function (el) { return t.css(el, 'color') === normal; });
            return !plain.length || 'Your cursed things look normal. Add a .cursed { color: ... } rule.';
          }
        },
        {
          text: 'One element with ' + c('id="omen"') + ' that has a background colour',
          check: function (t) {
            var omen = t.q('#omen');
            if (!omen) return 'No element has id="omen" yet.';
            if (t.qa('#omen').length > 1) return 'More than one element has id="omen". An id must be unique.';
            return !t.transparent(t.css(omen, 'background-color')) || 'Give #omen a background-color.';
          }
        },
        {
          text: 'The links in your ' + c('nav') + ' have no underline',
          check: function (t) {
            var links = t.qa('nav a');
            if (!links.length) return 'Your nav has no links in it.';
            var lined = links.filter(function (a) { return /underline/.test(t.css(a, 'text-decoration-line')); });
            return !lined.length || 'The nav links are still underlined. Use nav a { text-decoration: none; }';
          }
        }
      ],
      hints: [
        'In the HTML, add ' + c('class="cursed"') + ' inside the opening ' + c('<p>') + ' tag of two omens. Then write the ' + c('.cursed') + ' rule in the CSS.',
        'Put ' + c('id="omen"') + ' on a different element, then write ' + c('#omen { background-color: ...; }') + '.',
        'Dot for classes, hash for ids. Forgetting the dot is the most common curse of all.'
      ],
      starter: page({ head: FONTS, css: css(R.body, R.a, R.h1, R.main, '\n    /* Name and style the spirits here */\n'), body: siteBody({ omens: 'plain' }) }),
      solution: page({ head: FONTS, css: CSS9, body: siteBody({ omens: 'marked' }) }),
      victory: 'The worst omens blush a guilty red. The hit counter, now properly labelled, stops going backwards. Mostly.'
    },

    {
      id: 'seance',
      act: 'skin',
      requires: ['coffin', 'names'],
      title: 'The Sidebar Séance',
      relic: { top: 'FLEXBOX', bottom: 'FAMILIAR', bg: '#0f2a2a', fg: '#9ff0e0' },
      story: '<p>Wisp sets up a table, two chairs, and a candle. While you weren\'t looking, they also hung your nav links in a proper bar and centred the header. Find the new ' + c('nav') + ' rule in the CSS.</p>' +
        '<p><em>"Every real homepage has a sidebar,"</em> they say. <em>"Status, mood, what you\'re listening to, little buttons. It sits beside the main bit, like two spirits at a séance. We just need them to stop sitting on top of each other."</em></p>',
      lesson: '<p>By default, block elements stack downwards. To set them <strong>side by side</strong>, put them in a container and make the container a <strong>flexbox</strong>:</p>' +
        spell('<div class="container">\n  <aside>...</aside>\n  <main>...</main>\n</div>') +
        spell('.container {\n  display: flex;\n  gap: 16px;\n}\n\naside {\n  width: 200px;\n}\n\nmain {\n  flex: 1;\n}') +
        '<ul><li>' + c('display: flex') + ' lines up the container\'s <em>children</em> in a row.</li>' +
        '<li>' + c('gap') + ' puts space between them.</li>' +
        '<li>' + c('width: 200px') + ' keeps the sidebar slim.</li>' +
        '<li>' + c('flex: 1') + ' tells main to take up all the space that\'s left.</li></ul>' +
        '<p>Whatever comes first in the HTML sits on the left. ' + c('<aside>') + ' is the HTML name for sidebar-ish content. The container and the boxes are already in your page; you just need the CSS.</p>' +
        '<p class="aside-note">Your layout should also work on phones. Later, look up <em>media queries</em> and ' + c('flex-wrap: wrap') + ', which let the sidebar drop below on small screens.</p>',
      objectives: [
        {
          text: c('.container') + ' uses ' + c('display: flex'),
          check: function (t) {
            var box = t.q('.container');
            if (!box) return 'The <div class="container"> is missing from your HTML.';
            return /flex/.test(t.css(box, 'display')) || 'Add display: flex; to your .container rule.';
          }
        },
        {
          text: 'The ' + c('aside') + ' and ' + c('main') + ' sit side by side, with the aside on the left',
          check: function (t) {
            var a = t.q('.container > aside');
            var m = t.q('.container > main');
            if (!a || !m) return 'The <aside> and <main> should both sit directly inside .container.';
            var ra = a.getBoundingClientRect();
            var rm = m.getBoundingClientRect();
            if (rm.top >= ra.bottom - 1) return 'main is still under the aside. Make .container a flexbox.';
            return ra.right <= rm.left + 1 || 'The aside should be on the left.';
          }
        },
        {
          text: 'The sidebar is narrower than ' + c('main'),
          check: function (t) {
            var a = t.q('.container > aside');
            var m = t.q('.container > main');
            if (!a || !m) return 'The <aside> and <main> should both sit directly inside .container.';
            return a.getBoundingClientRect().width < m.getBoundingClientRect().width || 'The sidebar is hogging the room. Give aside a width (200px) and main flex: 1.';
          }
        },
        {
          text: 'There\'s a gap between them',
          check: function (t) {
            var a = t.q('.container > aside');
            var m = t.q('.container > main');
            if (!a || !m) return 'The <aside> and <main> should both sit directly inside .container.';
            var space = m.getBoundingClientRect().left - a.getBoundingClientRect().right;
            return space >= 6 || 'They\'re touching. Add gap: 16px; to .container.';
          }
        }
      ],
      hints: [
        'Find the ' + c('.container') + ' rule that\'s already in your CSS and add ' + c('display: flex;') + ' to it.',
        'Add ' + c('gap: 16px;') + ' to the same rule. Then add ' + c('width: 200px;') + ' to aside and ' + c('flex: 1;') + ' to main.'
      ],
      starter: page({ head: FONTS, css: CSS10_START, body: BODY10 }),
      solution: page({ head: FONTS, css: CSS10, body: BODY10 }),
      victory: 'The aside slides over and sits beside main. The candle between them flickers green. "Now it looks like a homepage," Wisp whispers. "A real one."'
    },

    {
      id: 'hover',
      act: 'skin',
      requires: ['paint'],
      title: 'Things That Move When Watched',
      relic: { top: ':HOVER', bottom: 'HAUNTER', bg: '#1a1030', fg: '#f2c14e' },
      story: '<p>The crypt is handsome now, but very, very still.</p>' +
        '<p><em>"Old sites twitched,"</em> Wisp says fondly. <em>"Links lit up when you touched them, the cursor turned into a little sword, titles flickered. CSS can do all that without a single line of JavaScript."</em></p>',
      lesson: '<p>A <strong>pseudo-class</strong> styles an element only in a certain state. ' + c(':hover') + ' means "while the mouse is over it":</p>' +
        spell('a:hover {\n  color: #f2c14e;\n  text-shadow: 0 0 6px #f2c14e;\n}') +
        '<p>' + c('cursor') + ' changes the mouse pointer: ' + c('crosshair') + ', ' + c('help') + ', ' + c('wait') + ', ' + c('not-allowed') + ', or even your own picture with ' + c('url(img/bat.svg), auto') + '.</p>' +
        '<p>For movement, define <strong>keyframes</strong> (what happens over time) and attach them with ' + c('animation') + ':</p>' +
        spell('@keyframes flicker {\n  0%, 100% { opacity: 1; }\n  50%      { opacity: 0.6; }\n}\n\nh1 {\n  animation: flicker 3s infinite;\n}') +
        '<p class="aside-note"><strong>Be kind:</strong> some visitors get dizzy or sick from motion. Wrap a way to stop it in ' + c('@media (prefers-reduced-motion: reduce) { ... }') + ', which applies when they\'ve asked their computer for less motion.</p>',
      objectives: [
        {
          text: 'A ' + c(':hover') + ' rule for your links',
          check: function (t) {
            var hover = t.rules().some(function (r) {
              return r.selectorText && /(^|[\s,>])a[^\s,]*:hover/.test(r.selectorText) && r.style.length > 0;
            });
            return hover || 'No a:hover { } rule found. Write one that changes the colour or adds a glow.';
          }
        },
        {
          text: 'A custom ' + c('cursor') + ' somewhere',
          check: function (t) {
            var custom = t.rules().some(function (r) {
              var v = r.style && r.style.getPropertyValue('cursor');
              return v && v !== 'auto' && v !== 'default';
            });
            return custom || 'Set cursor to something unusual, like crosshair, on any rule.';
          }
        },
        {
          text: 'Something animated with ' + c('@keyframes'),
          check: function (t) {
            var names = t.keyframeNames();
            if (!names.length) return 'No @keyframes found yet. Name your animation, like @keyframes flicker { ... }';
            var used = t.rules().some(function (r) {
              var v = r.style && r.style.getPropertyValue('animation-name');
              return v && v.split(',').some(function (n) { return names.indexOf(n.trim()) !== -1; });
            });
            return used || 'You made @keyframes ' + names[0] + ', but nothing uses it. Add animation: ' + names[0] + ' 3s infinite; to a rule.';
          }
        }
      ],
      hints: [
        'Hover first: ' + c('a:hover { color: gold; }') + ', then hover over a link in the mirror.',
        'The cursor can go in your ' + c('a:hover') + ' rule. It only shows while you\'re over a link.',
        'The name after ' + c('@keyframes') + ' must exactly match the name in ' + c('animation:') + '.'
      ],
      starter: page({ head: FONTS, css: css(R.body, R.a, R.h1, R.cursed, R.omen, R.nav, R.container, R.aside, R.mainFlex, '\n    /* Make things move when watched */\n'), body: BODY10 }),
      solution: page({ head: FONTS, css: CSS11, body: BODY10 }),
      victory: 'Your title begins to breathe, dimming and brightening like a candle in a draught. The links shiver when you pass. Act II is complete.'
    },

    // ==================== ACT III: THE SPIRIT (JS / jQuery) ====================

    {
      id: 'incantation',
      act: 'spirit',
      requires: ['names'],
      title: 'The First Incantation',
      relic: { top: 'CONSOLE', bottom: '.LOG("BOO")', bg: '#0a0a0a', fg: '#7dff7d' },
      story: '<p>The crypt is beautiful and completely still. Your status says "Nothing stirs..." and it\'s true.</p>' +
        '<p><em>"Bones and skin,"</em> Wisp murmurs, <em>"but no spirit. That\'s JavaScript: the part that <strong>does</strong> things. Let\'s start small. One spell, one change."</em></p>',
      lesson: '<p>JavaScript goes in a ' + c('<script>') + ' element, usually right before ' + c('</body>') + ', so the page exists by the time the script runs.</p>' +
        spell('<script>\n  const keeper = "Morrow";\n  console.log("The crypt awakens for " + keeper);\n  document.querySelector("#status").textContent = keeper + " is awake.";\n</script>') +
        '<ul><li>' + c('const keeper = "Morrow";') + ' makes a <strong>variable</strong>: a named box holding a value. Text values (<strong>strings</strong>) go in quotes. Use ' + c('let') + ' instead of ' + c('const') + ' if it will change later.</li>' +
        '<li>' + c('console.log(...)') + ' writes a message to the <strong>console</strong>. Visitors never see it, but you do: look at the ghost console under the mirror. It\'s the best debugging tool you have.</li>' +
        '<li>' + c('document.querySelector("#status")') + ' finds an element, using the same selectors as CSS.</li>' +
        '<li>' + c('.textContent = ...') + ' replaces its text.</li>' +
        '<li>' + c('+') + ' glues strings together.</li></ul>' +
        '<p class="aside-note">Red errors in the ghost console are friends. They tell you the line number where the spell went wrong.</p>',
      objectives: [
        {
          text: 'Store something in a variable with ' + c('const') + ' or ' + c('let'),
          check: function (t) {
            return /\b(const|let|var)\s+[A-Za-z_$][\w$]*\s*=/.test(t.scripts()) || 'Make a variable, like: const keeper = "your name";';
          }
        },
        {
          text: 'Whisper something to the console with ' + c('console.log'),
          check: function (t) {
            return t.logs().length > 0 || 'Nothing reached the ghost console. Add console.log("hello from beyond");';
          }
        },
        {
          text: 'Change the text of ' + c('#status') + ' with JavaScript',
          check: function (t) { return scriptChanged(t, '#status'); }
        }
      ],
      hints: [
        'Write your spell between ' + c('<script>') + ' and ' + c('</script>') + '. Each line ends with a semicolon.',
        'Copy the lesson\'s example and change the name. Then check the ghost console.',
        'Is there a red error? Look closely at quotes and brackets. Every ' + c('(') + ' needs a ' + c(')') + '.'
      ],
      starter: page({ head: FONTS, css: CSS11, body: siteBody({ omens: 'marked', layout: true, script: '<script>\n  // Your first incantation goes here.\n\n</script>\n' }) }),
      solution: page({ head: FONTS, css: CSS11, body: siteBody({ omens: 'marked', layout: true, script: SCRIPT12 }) }),
      victory: 'The status line flickers and changes. Somewhere deep in the crypt, a clock that\'s been stopped for twenty years starts ticking again.'
    },

    {
      id: 'summon',
      act: 'spirit',
      requires: ['incantation'],
      title: 'Summoning jQuery',
      relic: { top: '$ ( )', bottom: 'SUMMONER', bg: '#0b2545', fg: '#bfe0ff' },
      story: '<p>Wisp pulls a dusty book from a shelf. On the cover is just a dollar sign.</p>' +
        '<p><em>"jQuery,"</em> they say, almost reverently. <em>"Back in 2006, writing JavaScript that worked in every browser was a nightmare, and this library fixed it. Half the old web runs on it. Modern JavaScript can do everything it does now, but its spells are short and charming, and you\'ll see it in every old tutorial and layout."</em></p>',
      lesson: '<p>jQuery is a <strong>library</strong>: someone else\'s code that you load before your own. Summon it with a script tag that has a ' + c('src') + ':</p>' +
        spell('<script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>') +
        '<p>After that, ' + c('$') + ' is jQuery. Give it a CSS selector and it finds elements:</p>' +
        spell('<script>\n  $(function () {\n    $("#status").text("The spirits are listening.");\n    $("h1").addClass("awake");\n  });\n</script>') +
        '<ul><li>' + c('$(function () { ... });') + ' means "when the page is ready, do this". Put your jQuery spells inside it.</li>' +
        '<li>' + c('.text("...")') + ' changes the text, like ' + c('textContent') + '.</li>' +
        '<li>' + c('.addClass("awake")') + ' adds a class, so a CSS rule can switch on. Your CSS already has an ' + c('h1.awake') + ' rule waiting.</li>' +
        '<li>Others to try: ' + c('.css("color", "red")') + ', ' + c('.hide()') + ', ' + c('.html("<b>hi</b>")') + '.</li></ul>' +
        '<p>Compared with plain JavaScript:</p>' +
        spell('document.querySelector("#status").textContent = "hi";   // plain JS\n$("#status").text("hi");                                // jQuery') +
        '<p class="aside-note">The jQuery script tag must come <em>before</em> your own script. Otherwise ' + c('$') + ' doesn\'t exist yet. That error looks like "$ is not defined".</p>',
      objectives: [
        {
          text: 'Summon jQuery with its ' + c('<script src="...">') + ' tag',
          check: function (t) {
            if (t.win.jQuery) return true;
            if (/jquery/i.test(t.code)) return 'jQuery didn\'t load. Check the address, and that you\'re online, since it comes from code.jquery.com.';
            return 'Add <script src="https://code.jquery.com/jquery-3.7.1.min.js"></script> above your own script.';
          }
        },
        {
          text: 'Wrap your spells in ' + c('$(function () { ... });'),
          check: function (t) {
            return /(\$|jQuery)\s*\(\s*(function\b|\([^)]*\)\s*=>|document\s*\)\s*\.\s*ready)/.test(t.scripts()) || 'Put your code inside $(function () { ... }); so it waits for the page.';
          }
        },
        {
          text: 'Change ' + c('#status') + ' with ' + c('.text()'),
          check: function (t) {
            if (!/\.(text|html)\s*\(/.test(t.scripts())) return 'Use jQuery\'s .text("...") on $("#status").';
            return scriptChanged(t, '#status');
          }
        },
        {
          text: 'Wake the ' + c('h1') + ' by adding the class ' + c('awake'),
          check: function (t) {
            var h1 = t.q('h1');
            if (!h1) return 'Where did your <h1> go?';
            if (t.static.querySelector('h1.awake')) return 'No cheating! Take class="awake" out of the HTML and add it with $("h1").addClass("awake");';
            return h1.classList.contains('awake') || 'The h1 sleeps on. Use $("h1").addClass("awake");';
          }
        }
      ],
      hints: [
        'Put the jQuery ' + c('<script src="...">') + ' line where the comment says, above your own ' + c('<script>') + '.',
        'Inside your script: ' + c('$(function () {') + ' on one line, ' + c('});') + ' a few lines below, and your spells between.',
        '"$ is not defined" means jQuery hasn\'t loaded before your code ran. Check the order of the script tags.'
      ],
      starter: page({ head: FONTS, css: CSS13, body: siteBody({ omens: 'marked', layout: true,
        script: '<!-- Summon jQuery on the line below, BEFORE your own script -->\n\n<script>\n  // Wait for the page, then change #status and wake the h1.\n\n</script>\n' }) }),
      solution: page({ head: FONTS, css: CSS13, body: siteBody({ omens: 'marked', layout: true, script: jq([JS.wake]) }) }),
      victory: 'The dollar sign on the book glows gold, and so does your title. "It answered you," Wisp breathes. "It doesn\'t answer everyone."'
    },

    {
      id: 'knock',
      act: 'spirit',
      requires: ['summon'],
      title: 'Knock Three Times',
      relic: { top: 'KNOCK', bottom: 'KNOCK KNOCK', bg: '#2b1a0e', fg: '#ffcf8a' },
      story: '<p>Behind the crypt, set into the hillside, is a small wooden door with no handle.</p>' +
        '<p><em>"Some doors only open if you ask properly,"</em> Wisp says. <em>"Three knocks, the old way. Let\'s teach your page to listen and to count."</em></p>',
      lesson: '<p>An <strong>event</strong> is something that happens on the page, like a click, a key press, or the mouse moving. With jQuery, ' + c('.on()') + ' runs a function whenever the event happens:</p>' +
        spell('$("#knock").on("click", function () {\n  console.log("Someone knocked!");\n});') +
        '<p>To <strong>count</strong>, keep a number in a variable made with ' + c('let') + ' (because it changes), <em>outside</em> the click function so it remembers between clicks:</p>' +
        spell('let knocks = 0;\n\n$("#knock").on("click", function () {\n  knocks = knocks + 1;\n  $("#count").text("Knocks: " + knocks);\n\n  if (knocks === 3) {\n    $("#secret").fadeIn(800);\n  }\n});') +
        '<ul><li>' + c('if (...) { ... }') + ' only runs its code when the condition is true. ' + c('===') + ' asks "is exactly equal to?" (one ' + c('=') + ' sets a value, three ' + c('===') + ' compare).</li>' +
        '<li>' + c('.fadeIn(800)') + ' fades a hidden element in over 800 milliseconds. Also try ' + c('.slideDown()') + ', ' + c('.show()') + ', ' + c('.toggle()') + '.</li></ul>' +
        '<p>For it to fade <em>in</em>, the secret must start hidden. That part is CSS: ' + c('display: none;') + '.</p>',
      objectives: [
        {
          text: c('#secret') + ' is hidden when the page loads',
          check: function (t) {
            if (!t.q('#secret')) return 'The <div id="secret"> is missing from your HTML.';
            return !t.visible('#secret') || 'The secret is in plain sight! Hide it with CSS: #secret { display: none; }';
          }
        },
        {
          text: 'Each knock updates ' + c('#count'),
          check: async function (t) {
            await t.reload();
            if (!t.q('#knock') || !t.q('#count')) return 'Keep the #knock button and the #count paragraph in your HTML.';
            await t.click('#knock');
            if (!/\b1\b/.test(t.text('#count'))) return 'After one knock, #count says "' + t.text('#count') + '". It should mention 1.';
            await t.click('#knock');
            return /\b2\b/.test(t.text('#count')) || 'After two knocks, #count says "' + t.text('#count') + '". Is the count kept outside the click function?';
          }
        },
        {
          text: 'The third knock (and not before) reveals ' + c('#secret'),
          check: async function (t) {
            await t.reload();
            if (!t.q('#knock') || !t.q('#secret')) return 'Keep #knock and #secret in your HTML.';
            await t.click('#knock');
            await t.click('#knock');
            if (t.visible('#secret')) return 'The door opened after only two knocks. Too eager!';
            await t.click('#knock');
            await t.wait(150);
            return t.visible('#secret') || 'Three knocks, and the door stays shut. Use if (knocks === 3) { $("#secret").fadeIn(); }';
          }
        }
      ],
      hints: [
        'Start with just the click: put ' + c('console.log("knock");') + ' inside ' + c('.on("click", function () { ... })') + ' and check the console.',
        'Then add 1 to ' + c('knocks') + ' inside the click function, and show it with ' + c('$("#count").text("Knocks: " + knocks);') + '.',
        'The ' + c('#secret { display: none; }') + ' rule goes in the CSS, where the comment says.'
      ],
      starter: page({ head: FONTS, css: CSS14_START, body: siteBody({ omens: 'marked', layout: true, door: true, script: jq([JS.wake, JS.knockStart]) }) }),
      solution: page({ head: FONTS, css: CSS14, body: siteBody({ omens: 'marked', layout: true, door: true, script: jq([JS.wake, JS.knock]) }) }),
      victory: 'On the third knock the little door swings inward, and candlelight spills out across the grass. Wisp zips inside before you can stop them.'
    },

    {
      id: 'skull',
      act: 'spirit',
      requires: ['summon'],
      title: 'The Fortune-Telling Skull',
      relic: { top: 'MATH.RANDOM', bottom: 'ORACLE', bg: '#20103a', fg: '#e8c8ff' },
      story: '<p>Deep in the crypt, on a velvet cushion, sits a skull with a very smug expression.</p>' +
        '<p><em>"It tells fortunes,"</em> Wisp says. <em>"Or it would, if anyone gave it some. Random generators are a hobby-site classic: random quotes, random pets, random buttons. All you need is a list and a roll of the dice."</em></p>',
      lesson: '<p>An <strong>array</strong> is a list of values in square brackets, separated by commas:</p>' +
        spell('const fortunes = [\n  "Yes, but only at midnight.",\n  "The moths say no.",\n  "Ask again when the candle burns low."\n];') +
        '<p>Each item has a number called its <strong>index</strong>, <em>starting from 0</em>. ' + c('fortunes[0]') + ' is the first fortune and ' + c('fortunes[2]') + ' is the third. ' + c('fortunes.length') + ' is how many there are (3).</p>' +
        '<p>To pick one at random:</p>' +
        spell('const i = Math.floor(Math.random() * fortunes.length);\n$("#fortune").text(fortunes[i]);') +
        '<ul><li>' + c('Math.random()') + ' gives a random number from 0 up to (but never quite) 1.</li>' +
        '<li>Multiplying by the length stretches that to between 0 and 3 (never quite 3).</li>' +
        '<li>' + c('Math.floor()') + ' chops off the decimals, so you get 0, 1 or 2, which is exactly a valid index.</li></ul>' +
        '<p>Put that inside a click handler on ' + c('#ask') + ' and the skull speaks.</p>',
      objectives: [
        {
          text: 'Asking the skull (clicking ' + c('#ask') + ') shows a fortune in ' + c('#fortune'),
          check: async function (t) {
            if (!t.q('#ask') || !t.q('#fortune')) return 'Keep the #ask button and the #fortune paragraph in your HTML.';
            var before = t.text('#fortune');
            await t.click('#ask');
            var after = t.text('#fortune');
            if (!after) return 'The fortune is blank. Is your array empty?';
            if (after === before) return 'The skull is still silent. Clicking #ask should change #fortune.';
            if (after === 'undefined') return 'The skull said "undefined". That means the index doesn\'t point at anything. Check your Math.floor(Math.random() * fortunes.length).';
            return true;
          }
        },
        {
          text: 'The skull knows at least three different fortunes, chosen at random',
          check: async function (t) {
            var seen = {};
            for (var i = 0; i < 40; i++) {
              await t.click('#ask', 0);
              seen[t.text('#fortune')] = true;
            }
            var n = Object.keys(seen).filter(function (k) { return k && k !== 'undefined'; }).length;
            return n >= 3 || 'After 40 questions the skull only said ' + n + ' different thing' + (n === 1 ? '' : 's') + '. Add more fortunes, and pick them with Math.random().';
          }
        }
      ],
      hints: [
        'Fill the array first. Each fortune goes in quotes, with commas <em>between</em> them.',
        'Then: ' + c('$("#ask").on("click", function () { ... });') + ' with the two random-picking lines inside.',
        'Getting "undefined"? Check the spelling of ' + c('fortunes') + '. It must match exactly, everywhere.'
      ],
      starter: page({ head: FONTS, css: CSS14, body: siteBody({ omens: 'marked', layout: true, door: true, skull: true, script: jq([JS.wake, JS.knock, JS.skullStart]) }) }),
      solution: page({ head: FONTS, css: CSS14, body: siteBody({ omens: 'marked', layout: true, door: true, skull: true, script: jq([JS.wake, JS.knock, JS.skull]) }) }),
      victory: 'The skull clears its throat (somehow) and announces: "You will build many websites." Wisp claps, which is mostly just flickering.'
    },

    {
      id: 'counter',
      act: 'spirit',
      requires: ['summon'],
      title: 'The Restless Hit Counter',
      relic: { top: 'LOCAL', bottom: 'STORAGE LICH', bg: '#000000', fg: '#8fd16a' },
      story: '<p>Nailed to the crypt wall is an old hit counter. Its digits are spinning slowly backwards.</p>' +
        '<p><em>"Every homepage had one,"</em> Wisp says. <em>"Little green numbers at the bottom: you are visitor 000666. But a page forgets everything when it closes. To count visits, it has to write them down somewhere."</em></p>',
      lesson: '<p><strong>localStorage</strong> is a little notebook the browser keeps for your site. You write things in it under a name you choose, and they\'re still there when the visitor comes back tomorrow:</p>' +
        spell('localStorage.setItem("visits", 3);     // write it down\nlocalStorage.getItem("visits");        // read it back: "3"\nlocalStorage.removeItem("visits");     // rub it out') +
        '<p>Two catches:</p>' +
        '<ul><li>It only stores <em>text</em>. You put in ' + c('3') + ' and get back ' + c('"3"') + ', and ' + c('"3" + 1') + ' is ' + c('"31"') + ', not 4! Turn it back into a number with ' + c('Number()') + '.</li>' +
        '<li>On the very first visit there\'s nothing written yet, so ' + c('getItem') + ' gives you ' + c('null') + '. Luckily, ' + c('Number(null)') + ' is ' + c('0') + '.</li></ul>' +
        spell('let visits = Number(localStorage.getItem("visits"));\nvisits = visits + 1;\nlocalStorage.setItem("visits", visits);\n$("#visits").text(visits);') +
        '<p>That runs every time the page loads: read, add one, write it back, show it.</p>' +
        '<p class="aside-note">localStorage lives in each visitor\'s own browser, so this counts <em>your</em> visits, not everybody\'s. Old sites used free counter services, which kept one shared number on a server. (In this game each page also gets its own pretend notebook, so you can\'t accidentally erase your progress.)</p>',
      objectives: [
        {
          text: 'The first visit shows ' + c('1') + ' in ' + c('#visits'),
          check: async function (t) {
            t.resetStorage();
            await t.reload();
            if (!t.q('#visits')) return 'Keep the <span id="visits"> in your HTML.';
            var shown = t.text('#visits');
            if (shown === '1') return true;
            if (shown === '0') return 'Still 0. When the page loads, read the count, add 1 and show it with $("#visits").text(...).';
            if (shown === 'NaN') return 'NaN means "not a number". Read the count with Number(localStorage.getItem("visits")), so a missing count becomes 0.';
            return 'On a first visit #visits should say 1, but it says "' + shown + '".';
          }
        },
        {
          text: 'It remembers: the third visit shows ' + c('3'),
          check: async function (t) {
            t.resetStorage();
            await t.reload();
            await t.reload();
            await t.reload();
            var shown = t.text('#visits');
            if (shown === '3') return true;
            if (shown === '111' || shown === '11') return 'It says "' + shown + '": the 1s were glued together like text. Wrap getItem in Number(...) before adding.';
            if (shown === '1') return 'Every visit says 1, so nothing is written down. Save the new count with localStorage.setItem("visits", visits).';
            return 'After three visits #visits should say 3, but it says "' + shown + '".';
          }
        },
        {
          text: 'Clicking ' + c('#forget') + ' wipes the count, so the next visit is ' + c('1') + ' again',
          check: async function (t) {
            t.resetStorage();
            await t.reload();
            await t.reload();
            if (!t.q('#forget')) return 'Keep the #forget button in your HTML.';
            await t.click('#forget');
            await t.reload();
            var shown = t.text('#visits');
            return shown === '1' || 'After forgetting, the next visit should start again at 1, but it says "' + shown + '". Use localStorage.removeItem("visits") in the click handler.';
          }
        }
      ],
      hints: [
        'Start with just the counting: read, add one, write, show. The forget button can wait.',
        'Copy the four lines from the lesson. They go inside ' + c('$(function () { ... })') + ', not inside a click handler, so they run on every visit.',
        'For the button: ' + c('$("#forget").on("click", function () { localStorage.removeItem("visits"); });') + '. Use the same name as in setItem.'
      ],
      starter: page({ head: FONTS, css: CSS16, body: siteBody({ omens: 'marked', layout: true, door: true, skull: true, counter: true, script: jq([JS.wake, JS.knock, JS.skull, JS.counterStart]) }) }),
      solution: FINAL,
      victory: 'The digits shudder, stop, and click forwards: 1. You leave and come back: 2. "It remembers you," Wisp says, and sounds a little jealous.'
    },

    {
      id: 'raise',
      act: 'spirit',
      requires: ['runes', 'seance', 'hover', 'knock', 'skull', 'counter'],
      title: 'Raise Your Homepage',
      relic: { top: 'WEBMASTER', bottom: 'OF THE DEAD', bg: '#b3142e', fg: '#fff2d0' },
      story: '<p>You\'ve built The Hollow Moon stone by stone. But it\'s Wisp\'s idea of a homepage, and you need your own.</p>' +
        '<p><em>"Make it yours,"</em> they say quietly. <em>"New name, new colours, your own words. Then take it out of the graveyard and put it on the real web, where people can find it. That\'s what I never did. My site\'s just a stone now."</em></p>',
      lesson: '<p>This chamber has no new spells, just everything you\'ve learned. Change whatever you like. Some ideas:</p>' +
        '<ul><li>Swap the skull portrait for another gif: ' + c('img/gifs/skull-jewelled.gif') + ', ' + c('img/gifs/ghost-small.gif') + ', ' + c('img/gifs/tombstone-rip.gif') + ' or ' + c('img/gifs/coffin-purple.gif') + '.</li>' +
        '<li>Rewrite the status, the things that haunt you, the omens, the fortunes.</li>' +
        '<li>Pick a new palette. Try a site like <em>coolors.co</em>, or just pick moods: bruise purple, swamp green, old blood.</li>' +
        '<li>Add sections: a "currently" list, a shrine to something you love, a links page to your favourite sites.</li></ul>' +
        '<h3>Taking it to the real web</h3>' +
        '<ol><li>Press <strong>Download .html</strong> above the grimoire. Your page is saved as ' + c('index.html') + '.</li>' +
        '<li>Make a free account at <strong>neocities.org</strong>.</li>' +
        '<li>On your dashboard, upload ' + c('index.html') + ', replacing the one Neocities made for you.</li>' +
        '<li>Make a folder called ' + c('img') + ' (with ' + c('gifs') + ' inside it, if you used the gifs) and upload any pictures you used. (You can download them from this game\'s ' + c('img/') + ' folder, or better, draw your own.)</li>' +
        '<li>Visit your site. Then go and sign someone else\'s guestbook.</li></ol>',
      objectives: [
        {
          text: 'Give your site its own name, in the ' + c('h1') + ' and the ' + c('<title>'),
          check: function (t) {
            var h1 = t.q('h1');
            var old = t.text(t.starter.querySelector('h1'));
            if (!h1 || !t.text(h1)) return 'Your page needs an <h1> with its name.';
            if (t.text(h1) === old) return 'Your h1 still says "' + old + '". What\'s your site called?';
            if (!t.doc.title.trim() || t.doc.title.trim() === t.starter.title.trim()) return 'Change the <title> in the head too. It\'s the name on the browser tab.';
            return true;
          }
        },
        {
          text: 'Write your own words in the sidebar',
          check: function (t) {
            var mine = t.static.querySelector('aside');
            var old = t.starter.querySelector('aside');
            if (!mine) return 'Keep your <aside>. Every homepage needs a sidebar.';
            return t.text(mine) !== t.text(old) || 'Your sidebar still has Wisp\'s words in it. What\'s your mood? What are you listening to?';
          }
        },
        {
          text: 'Choose your own colours (change the page background)',
          check: function (t) {
            var bg = t.bg(t.doc.body);
            return bg !== 'rgb(11, 7, 16)' || 'Still Wisp\'s ink-black background. Change body\'s background-color to your own.';
          }
        },
        {
          text: 'Keep the bones whole: ' + c('header') + ', ' + c('nav') + ', ' + c('main') + ' and ' + c('footer'),
          check: function (t) {
            var missing = ['header', 'nav', 'main', 'footer'].filter(function (tag) { return !t.q(tag); });
            return !missing.length || 'Something\'s missing: <' + missing.join('>, <') + '>.';
          }
        },
        {
          text: 'Keep the spirit alive: jQuery still loads',
          check: function (t) {
            return !!t.win.jQuery || 'jQuery isn\'t loading anymore. Keep its <script src="..."> tag before your own script.';
          }
        }
      ],
      hints: [
        'The name appears twice: in ' + c('<title>') + ' near the top, and in the ' + c('<h1>') + '.',
        'The background colour is in the first ' + c('body { }') + ' rule. Keep it readable against your text colour.',
        'The hit counter has its own ' + c('#visits') + ' rule, so restyle that too if you like.'
      ],
      starter: FINAL,
      solution: FINAL
        .replace('<title>The Hollow Moon</title>', '<title>Bramblewick Hollow</title>')
        .replace('<h1>The Hollow Moon</h1>', '<h1>Bramblewick Hollow</h1>')
        .replace('Listening to: rain on the gutters', 'Listening to: an owl, very badly')
        .replace('background-color: #0b0710;', 'background-color: #10170c;'),
      victory: 'The ground shakes. Your gravestone cracks down the middle, and out of it rises a page: yours, glowing and alive. "Go on," says Wisp. "Put it on the web. Somebody\'s out there looking for exactly this."'
    },

    // ================= ACT IV: THE FORBIDDEN ARTS (advanced) =================

    {
      id: 'gallery',
      act: 'arts',
      requires: ['hover'],
      title: 'The Gallery of the Departed',
      relic: { top: 'GRAYSCALE', bottom: 'GHOUL', bg: '#2b2b2b', fg: '#d9d9d9' },
      story: '<p>Wisp\'s light dims to an uneasy purple.</p>' +
        '<p><em>"There\'s a door under the crypt I never told you about. The arts down there are… less beginner-friendly. Take the gallery. The portraits should look properly <strong>dead</strong>, faded and grey, and come back to life when someone looks at them. And they need to hang in rows, not a heap."</em></p>',
      lesson: '<h3>CSS filters</h3>' +
        '<p>' + c('filter') + ' runs a picture (or any element) through effects, like a photo app. List several and they apply in order:</p>' +
        spell('img {\n  filter: grayscale(100%) sepia(60%) brightness(0.8);\n}') +
        '<ul><li>' + c('grayscale(100%)') + ', ' + c('sepia(60%)') + ': drain or age the colour</li>' +
        '<li>' + c('brightness(0.7)') + ', ' + c('contrast(1.5)') + ', ' + c('saturate(3)') + ': 1 means unchanged</li>' +
        '<li>' + c('blur(3px)') + ', ' + c('invert(1)') + ', ' + c('hue-rotate(90deg)') + ' (spins every colour around the colour wheel)</li>' +
        '<li>' + c('drop-shadow(0 0 10px #8fd16a)') + ': like ' + c('box-shadow') + ', but it follows the <em>shape</em> of transparent pictures, not their rectangle. That makes a perfect ghostly glow.</li></ul>' +
        '<h3>Waking up gradually</h3>' +
        '<p>Change the filter on ' + c(':hover') + ', and add a ' + c('transition') + ' to the normal rule so the change fades instead of snapping:</p>' +
        spell('.gallery img {\n  transition: filter 0.6s ease;\n}\n\n.gallery img:hover {\n  filter: grayscale(0%) drop-shadow(0 0 10px #8fd16a);\n}') +
        '<h3>Rows: CSS grid</h3>' +
        '<p>Flexbox lines things up in one direction. <strong>Grid</strong> does rows and columns at once, which is perfect for galleries:</p>' +
        spell('.gallery {\n  display: grid;\n  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));\n  gap: 20px;\n}') +
        '<p>That reads: "make as many columns as fit, each at least 150px wide, sharing the leftover space". The gallery reflows by itself on small screens, with no media queries.</p>',
      objectives: [
        {
          text: c('.gallery') + ' is a CSS grid, with portraits side by side',
          check: function (t) {
            var g = t.q('.gallery');
            if (!g) return 'The <div class="gallery"> is missing.';
            if (!/grid/.test(t.css(g, 'display'))) return '.gallery needs display: grid;';
            var figs = t.qa('.gallery > figure');
            var tops = figs.map(function (f) { return Math.round(f.getBoundingClientRect().top); });
            var shared = tops.some(function (top, i) { return tops.indexOf(top) !== i; });
            return shared || 'It\'s a grid, but with only one column. Add grid-template-columns.';
          }
        },
        {
          text: 'Every portrait looks dead: at least two filters chained on each',
          check: function (t) {
            var imgs = t.qa('.gallery img');
            if (!imgs.length) return 'Where did the portraits go?';
            var weak = imgs.filter(function (img) { return countFilters(t.css(img, 'filter')) < 2; });
            if (weak.length === imgs.length) return 'No portrait has two filters yet. Chain them with spaces: filter: grayscale(100%) sepia(60%);';
            return !weak.length || weak.length + ' portrait(s) are still too lively. Put the filter on .gallery img so it hits all of them.';
          }
        },
        {
          text: 'Hovering a portrait changes its ' + c('filter'),
          check: function (t) {
            var hover = t.rules().some(function (r) {
              return r.selectorText && /:hover/.test(r.selectorText) && /img/.test(r.selectorText) && r.style.getPropertyValue('filter');
            });
            return hover || 'No hover rule with a filter yet. Try .gallery img:hover { filter: none; }';
          }
        },
        {
          text: 'They wake up gradually, with a ' + c('transition') + ' on the filter',
          check: function (t) {
            var img = t.q('.gallery img');
            if (!img) return 'Where did the portraits go?';
            var props = t.layers(t.css(img, 'transition-property'));
            var times = t.layers(t.css(img, 'transition-duration'));
            var fades = props.some(function (p, i) {
              return (p === 'filter' || p === 'all') && parseFloat(times[i % times.length]) > 0;
            });
            return fades || 'The change snaps instantly. Add transition: filter 0.6s; to .gallery img (the normal rule, not the hover one).';
          }
        },
        {
          text: 'Somewhere, a ghostly glow made with ' + c('drop-shadow()'),
          check: function (t) {
            var glow = t.rules().some(function (r) {
              return r.style && /drop-shadow\(/.test(r.style.getPropertyValue('filter'));
            });
            return glow || 'No drop-shadow() filter anywhere yet. It\'s lovely in the hover rule.';
          }
        }
      ],
      hints: [
        'Three rules do it all: ' + c('.gallery') + ' (grid), ' + c('.gallery img') + ' (the dead look and the transition), and ' + c('.gallery img:hover') + ' (alive and glowing).',
        'Filters chain with spaces, not commas. ' + c('filter: grayscale(1), sepia(1);') + ' is broken and gets ignored entirely.'
      ],
      starter: page({ title: 'The Gallery of the Departed', head: FONTS, css: GALLERY_START_CSS, body: GALLERY_BODY }),
      solution: page({ title: 'The Gallery of the Departed', head: FONTS, css: GALLERY_CSS, body: GALLERY_BODY }),
      victory: 'The portraits drain to the colour of old photographs. When you pass, each one blinks, flushes with colour, and glows. Sir Flaps salutes.'
    },

    {
      id: 'wallpaper',
      act: 'arts',
      requires: ['paint'],
      title: 'Wallpaper of the Crypt',
      relic: { top: 'TILED', bottom: 'TOMB', bg: '#2a2133', fg: '#c9b8e8' },
      story: '<p>This room is bare: no texture, no depth, just flat dark nothing.</p>' +
        '<p><em>"In my day,"</em> Wisp says, <em>"every page had wallpaper. Tiled bricks, starfields, animated flames, all of it. The trick to doing it <strong>well</strong> is layers: the pattern underneath, a gradient over it so the text stays readable, and maybe a cobweb in the corner. The good ones felt like rooms."</em></p>',
      lesson: '<h3>Background images</h3>' +
        spell('body {\n  background-image: url(img/tile-bricks.svg);\n  background-repeat: repeat;         /* tile it (the default) */\n  background-attachment: fixed;      /* stays put when you scroll */\n}') +
        '<ul><li>' + c('background-repeat') + ': ' + c('repeat') + ', ' + c('repeat-x') + ' (one row), ' + c('repeat-y') + ', or ' + c('no-repeat') + '.</li>' +
        '<li>' + c('background-position') + ': where it sits, e.g. ' + c('top right') + ', ' + c('center') + ', ' + c('20px 40px') + '.</li>' +
        '<li>' + c('background-size') + ': ' + c('cover') + ' (fill everything), ' + c('contain') + ', or ' + c('64px') + '.</li></ul>' +
        '<p>Textures you can use: ' + c('img/tile-bricks.svg') + ', ' + c('img/tile-stars.svg') + ', ' + c('img/cobweb.svg') + '.</p>' +
        '<h3>Gradients</h3>' +
        '<p>A gradient is an <em>image</em> made of colours, so it goes in ' + c('background-image') + ' too:</p>' +
        spell('linear-gradient(to right, #3a0c16, #0b0710, #3a0c16)\nradial-gradient(circle at top, #2a1238, #05030a 70%)\nrepeating-linear-gradient(45deg, #111 0 10px, #222 10px 20px)') +
        '<h3>Layers</h3>' +
        '<p>Give several backgrounds at once, separated by commas. <strong>The first one listed is on top.</strong> Each other background property can then have a comma list too, one value per layer, in the same order:</p>' +
        spell('body {\n  background-image:\n    url(img/cobweb.svg),                                           /* top */\n    linear-gradient(rgba(0, 0, 0, 0.2), rgba(0, 0, 0, 0.9)),     /* middle */\n    url(img/tile-bricks.svg);                                      /* bottom */\n  background-repeat: no-repeat, no-repeat, repeat;\n  background-position: top right, 0 0, 0 0;\n}') +
        '<p>' + c('rgba(0, 0, 0, 0.9)') + ' is black at 90% strength. The last number is <em>opacity</em>, from 0 (invisible) to 1. A see-through gradient over a busy texture is how you keep text readable.</p>',
      objectives: [
        {
          text: 'The page is papered with a tiling image',
          check: async function (t) {
            var layers = t.backgrounds(t.doc.body);
            if (!layers.length) layers = t.backgrounds(t.doc.documentElement);
            var tile = layers.filter(function (l) { return /url\(/.test(l.image) && l.repeat !== 'no-repeat'; })[0];
            if (!tile) return 'No tiled image on the body yet. Try background-image: url(img/tile-bricks.svg);';
            return !!(await t.loadImage(t.urls(tile.image)[0])) || 'The wallpaper image can\'t be found. Check the file name.';
          }
        },
        {
          text: 'A gradient layered <em>over</em> the wallpaper, on the same element',
          check: function (t) {
            var layers = t.backgrounds(t.doc.body);
            if (!layers.length) layers = t.backgrounds(t.doc.documentElement);
            var g = layers.findIndex(function (l) { return /gradient\(/.test(l.image); });
            var tile = layers.findIndex(function (l) { return /url\(/.test(l.image) && l.repeat !== 'no-repeat'; });
            if (g === -1) return 'No gradient in the body\'s background-image yet. Add one, separated from the tile by a comma.';
            if (tile !== -1 && g > tile) return 'Your gradient is underneath the wallpaper. The first layer listed is the top one.';
            return tile !== -1 || 'Keep the tiling wallpaper too, under the gradient.';
          }
        },
        {
          text: 'The ' + c('header') + ' wears a ' + c('linear-gradient'),
          check: function (t) {
            var h = t.q('header');
            if (!h) return 'Where did the <header> go?';
            return /linear-gradient\(/.test(t.css(h, 'background-image')) || 'Give the header background-image: linear-gradient(...);';
          }
        },
        {
          text: 'A cobweb (any non-repeating image) hangs in the top-right corner',
          check: async function (t) {
            var els = [t.doc.documentElement].concat(t.qa('*'));
            for (var i = 0; i < els.length; i++) {
              var hit = t.backgrounds(els[i]).filter(function (l) {
                if (!/url\(/.test(l.image) || l.repeat !== 'no-repeat') return false;
                var p = l.position.split(/\s+/);
                return (/^(100%|right)$/.test(p[0]) && /^(0%|0px|top)$/.test(p[1])) ||
                  (p.length === 4 && p[0] === 'right' && p[2] === 'top');
              })[0];
              if (hit) return !!(await t.loadImage(t.urls(hit.image)[0])) || 'The cobweb image can\'t be found. Check the file name.';
            }
            return 'No image hanging in the top-right corner yet. Add a layer like url(img/cobweb.svg) with no-repeat and position top right.';
          }
        },
        {
          text: 'The text stays readable: ' + c('main') + ' has a mostly solid background colour',
          check: function (t) {
            var m = t.q('main');
            if (!m) return 'Where did <main> go?';
            var bg = t.css(m, 'background-color');
            var alpha = /rgba/.test(bg) ? parseFloat(t.layers(bg.replace(/^rgba\(|\)$/g, ''))[3]) : (t.transparent(bg) ? 0 : 1);
            return alpha >= 0.6 || 'The names are lost against the bricks. Give main a background-color at least 60% solid, like rgba(11, 7, 16, 0.85).';
          }
        }
      ],
      hints: [
        'Write the whole body background as one ' + c('background-image') + ' with three comma-separated layers, then matching ' + c('background-repeat') + ' and ' + c('background-position') + ' lists.',
        'Order matters twice: in each list, the first value belongs to the first (top) layer.'
      ],
      starter: page({ title: 'The Crypt Wall', head: FONTS, css: WALL_START_CSS, body: WALL_BODY }),
      solution: page({ title: 'The Crypt Wall', head: FONTS, css: WALL_CSS, body: WALL_BODY }),
      victory: 'Stone by stone, the walls appear: old brick, deepening into shadow, with a cobweb swaying in the corner. "Now THAT," Wisp says, "is a homepage background."'
    },

    {
      id: 'sigils',
      act: 'arts',
      requires: ['hover', 'names'],
      title: 'Cursors & Sigils',
      relic: { top: 'CURSOR', bottom: 'CURSED', bg: '#12081c', fg: '#c9f5b0' },
      story: '<p>On the wall of this room is a row of strange symbols. As you reach for one, your hand changes shape.</p>' +
        '<p><em>"Sigils,"</em> Wisp says. <em>"Two of them. One is the tiny picture in the browser tab: the <strong>favicon</strong>, your site\'s flag. The other is the cursor itself. On the old web, a custom cursor was a <strong>statement</strong>. Just pick one people can still aim with."</em></p>',
      lesson: '<h3>Favicons</h3>' +
        '<p>Add a ' + c('<link>') + ' in the ' + c('<head>') + ':</p>' +
        spell('<link rel="icon" href="img/favicon-skull.png">') +
        '<p>Use a small square image: 32×32 ' + c('.png') + ' is the safe choice, ' + c('.ico') + ' is the classic, and ' + c('.svg') + ' works in most modern browsers. Browsers cache favicons stubbornly, so if yours doesn\'t update, try a hard refresh or a private window.</p>' +
        '<p class="aside-note">The mirror can\'t change <em>this</em> tab\'s icon, so the spell checks that your link points at a real image. Download your page to see the favicon for real.</p>' +
        '<h3>Cursors</h3>' +
        spell('body {\n  cursor: url(img/cursor-wand.png) 7 7, auto;\n}') +
        '<ul><li>' + c('url(...)') + ': the cursor picture. Keep it small: 32×32 is safest, and browsers ignore anything over 128×128.</li>' +
        '<li>' + c('7 7') + ': the <strong>hotspot</strong>, which is the exact pixel that clicks, counted from the top-left corner. For the wand, that\'s the star. Get it wrong and visitors miss every link.</li>' +
        '<li>' + c(', auto') + ': the <strong>fallback</strong>, used if the picture fails. It\'s <em>required</em>: without it, the whole declaration is thrown away.</li></ul>' +
        '<p>Cursors you can use: ' + c('img/cursor-wand.png') + ' (hotspot 7 7), ' + c('img/cursor-ghost.png') + ' and ' + c('img/cursor-blood.png') + ' (both 2 2).</p>' +
        '<p>Different elements can have different cursors. Links usually fall back to ' + c('pointer') + ', and there are plenty of built-in keywords: ' + c('pointer') + ', ' + c('help') + ', ' + c('wait') + ', ' + c('crosshair') + ', ' + c('not-allowed') + ', ' + c('grab') + ', ' + c('zoom-in') + '.</p>' +
        '<p class="aside-note">Phones and tablets have no cursor at all, so never hide anything important behind one.</p>',
      objectives: [
        {
          text: 'A favicon ' + c('<link rel="icon">') + ' in the head, pointing at a real image',
          check: async function (t) {
            var link = t.doc.querySelector('link[rel~="icon" i]');
            if (!link) return 'No <link rel="icon" href="..."> found.';
            if (link.parentElement !== t.doc.head) return 'Your favicon link is in the body. It belongs in the <head>.';
            return !!(await t.loadImage(link.href)) || 'The favicon at "' + link.getAttribute('href') + '" can\'t be found. Try img/favicon-skull.png';
          }
        },
        {
          text: 'A custom cursor image for the whole page, with a fallback',
          check: async function (t) {
            var cur = t.css(t.doc.body, 'cursor');
            if (!/url\(/.test(cur)) {
              if (/cursor\s*:[^;]*url\(/.test(t.code)) return 'Your cursor is being ignored. A url() cursor must end with a fallback keyword: cursor: url(img/cursor-wand.png) 7 7, auto;';
              return 'Give body a cursor: url(img/cursor-wand.png) 7 7, auto;';
            }
            var img = await t.loadImage(t.urls(cur)[0]);
            if (!img) return 'The cursor image can\'t be found. Check the file name.';
            if (img.naturalWidth > 128 || img.naturalHeight > 128) return 'That cursor is ' + img.naturalWidth + '×' + img.naturalHeight + '. Browsers ignore cursors over 128px, so use something small, like img/cursor-wand.png.';
            return true;
          }
        },
        {
          text: 'The page cursor has a hotspot set',
          check: function (t) {
            return /url\([^)]*\)\s+-?[\d.]+(px)?\s+-?[\d.]+/.test(t.css(t.doc.body, 'cursor')) ||
              'Add the hotspot numbers after the url(): cursor: url(...) 7 7, auto;';
          }
        },
        {
          text: 'Links get a cursor image of their own',
          check: async function (t) {
            var a = t.q('nav a');
            if (!a) return 'Where did the nav links go?';
            var cur = t.css(a, 'cursor');
            if (!/url\(/.test(cur)) return 'Links need their own url() cursor, like url(img/cursor-blood.png) 2 2, pointer;';
            if (cur === t.css(t.doc.body, 'cursor')) return 'Links use the same cursor as the page. Give them a different one.';
            return !!(await t.loadImage(t.urls(cur)[0])) || 'The link cursor image can\'t be found.';
          }
        },
        {
          text: 'The forbidden button refuses you with the ' + c('not-allowed') + ' cursor',
          check: function (t) {
            var b = t.q('#forbidden');
            if (!b) return 'Where did the #forbidden button go?';
            return t.css(b, 'cursor') === 'not-allowed' || 'Give #forbidden the built-in cursor: not-allowed;';
          }
        }
      ],
      hints: [
        'The favicon goes in the HTML ' + c('<head>') + ', and the cursors go in the CSS: three rules, for ' + c('body') + ', ' + c('a') + ' and ' + c('#forbidden') + '.',
        'If a cursor won\'t show, it\'s nearly always the missing fallback. Every ' + c('url()') + ' cursor ends with ' + c(', auto') + ' or another keyword.'
      ],
      starter: page({ title: 'Cursors & Sigils', head: FONTS + '  <!-- Your favicon link goes here -->\n', css: css(ARTS_BASE, '\n    /* Cursors go here */\n'), body: SIGILS_BODY }),
      solution: page({ title: 'Cursors & Sigils', head: FONTS + '  <link rel="icon" href="img/favicon-skull.png">\n', css: SIGILS_CSS, body: SIGILS_BODY }),
      victory: 'The sigils flare. Your hand becomes a wand, the links turn to blood, and the forbidden button glares at you. Wisp tries to touch the cursor and goes straight through it.'
    },

    {
      id: 'bells',
      act: 'arts',
      requires: ['summon'],
      title: 'The Bell Tower',
      relic: { top: 'NO', bottom: 'AUTOPLAY', bg: '#3a0c16', fg: '#ffcf8a' },
      story: '<p>A narrow stair winds up to a bell tower. A rope hangs from the dark.</p>' +
        '<p><em>"Sound,"</em> Wisp says, with feeling. <em>"The most powerful spell, and the most abused. In 2004 you\'d open a homepage and a MIDI would start blaring with no way to stop it. People closed the tab and never came back. Do it properly: <strong>the visitor chooses</strong>, it isn\'t too loud, and there\'s always a way to make it stop."</em></p>',
      lesson: '<h3>A player the visitor controls</h3>' +
        spell('<audio controls loop src="sounds/drone.wav"></audio>') +
        '<p>' + c('controls') + ' shows play, pause and volume buttons. ' + c('loop') + ' repeats. There\'s also ' + c('autoplay') + ', but <strong>don\'t use it</strong>. Browsers block sound that plays before the visitor has interacted with the page, and it\'s rude anyway.</p>' +
        '<h3>Sound effects from JavaScript</h3>' +
        spell('const bell = new Audio("sounds/bell.wav");\nbell.volume = 0.4;          // 0 is silent, 1 is full volume\n\n$("#ring").on("click", function () {\n  bell.currentTime = 0;      // rewind, so fast clicks ring every time\n  bell.play();\n});') +
        '<p>' + c('new Audio(...)') + ' loads a sound without showing a player. Make it <em>once</em>, outside the click handler, and reuse it. Without ' + c('currentTime = 0') + ', clicking while it\'s still ringing does nothing, because it\'s already playing.</p>' +
        '<h3>A mute button</h3>' +
        '<p>Keep a ' + c('true') + '/' + c('false') + ' variable (a <strong>boolean</strong>). ' + c('!') + ' means "not", so ' + c('muted = !muted') + ' flips it:</p>' +
        spell('let muted = false;\n\n$("#mute").on("click", function () {\n  muted = !muted;\n  $(this).text(muted ? "Unmute" : "Mute");\n});') +
        '<p>' + c('muted ? "Unmute" : "Mute"') + ' is a tiny ' + c('if') + '/' + c('else') + ': if muted, then "Unmute", otherwise "Mute". Inside an event handler, ' + c('$(this)') + ' is the element that was clicked. Now make ' + c('#ring') + ' check ' + c('muted') + ' before it plays.</p>' +
        '<p>Sounds you can use: ' + c('sounds/bell.wav') + ', ' + c('sounds/creak.wav') + ', ' + c('sounds/thunder.wav') + ', ' + c('sounds/chime.wav') + ', ' + c('sounds/drone.wav') + ' (made to loop).</p>' +
        '<p class="aside-note">On your real site: ' + c('.mp3') + ' files are much smaller than ' + c('.wav') + '. Only use sounds you\'re allowed to (freesound.org lists each one\'s licence, so credit the makers). Some free hosts limit which file types you can upload, so check before you build a jukebox.</p>',
      objectives: [
        {
          text: 'An ' + c('<audio>') + ' player with ' + c('controls') + ' for ' + c('sounds/drone.wav') + ' (or any real sound)',
          check: async function (t) {
            var audio = t.q('audio');
            if (!audio) return 'No <audio> element yet.';
            if (!audio.hasAttribute('controls')) return 'Your <audio> has no controls, so visitors can\'t start or stop it. Add the controls attribute.';
            var source = audio.getAttribute('src') ? audio.src : (audio.querySelector('source[src]') || {}).src;
            if (!source) return 'Your <audio> has no src.';
            return (await t.exists(source)) || 'The sound at "' + source.split('/').pop() + '" can\'t be found. Check the file name.';
          }
        },
        {
          text: 'Nothing plays by itself: no ' + c('autoplay') + ', no sound until someone clicks',
          check: function (t) {
            if (t.qa('audio[autoplay], video[autoplay]').length) return 'Take autoplay off. The visitor chooses!';
            return !t.sounds().length || 'A sound played as soon as the page loaded. Only play sounds inside click handlers.';
          }
        },
        {
          text: 'Ringing (' + c('#ring') + ') plays a bell sound',
          check: async function (t) {
            if (!t.q('#ring')) return 'Where did the #ring button go?';
            var before = t.sounds().length;
            await t.click('#ring');
            var played = t.sounds().slice(before);
            if (!played.length) return 'Clicking #ring didn\'t play anything. Use .play() inside a click handler.';
            if (!audible(played[0])) return 'The bell plays, but silently: it\'s muted or at volume 0.';
            return (await t.exists(played[0].src)) || 'The bell sound file can\'t be found: ' + played[0].src.split('/').pop();
          }
        },
        {
          text: 'The bell is gentle: volume 0.6 or less',
          check: async function (t) {
            var rung = t.sounds().filter(audible)[0];
            if (!rung) return 'Ring the bell first (the objective above).';
            return rung.volume <= 0.6 || 'The bell plays at volume ' + rung.volume + '. Set bell.volume = 0.4; (0 is silent, 1 is full).';
          }
        },
        {
          text: 'Clicking quickly rings it every time (rewind with ' + c('currentTime') + ')',
          check: async function (t) {
            await t.reload();
            await t.click('#ring', 150);
            await t.click('#ring', 60);
            var plays = t.sounds().filter(audible);
            if (plays.length < 2) return 'Two quick clicks should make two rings.';
            return plays[1].restarted || 'The second click is swallowed, because the bell is still playing. Set bell.currentTime = 0; before bell.play();';
          }
        },
        {
          text: c('#mute') + ' silences the bell, and clicking it again brings it back',
          check: async function (t) {
            await t.reload();
            if (!t.q('#mute')) return 'Where did the #mute button go?';
            await t.click('#mute');
            await t.click('#ring');
            if (t.sounds().filter(audible).length) return 'After clicking Mute, the bell still rang. Check your muted variable inside the #ring handler.';
            await t.click('#mute');
            await t.click('#ring');
            return t.sounds().filter(audible).length > 0 || 'After un-muting, the bell stays silent. Does clicking #mute flip muted back to false?';
          }
        }
      ],
      hints: [
        'Build it in order: the ' + c('<audio>') + ' player in the HTML, then the bell, then the rewinding, then the mute.',
        'Inside the #ring handler, ' + c('if (muted) { return; }') + ' stops early. ' + c('return') + ' leaves the function, so nothing after it runs.'
      ],
      starter: page({ title: 'The Bell Tower', head: FONTS, css: ARTS_BASE.replace(/^\n/, ''), body: BELLS_BODY() }),
      solution: page({ title: 'The Bell Tower', head: FONTS, css: ARTS_BASE.replace(/^\n/, ''), body: BELLS_BODY(BELLS_JS) }),
      victory: 'BONG. The bell rolls out over the graveyard, not too loud, and a hundred bats lift from the trees. Then, at a touch, silence. "Perfect manners," Wisp whispers.'
    },

    {
      id: 'witching',
      act: 'arts',
      requires: ['gallery', 'wallpaper', 'sigils', 'bells'],
      title: 'The Witching Hour',
      relic: { top: 'WITCHING', bottom: 'HOUR 00:00', bg: '#05030a', fg: '#e0435c' },
      story: '<p>Midnight. At the bottom of everything, an altar with a skull on it, and one button.</p>' +
        '<p><em>"Last room,"</em> Wisp says. <em>"No new spells, and I\'m not helping. Filters, gradients, cursors, sound and jQuery, all at once. When someone begins the ritual, the whole page should <strong>change</strong>. And when they end it, everything goes back to how it was. That\'s the hard part."</em></p>',
      lesson: '<p>Everything you need, you already know. A few reminders:</p>' +
        '<ul><li>Toggle a class on the body with jQuery, then let CSS do the rest: ' + c('body.possessed #idol { ... }') + ' only applies while the body has that class. This is the cleanest way to change a whole page at once.</li>' +
        '<li>A looping sound: ' + c('drone.loop = true;') + '. To stop it, ' + c('drone.pause();') + '.</li>' +
        '<li>' + c('.hasClass()') + ' tells you which way the toggle just went.</li>' +
        '<li>Transitions make filter changes feel like a transformation instead of a switch.</li></ul>' +
        '<p>Sounds: ' + c('sounds/thunder.wav') + ', ' + c('sounds/drone.wav') + ', ' + c('sounds/bell.wav') + ', ' + c('sounds/creak.wav') + '. Cursors: ' + c('img/cursor-wand.png') + ', ' + c('img/cursor-ghost.png') + ', ' + c('img/cursor-blood.png') + '.</p>',
      objectives: [
        {
          text: 'A night sky: the body has a ' + c('radial-gradient') + ' background',
          check: function (t) {
            return /radial-gradient\(/.test(t.css(t.doc.body, 'background-image')) || 'Give body a background-image: radial-gradient(...);';
          }
        },
        {
          text: 'The idol (' + c('#idol') + ') glows with ' + c('drop-shadow()'),
          check: function (t) {
            var idol = t.q('#idol');
            if (!idol) return 'Where did #idol go?';
            return /drop-shadow\(/.test(t.css(idol, 'filter')) || 'Make #idol glow: filter: drop-shadow(0 0 12px #8fd16a);';
          }
        },
        {
          text: 'Beginning the ritual adds the class ' + c('possessed') + ' to the body and plays a sound',
          check: async function (t) {
            await t.reload();
            if (!t.q('#ritual')) return 'Where did the #ritual button go?';
            if (t.doc.body.classList.contains('possessed')) return 'The page is possessed before the ritual even starts!';
            await t.click('#ritual');
            if (!t.doc.body.classList.contains('possessed')) return 'Clicking #ritual should add the class "possessed" to the body.';
            var s = t.sounds().filter(audible);
            if (!s.length) return 'The ritual begins in silence. Play a sound when it starts.';
            return (await t.exists(s[0].src)) || 'A ritual sound can\'t be found: ' + s[0].src.split('/').pop();
          }
        },
        {
          text: 'Possession shows: the idol\'s ' + c('filter') + ' <em>and</em> the page\'s ' + c('cursor') + ' both change',
          check: async function (t) {
            await t.reload();
            var idol = t.q('#idol');
            if (!idol || !t.q('#ritual')) return 'Keep #idol and #ritual in your HTML.';
            var filterBefore = t.css(idol, 'filter');
            var cursorBefore = t.css(t.doc.body, 'cursor');
            await t.click('#ritual', 120);
            if (t.css(idol, 'filter') === filterBefore) return 'The idol looks the same when possessed. Write a body.possessed #idol { filter: ...; } rule.';
            return t.css(t.doc.body, 'cursor') !== cursorBefore || 'The cursor stays the same when possessed. Give body.possessed its own cursor.';
          }
        },
        {
          text: 'A looping sound runs during the ritual. Ending it frees the body <em>and</em> stops the loop.',
          check: async function (t) {
            await t.reload();
            await t.click('#ritual');
            var loop = t.sounds().filter(function (s) { return s.loop && audible(s); })[0];
            if (!loop) return 'No looping sound during the ritual. Make one with drone.loop = true; and play it.';
            await t.click('#ritual');
            if (t.doc.body.classList.contains('possessed')) return 'Clicking #ritual again should end it, by removing "possessed". Use .toggleClass().';
            var stopped = t.pauses().some(function (p) { return p.src === loop.src; });
            return stopped || 'The ritual ended, but the loop keeps droning forever. Pause it with .pause() when the ritual ends.';
          }
        }
      ],
      hints: [
        'Write the CSS first: a ' + c('body.possessed') + ' rule (new cursor, maybe a new gradient), and a ' + c('body.possessed #idol') + ' rule (new filter). Test them by adding ' + c('class="possessed"') + ' to the body by hand, then take it off again.',
        'In jQuery: make both sounds once, outside the handler. In the handler, ' + c('toggleClass') + ', then ' + c('if ($("body").hasClass("possessed")) { ...play... } else { ...pause... }') + '.'
      ],
      starter: WITCHING_START,
      solution: WITCHING,
      victory: 'Thunder cracks. The idol\'s glow turns blood-red and inside-out, the drone rises from the floor, your cursor drips. Then you end it, and the room exhales. Wisp is quiet for a long moment. "You know more than I ever did," they say. "Go haunt the web."'
    }
  ];
})();
