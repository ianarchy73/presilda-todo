/* ==========================================================================
   UI helpers: escaping, dates, FLIP layout animation, number count-up,
   sheets (dialogs) and toasts.
   ========================================================================== */
window.P = window.P || {};

(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var EASE = 'cubic-bezier(.2,.8,.2,1)';
  var SPRING = 'cubic-bezier(.34,1.4,.64,1)';

  function reduced() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fmtDate(ts) {
    var d = new Date(ts), n = new Date();
    var same = function (a, b) { return a.toDateString() === b.toDateString(); };
    if (same(d, n)) return 'today';
    var y = new Date(n); y.setDate(n.getDate() - 1);
    if (same(d, y)) return 'yesterday';
    var opts = { month: 'short', day: 'numeric' };
    if (d.getFullYear() !== n.getFullYear()) opts.year = 'numeric';
    return d.toLocaleDateString(undefined, opts);
  }

  /* FLIP: run `mutate`, then animate every [data-key] child of `container`
     from where it was to where it is now. New items fade/scale in. */
  function flip(container, mutate, opts) {
    opts = opts || {};
    if (reduced() || !container.offsetParent || !Element.prototype.animate) { mutate(); return; }
    var before = new Map();
    container.querySelectorAll('[data-key]').forEach(function (el) { before.set(el.dataset.key, el.getBoundingClientRect()); });
    mutate();
    var fresh = 0;
    container.querySelectorAll('[data-key]').forEach(function (el) {
      var b = before.get(el.dataset.key), a = el.getBoundingClientRect();
      if (b) {
        var dx = b.left - a.left, dy = b.top - a.top, sx = b.width / a.width, sy = b.height / a.height;
        if (Math.abs(dx) > .5 || Math.abs(dy) > .5 || Math.abs(sx - 1) > .01 || Math.abs(sy - 1) > .01) {
          el.animate([
            { transformOrigin: '0 0', transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')' },
            { transformOrigin: '0 0', transform: 'none' }
          ], { duration: 420, easing: EASE });
        }
      } else if (!opts.skipNew) {
        el.animate([{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }],
          { duration: 380, delay: Math.min(fresh++, 10) * 22, easing: SPRING, fill: 'backwards' });
      }
    });
  }

  /* fade/scale in a set of elements one after another */
  function stagger(els, delay) {
    if (reduced() || !Element.prototype.animate) return;
    els.forEach(function (el, i) {
      el.animate([{ opacity: 0, transform: 'scale(.88)' }, { opacity: 1, transform: 'none' }],
        { duration: 420, delay: (delay || 0) + i * 28, easing: SPRING, fill: 'backwards' });
    });
  }

  /* animate "40%" → "60%" */
  function countTo(el, to, suffix) {
    suffix = suffix == null ? '%' : suffix;
    var from = parseInt(el.textContent, 10) || 0;
    if (from === to || reduced()) { el.textContent = to + suffix; return; }
    var start = performance.now(), dur = 520;
    cancelAnimationFrame(el._raf);
    (function tick(now) {
      var k = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(from + (to - from) * e) + suffix;
      if (k < 1) el._raf = requestAnimationFrame(tick);
    })(start);
  }

  /* ---------- Sheets ---------- */
  var current = null;

  function sheet(html, mount) {
    var root = $('#sheetRoot');
    var scrim = root.querySelector('.scrim:not(.closing)');
    var body;
    if (scrim) {
      /* a sheet is already open: swap its content with a slide */
      body = scrim.querySelector('.sheet');
      body.innerHTML = html;
      if (!reduced()) body.animate([{ opacity: 0, transform: 'translateX(18px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: EASE });
    } else {
      root.insertAdjacentHTML('beforeend',
        '<div class="scrim"><div class="sheet-wrap"><div class="sheet sq" role="dialog" aria-modal="true">' + html + '</div></div></div>');
      scrim = root.lastElementChild;
      body = scrim.querySelector('.sheet');
      scrim.addEventListener('mousedown', function (e) { if (e.target === scrim) close(); });
    }
    var opener = document.activeElement;
    function close() {
      if (!scrim.isConnected || scrim.classList.contains('closing')) return;
      scrim.classList.add('closing');
      current = null;
      setTimeout(function () { scrim.remove(); }, reduced() ? 0 : 200);
      if (opener && opener.focus && opener.isConnected) { try { opener.focus({ preventScroll: true }); } catch (e) {} }
    }
    current = { close: close };
    mount(body, close);
    requestAnimationFrame(function () { var i = body.querySelector('input'); if (i) i.focus(); });
    return close;
  }

  /* ---------- Toast ---------- */
  var toastTimer;
  function toast(msg, undo) {
    var root = $('#toastRoot');
    clearTimeout(toastTimer);
    root.innerHTML = '<div class="toast' + (undo ? ' has-action' : '') + '" role="status"><span>' + esc(msg) + '</span>' + (undo ? '<button type="button">Undo</button>' : '') + '</div>';
    var el = root.firstChild;
    if (undo) el.querySelector('button').onclick = function () { undo(); hide(); };
    function hide() {
      if (!el.isConnected) return;
      el.classList.add('out');
      setTimeout(function () { if (el.isConnected) el.remove(); }, 220);
    }
    toastTimer = setTimeout(hide, 4500);
  }

  P.ui = {
    $: $, esc: esc, fmtDate: fmtDate, reduced: reduced,
    flip: flip, stagger: stagger, countTo: countTo,
    sheet: sheet, toast: toast,
    sheetOpen: function () { return !!current; },
    closeSheet: function () { if (current) current.close(); }
  };
})();
