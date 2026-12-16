/* Web of Wonders: one chamber.
   Written with jQuery, the same library you'll learn in Act III. */
$(function () {
  'use strict';

  var levels = WOW.levels;
  var p = WOW.progress();
  WOW.applyCalm(p);

  // Which chamber? play.html?chamber=gravestone
  var wanted = new URLSearchParams(location.search).get('chamber');
  var level = WOW.byId(WOW.renamed[wanted] || wanted) || levels[0];
  var index = levels.indexOf(level);
  var act = WOW.act(level.act);
  var next = levels[index + 1];
  var prev = levels[index - 1];

  var $code = $('#code');
  var $gutter = $('#gutter');
  var preview = $('#preview')[0];
  var testFrame = $('#test-frame')[0];

  // ---------------------------------------------------------------------------
  // Fill in the page
  // ---------------------------------------------------------------------------

  document.title = level.title + ' · Web of Wonders';
  $('body').toggleClass('forbidden-act', !!act.forbidden);
  $('#where').text('Act ' + act.numeral + ' · Chamber ' + WOW.roman(index + 1) + ' of ' + WOW.roman(levels.length));
  $('#act-label').text('Act ' + act.numeral + ': ' + act.name);
  $('#chamber-title').text(level.title);
  $('#story').html(level.story);
  $('#lesson').html(level.lesson);
  $('#peek-code').text(level.solution);

  function relicCount() {
    var n = levels.filter(function (l) { return p.done[l.id]; }).length;
    $('#relic-count').text(n + '/' + levels.length + ' relics');
  }
  relicCount();

  var $objectives = $('#objectives');
  level.objectives.forEach(function (o) {
    $('<li class="objective">')
      .append($('<span class="mark" aria-hidden="true">').text('◇'))
      .append($('<span class="objective-text">').html(o.text))
      .append($('<span class="objective-msg">'))
      .appendTo($objectives);
  });

  $('#prev-link').toggle(!!prev).attr('href', prev ? 'play.html?chamber=' + prev.id : '#');
  $('#next-link').toggle(!!next).attr('href', next ? 'play.html?chamber=' + next.id : '#');
  if (next && !WOW.unlocked(p, index + 1)) $('#next-link').html('next chamber (sealed) &rarr;');

  if (!WOW.unlocked(p, index)) {
    // "Finish A, B and C first", each one a link.
    var $needs = $('#sealed-needs').empty();
    WOW.needs(p, level).forEach(function (l, i, all) {
      if (i > 0) $needs.append(i === all.length - 1 ? ' and ' : ', ');
      $('<a>').text(l.title).attr('href', 'play.html?chamber=' + l.id).appendTo($needs);
    });
    $('#sealed').prop('hidden', false);
    return;
  }

  // ---------------------------------------------------------------------------
  // Hints
  // ---------------------------------------------------------------------------

  var hintsShown = p.hints[level.id] || 0;

  function showHints() {
    $('#hints').empty();
    level.hints.slice(0, hintsShown).forEach(function (h) {
      $('<li>').html(h).appendTo('#hints');
    });
    var allOut = hintsShown >= level.hints.length;
    $('#hint-btn').prop('hidden', allOut);
    $('#peek-btn').prop('hidden', !allOut || !$('#peek').prop('hidden'));
  }
  showHints();

  $('#hint-btn').on('click', function () {
    hintsShown++;
    p.hints[level.id] = hintsShown;
    WOW.save(p);
    showHints();
  });

  $('#peek-btn').on('click', function () {
    $('#peek').prop('hidden', false);
    $(this).prop('hidden', true);
  });

  // ---------------------------------------------------------------------------
  // The grimoire (editor)
  // ---------------------------------------------------------------------------

  $code.val(p.code[level.id] !== undefined ? p.code[level.id] : level.starter);

  var lines = 0;
  function updateGutter() {
    var n = $code.val().split('\n').length;
    if (n !== lines) {
      lines = n;
      var nums = [];
      for (var i = 1; i <= n; i++) nums.push(i);
      $gutter.text(nums.join('\n') + '\n');
    }
    $gutter.scrollTop($code.scrollTop());
  }
  $code.on('scroll', updateGutter);

  // Inserting through execCommand keeps ctrl+z working.
  function insert(text) {
    var el = $code[0];
    if (!document.execCommand('insertText', false, text)) {
      el.setRangeText(text, el.selectionStart, el.selectionEnd, 'end');
      $code.trigger('input');
    }
  }

  var escaped = false;
  $code.on('keydown', function (e) {
    if (e.key === 'Escape') { escaped = true; return; }
    if (e.key === 'Tab' && !escaped && !e.shiftKey) {
      e.preventDefault();
      insert('  ');
    } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      cast();
    } else if (e.key === 'Enter' && !e.shiftKey && !e.altKey) {
      // Keep the indentation of the line above.
      var el = this;
      var before = el.value.slice(0, el.selectionStart);
      var indent = before.slice(before.lastIndexOf('\n') + 1).match(/^\s*/)[0];
      if (indent) {
        e.preventDefault();
        insert('\n' + indent);
      }
    }
    if (e.key !== 'Escape') escaped = false;
  });

  var saveTimer;
  var renderTimer;
  $code.on('input', function () {
    updateGutter();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      p.code[level.id] = $code.val();
      WOW.save(p);
    }, 300);
    clearTimeout(renderTimer);
    renderTimer = setTimeout(renderPreview, 450);
  });

  var resetArmed = false;
  $('#reset-btn').on('click', function () {
    if (!resetArmed) {
      resetArmed = true;
      $(this).text('Really? Click again');
      var $btn = $(this);
      setTimeout(function () { resetArmed = false; $btn.text('Start over'); }, 3000);
      return;
    }
    resetArmed = false;
    $(this).text('Start over');
    $code.val(level.starter);
    delete p.code[level.id];
    WOW.save(p);
    updateGutter();
    renderPreview();
  });

  $('#download-btn').on('click', function () {
    WOW.download($code.val(), 'index.html');
  });

  // ---------------------------------------------------------------------------
  // The scrying mirror (preview) and the ghost console
  // ---------------------------------------------------------------------------

  function log(kind, text) {
    var $list = $('#console');
    $('<li>').addClass('console-' + kind).text(text).appendTo($list);
    if ($list.children().length > 60) $list.children().first().remove();
    $list.scrollTop($list[0].scrollHeight);
  }

  window.addEventListener('message', function (e) {
    var d = e.data;
    if (!d || !d.wow || d.channel !== 'preview' || e.source !== preview.contentWindow) return;
    log(d.kind, d.text);
  });

  // Every edit makes a brand-new page, so the mirror starts with an empty localStorage.
  // "Revisit" reloads the same page with its localStorage kept, like coming back tomorrow.
  function renderPreview(revisit) {
    if (revisit !== true) WOW.stores.preview = {};
    $('#console').empty();
    WOW.render(preview, $code.val(), 'preview');
  }

  $('#revisit-btn').on('click', function () { renderPreview(true); });

  // ---------------------------------------------------------------------------
  // Casting: running the checks
  // ---------------------------------------------------------------------------

  var encouragement = [
    'The spell flickers... but doesn\'t hold. Not yet.',
    'Wisp squints at your grimoire. "Close. Look at the red marks."',
    'Something stirs, then settles again. Almost.',
    'The candles gutter. A few runes are out of place.',
    '"Errors are just ghosts with something to tell you," says Wisp.'
  ];

  var casting = false;
  async function cast() {
    if (casting) return;
    casting = true;
    var $btn = $('#cast').prop('disabled', true).text('Casting…');
    $('#cast-result').text('');

    var results = await WOW.check(level, $code.val(), testFrame, 'test');

    var $items = $objectives.children();
    results.forEach(function (r, i) {
      var $li = $items.eq(i).removeClass('pass fail').addClass(r.pass ? 'pass' : 'fail');
      $li.find('.mark').text(r.pass ? '✦' : '✗');
      $li.find('.objective-msg').text(r.pass ? '' : r.msg);
    });

    $btn.prop('disabled', false).text('Cast the spell');
    casting = false;

    if (results.every(function (r) { return r.pass; })) {
      var first = !p.done[level.id];
      p.done[level.id] = true;
      p.code[level.id] = $code.val();
      WOW.save(p);
      relicCount();
      $('#cast-result').text('✦ The spell holds! ✦');
      victory(first);
    } else {
      var passed = results.filter(function (r) { return r.pass; }).length;
      $('#cast-result').text(encouragement[Math.floor(Math.random() * encouragement.length)] +
        ' (' + passed + ' of ' + results.length + ')');
      $('.grimoire').removeClass('shake');
      void $('.grimoire')[0].offsetWidth;   // restart the animation
      $('.grimoire').addClass('shake');
    }
  }
  $('#cast').on('click', cast);

  // ---------------------------------------------------------------------------
  // Victory
  // ---------------------------------------------------------------------------

  var lastFocus = null;

  function victory(first) {
    lastFocus = document.activeElement;
    $('#victory-title').text(first ? 'The spell holds!' : 'The spell still holds.');
    $('#victory-text').text(level.victory);
    $('#victory-relic').empty().append(WOW.relic(level));
    var onward = WOW.nextOpen(p, index);
    if (onward) {
      $('#victory-next').attr('href', 'play.html?chamber=' + onward.id).html('Onward to <em></em> &rarr;')
        .find('em').text(onward.title);
    } else {
      $('#victory-next').attr('href', 'index.html').text('Return to the graveyard, webmaster');
    }
    $('#victory').prop('hidden', false);
    $('#victory-next').trigger('focus');
  }

  function closeVictory() {
    $('#victory').prop('hidden', true);
    if (lastFocus) lastFocus.focus();
  }

  $('#victory-stay').on('click', closeVictory);
  $('#victory').on('click', function (e) { if (e.target === this) closeVictory(); });
  $(document).on('keydown', function (e) {
    if (e.key === 'Escape' && !$('#victory').prop('hidden')) closeVictory();
  });

  // ---------------------------------------------------------------------------
  // Calm mode (less flickering and moving)
  // ---------------------------------------------------------------------------

  $('#calm-toggle').attr('aria-pressed', String(!!p.calm)).on('click', function () {
    p.calm = !p.calm;
    WOW.save(p);
    WOW.applyCalm(p);
    $(this).attr('aria-pressed', String(p.calm));
  });

  // Away we go.
  updateGutter();
  renderPreview();
  if (p.done[level.id]) {
    $objectives.children().addClass('pass').find('.mark').text('✦');
  }
});
