# Web of Wonders

**A haunted little school for hand-made homepages.** Learn HTML, CSS and JavaScript/jQuery by
building an old-fashioned personal website, the kind people still make on Neocities.

### ☽ [Play it in your browser](https://magdapoppins.github.io/web-of-wonders/)

No sign-up and no install. Your progress is saved in your browser.

![The graveyard: chambers you've restored, the relic buttons you've earned, and the next chamber waiting](screenshots/graveyard.png)

You wake in a graveyard of forgotten websites. Wisp, a will-o'-the-wisp who kept a homepage back in
2004, offers to teach you to raise your own. Chamber by chamber you build a whole site, then download
it and put it online.

## How to play

1. **Open a chamber** from the graveyard. Start at the first gravestone. After that you choose your own
   path: each chamber you finish opens the ones that build on it, so there are usually a few to pick
   from. A sealed chamber tells you what to finish first.
2. **Read the scroll** on the left. Wisp explains one idea and shows an example.
3. **Write in the Grimoire**, the editor in the middle. It already holds a real HTML page with a
   `<!-- Your code here -->` comment showing where to start.
4. **Watch the Scrying Mirror** on the right. It shows your page as you type. Anything you
   `console.log`, and any errors, show up in the ghost console underneath.
5. **Cast the spell** (or press Ctrl/⌘ + Enter) to check your work. Each objective lights up when you've
   met it. If one doesn't, it tells you what's missing.
6. **Stuck?** Ask for a hint. Hints get more specific each time, and after the last one you can peek at
   a solution.

Finish a chamber and you earn an 88×31 relic button for your reliquary.

![A chamber in progress: the lesson, the Grimoire editor, and the live Scrying Mirror](screenshots/chamber.png)

## What you'll learn

| Act | You'll learn |
| --- | --- |
| **I · The Bones** (HTML) | headings and paragraphs · links · images and alt text · lists · tables · 88×31 buttons and a "link to me" box · page skeleton and semantic layout |
| **II · The Skin** (CSS) | colours · fonts and glows · the box model · classes and ids · a flexbox sidebar · `:hover`, cursors and `@keyframes` · scrollboxes and coloured scrollbars · floats and stamps · a `<marquee>` rebuilt in CSS |
| **III · The Spirit** (JavaScript & jQuery) | variables and `console.log` · loading jQuery · click events and `if` · arrays and `Math.random` · a hit counter that remembers you, with `localStorage` · a guestbook form that can't be spammed with HTML · a webring · a clock and a Halloween countdown with `Date` and `setInterval` · making it your own |
| **IV · The Forbidden Arts** (advanced) | CSS filters and grid galleries · tiled backgrounds and gradients · custom cursors and favicons · sound with `<audio>` and `new Audio()` · a cursor trail · a pixel-art familiar that stays in the corner and remembers being fed · the Witching Hour: everything at once |

You don't need to know anything before you start. Act IV is meant to be hard: fewer hints, barely
any starter code, and the last chamber gives you an almost empty page.

![Act IV: a gallery of portraits faded with CSS filters](screenshots/forbidden-arts.png)

## Putting your homepage online

At any point, **Download .html** saves your page from the Grimoire. To publish it:

1. Make a free account on [Neocities](https://neocities.org).
2. Upload your `index.html`.
3. If your page uses pictures, sounds or `style.css` from the game, download those from this repo and
   upload them too, keeping the same folder names (`img/`, `sounds/`).

The pictures, cursors, favicon and sounds the game made itself are free to reuse. For the animated
gifs, see [Credits](#credits).

For further reading once you're done, the [32-Bit Cafe](https://32bit.cafe) has tutorials, resources
and a whole community of people making their own corners of the web.

## Settings

- **Calm mode** freezes the animated gifs and turns off flicker and sparkles. It switches on by
  itself if your computer is set to reduce motion.
- **Skeleton key** unlocks every chamber, even the ones whose lessons you haven't done yet.
- **Forget me** wipes your progress and starts you over.

## Running it yourself

The whole game is plain HTML, CSS and jQuery with no build step. To run it locally:

```sh
git clone https://github.com/magdapoppins/web-of-wonders.git
cd web-of-wonders
python3 -m http.server 8765
# then open http://localhost:8765
```

Any static web server works. It needs an internet connection, because jQuery and the fonts load from
CDNs. To host your own copy, upload the folder as it is to Neocities, or fork the repo and turn on
GitHub Pages (Settings → Pages → deploy from `main`, root folder).

## Adding a chamber

Chambers live in `js/levels.js`. Copy one and change it; the comment at the top of the file explains
each field. Every objective has a `check` that returns `true` to pass, or a message saying what's
wrong:

```js
{
  text: 'A <code>&lt;ul&gt;</code> with at least three items',
  check: function (t) {
    return t.qa('ul > li').length >= 3 || 'Your list needs three bones at least!';
  }
}
```

The toolkit `t` is documented in `js/engine.js`. Open `test.html` afterwards to make sure every
solution passes and every starter doesn't. If you change a CSS or JS file, bump the `?v=…` on its link
in the HTML so browsers don't keep a stale copy.

## Credits

The animated gifs in `img/gifs/` come from [The Horror GIF Necronomicon](https://horrorgifs.neocities.org).
That site asks people to save its gifs and host them on their own site rather than hotlink, so they're
kept here with their sources listed in `img/gifs/SOURCES.txt`. If you reuse them, please credit that
site, not this one.

The 32-Bit Cafe link button in `img/buttons/` was made by Zeus for the
[32-Bit Cafe](https://32bit.cafe/linktous/).

Fonts are from Google Fonts: Pirata One, IM Fell English, VT323 and Courier Prime.
