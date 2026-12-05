/* ==========================================================================
   Home: stats, in-progress grid, done row, history entry points.
   ========================================================================== */
window.P = window.P || {};

(function () {
  var $ = P.ui.$, esc = P.ui.esc, store = P.store;

  function columns(grid) {
    var v = getComputedStyle(grid).gridTemplateColumns;
    return v && v !== 'none' ? v.split(' ').length : 4;
  }

  function cardHTML(t) {
    var c = store.color(t), p = store.pct(t), n = t.steps.length;
    var d = t.steps.filter(function (s) { return s.done; }).length;
    var id = esc(t.id);
    if (t.done) {
      return '<button type="button" class="card done sq sq-line" data-key="' + id + '" data-id="' + id + '" style="--tc:' + c + '">' +
        '<span class="dot"></span><span class="nm">' + esc(t.name) + '</span>' +
        '<span class="pc">100%</span><span class="sub">Done ' + P.ui.fmtDate(t.done) + '</span></button>';
    }
    return '<button type="button" class="card sq sq-line" data-key="' + id + '" data-id="' + id + '" style="--tc:' + c + '">' +
      '<span class="nm">' + esc(t.name) + '</span>' +
      '<span class="pc">' + p + '%</span>' +
      '<span class="sub">' + (n ? d + ' of ' + n + ' step' + (n === 1 ? '' : 's') : 'No steps yet') + '</span>' +
      '<span class="bar"><i style="width:' + p + '%"></i></span></button>';
  }

  function stats() {
    var now = new Date();
    var day = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    var week = day - ((now.getDay() + 6) % 7) * 864e5;          // weeks start Monday
    var month = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    var done = store.completed();
    var count = function (from) { return done.filter(function (t) { return t.done >= from; }).length; };
    P.ui.countTo($('#sToday'), count(day), '');
    P.ui.countTo($('#sWeek'), count(week), '');
    P.ui.countTo($('#sMonth'), count(month), '');
  }

  function paint() {
    var S = store.state, active = store.active(), done = store.completed();
    var ag = $('#activeGrid'), dg = $('#doneGrid');
    var n = columns(ag);

    /* in progress */
    $('#activeCount').textContent = active.length || '';
    $('#activeEmpty').hidden = active.length > 0;
    ag.hidden = !active.length;
    var chev = $('#activeChev');
    chev.setAttribute('aria-expanded', String(!S.activeCollapsed));
    chev.setAttribute('aria-label', S.activeCollapsed ? 'Show all in-progress tasks' : 'Collapse to one row');
    var shown = S.activeCollapsed ? active.slice(0, n) : active;
    ag.innerHTML = shown.map(cardHTML).join('');
    var hiddenCount = active.length - shown.length;
    $('#activeMore').hidden = !hiddenCount;
    $('#activeMore').textContent = hiddenCount ? hiddenCount + ' more hidden' : '';

    /* done: one row, or fully hidden behind "View history" */
    $('#doneSec').hidden = !done.length;
    $('#doneCount').textContent = done.length || '';
    var dchev = $('#doneChev');
    dchev.setAttribute('aria-expanded', String(!S.doneCollapsed));
    dchev.setAttribute('aria-label', S.doneCollapsed ? 'Show recently completed' : 'Hide completed tasks');
    dg.hidden = S.doneCollapsed;
    dg.innerHTML = S.doneCollapsed ? '' : done.slice(0, n).map(cardHTML).join('');
    $('#historyBtn').hidden = !S.doneCollapsed;
    $('#viewAllBtn').hidden = S.doneCollapsed || done.length <= n;

    $('#storeNote').textContent = P.storage.describe();
  }

  function render(animate) {
    stats();
    if (animate) P.ui.flip($('#home'), paint);
    else paint();
  }

  P.home = {
    render: render,
    init: function () {
      $('#activeChev').addEventListener('click', function () {
        store.setPref('activeCollapsed', !store.state.activeCollapsed); render(true);
      });
      $('#doneChev').addEventListener('click', function () {
        store.setPref('doneCollapsed', !store.state.doneCollapsed); render(true);
      });
      $('#historyBtn').addEventListener('click', function () { P.dialogs.history(); });
      $('#viewAllBtn').addEventListener('click', function () { P.dialogs.history(); });
      $('#addTaskBtn').addEventListener('click', function () { P.dialogs.newTask(); });
      $('#home').addEventListener('click', function (e) {
        var card = e.target.closest('.card');
        if (card) P.router.go(card.dataset.id);
      });
    }
  };
})();
