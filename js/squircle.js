/* ==========================================================================
   Apple continuous corners ("squircles").
   CSS border-radius draws a circular arc that meets the straight edge abruptly;
   Apple's corners ease into the edge. This builds that shape (same maths as
   Figma's "corner smoothing", 0.6 = iOS) and applies it as a clip-path.

   Any element with class .sq is clipped; radius comes from its --sq CSS variable.
   Elements with .sq-line also get an SVG outline that follows the same curve
   (colour/width/dash from --line, --line-w, --dash), since a CSS border would be
   cut off by the clip.
   ========================================================================== */
window.P = window.P || {};

(function () {
  var rad = function (deg) { return deg * Math.PI / 180; };
  var f = function (n) { return Math.round(n * 100) / 100; };

  function squirclePath(w, h, r, smoothing, inset) {
    inset = inset || 0;
    var x0 = inset, y0 = inset;
    w -= inset * 2; h -= inset * 2; r = Math.max(0, r - inset);
    var budget = Math.min(w, h) / 2;
    r = Math.min(r, budget);
    if (r <= 0) return 'M' + x0 + ' ' + y0 + 'h' + w + 'v' + h + 'h' + (-w) + 'Z';

    var s = smoothing;
    var p = (1 + s) * r;
    var maxS = budget / r - 1;
    s = Math.max(0, Math.min(s, maxS));
    p = Math.min(p, budget);

    var arcMeasure = 90 * (1 - s);
    var arc = Math.sin(rad(arcMeasure / 2)) * r * Math.SQRT2;
    var alpha = (90 - arcMeasure) / 2;
    var p34 = r * Math.tan(rad(alpha / 2));
    var beta = 45 * s;
    var c = p34 * Math.cos(rad(beta));
    var d = c * Math.tan(rad(beta));
    var b = (p - arc - c - d) / 3;
    var a = 2 * b;
    var abc = a + b + c, bc = b + c, ab = a + b;
    var R = f(r);

    return [
      'M', f(x0 + w - p), f(y0),
      'c', f(a), 0, f(ab), 0, f(abc), f(d),
      'a', R, R, 0, 0, 1, f(arc), f(arc),
      'c', f(d), f(c), f(d), f(bc), f(d), f(abc),
      'L', f(x0 + w), f(y0 + h - p),
      'c', 0, f(a), 0, f(ab), f(-d), f(abc),
      'a', R, R, 0, 0, 1, f(-arc), f(arc),
      'c', f(-c), f(d), f(-bc), f(d), f(-abc), f(d),
      'L', f(x0 + p), f(y0 + h),
      'c', f(-a), 0, f(-ab), 0, f(-abc), f(-d),
      'a', R, R, 0, 0, 1, f(-arc), f(-arc),
      'c', f(-d), f(-c), f(-d), f(-bc), f(-d), f(-abc),
      'L', f(x0), f(y0 + p),
      'c', 0, f(-a), 0, f(-ab), f(d), f(-abc),
      'a', R, R, 0, 0, 1, f(arc), f(-arc),
      'c', f(c), f(-d), f(bc), f(-d), f(abc), f(-d),
      'Z'
    ].join(' ');
  }

  var SVGNS = 'http://www.w3.org/2000/svg';

  function apply(el) {
    var w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;
    var cs = getComputedStyle(el);
    var r = parseFloat(cs.getPropertyValue('--sq')) || 20;
    var sm = parseFloat(cs.getPropertyValue('--smoothing'));
    if (isNaN(sm)) sm = 0.6;
    var key = w + 'x' + h + 'r' + r;
    if (el._sqKey === key && (!el.classList.contains('sq-line') || el.querySelector(':scope > .sq-stroke'))) return;
    el._sqKey = key;

    el.style.clipPath = "path('" + squirclePath(w, h, r, sm) + "')";

    if (el.classList.contains('sq-line')) {
      var svg = el.querySelector(':scope > .sq-stroke');
      if (!svg) {
        svg = document.createElementNS(SVGNS, 'svg');
        svg.setAttribute('class', 'sq-stroke');
        svg.setAttribute('aria-hidden', 'true');
        svg.appendChild(document.createElementNS(SVGNS, 'path'));
        el.appendChild(svg);
      }
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      svg.firstChild.setAttribute('d', squirclePath(w, h, r, sm, 0.75));
    }
  }

  var ro = typeof ResizeObserver !== 'undefined'
    ? new ResizeObserver(function (entries) { entries.forEach(function (e) { apply(e.target); }); })
    : null;

  function watch(el) {
    if (el._sqWatched) { apply(el); return; }
    el._sqWatched = true;
    apply(el);
    if (ro) ro.observe(el);
  }

  function scan(root) {
    if (root.nodeType !== 1) return;
    if (root.classList.contains('sq')) watch(root);
    root.querySelectorAll('.sq').forEach(watch);
  }

  /* pick up elements as they are rendered, and restore outlines wiped by innerHTML */
  var mo = new MutationObserver(function (muts) {
    muts.forEach(function (m) {
      m.addedNodes.forEach(scan);
      m.removedNodes.forEach(function (n) {
        if (n.nodeType === 1 && ro) {
          if (n._sqWatched) { ro.unobserve(n); n._sqWatched = false; }
          n.querySelectorAll && n.querySelectorAll('.sq').forEach(function (c) { if (c._sqWatched) { ro.unobserve(c); c._sqWatched = false; } });
        }
      });
      if (m.target.nodeType === 1 && m.target.classList.contains('sq-line')) apply(m.target);
    });
  });

  P.squircle = {
    path: squirclePath,
    refresh: function () { document.querySelectorAll('.sq').forEach(function (el) { el._sqKey = null; apply(el); }); },
    start: function () {
      scan(document.body);
      mo.observe(document.body, { childList: true, subtree: true });
    }
  };
})();
