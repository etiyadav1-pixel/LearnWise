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
    var depth = small ? 3 : 5;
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
    edge(10, 0, w - 10, 0, 0, 1);
    edge(w, 10, w, h - fold, -1, 0);
    points.push(w + 'px ' + (h - fold) + 'px', (w - fold) + 'px ' + h + 'px'); // corner removed for the curl
    edge(w - fold, h, 10, h, 0, -1);
    edge(0, h - 10, 0, 10, 1, 0);
    paper.style.clipPath = 'polygon(' + points.join(',') + ')';
    curl.style.width = curl.style.height = fold + 'px';
  }

  new ResizeObserver(draw).observe(book);
  draw();
})();
