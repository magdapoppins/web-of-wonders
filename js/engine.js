/* Web of Wonders: the engine.
   Renders the player's code inside iframes, listens to their ghost console,
   and gives each chamber's checks a toolkit for peeking inside the page.

   Psst. You're reading the source! That's the most old-web thing you can do. */
(function ($) {
  'use strict';

  var WOW = window.WOW = window.WOW || {};
  WOW.levels = window.WOW_LEVELS;
  WOW.acts = window.WOW_ACTS;

  // ---------------------------------------------------------------------------
  // Progress, kept in this browser's localStorage
  // ---------------------------------------------------------------------------

  var KEY = 'web-of-wonders:progress';

  // Chambers that changed id: old id -> new id. Old links still find them, and finishing
  // the old one still counts (so later chambers stay open). Its code and hints belonged to
  // different content, so those go.
  WOW.renamed = { candle: 'counter' };

  WOW.progress = function () {
    var p = null;
    try { p = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* private window, etc. */ }
    p = p || {};
    p.done = p.done || {};
    p.code = p.code || {};
    p.hints = p.hints || {};
    Object.keys(WOW.renamed).forEach(function (old) {
      if (p.done[old]) p.done[WOW.renamed[old]] = true;
      delete p.done[old];
      delete p.code[old];
      delete p.hints[old];
    });
    return p;
  };

  WOW.save = function (p) {
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* nowhere to save */ }
  };

  WOW.forget = function () {
    try { localStorage.removeItem(KEY); } catch (e) { /* nothing to forget */ }
  };

  WOW.byId = function (id) {
    return WOW.levels.filter(function (l) { return l.id === id; })[0];
  };

  // The chambers a level still waits on: its `requires` that aren't finished yet.
  WOW.needs = function (p, level) {
    return (level.requires || []).filter(function (id) { return !p.done[id]; }).map(WOW.byId);
  };

  WOW.unlocked = function (p, index) {
    return !!p.skeletonKey || !WOW.needs(p, WOW.levels[index]).length;
  };

  // Where to go after a chamber: the next open, unfinished one, looking forwards first.
  WOW.nextOpen = function (p, index) {
    var n = WOW.levels.length;
    for (var step = 1; step < n; step++) {
      var i = (index + step) % n;
      if (!p.done[WOW.levels[i].id] && WOW.unlocked(p, i)) return WOW.levels[i];
    }
    return null;
  };

  WOW.act = function (id) {
    return WOW.acts.filter(function (a) { return a.id === id; })[0];
  };

  WOW.roman = function (n) {
    var out = '';
    [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].forEach(function (pair) {
      while (n >= pair[0]) { out += pair[1]; n -= pair[0]; }
    });
    return out;
  };

  // An 88x31 button, the currency of the old web.
  WOW.relic = function (level) {
    var r = level.relic;
    return $('<span class="relic">')
      .css({ '--relic-bg': r.bg, '--relic-fg': r.fg })
      .attr('title', level.title)
      .append($('<b>').text(r.top), $('<i>').text(r.bottom));
  };

  // A still of a gif's first frame. (CSS can't pause a gif, so calm mode swaps in stills.)
  function stillOf(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        try {
          var canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          canvas.getContext('2d').drawImage(img, 0, 0);
          resolve(canvas.toDataURL());
        } catch (e) {
          resolve(src);
        }
      };
      img.onerror = function () { resolve(src); };
      img.src = src;
    });
  }

  // Calm mode (or the visitor's reduced-motion setting): no flicker, and every gif frozen.
  // Call it again after adding new gifs to the page.
  WOW.applyCalm = function (p) {
    var calm = !!p.calm || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    $('html').toggleClass('calm', !!p.calm);
    $('img[src$=".gif"], img[data-gif]').each(function () {
      var $img = $(this);
      if (calm && !$img.attr('data-gif')) {
        var src = $img.attr('src');
        $img.attr('data-gif', src);
        stillOf(src).then(function (still) {
          if ($img.attr('data-gif') === src) $img.attr('src', still);
        });
      } else if (!calm && $img.attr('data-gif')) {
        $img.attr('src', $img.attr('data-gif')).removeAttr('data-gif');
      }
    });
  };

  // ---------------------------------------------------------------------------
  // Rendering the player's page into an iframe
  // ---------------------------------------------------------------------------

  // Each iframe gets its own pretend localStorage, so a player's spell can
  // never wipe out their game progress. Kept here, on the parent page.
  WOW.stores = { preview: {}, test: {} };

  // This runs *inside* the player's page, before their own code.
  // It forwards console messages and errors to the ghost console, keeps a list of
  // every sound played and paused (and in the hidden test frame, only pretends to
  // play them, so casting is silent), swaps in the pretend localStorage, and stops
  // links from leaving the mirror.
  // (No // comments in here: it gets squashed onto one line.)
  function guest(channel) {
    var send = function (kind, text) {
      try { parent.postMessage({ wow: true, channel: channel, kind: kind, text: String(text) }, '*'); } catch (e) { }
    };
    var show = function (v) {
      if (typeof v === 'string') return v;
      try { return JSON.stringify(v); } catch (e) { return String(v); }
    };
    window.__wowLogs = [];
    ['log', 'info', 'warn', 'error'].forEach(function (kind) {
      var original = console[kind];
      console[kind] = function () {
        var text = Array.prototype.map.call(arguments, show).join(' ');
        window.__wowLogs.push(text);
        send(kind, text);
        if (original) original.apply(console, arguments);
      };
    });
    window.addEventListener('error', function (e) {
      if (e.target && e.target !== window && e.target.getAttribute) {
        var src = e.target.getAttribute('src') || e.target.getAttribute('href');
        send('error', 'Could not load ' + src + (/^https?:/.test(src) ? ' (are you online?)' : ' (check the file name)'));
      } else {
        send('error', e.message + (e.lineno ? ' (line ' + e.lineno + ')' : ''));
      }
    }, true);
    window.__wowSounds = [];
    window.__wowPauses = [];
    var media = HTMLMediaElement.prototype;
    var realPlay = media.play;
    var realPause = media.pause;
    var clock = Object.getOwnPropertyDescriptor(media, 'currentTime');
    if (channel === 'test') {
      Object.defineProperty(media, 'paused', { configurable: true, get: function () { return !this.__wowPlaying; } });
      Object.defineProperty(media, 'currentTime', {
        configurable: true,
        get: function () { return clock.get.call(this); },
        set: function (v) { if (Number(v) === 0) this.__wowRewound = true; clock.set.call(this, v); }
      });
    }
    media.play = function () {
      var el = this;
      window.__wowSounds.push({ src: el.currentSrc || el.src || '', volume: el.volume, muted: el.muted, loop: el.loop, restarted: !el.__wowPlaying || !!el.__wowRewound });
      el.__wowRewound = false;
      if (channel === 'test') { el.__wowPlaying = true; return Promise.resolve(); }
      var result = realPlay.apply(el, arguments);
      if (result && result.catch) result.catch(function (e) { send('warn', 'A sound would not play (' + (el.currentSrc || el.src) + '): ' + e.message); });
      return result;
    };
    media.pause = function () {
      window.__wowPauses.push({ src: this.currentSrc || this.src || '' });
      if (channel === 'test') { this.__wowPlaying = false; return; }
      return realPause.apply(this, arguments);
    };
    try {
      var store = parent.WOW.stores[channel];
      var fake = {
        getItem: function (k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
        setItem: function (k, v) { store[k] = String(v); },
        removeItem: function (k) { delete store[k]; },
        clear: function () { Object.keys(store).forEach(function (k) { delete store[k]; }); },
        key: function (i) { return Object.keys(store)[i] || null; }
      };
      Object.defineProperty(fake, 'length', { get: function () { return Object.keys(store).length; } });
      Object.defineProperty(window, 'localStorage', { value: fake, configurable: true });
    } catch (e) { }
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented) return;
      var href = a.getAttribute('href');
      if (href.charAt(0) === '#') return;
      e.preventDefault();
      if (/^https?:/i.test(href)) {
        window.open(a.href, '_blank', 'noopener');
      } else {
        send('info', 'On your real site, this link would open "' + href + '".');
      }
    });
  }

  // Squash onto one line so the player's line numbers stay correct.
  var GUEST_SRC = guest.toString().replace(/\s*\n\s*/g, ' ');

  WOW.prepare = function (code, channel) {
    var tag = '<script>(' + GUEST_SRC + ')(' + JSON.stringify(channel) + ');</script>';
    var doctype = code.match(/^\s*<!doctype[^>]*>/i);
    return doctype ? doctype[0] + tag + code.slice(doctype[0].length) : tag + code;
  };

  // Renders code into an iframe; resolves when the page (and its pictures and scripts) has loaded.
  WOW.render = function (frame, code, channel) {
    return new Promise(function (resolve) {
      var done = false;
      var finish = function () {
        if (done) return;
        done = true;
        resolve({ doc: frame.contentDocument, win: frame.contentWindow });
      };
      // jQuery runs $(function () { ... }) a moment *after* the page is ready,
      // so give it a breath before anyone looks.
      $(frame).off('load.wow').one('load.wow', function () { setTimeout(finish, 60); });
      setTimeout(finish, 8000);
      frame.srcdoc = WOW.prepare(code, channel);
    });
  };

  // ---------------------------------------------------------------------------
  // The baseline: a plain page with no CSS, to compare against browser defaults
  // ---------------------------------------------------------------------------

  var baseline = null;

  function baselineDoc() {
    if (baseline) return baseline;
    baseline = new Promise(function (resolve) {
      var frame = $('<iframe class="test-frame" aria-hidden="true" tabindex="-1">').appendTo('body')[0];
      $(frame).one('load', function () { resolve(frame); });
      frame.srcdoc = '<!DOCTYPE html><html><head></head><body><header><h1>x</h1></header>' +
        '<nav><a href="#a">x</a></nav><main><h2>x</h2><p>x <a href="#b">x</a></p><ul><li>x</li></ul></main>' +
        '<aside>x</aside><footer>x</footer></body></html>';
    });
    return baseline;
  }

  // ---------------------------------------------------------------------------
  // Colours
  // ---------------------------------------------------------------------------

  function parseColor(s) {
    var m = /rgba?\(([^)]+)\)/.exec(s || '');
    if (!m) return null;
    var parts = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat);
    return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
  }

  function luminance(s) {
    var c = parseColor(s);
    if (!c) return 1;
    var lin = [c.r, c.g, c.b].map(function (v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  }

  // ---------------------------------------------------------------------------
  // The toolkit handed to every check as `t`
  // ---------------------------------------------------------------------------

  function Toolkit(level, code, frame, channel, baseFrame) {
    this.level = level;
    this.code = code;
    this.frame = frame;
    this.channel = channel;
    this.baseFrame = baseFrame;
    var parser = new DOMParser();
    this.static = parser.parseFromString(code, 'text/html');      // the HTML as written, before any script ran
    this.starter = parser.parseFromString(level.starter, 'text/html');
  }

  Toolkit.prototype = {
    reload: async function () {
      var r = await WOW.render(this.frame, this.code, this.channel);
      this.doc = r.doc;
      this.win = r.win;
      return this;
    },
    el: function (x) { return typeof x === 'string' ? this.q(x) : x; },
    q: function (sel) { return this.doc.querySelector(sel); },
    qa: function (sel) { return Array.prototype.slice.call(this.doc.querySelectorAll(sel)); },
    text: function (x) {
      var el = this.el(x);
      return el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
    },
    words: function (x) {
      var s = this.text(x);
      return s ? s.split(' ').length : 0;
    },
    css: function (x, prop) {
      var el = this.el(x);
      return el ? this.win.getComputedStyle(el).getPropertyValue(prop) : '';
    },
    // What the browser would do with no CSS at all.
    base: function (sel, prop) {
      var d = this.baseFrame.contentDocument;
      return this.baseFrame.contentWindow.getComputedStyle(d.querySelector(sel)).getPropertyValue(prop);
    },
    transparent: function (color) {
      var c = parseColor(color);
      return !c || c.a === 0;
    },
    // The colour actually showing behind an element.
    bg: function (x) {
      for (var el = this.el(x); el; el = el.parentElement) {
        var c = this.css(el, 'background-color');
        if (!this.transparent(c)) return c;
      }
      return 'rgb(255, 255, 255)';
    },
    lum: luminance,
    contrast: function (a, b) {
      var la = luminance(a);
      var lb = luminance(b);
      return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    },
    visible: function (x) {
      var el = this.el(x);
      if (!el || !el.getClientRects().length) return false;
      var s = this.win.getComputedStyle(el);
      return s.visibility !== 'hidden' && parseFloat(s.opacity) > 0.05;
    },
    wait: function (ms) {
      return new Promise(function (resolve) { setTimeout(resolve, ms); });
    },
    // Clicks like a visitor would. jQuery animations are switched off so checks don't have to wait.
    click: async function (sel, ms) {
      if (this.win.jQuery) this.win.jQuery.fx.off = true;
      var el = this.q(sel);
      if (!el) throw new Error('nothing matches ' + sel + ' to click on');
      el.click();
      await this.wait(ms === undefined ? 40 : ms);
      return el;
    },
    resetStorage: function () {
      var store = WOW.stores[this.channel];
      Object.keys(store).forEach(function (k) { delete store[k]; });
    },
    // Every CSS rule on the page, including those inside @media.
    rules: function () {
      var out = [];
      var walk = function (list) {
        Array.prototype.forEach.call(list, function (r) {
          if (r.type === 7) return;              // @keyframes: see keyframeNames()
          out.push(r);
          if (r.cssRules) walk(r.cssRules);
        });
      };
      Array.prototype.forEach.call(this.doc.styleSheets, function (sheet) {
        try { walk(sheet.cssRules); } catch (e) { /* someone else's stylesheet, like Google Fonts */ }
      });
      return out;
    },
    keyframeNames: function () {
      var names = [];
      var walk = function (list) {
        Array.prototype.forEach.call(list, function (r) {
          if (r.type === 7) names.push(r.name);
          else if (r.cssRules) walk(r.cssRules);
        });
      };
      Array.prototype.forEach.call(this.doc.styleSheets, function (sheet) {
        try { walk(sheet.cssRules); } catch (e) { /* not ours to read */ }
      });
      return names;
    },
    // The JavaScript the player wrote (not jQuery itself).
    scripts: function () {
      return Array.prototype.map.call(this.static.querySelectorAll('script:not([src])'), function (s) {
        return s.textContent;
      }).join('\n');
    },
    logs: function () { return (this.win.__wowLogs || []).slice(); },

    // Every play() so far: [{ src, volume, muted, loop, restarted }], and every pause(): [{ src }]
    sounds: function () { return (this.win.__wowSounds || []).slice(); },
    pauses: function () { return (this.win.__wowPauses || []).slice(); },

    // Splits "a(1, 2), b" into ["a(1, 2)", "b"]: commas inside brackets don't count.
    layers: function (value) {
      var out = [];
      var depth = 0;
      var cur = '';
      for (var i = 0; i < value.length; i++) {
        var ch = value[i];
        if (ch === '(') depth++;
        if (ch === ')') depth--;
        if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else { cur += ch; }
      }
      if (cur.trim()) out.push(cur.trim());
      return out;
    },
    // The background layers of an element, top layer first: [{ image, repeat, position }]
    backgrounds: function (x) {
      var el = this.el(x);
      var images = this.layers(this.css(el, 'background-image'));
      if (!images.length || images[0] === 'none') return [];
      var repeats = this.layers(this.css(el, 'background-repeat'));
      var positions = this.layers(this.css(el, 'background-position'));
      return images.map(function (image, i) {
        return { image: image, repeat: repeats[i % repeats.length], position: positions[i % positions.length] };
      });
    },
    urls: function (value) {
      var out = [];
      var re = /url\(\s*["']?([^"')]+)["']?\s*\)/g;
      var m;
      while ((m = re.exec(value || ''))) out.push(m[1]);
      return out;
    },
    // Resolves to the loaded <img> (check its naturalWidth), or null if it won't load.
    loadImage: function (url) {
      return new Promise(function (resolve) {
        var img = new Image();
        var timer = setTimeout(function () { resolve(null); }, 5000);
        img.onload = function () { clearTimeout(timer); resolve(img.naturalWidth ? img : null); };
        img.onerror = function () { clearTimeout(timer); resolve(null); };
        img.src = url;
      });
    },
    // Whether a file (a sound, say) exists. Can't tell when opened straight from disk, so says yes.
    exists: function (url) {
      if (location.protocol === 'file:') return Promise.resolve(true);
      return fetch(url, { method: 'HEAD' }).then(function (r) { return r.ok; }, function () { return false; });
    }
  };

  // Runs a chamber's objectives against some code.
  // Resolves to [{ pass: true }, { pass: false, msg: '...' }, ...]
  WOW.check = async function (level, code, frame, channel) {
    channel = channel || 'test';
    var baseFrame = await baselineDoc();
    var t = new Toolkit(level, code, frame, channel, baseFrame);
    t.resetStorage();
    await t.reload();
    var results = [];
    for (var i = 0; i < level.objectives.length; i++) {
      var r;
      try {
        r = await level.objectives[i].check(t);
      } catch (e) {
        r = 'The spell fizzled: ' + e.message;
      }
      results.push(r === true ? { pass: true } : { pass: false, msg: typeof r === 'string' ? r : 'Not yet.' });
    }
    return results;
  };

  WOW.download = function (code, filename) {
    var url = URL.createObjectURL(new Blob([code], { type: 'text/html' }));
    var a = $('<a>').attr({ href: url, download: filename || 'index.html' }).appendTo('body');
    a[0].click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  };
})(jQuery);
