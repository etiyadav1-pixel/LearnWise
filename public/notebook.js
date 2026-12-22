/* Draws the torn paper edge and the page curl so they fit the notebook at any size. */
(function () {
  'use strict';
  var book = document.getElementById('notebook');
  var paper = document.getElementById('paper');
  var curl = document.getElementById('curl');

  // Fixed pseudo-random steps, so the edge looks torn but never flickers between redraws.
  function wobble(i) {
    var x = Math.sin(i * 127.1) * 43758.5453;
    return x - Math.floor(x);
  }

  function draw() {
    var w = book.clientWidth, h = book.clientHeight;
    if (!w || !h) return;
    var small = w < 600;
    var depth = small ? 1.4 : 2.2;
    var fold = small ? 44 : 78;
    var points = [], n = 0;

    function edge(x1, y1, x2, y2, nx, ny) {
      var length = Math.hypot(x2 - x1, y2 - y1), steps = Math.max(2, Math.round(length / 17));
      for (var i = 0; i < steps; i++) {
        var t = i / steps;
        var bite = depth * (0.55 + 0.45 * Math.sin(n * 0.55)) * (0.35 + 0.65 * wobble(n++));
        points.push((x1 + (x2 - x1) * t + nx * bite).toFixed(1) + 'px ' + (y1 + (y2 - y1) * t + ny * bite).toFixed(1) + 'px');
      }
    }
    edge(4, 0, w - 4, 0, 0, 1);
    edge(w, 4, w, h - fold, -1, 0);
    points.push(w + 'px ' + (h - fold) + 'px', (w - fold) + 'px ' + h + 'px'); // corner removed for the curl
    edge(w - fold, h, 4, h, 0, -1);
    edge(0, h - 4, 0, 4, 1, 0);
    paper.style.clipPath = 'polygon(' + points.join(',') + ')';
    curl.style.width = curl.style.height = fold + 'px';
  }

  // Turns the page: call it just before the new screen is drawn.
  // Returns how long the turn takes in milliseconds (0 when the device asks for reduced motion).
  var TURN_MS = 420;
  var layer = null;
  window.LW.turnPage = function () {
    if (layer) layer.remove();
    layer = null;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !book.animate) return 0;

    var box = book.getBoundingClientRect();
    var sheet = document.createElement('div');
    sheet.className = 'sheet';
    sheet.style.cssText = 'left:' + box.left + 'px;top:' + box.top + 'px;width:' + box.width + 'px;height:' + box.height + 'px';
    sheet.append(paper.cloneNode(true), book.querySelector('.page').cloneNode(true));
    // It is only a picture of the old page: no ids, and nothing to focus, press or read out.
    sheet.querySelectorAll('[id], [name], [role]').forEach(function (el) {
      ['id', 'name', 'role'].forEach(function (a) { el.removeAttribute(a); });
    });
    var shade = document.createElement('div');
    shade.className = 'shade';
    shade.style.clipPath = paper.style.clipPath;
    sheet.append(shade);

    var mine = layer = document.createElement('div');
    mine.className = 'turning';
    mine.inert = true;
    mine.setAttribute('aria-hidden', 'true');
    mine.append(sheet);
    document.body.append(mine);

    var turns = [
      shade.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TURN_MS, fill: 'forwards' }),
      sheet.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-91deg)' }],
        { duration: TURN_MS, easing: 'cubic-bezier(.45, .05, .55, .95)', fill: 'forwards' })
    ];
    // Start now and end on time even on a slow device, so the turn can never run into the question timer.
    turns.forEach(function (t) { t.startTime = document.timeline.currentTime; });
    setTimeout(function () { mine.remove(); if (layer === mine) layer = null; }, TURN_MS);
    return TURN_MS;
  };

  new ResizeObserver(draw).observe(book);
  draw();
})();
