/* Draws the torn paper edge and the page curl so they fit the notebook at any size, turns the pages and listens to the corners. */
(function () {
  'use strict';
  var book = document.getElementById('notebook');
  var paper = document.getElementById('paper');
  var curl = document.getElementById('curl');
  var corner = document.getElementById('corner');
  var stack = book.querySelector('.stack');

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
    var fold = small ? 44 : 60;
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
    points.push(w + 'px ' + (h - fold) + 'px', (w - fold) + 'px ' + h + 'px'); // corner cut off: the curl drawing fills it
    edge(w - fold, h, 4, h, 0, -1);
    edge(0, h - 4, 0, 4, 1, 0);
    paper.style.clipPath = 'polygon(' + points.join(',') + ')';
    curl.style.width = curl.style.height = fold + 'px';
    corner.style.width = corner.style.height = fold + 'px';
  }

  // ---------- Page turn ----------
  // The old page is copied, then its bottom-right corner is pulled up and to the left. Everything past the
  // crease is cut away from the copy and drawn again, mirrored, as the curling back of the paper.
  // Going back plays the other way: the new page unrolls from the bottom-left corner over the copy of the old one.

  var TURN_MS = 560, FADE_MS = 180;
  var layer = null;

  // The part of a polygon where (point - from) · dir lies on the wanted side of `limit`.
  function cut(poly, from, dir, limit, beyond) {
    function side(p) { return ((p[0] - from[0]) * dir[0] + (p[1] - from[1]) * dir[1] - limit) * (beyond ? 1 : -1); }
    var out = [];
    poly.forEach(function (p, i) {
      var q = poly[(i + 1) % poly.length], a = side(p), b = side(q);
      if (a >= 0) out.push(p);
      if ((a > 0 && b < 0) || (a < 0 && b > 0)) out.push([p[0] + (q[0] - p[0]) * a / (a - b), p[1] + (q[1] - p[1]) * a / (a - b)]);
    });
    return out;
  }
  function xy(p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }

  // Outline of the curling flap. Its edges are bowed, the crease outwards and the others inwards, so the paper looks bent.
  function flapPath(points, onCrease, dir, bulge) {
    var cx = 0, cy = 0;
    points.forEach(function (p) { cx += p[0] / points.length; cy += p[1] / points.length; });
    return points.map(function (p, i) {
      var q = points[(i + 1) % points.length], mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      if (onCrease[i] && onCrease[(i + 1) % points.length]) mid = [mid[0] + dir[0] * bulge * 2, mid[1] + dir[1] * bulge * 2];
      else mid = [mid[0] + (cx - mid[0]) * 0.14, mid[1] + (cy - mid[1]) * 0.14];
      return (i ? '' : 'M' + xy(p)) + 'Q' + xy(mid) + ' ' + xy(q);
    }).join('') + 'Z';
  }

  function stops(list) {
    return list.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '" stop-opacity="' + s[2] + '"/>'; }).join('');
  }

  // Call it just before the new screen is drawn. Returns how long the turn takes in milliseconds.
  window.LW.turnPage = function (goingBack) {
    if (layer) layer.remove();
    layer = null;
    if (!book.animate) return 0;

    var box = book.getBoundingClientRect();
    var place = 'left:' + box.left + 'px;top:' + box.top + 'px;width:' + box.width + 'px;height:' + box.height + 'px';
    var sheet = document.createElement('div');
    sheet.className = 'sheet';
    sheet.style.cssText = place;
    sheet.append(paper.cloneNode(true), curl.cloneNode(true), book.querySelector('.page').cloneNode(true));
    // The rings stay put while the page moves under them.
    var rings = document.createElement('div');
    rings.className = 'sheet';
    rings.style.cssText = place;
    rings.append(book.querySelector('.spiral').cloneNode(true));

    var mine = layer = document.createElement('div');
    mine.className = 'turning';
    mine.inert = true;
    mine.setAttribute('aria-hidden', 'true');
    // The desk around the old page, so a taller new page cannot peek out before the turn reaches it.
    var desk = document.createElement('div');
    desk.className = 'desk-copy';
    var pile = stack.cloneNode(true);
    pile.style.cssText = place;
    desk.append(pile);
    mine.append(desk, sheet, rings);
    // It is only a picture of the old page: no ids, and nothing to focus, press or read out.
    mine.querySelectorAll('[id], [name], [role]').forEach(function (el) {
      ['id', 'name', 'role'].forEach(function (a) { el.removeAttribute(a); });
    });
    document.body.append(mine);
    // End on time even on a slow device, so the turn can never run into the question timer.
    function endAfter(ms) {
      setTimeout(function () { mine.remove(); if (layer === mine) layer = null; }, ms);
      return ms;
    }

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      mine.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, fill: 'forwards' });
      return endAfter(FADE_MS);
    }

    mine.insertAdjacentHTML('beforeend', '<svg class="fold"><defs>' +
      '<linearGradient id="fold-cast" gradientUnits="userSpaceOnUse">' + stops([[0, '#1B2A4A', 0.34], [0.35, '#1B2A4A', 0.14], [1, '#1B2A4A', 0]]) + '</linearGradient>' +
      '<linearGradient id="fold-back" gradientUnits="userSpaceOnUse">' +
      stops([[0, '#B4C0CB', 1], [0.05, '#E9EEF1', 1], [0.13, '#FFFFFF', 1], [0.3, '#F4F6F6', 0.98], [0.62, '#DFE6EA', 0.95], [1, '#F8F9F7', 0.93]]) + '</linearGradient></defs>' +
      '<path fill="url(#fold-cast)"/>' +
      '<g fill="none" stroke="#1B2A4A" stroke-linejoin="round"><path stroke-width="30" stroke-opacity=".03"/><path stroke-width="17" stroke-opacity=".045"/><path stroke-width="7" stroke-opacity=".07"/></g>' +
      '<path fill="url(#fold-back)"/></svg>');
    var svg = mine.lastChild, cast = svg.querySelector('#fold-cast'), back = svg.querySelector('#fold-back');
    var paths = svg.querySelectorAll('path');

    var right, bottom, page, across, rise, p0, bend;
    // The part of a page on screen. A long page peels from the bottom of what the learner can see.
    function onScreen(b) {
      var t = Math.max(0, b.top), e = Math.min(b.bottom, innerHeight);
      return [[b.left, t], [b.right, t], [b.right, e], [b.left, e]];
    }
    // Sets which page curls: the old one going forward, the new one going back.
    function measure(b) {
      page = onScreen(b);
      right = b.right; bottom = page[2][1];
      var ear = curl.clientWidth;
      across = 2 * b.width + 80;
      rise = Math.max(ear * 1.5, Math.min(across / Math.PI, (bottom - page[0][1]) * 0.45));
      // At p0 the fold is exactly the lifted corner every page has at rest.
      p0 = ear / across;
      bend = Math.log(Math.asin(ear / rise) / Math.PI) / Math.log(p0);
    }
    var oldPage = onScreen(box), view = onScreen({ left: 0, top: 0, right: innerWidth, bottom: innerHeight });
    measure(box);

    function setLine(gradient, a, b) {
      gradient.setAttribute('x1', a[0]); gradient.setAttribute('y1', a[1]);
      gradient.setAttribute('x2', b[0]); gradient.setAttribute('y2', b[1]);
    }
    function drawTurn(p) {
      var dx = across * p, dy = rise * Math.sin(Math.PI * Math.pow(p, bend));
      var pulled = Math.hypot(dx, dy), dir = [dx / pulled, dy / pulled];
      var mid = [right - dx / 2, bottom - dy / 2]; // the crease runs through here, square to the pull
      if (goingBack) {
        // Lean the crease the other way at first, so the bottom-left comes in ahead of the top.
        var s = Math.min(1, Math.max(0, (p - p0) / (0.6 - p0)));
        s = s * s * (3 - 2 * s);
        var angle = Math.atan2(dy, dx) * (1 - s) - 0.32 * s;
        mid = [mid[0] - dy * dy / (2 * dx), bottom];
        dir = [Math.cos(angle), Math.sin(angle)];
      }
      var bulge = Math.min(26, pulled * 0.06);

      // What is left of the old page: before the crease going forward, past it going back.
      function clip(el, area, x, y) {
        el.style.clipPath = 'polygon(' + (cut(area, mid, dir, 0, Boolean(goingBack)).map(function (q) {
          return (q[0] - x).toFixed(1) + 'px ' + (q[1] - y).toFixed(1) + 'px';
        }).join(',') || '0 0') + ')';
      }
      clip(sheet, oldPage, box.left, box.top);
      clip(desk, view, 0, 0);

      var lifted = cut(page, mid, dir, 0, true), depth = 0, onCrease = [];
      var mirrored = lifted.map(function (q) {
        var d = (q[0] - mid[0]) * dir[0] + (q[1] - mid[1]) * dir[1];
        depth = Math.max(depth, d);
        onCrease.push(d < 0.01);
        return [q[0] - 2 * d * dir[0], q[1] - 2 * d * dir[1]];
      });
      svg.style.display = mirrored.length < 3 ? 'none' : '';
      if (mirrored.length < 3) return;
      var outline = flapPath(mirrored, onCrease, dir, bulge);
      for (var i = 1; i < 5; i++) paths[i].setAttribute('d', outline);
      var reach = Math.min(depth, 340);
      setLine(back, [mid[0] + dir[0] * bulge, mid[1] + dir[1] * bulge], [mid[0] - dir[0] * reach, mid[1] - dir[1] * reach]);

      // Shadow the curl throws on the page underneath.
      var shade = Math.min(90, 14 + pulled * 0.14), strip = cut(lifted, mid, dir, shade, false);
      paths[0].setAttribute('d', strip.length > 2 ? 'M' + strip.map(xy).join('L') + 'Z' : '');
      setLine(cast, mid, [mid[0] + dir[0] * shade, mid[1] + dir[1] * shade]);
    }

    // Every sheet moves up one place: the new page rises from the top of the stack, or the stack sinks as one goes back on.
    var step = parseFloat(getComputedStyle(stack).getPropertyValue('--gap'));
    (goingBack ? [stack] : [stack, paper.parentNode, curl, book.querySelector('.page')]).forEach(function (el) {
      var shift = (goingBack ? -step : step) + 'px';
      el.animate([{ translate: shift + ' ' + shift }, { translate: '0 0' }], { duration: TURN_MS, easing: 'ease-out' });
    });

    drawTurn(goingBack ? 1 : p0);
    var started = performance.now();
    requestAnimationFrame(function frame(now) {
      if (layer !== mine) return;
      if (goingBack) measure(book.getBoundingClientRect()); // the new screen is drawn by now
      var t = Math.min(1, Math.max(0, now - started) / TURN_MS);
      var eased = (1 - p0) * (1 - Math.pow(1 - t, 1.9)); // ease-out
      drawTurn(goingBack ? 1 - eased : p0 + eased);
      if (t < 1) requestAnimationFrame(frame);
    });
    return endAfter(TURN_MS);
  };

  // ---------- The corner: tap it, or swipe up or left from it ----------

  var from = null;
  // LW.nextPage goes forward and returns true, or returns false when this page has nowhere to go yet.
  function pull() {
    from = null;
    if (layer) return; // still turning
    if (window.LW.nextPage()) return;
    curl.classList.remove('nudge');
    void curl.getBoundingClientRect(); // restart the nudge
    curl.classList.add('nudge');
  }
  corner.addEventListener('pointerdown', function (event) {
    if (event.button) return;
    from = [event.clientX, event.clientY];
    corner.setPointerCapture(event.pointerId);
  });
  corner.addEventListener('pointermove', function (event) {
    if (from && (from[0] - event.clientX) + (from[1] - event.clientY) > 28) pull();
  });
  corner.addEventListener('pointerup', function (event) {
    if (from && Math.hypot(from[0] - event.clientX, from[1] - event.clientY) < 12) pull();
    from = null;
  });
  corner.addEventListener('pointercancel', function () { from = null; });

  // ---------- The bottom-left corner: tap it to go back ----------
  // There is nothing to see there. It is only a place on the page, so a button or link that reaches into it always gets its own tap.
  // It runs on to the edge of the screen, which leaves room for a thumb where a button comes close.

  var BACK_CORNER = 56;
  book.parentNode.addEventListener('click', function (event) {
    var box = book.getBoundingClientRect();
    if (!event.detail || event.clientX > box.left + BACK_CORNER || event.clientY < box.bottom - BACK_CORNER) return; // detail is 0 for the keyboard
    if (event.target.closest('a, button, input, label')) return;
    // While a page turns, the tap is used up, so it cannot turn a story page forward either.
    if (layer || window.LW.previousPage()) event.stopPropagation();
  }, true);

  new ResizeObserver(draw).observe(book);
  draw();
})();
