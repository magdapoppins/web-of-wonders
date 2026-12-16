/* Web of Wonders: the graveyard (map of chambers). */
$(function () {
  'use strict';

  var levels = WOW.levels;
  var p = WOW.progress();
  WOW.applyCalm(p);

  // The visitor counter: this browser's visits, plus the traditional 665 ghosts.
  p.visits = (p.visits || 0) + 1;
  WOW.save(p);
  $('#counter').text(String(665 + p.visits).padStart(6, '0'));

  var moods = ['flickering', 'spectral', 'a bit damp', 'nostalgic for frames', 'humming midi files', 'proud of you'];
  $('#wisp-mood').text(moods[Math.floor(Math.random() * moods.length)]);

  function draw() {
    var $acts = $('#acts').empty();
    var $wall = $('#relic-wall').empty();
    var firstOpen = null;

    WOW.acts.forEach(function (act) {
      var $section = $('<section class="box act">').toggleClass('act-forbidden', !!act.forbidden).appendTo($acts);
      var $title = $('<h2>').text('Act ' + act.numeral + ': ' + act.name).appendTo($section);
      if (act.forbidden) {
        $title.append(' ', $('<span class="badge-advanced">').text('☠ advanced'), ' ', $('<span class="new-blink">').text('NEW!'));
      }
      $('<p class="act-blurb">').text(act.blurb).appendTo($section);
      var $graves = $('<ol class="graves">').appendTo($section);

      levels.forEach(function (level, i) {
        if (level.act !== act.id) return;
        var done = !!p.done[level.id];
        var open = WOW.unlocked(p, i);
        if (open && !done && !firstOpen) firstOpen = level;

        var $grave = $('<li class="grave">')
          .addClass(done ? 'is-done' : open ? 'is-open' : 'is-sealed')
          .appendTo($graves);
        // Sealed graves link too: the chamber then says what to finish first.
        var $inner = $('<a>').attr('href', 'play.html?chamber=' + level.id);
        $inner.addClass('grave-inner').appendTo($grave);
        // A coffin on sealed graves, a risen ghost on restored ones, and a bat over the one that's next.
        var gif = done ? 'ghost-small.gif' : level === firstOpen ? 'bat-flap.gif' : null;
        if (gif) $('<img class="grave-gif" alt="">').attr('src', 'img/gifs/' + gif).appendTo($grave);
        $('<span class="grave-num pixel">').text(WOW.roman(i + 1)).appendTo($inner);
        $('<span class="grave-title">').text(level.title).appendTo($inner);
        if (!open) {
          $('<img class="grave-coffin" alt="" src="img/gifs/coffin-purple.gif">').appendTo($inner);
          $inner.attr('title', 'Needs: ' + WOW.needs(p, level).map(function (l) { return l.title; }).join(', '));
        }
        $('<span class="grave-state pixel">')
          .text(done ? '✦ restored' : open ? '☽ open' : '✝ sealed')
          .appendTo($inner);

        // The reliquary: earned relics, or an empty slot.
        if (done) {
          WOW.relic(level).appendTo($wall);
        } else {
          $('<span class="relic relic-empty" aria-hidden="true">').appendTo($wall);
        }
      });
    });

    WOW.applyCalm(p);   // freezes the new gifs too, if calm

    var count = levels.filter(function (l) { return p.done[l.id]; }).length;
    $('#relic-wall').attr('aria-label', count + ' of ' + levels.length + ' relics found');

    var $go = $('#continue-link');
    if (count === levels.length) {
      $go.text('Revisit your homepage').attr('href', 'play.html?chamber=raise');
    } else if (firstOpen) {
      $go.text(count ? 'Continue: ' + firstOpen.title : 'Enter the graveyard').attr('href', 'play.html?chamber=' + firstOpen.id);
    }
  }
  draw();

  $('#calm-toggle').attr('aria-pressed', String(!!p.calm)).on('click', function () {
    p.calm = !p.calm;
    WOW.save(p);
    WOW.applyCalm(p);
    $(this).attr('aria-pressed', String(p.calm));
  });

  $('#key-toggle').attr('aria-pressed', String(!!p.skeletonKey)).on('click', function () {
    p.skeletonKey = !p.skeletonKey;
    WOW.save(p);
    $(this).attr('aria-pressed', String(p.skeletonKey));
    draw();
  });

  var forgetArmed = false;
  $('#forget-btn').on('click', function () {
    var $btn = $(this);
    if (!forgetArmed) {
      forgetArmed = true;
      $btn.text('really? click again');
      setTimeout(function () { forgetArmed = false; $btn.text('forget me'); }, 3000);
      return;
    }
    WOW.forget();
    location.reload();
  });
});
