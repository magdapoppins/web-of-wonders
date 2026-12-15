/* Web of Wonders: a sparkle trail behind the cursor, the way 2002 intended.
   It stays off in calm mode, when the visitor's computer asks for reduced motion,
   and on touch screens (no cursor, no trail). */
$(function () {
  'use strict';

  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var glyphs = ['✦', '✧', '⋆', '+', '✝'];
  var last = 0;

  $(document).on('mousemove', function (e) {
    if (still.matches || $('html').hasClass('calm')) return;
    var now = Date.now();
    if (now - last < 50) return;
    last = now;

    var $spark = $('<span class="sparkle" aria-hidden="true">')
      .text(glyphs[Math.floor(Math.random() * glyphs.length)])
      .css({
        left: e.clientX + 8,
        top: e.clientY + 8,
        color: Math.random() < 0.3 ? '#f2c14e' : '#8fd16a'
      })
      .appendTo('body');
    // A timer rather than animationend: if calm mode switches on mid-fade, the animation never ends.
    setTimeout(function () { $spark.remove(); }, 850);
  });
});
