# Web of Wonders

A fantasy-horror game that teaches HTML, CSS and JavaScript/jQuery by building an old-fashioned
hand-made homepage, the Neocities kind.

You wake in a graveyard of forgotten websites. Wisp, a will-o'-the-wisp who kept a homepage back in
2004, teaches you to raise your own. Each **chamber** is one lesson: read the scroll, write code in
the **grimoire**, watch it in the **scrying mirror**, and **cast the spell** to check your objectives.
Every chamber you finish leaves an 88×31 relic button in your reliquary. By the end, you've built a
whole homepage you can download and upload to Neocities.

## The chambers

| Act | Chambers |
| --- | --- |
| **I · The Bones** (HTML) | headings & paragraphs · links · images & alt text · lists · page skeleton & semantic layout |
| **II · The Skin** (CSS) | colours · fonts & glows · the box model · classes & ids · flexbox sidebar · `:hover`, cursors & `@keyframes` |
| **III · The Spirit** (JS & jQuery) | variables & `console.log` · summoning jQuery · click events & `if` · arrays & `Math.random` · `localStorage` light mode · make it your own |
| **IV · The Forbidden Arts** (advanced) | CSS filters, hover transitions & grid galleries · tiled backgrounds, gradients & layered backgrounds · custom cursors, hotspots & favicons · sound: `<audio>`, `new Audio()`, volume, rewinding & mute · the Witching Hour: all of it at once |

Act IV is deliberately harder. Each chamber has five or six objectives, the starters are barely
scaffolded, there are only two hints, and the last chamber gives you a near-empty page.

## Running it

It's plain HTML, CSS and jQuery with no build step. Serve the folder with any static server:

```sh
python3 -m http.server 8765
# then open http://localhost:8765
```

Opening `index.html` straight from disk mostly works too, but a local server is more reliable.
You need an internet connection, because jQuery and the fonts load from CDNs.

To host the game itself on Neocities, upload the whole folder as it is.

## Files

```
index.html     the graveyard: map of chambers, reliquary, settings
play.html      one chamber (play.html?chamber=gravestone)
test.html      self-test: every solution must pass, every starter must not
css/style.css  the game's own styling
style.css      "Wisp's borrowed cloak": the stylesheet learners' pages link to in Act I
js/levels.js   the chambers (this is where the content lives)
js/engine.js   renders code into iframes, ghost console, the checking toolkit
js/play.js     the chamber page
js/map.js      the graveyard page
img/           pictures, textures (tile-*.svg, cobweb.svg), pixel cursors (cursor-*.png), favicon
img/gifs/      animated gifs from The Horror GIF Necronomicon (sources listed in img/gifs/SOURCES.txt)
sounds/        bell, creak, thunder, chime and a loopable drone (all synthesised, free to reuse)
js/haunt.js    the sparkle trail behind the cursor
```

The pixel cursors, favicon, textures and sounds were generated from code, so they're safe to reuse on
your own site.

## Credits

The animated gifs in `img/gifs/` come from [The Horror GIF Necronomicon](https://horrorgifs.neocities.org),
which asks people to save its gifs and upload them to their own site rather than hotlink. The game
credits it, with its link button, in the graveyard's sidebar and footer. Please keep that credit if you
reuse them.

## Adding a chamber

Copy one of the objects in `js/levels.js` and change it. The comment at the top of the file explains
each field. Objectives look like this:

```js
{
  text: 'A <code>&lt;ul&gt;</code> with at least three items',
  check: function (t) {
    return t.qa('ul > li').length >= 3 || 'Your list needs three bones at least!';
  }
}
```

A check returns `true` to pass, or a string telling the player what's wrong. The toolkit `t` is
documented in `js/engine.js`. It covers the rendered page (`t.q`, `t.qa`, `t.css`, `t.text`), the
code as written (`t.static`, `t.scripts()`), browser defaults (`t.base`), colour contrast, CSS rules,
console logs, simulated clicks and reloads.

Then open `test.html` to check that your solution passes and your starter doesn't.

## How it works

- Your code renders into an iframe via `srcdoc`. A tiny script injected first forwards
  `console.log` output and errors (with line numbers) to the ghost console. It also stops links
  from navigating away, and swaps in a pretend `localStorage`, so a spell can never wipe your
  progress.
- Every `play()` and `pause()` is recorded, so checks can tell whether a sound played, at what
  volume, whether it rewound, and whether a loop was stopped. In the hidden checking frame,
  playback is only faked, so casting a spell is always silent.
- After changing the CSS or JS files, bump the `?v=…` on their links in the HTML files, so
  browsers don't serve stale copies.
- Checks run in a separate hidden 960×720 iframe, so the results don't depend on the size of your
  mirror.
- Progress (finished chambers, your code, hints used) lives in `localStorage` under
  `web-of-wonders:progress`.
- **Calm mode** (and the system "reduce motion" setting) switches off all flicker and motion.
  **Skeleton key** unlocks every chamber.
