/* ==========================================================================
   App: boot, screen switching (with the card → core morph), keyboard.
   ========================================================================== */
window.P = window.P || {};

(function () {
  var $ = P.ui.$;

  /* if anything throws, say so on screen instead of silently doing nothing */
  function showError(msg) {
    var el = $('.err') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'err', role: 'alert' }));
    el.textContent = 'Something went wrong: ' + msg;
    setTimeout(function () { el.remove(); }, 8000);
  }
  window.addEventListener('error', function (e) { showError(e.message || 'unknown error'); });
  window.addEventListener('unhandledrejection', function (e) { showError((e.reason && e.reason.message) || String(e.reason)); });

  function cardFor(id) { return id ? document.querySelector('#home .card[data-id="' + id + '"]') : null; }

  /* swap between home and a task. Where the browser supports View Transitions,
     the card you clicked morphs into the task's core (and back again). */
  function show(prev, next) {
    var home = $('#home'), task = $('#task');

    var swap = function () {
      P.ui.closeSheet();
      home.hidden = !!next;
      task.hidden = !next;
      if (next) { P.task.reset(); P.task.render({ enter: true }); }
      else P.home.render(false);
      window.scrollTo(0, 0);
    };

    var from = next ? cardFor(next) : $('#core');
    if (document.startViewTransition && !P.ui.reduced() && from && !home.hidden === !!next) {
      from.style.viewTransitionName = 'hero';
      var to = null;
      var vt = document.startViewTransition(function () {
        from.style.viewTransitionName = '';
        swap();
        to = next ? $('#core') : cardFor(prev);
        if (to) to.style.viewTransitionName = 'hero';
      });
      vt.finished.finally(function () { if (to) to.style.viewTransitionName = ''; });
    } else {
      swap();
      var view = next ? task : home;
      view.classList.remove('view-enter'); void view.offsetWidth; view.classList.add('view-enter');
    }
  }

  function render() {
    if (P.router.current && P.store.task(P.router.current)) P.task.render();
    else P.home.render(true);
  }

  function boot() {
    P.icons.hydrate();
    P.squircle.start();
    P.theme.init();
    P.router.init();
    P.home.init();
    P.task.init();

    var id = P.router.current;
    $('#home').hidden = !!id;
    $('#task').hidden = !id;
    if (id) P.task.render({ enter: true }); else P.home.render(false);

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { if (P.router.current) P.task.render(); else P.home.render(false); }, 90);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (P.ui.sheetOpen()) { P.ui.closeSheet(); return; }
        if (P.task.flipped()) { P.task.unflip(); return; }
        if (P.router.current) { P.router.go(null); return; }
      }
      var typing = /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '');
      if (P.ui.sheetOpen() || typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        if (P.router.current) P.dialogs.step(P.store.task(P.router.current)); else P.dialogs.newTask();
      }
    });
  }

  P.app = { show: show, render: render };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
