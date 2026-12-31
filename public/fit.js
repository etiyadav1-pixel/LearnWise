/*
 * Makes every screen fit the window, so nobody has to scroll.
 *   1. A long screen is split into parts, shown one at a time like pages of the notebook.
 *   2. Whatever is still too tall is drawn a little smaller, never below SMALLEST.
 *
 * LW.fit({ items, probe, changed, part, after })
 *   items    elements that may be moved to a later part, in reading order. Everything else stays on every part.
 *   probe    puts the tallest later state on the page, such as the feedback, and returns a function that undoes it,
 *            so the page does not change size when that state arrives
 *   changed  called with (part, total) so the buttons can follow
 *   after    called when everything is in place
 * LW.turnPart(step)  shows the next or previous part. Returns false when there is none.
 * LW.checkFit()      fits again, only if something new made the page too tall.
 */
(function (LW) {
  'use strict';
  var SPLIT_BELOW = 0.9; // shrink this far before splitting
  var SMALLEST = 0.6;
  var page = document.querySelector('.page'), main = document.getElementById('main');
  var now = {}, parts = [], at = 0;

  function over() { return document.documentElement.scrollHeight - window.innerHeight; }
  function scale(z) { page.style.zoom = z === 1 ? '' : z; }

  function reveal(items) {
    (now.items || []).forEach(function (el) { el.hidden = items.indexOf(el) < 0; });
    // A box with nothing left in it must not leave a gap.
    main.querySelectorAll('[data-wrap]').forEach(function (box) {
      box.hidden = !(now.items || []).some(function (el) { return !el.hidden && box.contains(el); });
    });
  }
  function tell(total) { if (now.changed) now.changed(at, total); }

  function split(items) {
    var out = [], part = [];
    at = 0;
    tell(2); // leave room for the page buttons
    items.forEach(function (el) {
      reveal(part.concat(el));
      if (part.length && over() > 0) { out.push(part); part = [el]; } else part.push(el);
    });
    out.push(part);
    return out;
  }

  // The largest size at which this part fits.
  function largest() {
    scale(1);
    if (over() <= 0) return 1;
    var low = SMALLEST, high = 1;
    for (var i = 0; i < 7; i++) {
      var mid = (low + high) / 2;
      scale(mid);
      if (over() > 0) high = mid; else low = mid;
    }
    return low;
  }

  function layOut() {
    var items = now.items || [], wanted = at;
    var undo = now.probe && now.probe();
    at = 0;
    tell(1);
    reveal(items);
    parts = [items];
    scale(SPLIT_BELOW);
    if (items.length > 1 && over() > 0) parts = split(items);
    var size = 1;
    parts.forEach(function (part, i) {
      at = i;
      tell(parts.length);
      reveal(part);
      size = Math.min(size, largest());
    });
    scale(size);
    if (undo) undo();
    at = Math.min(wanted, parts.length - 1);
    tell(parts.length);
    reveal(parts[at]);
    if (now.after) now.after();
  }

  LW.fit = function (options) { now = options || {}; at = now.part || 0; layOut(); };
  LW.checkFit = function () { if (over() > 0) layOut(); };
  LW.turnPart = function (step) {
    if (!parts[at + step]) return false;
    at += step;
    tell(parts.length);
    reveal(parts[at]);
    return true;
  };
  LW.hasPart = function (step) { return Boolean(parts[at + step]); };

  window.addEventListener('resize', layOut);
  if (document.fonts) document.fonts.ready.then(function () { layOut(); });
})(window.LW);
