/* ==========================================================================
   Task view: the mandala.
   The task sits in the middle (a 2×2 block, larger as steps grow); its steps
   ring it clockwise from the top-left. The ring grows a size when it fills:
   4×4 holds 12 petals, 5×5 holds 16, 6×6 holds 20, and so on.
   ========================================================================== */
window.P = window.P || {};

(function () {
  var $ = P.ui.$, esc = P.ui.esc, store = P.store, icons = P.icons;
  var flipped = null;     // id of the petal showing its edit/delete side
  var lastKey = '';

  function gridSize(n) { var g = 4; while (4 * (g - 1) < n + 1) g++; return g; }

  function ring(g) {
    var out = [], r, c;
    for (c = 0; c < g; c++) out.push([0, c]);
    for (r = 1; r < g; r++) out.push([r, g - 1]);
    for (c = g - 2; c >= 0; c--) out.push([g - 1, c]);
    for (r = g - 2; r >= 1; r--) out.push([r, 0]);
    return out;
  }

  function cellSize(g) {
    var gap = 12;
    var availH = window.innerHeight - 20 - 56 - 24 - 52;
    var availW = Math.min(window.innerWidth - 64, 1200);
    return Math.max(72, Math.floor(Math.min((availH - gap * (g - 1)) / g, (availW - gap * (g - 1)) / g, 172)));
  }

  function current() { return store.task(P.router.current); }

  function coreSub(t) {
    var n = t.steps.length, d = t.steps.filter(function (s) { return s.done; }).length;
    if (t.done) return 'Done · ' + P.ui.fmtDate(t.done);
    return n ? d + ' of ' + n + ' done' : 'Add the steps that make this happen';
  }

  function petalHTML(s, pos) {
    var id = esc(s.id);
    if (flipped === s.id) {
      return '<div class="petal back sq sq-line" data-key="' + id + '" data-sid="' + id + '" style="' + pos + '">' +
        '<div class="nm">' + esc(s.name) + '</div>' +
        '<div class="acts"><button type="button" class="edit" aria-label="Edit subtask">' + icons.pencil + '</button>' +
        '<button type="button" class="del" aria-label="Delete subtask">' + icons.trash + '</button></div></div>';
    }
    return '<div class="petal sq sq-line' + (s.done ? ' done' : '') + '" data-key="' + id + '" data-sid="' + id + '" style="' + pos + '">' +
      '<div class="nm">' + esc(s.name) + '</div>' +
      '<button type="button" class="ck" aria-label="' + (s.done ? 'Mark not done' : 'Mark done') + '">' + icons.check + '</button></div>';
  }

  function build(t) {
    var n = t.steps.length, g = gridSize(n), cells = ring(g), cell = cellSize(g), p = store.pct(t);
    var m = $('#mandala');
    m.style.gridTemplateColumns = 'repeat(' + g + ',' + cell + 'px)';
    m.style.gridTemplateRows = 'repeat(' + g + ',' + cell + 'px)';
    m.style.setProperty('--tc', store.color(t));

    var h = '<div class="core sq" id="core" data-key="core" style="grid-area:2/2/' + g + '/' + g + '">' +
      '<div class="nm">' + esc(t.name) + '</div>' +
      '<div class="pc">' + p + '%</div>' +
      '<div class="sub">' + coreSub(t) + '</div>' +
      '<div class="bar"><i style="width:' + p + '%"></i></div>' +
      '<div class="hint">Double-click to edit</div></div>';

    cells.forEach(function (rc, i) {
      var pos = 'grid-area:' + (rc[0] + 1) + '/' + (rc[1] + 1);
      var s = t.steps[i];
      if (s) h += petalHTML(s, pos);
      else if (i === n) h += '<div class="slot add sq sq-line" data-key="add" style="' + pos + '" role="button" tabindex="0" aria-label="Add subtask"><div>' + icons.plus + '<span>Add</span></div></div>';
      else h += '<div class="slot sq sq-line" data-key="slot' + i + '" style="' + pos + '"></div>';
    });
    m.innerHTML = h;
  }

  /* update numbers and states in place so CSS transitions can play */
  function patch(t) {
    var core = $('#core');
    core.querySelector('.nm').textContent = t.name;
    core.querySelector('.sub').textContent = coreSub(t);
    P.ui.countTo(core.querySelector('.pc'), store.pct(t));
    core.querySelector('.bar i').style.width = store.pct(t) + '%';
    $('#mandala').querySelectorAll('.petal[data-sid]').forEach(function (el) {
      var s = store.step(t, el.dataset.sid);
      if (!s || el.classList.contains('back')) return;
      el.classList.toggle('done', s.done);
      el.querySelector('.nm').textContent = s.name;
      el.querySelector('.ck').setAttribute('aria-label', s.done ? 'Mark not done' : 'Mark done');
    });
  }

  function layoutKey(t) {
    var g = gridSize(t.steps.length);
    return t.id + '|' + t.steps.map(function (s) { return s.id; }).join(',') + '|' + flipped + '|' + g + '|' + cellSize(g) + '|' + t.color;
  }

  /* opts.enter: first paint after opening (petals bloom in) */
  function render(opts) {
    opts = opts || {};
    var t = current();
    if (!t) return;
    var k = layoutKey(t);
    if (!opts.enter && k === lastKey) { patch(t); return; }
    lastKey = k;
    if (opts.enter) {
      build(t);
      P.ui.stagger(Array.prototype.slice.call($('#mandala').querySelectorAll('.petal, .slot')), 120);
    } else {
      P.ui.flip($('#mandala'), function () { build(t); });
    }
  }

  /* ---------- flipping a petal over (double-click) ---------- */
  function petalEl(sid) { return sid ? $('#mandala').querySelector('[data-sid="' + sid + '"]') : null; }

  function flipTo(sid) {
    var from = petalEl(sid || flipped);
    var finish = function () {
      flipped = sid;
      var t = current(); lastKey = layoutKey(t); build(t);
      var el = petalEl(sid || from && from.dataset.sid);
      if (el && !P.ui.reduced()) el.animate(
        [{ transform: 'perspective(700px) rotateY(-90deg)' }, { transform: 'perspective(700px) rotateY(0)' }],
        { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
    };
    if (!from || P.ui.reduced()) { finish(); return; }
    from.animate([{ transform: 'perspective(700px) rotateY(0)' }, { transform: 'perspective(700px) rotateY(90deg)' }],
      { duration: 140, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }).onfinish = finish;
  }

  /* ---------- actions ---------- */
  function toggle(t, s, el) {
    var completed = store.toggleStep(t, s);
    if (s.done && el) { el.classList.add('just-done'); setTimeout(function () { el.classList.remove('just-done'); }, 450); }
    render();
    if (completed) celebrate();
  }

  function celebrate() {
    var core = $('#core');
    core.classList.remove('celebrate'); void core.offsetWidth; core.classList.add('celebrate');
    if (!P.ui.reduced()) {
      $('#mandala').querySelectorAll('.petal').forEach(function (p, i) {
        p.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }],
          { duration: 420, delay: 80 + i * 45, easing: 'cubic-bezier(.34,1.4,.64,1)' });
      });
    }
    P.ui.toast('Task complete. Nice work.');
  }

  function removeStep(t, s) {
    var el = petalEl(s.id);
    var go = function () {
      flipped = null;
      var undo = store.deleteStep(t, s);
      render();
      P.ui.toast('Subtask deleted', function () { undo(); P.app.render(); });
    };
    if (el && !P.ui.reduced()) {
      el.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.8)' }],
        { duration: 180, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }).onfinish = go;
    } else go();
  }

  P.task = {
    render: render,
    reset: function () { flipped = null; lastKey = ''; },
    flipped: function () { return flipped; },
    unflip: function () { if (flipped) flipTo(null); },

    init: function () {
      var m = $('#mandala');

      m.addEventListener('click', function (e) {
        var t = current(); if (!t) return;
        var ck = e.target.closest('.ck');
        if (ck) { var el = ck.closest('.petal'); toggle(t, store.step(t, el.dataset.sid), el); return; }
        if (e.target.closest('.slot.add')) { P.dialogs.step(t); return; }
        var back = e.target.closest('.petal.back');
        if (back) {
          var s = store.step(t, back.dataset.sid);
          if (e.target.closest('.edit')) { flipTo(null); P.dialogs.step(t, s); }
          else if (e.target.closest('.del')) removeStep(t, s);
        }
      });

      m.addEventListener('dblclick', function (e) {
        if (e.target.closest('button')) return;
        var t = current(); if (!t) return;
        if (e.target.closest('#core')) { P.dialogs.editTask(t); return; }
        var p = e.target.closest('.petal');
        if (!p) return;
        if (window.getSelection) getSelection().removeAllRanges();
        flipTo(flipped === p.dataset.sid ? null : p.dataset.sid);
      });

      m.addEventListener('keydown', function (e) {
        if (e.target.closest('.slot.add') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); P.dialogs.step(current()); }
      });

      /* clicking anywhere else turns a flipped petal back */
      document.addEventListener('click', function (e) {
        if (flipped && !e.target.closest('.petal.back') && !e.target.closest('.sheet')) flipTo(null);
      }, true);

      $('#addStepBtn').addEventListener('click', function () { P.dialogs.step(current()); });
      $('#backBtn').addEventListener('click', function () { P.router.go(null); });
    }
  };
})();
