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
     hollowMoon  true for chambers that build The Hollow Moon: their starter and solution
                 are made by hollowMoon() from the chambers they build on, instead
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
    /* Wisp hung your nav links in a proper bar */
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
  var SCRIPT12 = '<script>\n' +
    '  const keeper = "Morrow";\n' +
    '  console.log("The crypt awakens for " + keeper);\n' +
    '  document.querySelector("#status").textContent = keeper + " is awake.";\n' +
    '</script>\n';
  var INCANTATION_START = '<script>\n  // Your first incantation goes here.\n\n</script>\n';
  var SUMMON_START = '<!-- Summon jQuery on the line below, BEFORE your own script -->\n\n' +
    '<script>\n  // Wait for the page, then change #status and wake the h1.\n\n</script>\n';

  // Acts II and III build The Hollow Moon piece by piece. Players choose their own path,
  // so a chamber's starter holds only the pieces its prerequisites taught (never the
  // answer to a chamber they may not have done), and its solution adds its own piece.
  //   here: the chamber being built, which gets placeholders for its own piece
  //   has:  the chambers whose pieces are finished, as { id: true }
  function hollowMoon(here, has) {
    // A chamber's piece: the answer once it's done, a placeholder in its own chamber.
    function own(id, answer, placeholder) {
      if (has[id]) return answer;
      return here === id ? placeholder : [];
    }
    var sidebar = has.seance || here === 'seance';
    var styles = [].concat(
      // (the body font waits until after Runes, or its h1 would inherit a new font for free)
      own('paint', [here === 'paint' || here === 'runes' ? R.body6 : R.body, R.a], '    /* Write your CSS here */\n'),
      own('runes', R.h1, '\n    /* Now give your h1 some runes... */\n'),
      sidebar ? [] : own('coffin', R.main, '\n    /* Shape the coffin: style main */\n'),
      own('names', [R.cursed, R.omen, here === 'names' ? R.navA : R.nav], '\n    /* Name and style the spirits here */\n'),
      own('seance', [R.container, R.aside, R.mainFlex], [R.containerStart, R.asideStart, R.mainBox]),
      own('hover', [R.hover, R.flicker], '\n    /* Make things move when watched */\n'),
      has.summon || here === 'summon' ? R.awake : [],
      own('knock', R.secret, '\n    /* Hide #secret until it has been earned */\n'),
      has.counter || here === 'counter' ? R.counter : []
    );

    var script = null;
    if (has.summon) {
      script = jq([].concat(JS.wake,
        own('knock', JS.knock, JS.knockStart),
        own('skull', JS.skull, JS.skullStart),
        own('counter', JS.counter, JS.counterStart)));
    } else if (here === 'summon') {
      script = SUMMON_START;
    } else if (here === 'incantation') {
      script = has.incantation ? SCRIPT12 : INCANTATION_START;
    }

    return page({
      head: here === 'paint' ? '' : FONTS,
      css: css.apply(null, styles),
      body: siteBody({
        omens: has.names ? 'marked' : here === 'names' ? 'plain' : null,
        layout: sidebar || has.incantation || here === 'incantation',   // the spirits need #status
        door: has.knock || here === 'knock',
        skull: has.skull || here === 'skull',
        counter: has.counter || here === 'counter',
        script: script
      })
    });
  }

  // The whole site, as Raise Your Homepage starts it.
  var FINAL = hollowMoon('raise', { paint: true, runes: true, coffin: true, names: true, seance: true, hover: true,
    incantation: true, summon: true, knock: true, skull: true, counter: true });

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

  // ---------------------------------------------------------------------------
  // Side rooms: chambers outside The Hollow Moon, each with a small page of its own.
  // ---------------------------------------------------------------------------

  var ROOM_MAIN = `
    main {
      max-width: 560px;
      margin: 0 auto;
    }
`;

  var UPDATES_BODY = `
<header>
  <h1>Updates from Beyond</h1>
</header>

<main>
  <p>Every homepage kept a log of what changed. Newest at the top, naturally.</p>

  <div id="updates">
    <p><b>31 Oct 2004</b>: Added a guestbook. Nobody has signed it yet.</p>
    <p><b>19 Oct 2004</b>: New background! It's bricks now.</p>
    <p><b>3 Oct 2004</b>: Fixed the hit counter. It was counting backwards again.</p>
    <p><b>21 Sep 2004</b>: Made a shrine to moths. More moths coming soon.</p>
    <p><b>2 Sep 2004</b>: Learned about tables. Used them for everything.</p>
    <p><b>28 Aug 2004</b>: Changed my mood to "restless".</p>
    <p><b>14 Aug 2004</b>: Site under construction. Please excuse the cobwebs.</p>
    <p><b>1 Aug 2004</b>: Hello world! This is my homepage.</p>
  </div>

  <p>Thanks for scrolling. The dead appreciate it.</p>
</main>
`;

  var UPDATES_START_CSS = css(ARTS_BASE, ROOM_MAIN, `
    #updates p {
      margin: 0 0 10px;
    }
`, '\n    /* Seal the updates into a box that scrolls */\n');

  var UPDATES_CSS = css(ARTS_BASE, ROOM_MAIN, `
    #updates p {
      margin: 0 0 10px;
    }

    #updates {
      height: 180px;
      overflow-y: auto;
      padding: 10px;
      border: 4px ridge #6e4f8a;
      background-color: #140d1c;
      scrollbar-color: #6e4f8a #140d1c;
      scrollbar-width: thin;
    }
`);

  var STAMPS_BODY = `
<header>
  <h1>About the Keeper</h1>
</header>

<main>
  <img id="keeper" src="img/gifs/ghost-wavy.gif" alt="A wavy little ghost, waving back" width="140">
  <p>Hello! I'm the keeper of this crypt. I like moths, thunderstorms and websites made by hand. I've been dead since 2004, but I still update this page whenever I can.</p>

  <section id="stamps">
    <h2>My stamps</h2>
    <img src="img/stamps/moths.svg" alt="Stamp: I love moths" width="99" height="56">
    <img src="img/stamps/no-autoplay.svg" alt="Stamp: no autoplay" width="99" height="56">
    <img src="img/stamps/candlelit.svg" alt="Stamp: made by candlelight" width="99" height="56">
  </section>
</main>
`;

  var STAMPS_CSS = css(ARTS_BASE, ROOM_MAIN, `
    #keeper {
      float: left;
      margin: 0 16px 8px 0;
    }

    #stamps {
      clear: both;
    }

    #stamps img {
      border: 3px dotted #e8dcc0;
      margin: 4px;
    }
`);

  var EPITAPH_WORDS = 'Here lies &lt;marquee&gt;. Obsolete, but never forgotten. It scrolled so we could read.';

  var EPITAPH_BODY = function (solved) {
    return `
<header>
  <h1>The Scrolling Epitaph</h1>
</header>

<main>
  ` + (solved ? '<div class="epitaph">\n    <span>' + EPITAPH_WORDS + '</span>\n  </div>' : '<marquee>' + EPITAPH_WORDS + '</marquee>') + `

  <p>Every old homepage had words sliding across it: news, welcomes, warnings. They came from the
    &lt;marquee&gt; tag, which browsers still obey but the HTML rules gave up on long ago.</p>
  <p>Give it a proper burial, and raise it again in CSS.</p>
</main>
`;
  };

  var EPITAPH_CSS = css(ARTS_BASE, ROOM_MAIN, `
    .epitaph {
      overflow: hidden;
      white-space: nowrap;
      border-top: 1px solid #3d2d4d;
      border-bottom: 1px solid #3d2d4d;
      padding: 6px 0;
    }

    .epitaph span {
      display: inline-block;
      padding-left: 100%;
      animation: scroll 15s linear infinite;
    }

    .epitaph:hover span {
      animation-play-state: paused;
    }

    @keyframes scroll {
      to { transform: translateX(-100%); }
    }

    @media (prefers-reduced-motion: reduce) {
      .epitaph span {
        animation: none;
        padding-left: 0;
      }
    }
`);

  var GUESTBOOK_CSS = css(ARTS_BASE, ROOM_MAIN, `
    input, textarea, button {
      font: inherit;
      color: #e8dcc0;
      background-color: #1c1326;
      border: 1px solid #6e4f8a;
      padding: 4px 6px;
    }

    #entries li {
      margin-bottom: 6px;
    }
`);

  var GUESTBOOK_FORM = `<form id="sign">
    <p>
      <label for="name">Your name</label><br>
      <input id="name" type="text">
    </p>
    <p>
      <label for="message">Your message</label><br>
      <textarea id="message" rows="3" cols="40"></textarea>
    </p>
    <p><button type="submit">Sign the guestbook</button></p>
  </form>`;

  var GUESTBOOK_JS = `    $("#sign").on("submit", function (event) {
      event.preventDefault();

      const name = $("#name").val().trim();
      const message = $("#message").val().trim();
      if (name === "" || message === "") {
        return;
      }

      const entry = $("<li>").text(name + ": " + message);
      $("#entries").prepend(entry);

      $("#name").val("");
      $("#message").val("");
    });
`;

  var GUESTBOOK_BODY = function (form, script) {
    return `
<header>
  <h1>The Guestbook</h1>
  <p>Sign it. Everyone used to.</p>
</header>

<main>
  <h2>Sign the book</h2>
  ` + form + `

  <h2>Signatures</h2>
  <ul id="entries">
    <li>a moth: nice site!!</li>
    <li>xX_raven_Xx: linked u from my shrine</li>
  </ul>
</main>

` + JQUERY + '<script>\n  $(function () {\n' + script + '  });\n</script>\n';
  };

  var WEBRING_CSS = css(ARTS_BASE, ROOM_MAIN, `
    .webring {
      text-align: center;
      border: 3px double #6e4f8a;
      padding: 10px;
    }

    #member {
      font-family: "Pirata One", Georgia, serif;
      font-size: 28px;
      color: #f2c14e;
    }

    button {
      font: inherit;
      color: #e8dcc0;
      background-color: #1c1326;
      border: 1px solid #6e4f8a;
      padding: 4px 10px;
    }
`);

  var WEBRING_MEMBERS = '    const members = ["The Hollow Moon", "Moth Parlour", "Raven Radio", "The Bone Orchard", "Cobweb Corner"];\n' +
    '    let here = 0;\n';

  var WEBRING_JS = WEBRING_MEMBERS + `
    function show() {
      $("#member").text(members[here]);
    }

    $("#next").on("click", function () {
      here = (here + 1) % members.length;
      show();
    });

    $("#prev").on("click", function () {
      here = (here - 1 + members.length) % members.length;
      show();
    });

    $("#random").on("click", function () {
      here = Math.floor(Math.random() * members.length);
      show();
    });
`;

  var WEBRING_BODY = function (script) {
    return `
<header>
  <h1>The Restless Ring</h1>
  <p>A webring for homepages that won't stay buried.</p>
</header>

<main>
  <div class="webring">
    <p>&#9760; You are visiting &#9760;</p>
    <p id="member">The Hollow Moon</p>
    <p>
      <button id="prev">&larr; prev</button>
      <button id="random">random</button>
      <button id="next">next &rarr;</button>
    </p>
  </div>
</main>

` + JQUERY + '<script>\n  $(function () {\n' + script + '  });\n</script>\n';
  };

  var CLOCK_CSS = css(ARTS_BASE, ROOM_MAIN, `
    #clock, #haunted, #halloween {
      font-family: "Courier New", monospace;
      background-color: #000;
      color: #8fd16a;
      border: 1px solid #3d2d4d;
      padding: 2px 6px;
    }
`);

  var CLOCK_START_JS = `    const born = new Date(2004, 9, 31);   // months count from 0, so 9 is October
    const DAY = 1000 * 60 * 60 * 24;      // the milliseconds in a day

    // 1. Show the time in #clock as soon as the page opens, and again every second.
    // 2. Show how many whole days have passed since born, in #haunted.
    // 3. Show how many days are left until the next 31 October, in #halloween (0 on Halloween itself).

`;

  var CLOCK_JS = `    const born = new Date(2004, 9, 31);   // months count from 0, so 9 is October
    const DAY = 1000 * 60 * 60 * 24;      // the milliseconds in a day

    function tick() {
      $("#clock").text(new Date().toLocaleTimeString());
    }
    tick();
    setInterval(tick, 1000);

    const now = new Date();
    $("#haunted").text(Math.floor((now - born) / DAY));

    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());   // midnight this morning
    let halloween = new Date(today.getFullYear(), 9, 31);
    if (halloween < today) {
      halloween = new Date(today.getFullYear() + 1, 9, 31);
    }
    $("#halloween").text(Math.round((halloween - today) / DAY));
`;

  var CLOCK_BODY = function (script) {
    return `
<header>
  <h1>The Clock Tower</h1>
</header>

<main>
  <p>The time in the tower: <span id="clock">--:--:--</span></p>
  <p>This crypt was raised on 31 October 2004. It has been haunted for <span id="haunted">???</span> days.</p>
  <p>Halloween comes again in <span id="halloween">???</span> days.</p>
</main>

` + JQUERY + '<script>\n  $(function () {\n' + script + '  });\n</script>\n';
  };

  var TRAIL_CSS = css(ARTS_BASE, ROOM_MAIN, `
    .spark {
      position: absolute;
      color: #8fd16a;
      text-shadow: 0 0 6px #8fd16a;
      pointer-events: none;
      animation: fade 1s ease-out forwards;
    }

    @keyframes fade {
      to {
        opacity: 0;
        transform: translateY(-20px) scale(0.5);
      }
    }
`);

  var TRAIL_JS = `    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    $(document).on("mousemove", function (event) {
      if (calm) {
        return;
      }
      const spark = $("<span class='spark'>✦</span>");
      spark.css({ left: event.pageX, top: event.pageY });
      spark.appendTo("body");

      setTimeout(function () {
        spark.remove();
      }, 1000);
    });
`;

  var TRAIL_BODY = function (script) {
    return `
<header>
  <h1>Trail of Wisps</h1>
</header>

<main>
  <p>Move your mouse through the dark. Something should follow it.</p>
  <p>The trail must never get in the way. Try clicking <a href="https://32bit.cafe">this link</a> right through it.</p>
</main>

` + JQUERY + '<script>\n  $(function () {\n' + script + '  });\n</script>\n';
  };

  var FAMILIAR_BASE_CSS = css(ARTS_BASE, `
    main {
      position: relative;   /* so the cobweb can hang in its corner */
      min-height: 1400px;
      padding: 20px;
      background-color: rgba(20, 13, 28, 0.92);
      border: 1px solid #3d2d4d;
    }

    main::after {
      content: "";
      position: absolute;
      top: 0;
      right: 0;
      width: 90px;
      height: 90px;
      background: url(img/cobweb.svg) no-repeat top right / contain;
    }
`);

  var FAMILIAR_START_CSS = css(FAMILIAR_BASE_CSS, `
    #familiar {
      width: 120px;
      text-align: center;
      font-size: 14px;
    }

    #familiar p {
      margin: 4px 0;
    }
`, '\n    /* Park the familiar in the corner, on top of everything, with crisp pixels */\n');

  var FAMILIAR_CSS = css(FAMILIAR_BASE_CSS, `
    #familiar {
      width: 120px;
      text-align: center;
      font-size: 14px;
      position: fixed;
      right: 16px;
      bottom: 16px;
      z-index: 10;
    }

    #familiar p {
      margin: 4px 0;
    }

    #familiar img {
      width: 64px;
      image-rendering: pixelated;
      cursor: pointer;
    }
`);

  var FAMILIAR_JS = `    let fed = Number(localStorage.getItem("fed"));

    function show() {
      $("#fed").text(fed);
      if (fed >= 3) {
        $("#mood").text("Purring.");
      } else {
        $("#mood").text("Hungry...");
      }
    }
    show();

    $("#familiar img").on("click", function () {
      fed = fed + 1;
      localStorage.setItem("fed", fed);
      show();
    });
`;

  var FAMILIAR_BODY = function (script) {
    return `
<div id="familiar">
  <p id="mood">Hungry...</p>
  <img src="img/familiar-cat.png" alt="Your familiar: a small black cat with green eyes">
  <p>Fed <span id="fed">0</span> times</p>
</div>

<header>
  <h1>Adopt a Familiar</h1>
</header>

<main>
  <p>Every witch needs a familiar, and every old homepage had a pet: a little creature in the corner that
    visitors could feed or poke. People adopted them from adoption sites and gave them a home on their own.</p>
  <p>This one is yours. It should follow you down the page, get hungry, and remember who fed it.</p>
  <p>(Scroll down. It should stay with you.)</p>
</main>

` + JQUERY + '<script>\n  $(function () {\n' + script + '  });\n</script>\n';
  };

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

  // The text of the @keyframes with this name, so a check can see what it animates.
  function keyframesText(t, name) {
    var found = '';
    var walk = function (list) {
      Array.prototype.forEach.call(list, function (r) {
        if (r.type === 7 && r.name === name) found = r.cssText;
        else if (r.cssRules) walk(r.cssRules);
      });
    };
    Array.prototype.forEach.call(t.doc.styleSheets, function (sheet) {
      try { walk(sheet.cssRules); } catch (e) { /* not ours to read */ }
    });
    return found;
  }

  // The first whole number in an element's text, or null. Thousands may be split however the
  // visitor's language likes: 8,085 or 8.085 or 8 085.
  function numberIn(t, sel) {
    var m = /-?\d+/.exec(t.text(sel).replace(/(\d)[,.'\s  ](?=\d{3}\b)/g, '$1'));
    return m ? Number(m[0]) : null;
  }

  // The animations running on an element: [{ name, count }], one per comma-separated animation.
  function animations(t, el) {
    var names = t.layers(t.css(el, 'animation-name'));
    var counts = t.layers(t.css(el, 'animation-iteration-count'));
    return names.filter(function (n) { return n !== 'none'; }).map(function (name, i) {
      return { name: name, count: counts[i % counts.length] };
    });
  }

  // Renders the page as if the visitor had (reduce: true) or hadn't asked for less motion,
  // whatever this computer's own setting is. The page's reduced-motion questions, in CSS and in
  // matchMedia alike, are rewritten into ones with a fixed answer.
  async function withMotion(t, reduce) {
    var yes = 'min-width: 0px';
    var no = 'max-width: 1px';
    var code = t.code;
    t.code = code
      .replace(/\(\s*prefers-reduced-motion\s*\)/g, '(' + (reduce ? yes : no) + ')')
      .replace(/prefers-reduced-motion\s*:\s*(reduce|no-preference)/g, function (m, v) {
        return (v === 'reduce') === reduce ? yes : no;
      });
    try {
      await t.reload();
    } finally {
      t.code = code;
    }
  }

  // Signs the guestbook like a visitor: fills in the form and presses its button.
  // Notes whether the page's own code stopped the reload (in t.win.__wowSubmitted), then stops it anyway.
  async function sign(t, name, message) {
    var form = t.q('form');
    if (!form) return 'There\'s no <form> yet.';
    var nameBox = form.querySelector('input:not([type]), input[type="text"]');
    var messageBox = form.querySelector('textarea');
    if (!nameBox || !messageBox) return 'The form needs a name <input> and a message <textarea>.';
    nameBox.value = name;
    messageBox.value = message;
    if (!t.win.__wowGuard) {
      t.win.__wowGuard = true;
      // Catch the submit on its way down, before the page's handlers, and again on its way back up, after them.
      // (jQuery's `return false` stops it coming back up, but that also stops the reload.)
      t.win.addEventListener('submit', function (e) { t.win.__wowSubmitted = { event: e, prevented: null }; }, true);
      t.win.addEventListener('submit', function (e) {
        t.win.__wowSubmitted.prevented = e.defaultPrevented;
        e.preventDefault();
      });
    }
    t.win.__wowSubmitted = null;
    var button = form.querySelector('button:not([type="button"]):not([type="reset"]), input[type="submit"]');
    if (button) button.click(); else form.requestSubmit();
    await t.wait(60);
    var s = t.win.__wowSubmitted;
    if (s) t.win.__wowSubmitted = { prevented: s.prevented === null ? s.event.defaultPrevented : s.prevented };
    return true;
  }

  // Goes round the webring with #next until it comes back to the start (or gives up).
  // Resolves to { names: every member seen, in order, starting with the first; back: whether it came round }
  async function ringTour(t) {
    await t.reload();
    var names = [t.text('#member')];
    for (var i = 0; i < 30; i++) {
      await t.click('#next', 0);
      var name = t.text('#member');
      if (name === names[0]) return { names: names, back: true };
      names.push(name);
    }
    return { names: names, back: false };
  }

  function lost(name) {
    return !name || name === 'undefined';
  }

  // Moves the mouse over the page, like a visitor would.
  function move(t, x, y) {
    var target = t.doc.elementFromPoint(x, y) || t.doc.body;
    target.dispatchEvent(new t.win.MouseEvent('mousemove', { clientX: x, clientY: y, bubbles: true, view: t.win }));
  }

  // ---------------------------------------------------------------------------
  // The acts
  // ---------------------------------------------------------------------------

  window.WOW_ACTS = [
    { id: 'bones', name: 'The Bones', numeral: 'I', blurb: 'HTML: the skeleton every page is built on.' },
    { id: 'skin', name: 'The Skin', numeral: 'II', blurb: 'CSS: colour, type and layout, wrapped over the bones.' },
    { id: 'spirit', name: 'The Spirit', numeral: 'III', blurb: 'JavaScript and jQuery: the ghost that makes a page move.' },
    { id: 'arts', name: 'The Forbidden Arts', numeral: 'IV', forbidden: true,
      blurb: 'Advanced spells: filters, textures, cursors, sound, mouse trails and a familiar of your own. Harder tasks, fewer hints, and Wisp won\'t hold your hand.' }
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
        '<p>Your grimoire already holds a page <strong>skeleton</strong>, the same one every real ' + c('index.html') + ' has: ' + c('<html>') + ', a ' + c('<head>') + ' and a ' + c('<body>') + '. Everything visitors see goes inside ' + c('<body>') + ', where the "Your code here" comment is. Don\'t worry about the rest yet; we\'ll dissect those bones in The Crypt\'s Floorplan.</p>' +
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
      starter: skeleton('<h1>The Hollow Moon</h1>\n<p>Welcome, traveller, to my little crypt on the web.</p>\n\n<h2>Things that haunt me</h2>\n<!-- Your code here: a list of at least three things -->\n\n'),
      solution: skeleton('<h1>The Hollow Moon</h1>\n<p>Welcome, traveller, to my little crypt on the web.</p>\n\n<h2>Things that haunt me</h2>\n<ul>\n  <li>Thunderstorms at 3am</li>\n  <li>Old forums nobody posts on anymore</li>\n  <li>Moths</li>\n</ul>\n'),
      victory: 'The bones rattle and rearrange themselves into a tidy column. Wisp counts them twice, just to be sure.'
    },

    {
      id: 'ledger',
      act: 'bones',
      requires: ['gravestone'],
      title: 'The Ledger of the Dead',
      relic: { top: '<TABLE>', bottom: 'TABULATOR', bg: '#2b2416', fg: '#e8dcc0' },
      story: '<p>In the sexton\'s hut, a huge book lies open on the desk. Every page is ruled into neat little boxes: name, born, died, cause.</p>' +
        '<p><em>"The ledger,"</em> Wisp says. <em>"Old homepages had one too: the \'about me\' table. Name, age, star sign, mood, what you\'re listening to. One line each. Let\'s write yours in."</em></p>',
      lesson: '<p>A <strong>table</strong> arranges things in rows and columns. It\'s built from rows, and the rows are built from cells:</p>' +
        spell('<table>\n  <caption>The keeper, in brief</caption>\n  <tr>\n    <th>Name</th>\n    <td>Morrow</td>\n  </tr>\n  <tr>\n    <th>Mood</th>\n    <td>restless</td>\n  </tr>\n</table>') +
        '<ul><li>' + c('<tr>') + ' is a <strong>t</strong>able <strong>r</strong>ow.</li>' +
        '<li>' + c('<th>') + ' is a <strong>t</strong>able <strong>h</strong>eading cell, the label. Browsers make it bold, and screen readers announce it along with the cells beside it.</li>' +
        '<li>' + c('<td>') + ' is a <strong>t</strong>able <strong>d</strong>ata cell, the answer.</li>' +
        '<li>' + c('<caption>') + ' names the whole table. It goes straight after ' + c('<table>') + '.</li></ul>' +
        '<p>Every cell lives inside a row, and every row lives inside the table. Indent them like nesting dolls and it\'s easy to see which is which.</p>' +
        '<p class="aside-note">In the late 90s people built entire page layouts out of invisible tables, with spacer gifs propping up the gaps. Don\'t. Tables are for things that really are rows and columns, like this ledger. The layout comes later, with CSS.</p>',
      objectives: [
        {
          text: 'A ' + c('<table>') + ' named with a ' + c('<caption>'),
          check: function (t) {
            var table = t.q('table');
            if (!table) return 'No <table> yet. Start with <table> and end with </table>.';
            if (!table.caption) return 'Your table has no <caption>. Put one straight after the opening <table> tag.';
            return !!t.text(table.caption) || 'Your <caption> is empty. Give the ledger a name.';
          }
        },
        {
          text: 'At least three rows, each with a ' + c('<th>') + ' label and a ' + c('<td>') + ' answer',
          check: function (t) {
            var table = t.q('table');
            if (!table) return 'No <table> yet.';
            var rows = Array.prototype.filter.call(table.rows, function (tr) {
              return tr.querySelector('th') && tr.querySelector('td');
            });
            if (rows.length >= 3) return true;
            if (table.rows.length >= 3) return 'Put each label in a <th> and each answer in a <td>, both inside the same <tr>.';
            return 'Your ledger has ' + rows.length + ' complete row' + (rows.length === 1 ? '' : 's') + '. Three at least!';
          }
        },
        {
          text: 'No empty cells',
          check: function (t) {
            var cells = t.qa('table th, table td');
            if (!cells.length) return 'No cells yet.';
            var empty = cells.filter(function (cell) { return !t.text(cell); });
            return !empty.length || 'One of your cells is empty. Write something between <' + empty[0].tagName.toLowerCase() + '> and its closing tag.';
          }
        }
      ],
      hints: [
        'Build it one row at a time: ' + c('<tr>') + ', then a ' + c('<th>') + ' and a ' + c('<td>') + ' inside it, then ' + c('</tr>') + '.',
        'The ' + c('<caption>') + ' goes inside the table, before the first row.',
        'If a cell turns up in a strange place, check every ' + c('<tr>') + ' has its ' + c('</tr>') + '.'
      ],
      starter: skeleton('<h1>The Hollow Moon</h1>\n<p>Welcome, traveller, to my little crypt on the web.</p>\n\n<h2>About the keeper</h2>\n' +
        '<!-- Your code here: a <table> with a <caption>, and a row for each of these:\n' +
        '       Name: Morrow\n       Haunting since: 2004\n       Mood: restless\n       Listening to: rain on the gutters -->\n\n'),
      solution: skeleton('<h1>The Hollow Moon</h1>\n<p>Welcome, traveller, to my little crypt on the web.</p>\n\n<h2>About the keeper</h2>\n' +
        '<table>\n  <caption>The keeper, in brief</caption>\n' +
        '  <tr>\n    <th>Name</th>\n    <td>Morrow</td>\n  </tr>\n' +
        '  <tr>\n    <th>Haunting since</th>\n    <td>2004</td>\n  </tr>\n' +
        '  <tr>\n    <th>Mood</th>\n    <td>restless</td>\n  </tr>\n' +
        '  <tr>\n    <th>Listening to</th>\n    <td>rain on the gutters</td>\n  </tr>\n</table>\n'),
      victory: 'The ink dries, and your line in the ledger glows faintly. Wisp reads it over your shoulder. "Mood: restless," they say. "Same."'
    },

    {
      id: 'buttons',
      act: 'bones',
      requires: ['doorways', 'portrait'],
      title: 'The Button Wall',
      relic: { top: '88 x 31', bottom: 'COLLECTOR', bg: '#0b2545', fg: '#f2c14e' },
      story: '<p>One wall of the mausoleum is covered, floor to ceiling, in tiny glowing rectangles. Each one is a little advert for somebody\'s homepage.</p>' +
        '<p><em>"Buttons!"</em> Wisp says. <em>"Eighty-eight pixels by thirty-one, every one of them. You put your neighbours\' buttons on your site, and they put yours on theirs. That\'s how people found each other, before search engines decided everything."</em></p>',
      lesson: '<p>A button is just a picture inside a link. Put the ' + c('<img>') + ' between ' + c('<a>') + ' and ' + c('</a>') + ' and the whole picture becomes clickable:</p>' +
        spell('<a href="https://32bit.cafe"><img src="img/buttons/32bit-cafe.gif" alt="32-Bit Cafe" width="88" height="31"></a>') +
        '<ul><li>The ' + c('alt') + ' on a picture-link should say <em>where it goes</em>, not what the picture looks like. A screen reader announces it as the name of the link.</li>' +
        '<li>Write ' + c('width="88" height="31"') + ' on the tag. The browser can then save the space before the picture arrives, so the page doesn\'t jump around while it loads.</li></ul>' +
        '<p>Buttons for you to use: ' + c('img/buttons/32bit-cafe.gif') + ' for ' + c('https://32bit.cafe') + ', and ' + c('img/gifs/button-horrorgifs.gif') + ' for ' + c('https://horrorgifs.neocities.org') + '.</p>' +
        '<h3>Link to me!</h3>' +
        '<p>Homepages offered their own button with the code to copy, in a box. A ' + c('<textarea>') + ' is that box: anything inside it is shown as plain text, so the tags are not obeyed. ' + c('readonly') + ' lets visitors select and copy it without typing over it.</p>' +
        spell('<textarea readonly rows="3" cols="50"><a href="https://YOURSITE.neocities.org"><img src="https://YOURSITE.neocities.org/img/buttons/hollow-moon.svg" alt="The Hollow Moon"></a></textarea>') +
        '<p>The code inside uses full addresses, because it\'s going to be pasted onto someone else\'s site.</p>' +
        '<p class="aside-note">Ask before taking someone\'s button, and save it to your own site rather than hotlinking. Lots of sites have a "link to us" page that says what they prefer.</p>',
      objectives: [
        {
          text: 'At least two buttons that are links: an ' + c('<img>') + ' inside an ' + c('<a href="...">'),
          check: function (t) {
            var links = t.qa('a[href]').filter(function (a) { return a.querySelector('img'); });
            if (links.length < 2) return 'Found ' + links.length + ' button link' + (links.length === 1 ? '' : 's') + '. Put an <img> between <a href="..."> and </a>, twice.';
            var broken = links.map(function (a) { return a.querySelector('img'); }).filter(function (img) { return !img.complete || !img.naturalWidth; })[0];
            return !broken || 'The button at "' + broken.getAttribute('src') + '" can\'t be found. Check the file name.';
          }
        },
        {
          text: 'Every button says its size: ' + c('width="88" height="31"'),
          check: function (t) {
            var imgs = t.qa('a[href] img');
            if (!imgs.length) return 'No button links yet.';
            var bare = imgs.filter(function (img) { return img.getAttribute('width') !== '88' || img.getAttribute('height') !== '31'; })[0];
            return !bare || 'The button "' + bare.getAttribute('src') + '" needs width="88" height="31" on its tag.';
          }
        },
        {
          text: 'Each button\'s ' + c('alt') + ' names the site it leads to',
          check: function (t) {
            var imgs = t.qa('a[href] img');
            if (!imgs.length) return 'No button links yet.';
            var bad = imgs.filter(function (img) {
              var alt = (img.getAttribute('alt') || '').trim();
              return alt.length < 3 || /^(button|88x31|image|img|picture|link)$/i.test(alt);
            })[0];
            return !bad || 'The button "' + bad.getAttribute('src') + '" needs an alt naming the site, like alt="32-Bit Cafe".';
          }
        },
        {
          text: 'A "link to me" box: a ' + c('<textarea readonly>') + ' holding the code for your button',
          check: function (t) {
            var box = t.q('textarea');
            if (!box) return 'No <textarea> yet. Put one under your own button.';
            if (!box.hasAttribute('readonly')) return 'Add readonly to the <textarea>, so visitors can copy the code without typing over it.';
            var code = box.value;
            if (!/<a\s[^>]*href\s*=/i.test(code)) return 'The box should hold a whole link: <a href="..."><img src="..." alt="..."></a>';
            return /<img\s[^>]*src\s*=/i.test(code) || 'The link in your box needs the <img> of your button inside it.';
          }
        }
      ],
      hints: [
        'Write the ' + c('<a href="...">') + ' first, then the ' + c('<img>') + ' tag, then ' + c('</a>') + ', all on one line.',
        'Put both buttons in the same ' + c('<p>') + ' and they\'ll sit side by side.',
        'In the box, write the link code exactly as you would on a page. The ' + c('<textarea>') + ' shows it as text instead of obeying it.'
      ],
      starter: skeleton('<h1>The Hollow Moon</h1>\n<p>Welcome, traveller, to my little crypt on the web.</p>\n\n<h2>Neighbours</h2>\n' +
        '<!-- Your code here: button links for https://32bit.cafe (img/buttons/32bit-cafe.gif)\n' +
        '     and https://horrorgifs.neocities.org (img/gifs/button-horrorgifs.gif) -->\n\n' +
        '<h2>Link to me!</h2>\n<img src="img/buttons/hollow-moon.svg" alt="The Hollow Moon" width="88" height="31">\n' +
        '<!-- Your code here: a <textarea readonly> holding the code for this button -->\n\n'),
      solution: skeleton('<h1>The Hollow Moon</h1>\n<p>Welcome, traveller, to my little crypt on the web.</p>\n\n<h2>Neighbours</h2>\n' +
        '<p>\n  <a href="https://32bit.cafe"><img src="img/buttons/32bit-cafe.gif" alt="32-Bit Cafe" width="88" height="31"></a>\n' +
        '  <a href="https://horrorgifs.neocities.org"><img src="img/gifs/button-horrorgifs.gif" alt="The Horror GIF Necronomicon" width="88" height="31"></a>\n</p>\n\n' +
        '<h2>Link to me!</h2>\n<img src="img/buttons/hollow-moon.svg" alt="The Hollow Moon" width="88" height="31">\n' +
        '<p>Copy this onto your site:</p>\n' +
        '<textarea readonly rows="3" cols="50"><a href="https://YOURSITE.neocities.org"><img src="https://YOURSITE.neocities.org/img/buttons/hollow-moon.svg" alt="The Hollow Moon"></a></textarea>\n'),
      victory: 'Your button clicks into place on the wall among the others, and it glows. Somewhere across the graveyard, another wall lights up with a copy of it.'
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
      hollowMoon: true,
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
      hollowMoon: true,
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
      hollowMoon: true,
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
      hollowMoon: true,
      victory: 'The worst omens blush a guilty red. The hit counter, now properly labelled, stops going backwards. Mostly.'
    },

    {
      id: 'seance',
      act: 'skin',
      requires: ['coffin', 'names'],
      title: 'The Sidebar Séance',
      relic: { top: 'FLEXBOX', bottom: 'FAMILIAR', bg: '#0f2a2a', fg: '#9ff0e0' },
      story: '<p>Wisp sets up a table, two chairs, and a candle.</p>' +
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
      hollowMoon: true,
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
      hollowMoon: true,
      victory: 'Your title begins to breathe, dimming and brightening like a candle in a draught. The links shiver when you pass.'
    },

    {
      id: 'scrollbox',
      act: 'skin',
      requires: ['coffin'],
      title: 'The Scrollbox Sarcophagus',
      relic: { top: 'OVERFLOW:', bottom: 'AUTO', bg: '#1c1326', fg: '#9ff0e0' },
      story: '<p>Your list of updates has grown so long it\'s spilling out of the crypt and down the hill.</p>' +
        '<p><em>"Seal it in a sarcophagus,"</em> Wisp says. <em>"A box with a fixed size and its own little scrollbar. Every sidebar had one: updates, a mood log, a blogroll. And in 2001 you could colour the scrollbar, so everybody did."</em></p>',
      lesson: '<p>Give a box a ' + c('height') + ' and it stops growing to fit its contents. What happens to the words that don\'t fit is up to ' + c('overflow') + ':</p>' +
        spell('#updates {\n  height: 180px;\n  overflow-y: auto;\n}') +
        '<ul><li>' + c('visible') + ' (the default): the words spill out over whatever is below.</li>' +
        '<li>' + c('hidden') + ': they\'re cut off, and nobody can ever reach them.</li>' +
        '<li>' + c('scroll') + ': there\'s always a scrollbar, even when nothing needs scrolling.</li>' +
        '<li>' + c('auto') + ': a scrollbar appears only when it\'s needed. This is usually the one you want.</li></ul>' +
        '<p>' + c('overflow-y') + ' is just the up-and-down direction. ' + c('overflow') + ' sets both.</p>' +
        '<h3>Scrollbar colours</h3>' +
        spell('#updates {\n  scrollbar-color: #6e4f8a #140d1c;   /* the handle, then the track */\n  scrollbar-width: thin;\n}') +
        '<h3>Old-fashioned borders</h3>' +
        '<p>Besides ' + c('solid') + ', ' + c('dashed') + ' and ' + c('double') + ', borders come in four 3D styles that look like the buttons of old computers: ' + c('ridge') + ', ' + c('groove') + ', ' + c('inset') + ' and ' + c('outset') + '. Thick ones look best: ' + c('border: 4px ridge #6e4f8a;') + '.</p>' +
        '<p class="aside-note">Internet Explorer had its own properties like ' + c('scrollbar-face-color') + ', and old Chrome and Safari used ' + c('::-webkit-scrollbar') + '. You\'ll see both in old tutorials. ' + c('scrollbar-color') + ' is the one that works now.</p>',
      objectives: [
        {
          text: c('#updates') + ' has a fixed height: between 80 and 220 pixels tall',
          check: function (t) {
            var box = t.q('#updates');
            if (!box) return 'Keep the <div id="updates"> in your HTML.';
            var h = Math.round(parseFloat(t.css(box, 'height')));   // the height itself, as written (padding and border not counted)
            if (h > 220) return '#updates is ' + h + 'px tall, stretching to fit everything. Give it a height, like height: 180px;';
            return h >= 80 || '#updates is only ' + h + 'px tall. Make it at least 80px, so a few updates fit.';
          }
        },
        {
          text: 'The updates that don\'t fit can be scrolled to, not spilled or cut off',
          check: function (t) {
            var box = t.q('#updates');
            if (!box) return 'Keep the <div id="updates"> in your HTML.';
            var o = t.css(box, 'overflow-y');
            if (o === 'hidden' || o === 'clip') return 'The older updates are buried alive: nobody can reach them. Use overflow-y: auto; instead of hidden.';
            if (o !== 'auto' && o !== 'scroll') return 'The updates spill out of the box. Add overflow-y: auto;';
            return box.scrollHeight > box.clientHeight || 'It can scroll, but everything fits, so there\'s nothing to scroll. Make the box shorter.';
          }
        },
        {
          text: 'The scrollbar wears your colours (' + c('scrollbar-color') + ')',
          check: function (t) {
            var box = t.q('#updates');
            if (!box) return 'Keep the <div id="updates"> in your HTML.';
            var hint = 'The scrollbar is still the browser\'s grey. Add scrollbar-color: #6e4f8a #140d1c; (the handle, then the track).';
            if (t.win.CSS && t.win.CSS.supports('scrollbar-color', 'red blue')) {
              var v = t.css(box, 'scrollbar-color');
              return (!!v && v !== 'auto') || hint;
            }
            return /scrollbar-color\s*:\s*[^;}\s]/.test(t.code) || hint;   // (browsers that can't colour scrollbars)
          }
        },
        {
          text: 'An old-fashioned 3D border: ' + c('ridge') + ', ' + c('groove') + ', ' + c('inset') + ' or ' + c('outset'),
          check: function (t) {
            var box = t.q('#updates');
            if (!box) return 'Keep the <div id="updates"> in your HTML.';
            var style = t.css(box, 'border-top-style');
            if (!/^(ridge|groove|inset|outset)$/.test(style)) return 'Give #updates a 3D border, like border: 4px ridge #6e4f8a;';
            return parseFloat(t.css(box, 'border-top-width')) >= 2 || 'The 3D look only shows on thick borders. Make it at least 2px wide.';
          }
        }
      ],
      hints: [
        'Everything goes in one ' + c('#updates { }') + ' rule: height, overflow-y, scrollbar-color and border.',
        'A little ' + c('padding') + ' stops the updates touching the walls of the box.'
      ],
      starter: page({ title: 'Updates from Beyond', head: FONTS, css: UPDATES_START_CSS, body: UPDATES_BODY }),
      solution: page({ title: 'Updates from Beyond', head: FONTS, css: UPDATES_CSS, body: UPDATES_BODY }),
      victory: 'The updates fold neatly into their stone box, and a slim purple scrollbar rises up its side. Wisp scrolls it up and down, just for the feeling.'
    },

    {
      id: 'stamps',
      act: 'skin',
      requires: ['coffin'],
      title: 'Stamps & Floats',
      relic: { top: 'FLOAT:', bottom: 'LEFT', bg: '#3a2a10', fg: '#ffcf8a' },
      story: '<p>Your about page is a stack of things, one on top of another: a portrait, then some words, then your stamps. It reads like a shopping list.</p>' +
        '<p><em>"Let the words flow around the portrait,"</em> Wisp says, <em>"like in a newspaper. And those stamps: they\'re like 88×31 buttons, but for saying what you love. Give them proper edges, with holes, like real ones."</em></p>',
      lesson: '<h3>Floats</h3>' +
        '<p>' + c('float') + ' pushes an element to one side and lets the text that follows flow around it:</p>' +
        spell('#keeper {\n  float: left;\n  margin: 0 16px 8px 0;   /* top, right, bottom, left */\n}') +
        '<p>The margin keeps the words from touching the picture. Put it on the side that faces the text: the right for ' + c('float: left') + ', the left for ' + c('float: right') + '.</p>' +
        '<h3>Clearing</h3>' +
        '<p>A float keeps pushing <em>everything</em> after it aside, even things that should start on a fresh line below. ' + c('clear') + ' says "don\'t sit beside any floats, go underneath them":</p>' +
        spell('#stamps {\n  clear: both;\n}') +
        '<h3>Perforated edges</h3>' +
        '<p>A ' + c('dotted') + ' border looks just like the holes around a postage stamp:</p>' +
        spell('#stamps img {\n  border: 3px dotted #e8dcc0;\n}') +
        '<p class="aside-note">Before flexbox, whole layouts were built out of floats: sidebars, columns, galleries, and a lot of clearing up afterwards. Today, use floats for what they were made for, which is wrapping words around a picture.</p>',
      objectives: [
        {
          text: 'The portrait ' + c('#keeper') + ' floats, so the words wrap beside it',
          check: function (t) {
            var keeper = t.q('#keeper');
            if (!keeper) return 'Keep the <img id="keeper"> in your HTML.';
            return t.css(keeper, 'float') !== 'none' || 'The portrait still sits on its own line. Give #keeper float: left;';
          }
        },
        {
          text: 'At least 8px of space between the portrait and the words',
          check: function (t) {
            var keeper = t.q('#keeper');
            if (!keeper) return 'Keep the <img id="keeper"> in your HTML.';
            var side = t.css(keeper, 'float') === 'right' ? 'left' : 'right';
            return parseFloat(t.css(keeper, 'margin-' + side)) >= 8 || 'The words are pressed against the portrait. Give #keeper some margin-' + side + ', like 16px.';
          }
        },
        {
          text: 'The stamps (' + c('#stamps') + ') start below the portrait, not beside it',
          check: function (t) {
            var keeper = t.q('#keeper');
            var stamps = t.q('#stamps');
            if (!keeper || !stamps) return 'Keep #keeper and the <section id="stamps"> in your HTML.';
            return stamps.getBoundingClientRect().top >= keeper.getBoundingClientRect().bottom - 1 ||
              'The stamps have crept up beside the portrait. Give #stamps clear: both;';
          }
        },
        {
          text: 'Every stamp has a perforated edge: a ' + c('dotted') + ' or ' + c('dashed') + ' border',
          check: function (t) {
            var imgs = t.qa('#stamps img');
            if (!imgs.length) return 'Where did the stamps go?';
            var plain = imgs.filter(function (img) {
              return !/^(dotted|dashed)$/.test(t.css(img, 'border-top-style')) || parseFloat(t.css(img, 'border-top-width')) < 2;
            });
            return !plain.length || 'Give #stamps img a border at least 2px wide and dotted, like border: 3px dotted #e8dcc0;';
          }
        }
      ],
      hints: [
        'Three rules: ' + c('#keeper') + ' (float and margin), ' + c('#stamps') + ' (clear), and ' + c('#stamps img') + ' (border).',
        'With ' + c('margin: 0 16px 8px 0;') + ' the four numbers go round clockwise from the top: top, right, bottom, left.'
      ],
      starter: page({ title: 'About the Keeper', head: FONTS, css: css(ARTS_BASE, ROOM_MAIN, '\n    /* Float the keeper, clear the stamps, perforate their edges */\n'), body: STAMPS_BODY }),
      solution: page({ title: 'About the Keeper', head: FONTS, css: STAMPS_CSS, body: STAMPS_BODY }),
      victory: 'The words curl round the little ghost like ivy round a headstone, and the stamps line up underneath with their edges all perforated. The ghost waves.'
    },

    {
      id: 'marquee',
      act: 'skin',
      requires: ['hover'],
      title: 'The Scrolling Epitaph',
      relic: { top: '<MARQUEE>', bottom: 'R.I.P.', bg: '#000000', fg: '#ff6b81' },
      story: '<p>Across the top of a tomb, words are sliding slowly sideways, forever. They have been doing it since 1996.</p>' +
        '<p><em>"The marquee,"</em> Wisp says, taking off an imaginary hat. <em>"The ' + c('<marquee>') + ' tag. The rules of HTML gave up on it years ago, and it\'s time it was laid to rest. But we can raise it again, properly, in CSS, with a way to make it hold still."</em></p>',
      lesson: '<p>A CSS marquee is a window with a strip of words sliding behind it. The window is the outer box:</p>' +
        spell('<div class="epitaph">\n  <span>Here lies &lt;marquee&gt;...</span>\n</div>') +
        spell('.epitaph {\n  overflow: hidden;      /* only show what\'s inside the window */\n  white-space: nowrap;   /* keep the words on one long line */\n}') +
        '<p>The strip is the span inside. It starts just off the right edge and slides left until it has gone completely:</p>' +
        spell('.epitaph span {\n  display: inline-block;\n  padding-left: 100%;    /* start just off the right edge */\n  animation: scroll 15s linear infinite;\n}\n\n@keyframes scroll {\n  to { transform: translateX(-100%); }\n}') +
        '<ul><li>' + c('transform: translateX(...)') + ' slides an element sideways without disturbing anything around it. ' + c('-100%') + ' means its own full width to the left.</li>' +
        '<li>' + c('linear') + ' keeps the speed steady, and ' + c('infinite') + ' repeats it forever.</li>' +
        '<li>Spans are <em>inline</em>, and inline things can\'t be transformed, which is why it needs ' + c('display: inline-block') + '.</li></ul>' +
        '<h3>Manners</h3>' +
        '<p>Moving words are hard to read. Let visitors stop them by hovering, and stop them completely for anyone who asked their computer for less motion:</p>' +
        spell('.epitaph:hover span {\n  animation-play-state: paused;\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .epitaph span {\n    animation: none;\n    padding-left: 0;\n  }\n}'),
      objectives: [
        {
          text: 'The ' + c('<marquee>') + ' is laid to rest, and ' + c('.epitaph') + ' holds its words',
          check: function (t) {
            if (t.q('marquee')) return 'The old <marquee> is still there. Replace it with <div class="epitaph"><span>...</span></div>.';
            var box = t.q('.epitaph');
            if (!box) return 'No element with class="epitaph" yet.';
            return !!t.text(box) || '.epitaph is empty. Move the words of the epitaph inside it.';
          }
        },
        {
          text: c('.epitaph') + ' keeps the words on one line and hides what doesn\'t fit',
          check: function (t) {
            var box = t.q('.epitaph');
            if (!box) return 'No element with class="epitaph" yet.';
            if (!/^(hidden|clip)$/.test(t.css(box, 'overflow-x'))) return 'The words spill out of the window. Give .epitaph overflow: hidden;';
            return t.css(box, 'white-space') === 'nowrap' || t.css(box, 'text-wrap-mode') === 'nowrap' ||
              'The words wrap onto several lines. Give .epitaph white-space: nowrap;';
          }
        },
        {
          text: 'The words slide forever: an ' + c('infinite') + ' animation whose ' + c('@keyframes') + ' use ' + c('transform'),
          check: async function (t) {
            await withMotion(t, false);   // (on a computer that asks for less motion, the epitaph rightly holds still)
            var box = t.q('.epitaph');
            if (!box) return 'No element with class="epitaph" yet.';
            var names = t.keyframeNames();
            var found = [];
            [box].concat(Array.prototype.slice.call(box.querySelectorAll('*'))).forEach(function (el) {
              animations(t, el).forEach(function (a) {
                if (names.indexOf(a.name) !== -1) found.push({ el: el, name: a.name, count: a.count });
              });
            });
            if (!found.length) return 'Nothing in .epitaph is animated yet. Give its span animation: scroll 15s linear infinite; and write @keyframes scroll.';
            var sliding = found.filter(function (a) { return /transform/.test(keyframesText(t, a.name)); })[0];
            if (!sliding) return 'Your @keyframes ' + found[0].name + ' doesn\'t move anything. Use transform: translateX(-100%); in it.';
            if (t.css(sliding.el, 'display') === 'inline') return 'The animation is there, but spans can\'t be transformed. Give the span display: inline-block;';
            return sliding.count === 'infinite' || 'It slides once and stops. Add infinite to the animation.';
          }
        },
        {
          text: 'Hovering over the epitaph pauses it',
          check: function (t) {
            var pause = t.rules().some(function (r) {
              return r.selectorText && /:hover/.test(r.selectorText) && r.style.getPropertyValue('animation-play-state') === 'paused';
            });
            return pause || 'Add a rule like .epitaph:hover span { animation-play-state: paused; }';
          }
        },
        {
          text: 'It holds still for visitors who ask for less motion',
          check: async function (t) {
            await withMotion(t, true);
            var box = t.q('.epitaph');
            if (!box) return 'No element with class="epitaph" yet.';
            var moving = [box].concat(Array.prototype.slice.call(box.querySelectorAll('*'))).some(function (el) {
              return animations(t, el).length && t.layers(t.css(el, 'animation-play-state')).some(function (s) { return s !== 'paused'; });
            });
            return !moving || 'Add @media (prefers-reduced-motion: reduce) { .epitaph span { animation: none; } }';
          }
        }
      ],
      hints: [
        'Start with the HTML: swap ' + c('<marquee>') + ' and ' + c('</marquee>') + ' for ' + c('<div class="epitaph"><span>') + ' and ' + c('</span></div>') + '.',
        'Then the window (' + c('.epitaph') + '), then the strip (' + c('.epitaph span') + ') with its ' + c('@keyframes') + ', then the manners.'
      ],
      starter: page({ title: 'The Scrolling Epitaph', head: FONTS, css: css(ARTS_BASE, ROOM_MAIN, '\n    /* Raise the epitaph again in CSS */\n'), body: EPITAPH_BODY(false) }),
      solution: page({ title: 'The Scrolling Epitaph', head: FONTS, css: EPITAPH_CSS, body: EPITAPH_BODY(true) }),
      victory: 'The old tag sinks into the earth with a sigh. A moment later the words rise again, sliding smoothly across the tomb, and they hold still when you look at them.'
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
      hollowMoon: true,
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
      hollowMoon: true,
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
      hollowMoon: true,
      victory: 'On the third knock the little door swings inward, and candlelight spills out across the grass. Wisp zips inside before you can stop them.'
    },

    {
      id: 'skull',
      act: 'spirit',
      requires: ['knock'],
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
      hollowMoon: true,
      victory: 'The skull clears its throat (somehow) and announces: "You will build many websites." Wisp claps, which is mostly just flickering.'
    },

    {
      id: 'counter',
      act: 'spirit',
      requires: ['knock'],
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
        '<p>That runs every time the page loads: read, add one, write it back, show it. Press <strong>&#8635; revisit</strong> above the mirror to come back to your page and watch it count. (Editing your code makes a brand-new page, so the count starts over.)</p>' +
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
      hollowMoon: true,
      victory: 'The digits shudder, stop, and click forwards: 1. You leave and come back: 2. "It remembers you," Wisp says, and sounds a little jealous.'
    },

    {
      id: 'guestbook',
      act: 'spirit',
      requires: ['knock'],
      title: 'Sign the Guestbook',
      relic: { top: 'SIGN MY', bottom: 'GUESTBOOK', bg: '#2a1238', fg: '#ffd0f0' },
      story: '<p>By the crypt door stands a lectern with a fat, empty book on it, and a quill that keeps trying to write by itself.</p>' +
        '<p><em>"The guestbook,"</em> Wisp says. <em>"Visitors sign it to say they were here. It\'s the nicest thing on any homepage. It\'s also where the spammers go, so we build it carefully: nobody gets to write HTML into your page."</em></p>',
      lesson: '<h3>A form</h3>' +
        spell('<form id="sign">\n  <label for="name">Your name</label>\n  <input id="name" type="text">\n\n  <label for="message">Your message</label>\n  <textarea id="message" rows="3"></textarea>\n\n  <button type="submit">Sign the guestbook</button>\n</form>') +
        '<ul><li>' + c('<input type="text">') + ' is a one-line box, and ' + c('<textarea>') + ' is a box for longer writing.</li>' +
        '<li>Every box needs a ' + c('<label>') + '. Its ' + c('for') + ' matches the box\'s ' + c('id') + ', so screen readers know what the box is for, and clicking the label puts the cursor in the box.</li>' +
        '<li>Pressing the ' + c('type="submit"') + ' button (or Enter) <strong>submits</strong> the form.</li></ul>' +
        '<h3>Catching it with jQuery</h3>' +
        '<p>Left alone, submitting a form sends it off to a server and reloads the page. You don\'t have a server, so stop that first:</p>' +
        spell('$("#sign").on("submit", function (event) {\n  event.preventDefault();          // don\'t reload the page\n\n  const name = $("#name").val().trim();\n  const message = $("#message").val().trim();\n  if (name === "" || message === "") {\n    return;                         // refuse empty signatures\n  }\n\n  const entry = $("<li>").text(name + ": " + message);\n  $("#entries").prepend(entry);\n});') +
        '<ul><li>' + c('.val()') + ' reads what\'s in a box, and ' + c('.val("")') + ' empties it. ' + c('.trim()') + ' snips spaces off both ends.</li>' +
        '<li>' + c('||') + ' means "or": the ' + c('if') + ' runs if <em>either</em> box is empty.</li>' +
        '<li>' + c('$("<li>")') + ' makes a brand-new element. ' + c('.prepend()') + ' puts it first in the list, and ' + c('.append()') + ' puts it last.</li></ul>' +
        '<h3>Words stay words</h3>' +
        '<p>Build entries with ' + c('.text()') + ', <strong>never</strong> ' + c('.html()') + '. With ' + c('.html()') + ', a visitor who types ' + c('<script>') + ' or a giant ' + c('<img>') + ' into your guestbook puts it straight into your page. With ' + c('.text()') + ', their tags just show up as harmless letters.</p>' +
        '<p class="aside-note">In this game, signatures vanish when the page reloads, because they only live in the page. A real guestbook keeps them on a server. For your own site, there are free guestbook services that will host one for you.</p>',
      objectives: [
        {
          text: 'A ' + c('<form>') + ' with a name ' + c('<input>') + ', a message ' + c('<textarea>') + ' and a submit button, and every box has a ' + c('<label>'),
          check: function (t) {
            var form = t.q('form');
            if (!form) return 'No <form> yet. Write it where the comment says.';
            var nameBox = form.querySelector('input:not([type]), input[type="text"]');
            if (!nameBox) return 'The form needs an <input type="text"> for the visitor\'s name.';
            var messageBox = form.querySelector('textarea');
            if (!messageBox) return 'The form needs a <textarea> for the message.';
            if (!form.querySelector('button, input[type="submit"]')) return 'The form needs a button to sign with: <button type="submit">Sign</button>';
            var bare = [nameBox, messageBox].filter(function (el) { return !el.labels || !el.labels.length; })[0];
            return !bare || 'The <' + bare.tagName.toLowerCase() + '> has no label. Give it an id, then add <label for="that-id">...</label>.';
          }
        },
        {
          text: 'Signing adds a new entry to ' + c('#entries') + ', with the name and the message',
          check: async function (t) {
            await t.reload();
            if (!t.q('#entries')) return 'Keep the <ul id="entries"> in your HTML.';
            var before = t.qa('#entries li').length;
            var r = await sign(t, 'Morrow', 'lovely crypt');
            if (r !== true) return r;
            var entries = t.qa('#entries li');
            if (entries.length === before) return 'Nothing new appeared in #entries. Make a new <li> with $("<li>") and .prepend() it to #entries.';
            return entries.some(function (li) { return /Morrow/.test(t.text(li)) && /lovely crypt/.test(t.text(li)); }) ||
              'A new entry appeared, but it doesn\'t show both the name and the message.';
          }
        },
        {
          text: 'Signing doesn\'t reload the page (' + c('event.preventDefault()') + ')',
          check: async function (t) {
            await t.reload();
            var r = await sign(t, 'Morrow', 'hello');
            if (r !== true) return r;
            var submitted = t.win.__wowSubmitted;
            if (!submitted) return 'Pressing the button didn\'t submit the form. Is it a <button type="submit">, inside the <form>?';
            return submitted.prevented || 'Signing would reload the page and lose everything. Call event.preventDefault(); first thing in your submit handler.';
          }
        },
        {
          text: 'Visitors\' words stay words: HTML in a signature is shown, not obeyed',
          check: async function (t) {
            await t.reload();
            var r = await sign(t, '<b>Moth</b>', '<i>boo</i>');
            if (r !== true) return r;
            var entries = t.q('#entries');
            if (!entries) return 'Keep the <ul id="entries"> in your HTML.';
            if (entries.querySelector('b, i')) return 'A visitor just wrote HTML into your page! Build the entry with .text(), not .html(), so tags show as plain letters.';
            return /<b>Moth<\/b>/.test(entries.textContent) || 'Signing as "<b>Moth</b>" should show exactly that, tags and all.';
          }
        },
        {
          text: 'Empty signatures are refused',
          check: async function (t) {
            await t.reload();
            var before = t.qa('#entries li').length;
            var r = await sign(t, '', '');
            if (r !== true) return r;
            if (t.qa('#entries li').length > before) return 'An empty signature got in. Return early if (name === "" || message === "").';
            await sign(t, 'Morrow', '   ');
            return t.qa('#entries li').length === before || 'A signature with no message got in. Refuse it when either box is empty (after .trim()).';
          }
        }
      ],
      hints: [
        'Build the form first and check it looks right in the mirror. Then write the submit handler.',
        'Inside the handler: prevent the reload, read both boxes, refuse empty ones, make the ' + c('<li>') + ' with ' + c('.text()') + ', and prepend it.',
        'If nothing happens at all, check the ' + c('id') + ' in ' + c('$("#sign")') + ' matches the ' + c('id') + ' on your ' + c('<form>') + '.'
      ],
      starter: page({ title: 'The Guestbook', head: FONTS, css: GUESTBOOK_CSS,
        body: GUESTBOOK_BODY('<!-- Your form goes here: a name, a message, and a button to sign with -->',
          '    // When #sign is submitted: stop the reload, read the name and the message,\n' +
          '    // refuse empty ones, and add a new <li> to #entries. Then clear the boxes.\n\n') }),
      solution: page({ title: 'The Guestbook', head: FONTS, css: GUESTBOOK_CSS, body: GUESTBOOK_BODY(GUESTBOOK_FORM, GUESTBOOK_JS) }),
      victory: 'Your name appears at the top of the book in spidery ink. Wisp signs underneath, very slowly: "wisp: 10/10 would haunt again".'
    },

    {
      id: 'webring',
      act: 'spirit',
      requires: ['skull'],
      title: 'The Webring',
      relic: { top: '« PREV', bottom: 'NEXT »', bg: '#0f2416', fg: '#c9f5b0' },
      story: '<p>A ring of standing stones circles the graveyard. Each stone has a homepage\'s name on it, and a faint path runs from each one to the next.</p>' +
        '<p><em>"A webring,"</em> Wisp says. <em>"Sites about the same thing joined hands in a circle. At the bottom of each page was a little box: previous, random, next. You could walk the whole ring, and the last site led back to the first."</em></p>',
      lesson: '<p>The ring is an array, and the site you\'re on is an index:</p>' +
        spell('const members = ["The Hollow Moon", "Moth Parlour", "Raven Radio", "The Bone Orchard", "Cobweb Corner"];\nlet here = 0;') +
        '<h3>Your own functions</h3>' +
        '<p>Three buttons will all need to show the current member. Instead of writing that three times, give it a name:</p>' +
        spell('function show() {\n  $("#member").text(members[here]);\n}') +
        '<p>Now ' + c('show();') + ' runs it, from anywhere, as often as you like.</p>' +
        '<h3>Going round</h3>' +
        '<p>' + c('here + 1') + ' works until the end of the ring, and then ' + c('members[5]') + ' is ' + c('undefined') + '. Join the ends with ' + c('%') + ', the <strong>remainder</strong>: what\'s left over after dividing. ' + c('7 % 5') + ' is 2, and ' + c('5 % 5') + ' is 0.</p>' +
        spell('here = (here + 1) % members.length;   // 0, 1, 2, 3, 4, 0, 1, ...') +
        '<p>Going backwards has a catch: in JavaScript ' + c('-1 % 5') + ' is still ' + c('-1') + '. Add the length first, so the number never goes below zero:</p>' +
        spell('here = (here - 1 + members.length) % members.length;   // 0 goes to 4') +
        '<p>And ' + c('random') + ' picks any index, just like the fortune-telling skull.</p>' +
        '<p class="aside-note">On a real webring each member is a web address, and the buttons are links. With jQuery you can point a link somewhere new: ' + c('$("#visit").attr("href", address);') + '. Webrings are having a revival, so look for one about something you love and ask to join.</p>',
      objectives: [
        {
          text: c('#next') + ' moves to another member',
          check: async function (t) {
            await t.reload();
            if (!t.q('#next') || !t.q('#member')) return 'Keep the #next button and the #member paragraph in your HTML.';
            var start = t.text('#member');
            await t.click('#next');
            var name = t.text('#member');
            if (lost(name)) return 'After next, #member says "' + name + '". Is here a valid index of members?';
            return name !== start || 'Clicking next doesn\'t change #member. Add 1 to here, then show(); the member.';
          }
        },
        {
          text: 'Next goes all the way round and back to the start',
          check: async function (t) {
            if (!t.q('#next') || !t.q('#member')) return 'Keep the #next button and the #member paragraph in your HTML.';
            var tour = await ringTour(t);
            if (tour.names.some(lost)) return 'Next walked off the end of the ring into "undefined". Wrap round with here = (here + 1) % members.length;';
            if (!tour.back) return 'Thirty clicks of next and the ring never came back to the start. Wrap round with % members.length.';
            return tour.names.length >= 4 || 'A ring needs at least four members. Yours has ' + tour.names.length + '.';
          }
        },
        {
          text: c('#prev') + ' goes back, and from the start it wraps round to the last member',
          check: async function (t) {
            if (!t.q('#prev')) return 'Keep the #prev button in your HTML.';
            var tour = await ringTour(t);
            if (!tour.back || tour.names.length < 2) return 'Get next going all the way round first.';
            await t.reload();
            await t.click('#next');
            await t.click('#prev');
            if (t.text('#member') !== tour.names[0]) return 'Next then prev should come back to "' + tour.names[0] + '", but #member says "' + t.text('#member') + '".';
            await t.click('#prev');
            var name = t.text('#member');
            if (lost(name) || name === tour.names[0]) return 'From the start, prev goes nowhere: -1 % 5 is still -1, and there\'s no members[-1]. Use (here - 1 + members.length) % members.length.';
            var last = tour.names[tour.names.length - 1];
            return name === last || 'From the start, prev should wrap round to the last member, "' + last + '", but #member says "' + name + '".';
          }
        },
        {
          text: c('#random') + ' jumps to a member at random',
          check: async function (t) {
            if (!t.q('#random')) return 'Keep the #random button in your HTML.';
            var tour = await ringTour(t);
            var seen = {};
            for (var i = 0; i < 40; i++) {
              await t.click('#random', 0);
              var name = t.text('#member');
              if (lost(name)) return 'Random landed on "' + name + '". Pick with Math.floor(Math.random() * members.length).';
              if (tour.back && tour.names.indexOf(name) === -1) return 'Random landed on "' + name + '", which isn\'t one of the members.';
              seen[name] = true;
            }
            var n = Object.keys(seen).length;
            return n >= 3 || 'After 40 clicks, random only visited ' + n + ' member' + (n === 1 ? '' : 's') + '. Pick a new index with Math.random() each time.';
          }
        }
      ],
      hints: [
        'Write ' + c('show()') + ' first, then ' + c('#next') + ' (add one, wrap, show). Prev and random are the same shape.',
        'Each click handler changes ' + c('here') + ' and then calls ' + c('show();') + '. Don\'t make a new ' + c('let here') + ' inside a handler, or the ring forgets where it is.'
      ],
      starter: page({ title: 'The Restless Ring', head: FONTS, css: WEBRING_CSS,
        body: WEBRING_BODY(WEBRING_MEMBERS + '\n' +
          '    // next: one step forward, and back to the first member after the last one.\n' +
          '    // prev: one step back, and round to the last member from the first one.\n' +
          '    // random: jump to any member.\n' +
          '    // Each time, show members[here] in #member.\n\n') }),
      solution: page({ title: 'The Restless Ring', head: FONTS, css: WEBRING_CSS, body: WEBRING_BODY(WEBRING_JS) }),
      victory: 'You step from stone to stone, all the way round, and arrive back at your own. The ring hums. Your name is carved on the next stone along.'
    },

    {
      id: 'clock',
      act: 'spirit',
      requires: ['skull'],
      title: 'The Clock Tower',
      relic: { top: 'NEW DATE()', bottom: 'TICK TOCK', bg: '#10141f', fg: '#bfe0ff' },
      story: '<p>The old clock tower has stopped at a quarter to midnight. Its hands haven\'t moved in twenty years.</p>' +
        '<p><em>"Homepages loved telling the time,"</em> Wisp says. <em>"A little clock in the corner. \'This site has been online for 2,113 days.\' A countdown to Halloween. Let\'s start the tower again."</em></p>',
      lesson: '<h3>Dates</h3>' +
        spell('const now = new Date();                 // right now\nconst born = new Date(2004, 9, 31);     // 31 October 2004\n\nnow.toLocaleTimeString()   // "23:45:12", in the visitor\'s own style\nnow.getFullYear()          // 2026') +
        '<p>Careful: months count from 0, like array indexes. January is 0, so October is 9.</p>' +
        '<h3>Counting days</h3>' +
        '<p>Take one date from another and you get the <strong>milliseconds</strong> between them. Divide by the milliseconds in a day to get days:</p>' +
        spell('const DAY = 1000 * 60 * 60 * 24;\nconst days = Math.floor((now - born) / DAY);') +
        '<p>You can compare dates with ' + c('<') + ' and ' + c('>') + ' too: earlier dates are smaller. That\'s how you tell whether this year\'s Halloween has already been.</p>' +
        '<p>One trap: ' + c('new Date(2026, 9, 31)') + ' is <em>midnight</em> at the start of Halloween, so by breakfast on the day itself it\'s already "in the past". For counting whole days, compare midnight with midnight:</p>' +
        spell('const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());   // midnight this morning') +
        '<p>Then ' + c('Math.round((halloween - today) / DAY)') + ' is a whole number of days, and 0 on Halloween. (' + c('round') + ', because the clocks changing for summer time makes some days an hour short or long.)</p>' +
        '<h3>Ticking</h3>' +
        '<p>Write the clock as a function of your own, then ask the browser to run it every second with ' + c('setInterval') + ':</p>' +
        spell('function tick() {\n  $("#clock").text(new Date().toLocaleTimeString());\n}\ntick();                    // once now...\nsetInterval(tick, 1000);   // ...and every 1000 milliseconds after') +
        '<p>' + c('setInterval') + ' waits a whole second before its first tick, so call ' + c('tick()') + ' yourself first. Otherwise the clock is blank for a moment.</p>',
      objectives: [
        {
          text: c('#clock') + ' shows the time as soon as the page opens',
          check: function (t) {
            if (!t.q('#clock')) return 'Keep the <span id="clock"> in your HTML.';
            var shown = t.text('#clock');
            if (shown === t.text(t.static.querySelector('#clock'))) return '#clock still says "' + shown + '". Show the time with new Date().toLocaleTimeString(), and call tick() once straight away.';
            return /\d{1,2}[:.]\d{2}/.test(shown) || '#clock says "' + shown + '", which doesn\'t look like a time. Try new Date().toLocaleTimeString().';
          }
        },
        {
          text: 'The clock ticks: it changes every second',
          check: async function (t) {
            if (!t.q('#clock')) return 'Keep the <span id="clock"> in your HTML.';
            var first = t.text('#clock');
            await t.wait(1100);
            var second = t.text('#clock');
            await t.wait(1100);
            var third = t.text('#clock');
            if (second === first) return 'The clock has stopped. Run your tick function every second with setInterval(tick, 1000);';
            return third !== second || 'The clock ticked once, then stopped. setTimeout runs only once; setInterval keeps going.';
          }
        },
        {
          text: c('#haunted') + ' shows how many days have passed since 31 October 2004',
          check: function (t) {
            if (!t.q('#haunted')) return 'Keep the <span id="haunted"> in your HTML.';
            var n = numberIn(t, '#haunted');
            if (n === null) return '#haunted still says "' + t.text('#haunted') + '". Show Math.floor((now - born) / DAY) in it.';
            var days = (new t.win.Date() - new t.win.Date(2004, 9, 31)) / 86400000;
            if (Math.abs(n - days) <= 1) return true;
            if (Math.abs(n - days * 86400000) < 86400000 * 2) return 'That\'s milliseconds, not days. Divide by DAY.';
            return 'It\'s been about ' + Math.floor(days) + ' days, but #haunted says ' + n + '. Is born 31 October 2004? Months count from 0, so October is 9.';
          }
        },
        {
          text: c('#halloween') + ' counts the days until the next Halloween',
          check: function (t) {
            if (!t.q('#halloween')) return 'Keep the <span id="halloween"> in your HTML.';
            var n = numberIn(t, '#halloween');
            if (n === null) return '#halloween still says "' + t.text('#halloween') + '". Count the days from now until 31 October.';
            // Whole days from midnight today to the next 31 October (0 on the day), by the page's own clock.
            var now = new t.win.Date();
            var today = new t.win.Date(now.getFullYear(), now.getMonth(), now.getDate());
            var next = new t.win.Date(today.getFullYear(), 9, 31);
            if (next < today) next = new t.win.Date(today.getFullYear() + 1, 9, 31);
            var days = Math.round((next - today) / 86400000);
            if (Math.abs(n - days) <= 1) return true;
            if (n < 0) return 'A negative countdown: this year\'s Halloween has already been. If it\'s in the past, count to next year\'s instead.';
            if (days === 0) return 'It\'s Halloween today, so #halloween should say 0, but it says ' + n + '. Compare Halloween with midnight this morning, not with right now.';
            return 'The next Halloween is ' + days + ' days away, but #halloween says ' + n + '.';
          }
        }
      ],
      hints: [
        'Get the clock going first: the ' + c('tick') + ' function, one ' + c('tick();') + ' and one ' + c('setInterval') + '.',
        'For Halloween: make ' + c('today') + ' (midnight this morning) and ' + c('new Date(today.getFullYear(), 9, 31)') + '. If Halloween is ' + c('<') + ' today, make next year\'s instead, with ' + c('today.getFullYear() + 1') + '.'
      ],
      starter: page({ title: 'The Clock Tower', head: FONTS, css: CLOCK_CSS, body: CLOCK_BODY(CLOCK_START_JS) }),
      solution: page({ title: 'The Clock Tower', head: FONTS, css: CLOCK_CSS, body: CLOCK_BODY(CLOCK_JS) }),
      victory: 'With a grinding of old gears, the hands of the tower jerk forwards and start to move. Bats pour out of the belfry. "Tick," says Wisp happily. "Tock."'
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
      requires: ['knock'],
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
      id: 'trail',
      act: 'arts',
      requires: ['knock', 'hover'],
      title: 'Trail of Wisps',
      relic: { top: 'MOUSE', bottom: 'TRAIL', bg: '#05030a', fg: '#f2c14e' },
      story: '<p>As you walk through this room, tiny green lights drift up from your footsteps and fade.</p>' +
        '<p><em>"My cousins,"</em> Wisp says fondly. <em>"On the old web, the cursor dragged a trail behind it: sparkles, stars, little bats. It was everywhere. Make one, but make it well: it must never get in the way of a click, it has to clean up after itself, and it stays away from anyone who\'s asked for less motion."</em></p>',
      lesson: '<h3>Following the mouse</h3>' +
        spell('$(document).on("mousemove", function (event) {\n  console.log(event.pageX, event.pageY);\n});') +
        '<p>' + c('mousemove') + ' fires every time the mouse moves, many times a second. ' + c('event.pageX') + ' and ' + c('event.pageY') + ' say where it is, in pixels from the top-left corner of the page.</p>' +
        '<h3>Making sparks</h3>' +
        spell('const spark = $("<span class=\'spark\'>✦</span>");\nspark.css({ left: event.pageX, top: event.pageY });\nspark.appendTo("body");') +
        '<p>' + c('left') + ' and ' + c('top') + ' only work on a positioned element, so give ' + c('.spark') + ' ' + c('position: absolute;') + '. That lifts it out of the page, to sit exactly where you put it.</p>' +
        '<h3>Getting out of the way</h3>' +
        '<ul><li>' + c('pointer-events: none;') + ' makes an element invisible to the mouse. Without it, a spark under the cursor swallows the click meant for the link beneath.</li>' +
        '<li>A ' + c('@keyframes') + ' animation with ' + c('forwards') + ' can fade it to ' + c('opacity: 0') + ' and leave it there.</li>' +
        '<li>A faded spark is still on the page. After a thousand moves, that\'s a thousand invisible spans. Remove each one when it\'s done:</li></ul>' +
        spell('setTimeout(function () {\n  spark.remove();\n}, 1000);   // once, after 1000 milliseconds') +
        '<h3>Less motion</h3>' +
        '<p>JavaScript can ask the same question as CSS\'s ' + c('@media') + ':</p>' +
        spell('const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;') +
        '<p>' + c('calm') + ' is ' + c('true') + ' for visitors who asked for less motion. Leave their mouse alone.</p>',
      objectives: [
        {
          text: 'Moving the mouse leaves ' + c('.spark') + 's behind',
          check: async function (t) {
            await withMotion(t, false);
            [[100, 100], [140, 120], [180, 140], [220, 160]].forEach(function (p) { move(t, p[0], p[1]); });
            await t.wait(40);
            return t.qa('.spark').length > 0 || 'No sparks yet. Listen with $(document).on("mousemove", ...) and add a <span class="spark"> to the body each time.';
          }
        },
        {
          text: 'Each spark appears where the mouse is',
          check: async function (t) {
            await withMotion(t, false);
            move(t, 300, 200);
            await t.wait(40);
            var spark = t.qa('.spark').pop();
            if (!spark) return 'No sparks yet.';
            if (!/^(absolute|fixed)$/.test(t.css(spark, 'position'))) return 'The sparks just sit in the page. Give .spark position: absolute; so left and top can place it.';
            var r = spark.getBoundingClientRect();
            if (Math.abs(r.left - 300) <= 40 && Math.abs(r.top - 200) <= 40) return true;
            return 'The mouse was at 300, 200, but the spark appeared at ' + Math.round(r.left) + ', ' + Math.round(r.top) + '. Set its left and top from event.pageX and event.pageY.';
          }
        },
        {
          text: 'Sparks never block a click (' + c('pointer-events: none') + ')',
          check: async function (t) {
            await withMotion(t, false);
            move(t, 300, 200);
            await t.wait(40);
            var spark = t.qa('.spark').pop();
            if (!spark) return 'No sparks yet.';
            return t.css(spark, 'pointer-events') === 'none' || 'A spark under the cursor swallows clicks meant for links. Give .spark pointer-events: none;';
          }
        },
        {
          text: 'Sparks fade with a CSS animation',
          check: async function (t) {
            await withMotion(t, false);
            move(t, 300, 200);
            await t.wait(40);
            var spark = t.qa('.spark').pop();
            if (!spark) return 'No sparks yet.';
            var names = t.keyframeNames();
            return animations(t, spark).some(function (a) { return names.indexOf(a.name) !== -1; }) || 'The sparks don\'t fade. Write @keyframes fade { to { opacity: 0; } } and give .spark animation: fade 1s forwards;';
          }
        },
        {
          text: 'Each spark is removed within two seconds',
          check: async function (t) {
            await withMotion(t, false);
            [[100, 100], [140, 120], [180, 140]].forEach(function (p) { move(t, p[0], p[1]); });
            await t.wait(40);
            if (!t.qa('.spark').length) return 'No sparks yet.';
            await t.wait(2000);
            var left = t.qa('.spark').length;
            return !left || left + ' spark' + (left === 1 ? ' is' : 's are') + ' still on the page after two seconds. Remove each one with setTimeout(function () { spark.remove(); }, 1000);';
          }
        },
        {
          text: 'No trail for visitors who ask for less motion',
          check: async function (t) {
            await withMotion(t, false);
            move(t, 300, 200);
            await t.wait(40);
            if (!t.qa('.spark').length) return 'No sparks yet.';
            await withMotion(t, true);
            [[100, 100], [140, 120], [180, 140]].forEach(function (p) { move(t, p[0], p[1]); });
            await t.wait(40);
            return !t.qa('.spark').some(function (spark) { return t.visible(spark); }) ||
              'Visitors who asked for less motion still get the trail. Check window.matchMedia("(prefers-reduced-motion: reduce)").matches, and skip the sparks when it\'s true.';
          }
        }
      ],
      hints: [
        'Get a spark on the page first, then put it in the right place, then make it fade, then tidy it away.',
        'Make the spark inside the mousemove handler, and the ' + c('setTimeout') + ' right after it, so each spark has its own timer.'
      ],
      starter: page({ title: 'Trail of Wisps', head: FONTS, css: css(ARTS_BASE, ROOM_MAIN, '\n    /* Style the .spark, and make it fade */\n'),
        body: TRAIL_BODY('    // Leave a trail of sparks wherever the mouse goes.\n\n') }),
      solution: page({ title: 'Trail of Wisps', head: FONTS, css: TRAIL_CSS, body: TRAIL_BODY(TRAIL_JS) }),
      victory: 'Green sparks spill from your cursor and drift away like dandelion seeds. Wisp chases one, catches it, and lets it go. "Cousin," they say softly.'
    },

    {
      id: 'familiar',
      act: 'arts',
      requires: ['counter'],
      title: 'Adopt a Familiar',
      relic: { top: 'I ADOPTED', bottom: 'A FAMILIAR', bg: '#120c18', fg: '#8fd16a' },
      story: '<p>Something small and black is watching you from the top of a gravestone. It blinks its green eyes slowly.</p>' +
        '<p><em>"It\'s picked you,"</em> Wisp says. <em>"Every witch has a familiar, and every old homepage had a little pet in the corner that visitors could feed. Give it a home on your page. It should follow you as you scroll, sit on top of everything, and remember who fed it."</em></p>',
      lesson: '<h3>Staying in the corner</h3>' +
        spell('#familiar {\n  position: fixed;\n  right: 16px;\n  bottom: 16px;\n}') +
        '<p>' + c('position: fixed') + ' pins an element to the <em>window</em>, not the page. ' + c('right') + ' and ' + c('bottom') + ' say how far from those edges. When the page scrolls, it stays put.</p>' +
        '<h3>On top of everything</h3>' +
        '<p>When positioned elements overlap, the one later in the HTML is drawn on top. Your familiar comes first, so the page\'s ' + c('main') + ' (which is positioned, so its cobweb can hang in the corner) covers it up. ' + c('z-index') + ' changes the order: bigger numbers are drawn on top.</p>' +
        spell('#familiar {\n  z-index: 10;\n}') +
        '<h3>Crisp pixels</h3>' +
        '<p>Your familiar is pixel art: just 16×16 pixels. Stretched bigger, the browser smooths it into a blur. ' + c('image-rendering: pixelated') + ' keeps every pixel a sharp little square:</p>' +
        spell('#familiar img {\n  width: 64px;\n  image-rendering: pixelated;\n}') +
        '<p>Two familiars want a home: ' + c('img/familiar-cat.png') + ' and ' + c('img/familiar-raven.png') + '.</p>' +
        '<h3>Feeding it</h3>' +
        '<p>Clicking the familiar feeds it. Count the feeds in ' + c('localStorage') + ', like the hit counter, and show the count and its mood on every visit, not only after a click. A function you can call from both places helps:</p>' +
        spell('let fed = Number(localStorage.getItem("fed"));\n\nfunction show() {\n  $("#fed").text(fed);\n  // ...and its mood in #mood\n}\nshow();') +
        '<p class="aside-note">Adoptable pets were a whole economy on the old web. Pet sites gave them away and asked for a link back. If you draw your own familiar, keep it tiny and square, and let others adopt it.</p>',
      objectives: [
        {
          text: c('#familiar') + ' stays in the bottom-right corner of the window, even when scrolling',
          check: function (t) {
            var fam = t.q('#familiar');
            if (!fam) return 'Keep the <div id="familiar"> in your HTML.';
            if (t.css(fam, 'position') !== 'fixed') return 'Pin #familiar to the window with position: fixed;';
            var r = fam.getBoundingClientRect();
            var w = t.doc.documentElement.clientWidth;
            var h = t.doc.documentElement.clientHeight;
            return (w - r.right <= 60 && h - r.bottom <= 60) || 'It\'s pinned, but not in the corner. Use right: 16px; and bottom: 16px;';
          }
        },
        {
          text: 'It sits on top of the page, not behind it',
          check: function (t) {
            var fam = t.q('#familiar');
            if (!fam) return 'Keep the <div id="familiar"> in your HTML.';
            if (t.css(fam, 'position') !== 'fixed') return 'Pin it in the corner first (the objective above).';
            var r = fam.getBoundingClientRect();
            var hit = t.doc.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return (!!hit && fam.contains(hit)) || 'Your familiar is hiding behind ' + (hit ? '<' + hit.tagName.toLowerCase() + '>' : 'the page') + '. Give #familiar a z-index, like z-index: 10;';
          }
        },
        {
          text: 'It\'s shown at least three times its real size, with crisp pixels',
          check: function (t) {
            var img = t.q('#familiar img');
            if (!img) return 'Keep the familiar\'s <img> inside #familiar.';
            if (!img.complete || !img.naturalWidth) return 'The familiar\'s picture can\'t be found. Try img/familiar-cat.png';
            var w = Math.round(img.getBoundingClientRect().width);
            if (w < img.naturalWidth * 3) return 'Your familiar is only ' + w + 'px wide. Make it at least ' + (img.naturalWidth * 3) + 'px, like width: 64px;';
            return /pixelated|crisp-edges/.test(t.css(img, 'image-rendering')) || 'It\'s big now, but blurry. Add image-rendering: pixelated;';
          }
        },
        {
          text: 'Clicking the familiar feeds it: ' + c('#fed') + ' counts up',
          check: async function (t) {
            t.resetStorage();
            await t.reload();
            if (!t.q('#familiar img') || !t.q('#fed')) return 'Keep the familiar\'s <img> and the <span id="fed"> in your HTML.';
            await t.click('#familiar img');
            if (t.text('#fed') !== '1') return 'After one feed, #fed says "' + t.text('#fed') + '". It should say 1.';
            await t.click('#familiar img');
            return t.text('#fed') === '2' || 'After two feeds, #fed says "' + t.text('#fed') + '". Is the count kept outside the click handler, as a number?';
          }
        },
        {
          text: 'It remembers being fed, even after you leave and come back',
          check: async function (t) {
            t.resetStorage();
            await t.reload();
            await t.click('#familiar img');
            await t.click('#familiar img');
            await t.reload();
            var shown = t.text('#fed');
            if (shown === '2') return true;
            if (shown === '11') return 'It says "11": the feeds were glued together like text. Read them with Number(localStorage.getItem("fed")).';
            return 'Fed twice, then came back, and #fed says "' + shown + '". Save the count with localStorage.setItem, and show it when the page loads.';
          }
        },
        {
          text: 'Its mood (' + c('#mood') + ') changes once it has been fed three times, and stays changed',
          check: async function (t) {
            t.resetStorage();
            await t.reload();
            if (!t.q('#mood')) return 'Keep the <p id="mood"> in your HTML.';
            var hungry = t.text('#mood');
            await t.click('#familiar img');
            await t.click('#familiar img');
            await t.click('#familiar img');
            var happy = t.text('#mood');
            if (happy === hungry) return 'Fed three times and still "' + hungry + '". When fed is 3 or more, show a happier mood.';
            await t.reload();
            return t.text('#mood') === happy || 'After coming back, the mood went back to "' + t.text('#mood') + '". Show the mood on page load too, not only on click.';
          }
        }
      ],
      hints: [
        'The CSS first: ' + c('position') + ', ' + c('right') + ', ' + c('bottom') + ' and ' + c('z-index') + ' on ' + c('#familiar') + ', then ' + c('width') + ' and ' + c('image-rendering') + ' on its ' + c('img') + '.',
        'Then the counter: read it, write ' + c('show()') + ', call it once, and in the click handler add one, save it and ' + c('show()') + ' again.'
      ],
      starter: page({ title: 'Adopt a Familiar', head: FONTS, css: FAMILIAR_START_CSS,
        body: FAMILIAR_BODY('    // Clicking the familiar feeds it. Remember the feeds in localStorage,\n' +
          '    // and show the count in #fed and a mood in #mood on every visit.\n\n') }),
      solution: page({ title: 'Adopt a Familiar', head: FONTS, css: FAMILIAR_CSS, body: FAMILIAR_BODY(FAMILIAR_JS) }),
      victory: 'The familiar hops down into the corner of your page, turns round three times, and settles. It purrs, or caws, or whatever it does. It\'s yours now.'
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

  // The Hollow Moon chambers: build each starter from everything the chamber builds on,
  // directly or not, and its solution from that plus its own piece.
  var byId = {};
  window.WOW_LEVELS.forEach(function (level) { byId[level.id] = level; });
  function buildsOn(level, has) {
    (level.requires || []).forEach(function (id) {
      if (!has[id]) { has[id] = true; buildsOn(byId[id], has); }
    });
    return has;
  }
  window.WOW_LEVELS.forEach(function (level) {
    if (!level.hollowMoon) return;
    var has = buildsOn(level, {});
    level.starter = hollowMoon(level.id, has);
    has[level.id] = true;
    level.solution = hollowMoon(level.id, has);
  });
})();
