/* ==========================================================================
   Router: which screen is showing. State lives here in memory, and the URL
   hash (#task-abc123) is kept in sync as a bonus for the back button and
   bookmarks. Navigation never depends on the hash working, so the app
   still works inside sandboxed previews that block it.
   ========================================================================== */
window.P = window.P || {};

(function () {
  function parse() {
    var m = (location.hash || '').match(/^#task-([a-z0-9]+)$/);
    return m && P.store.task(m[1]) ? m[1] : null;
  }

  var R = {
    current: null,

    go: function (id) {
      if (id === R.current) return;
      var prev = R.current;
      R.current = id;
      try {
        var h = id ? '#task-' + id : '';
        if ((location.hash || '') !== h) {
          if (id) location.hash = h;
          else history.pushState(null, '', location.pathname + location.search);
        }
      } catch (e) { /* hash blocked: fine, we already switched */ }
      P.app.show(prev, id);
    },

    init: function () {
      R.current = parse();
      window.addEventListener('hashchange', function () {
        var id = parse();
        if (id !== R.current) { var prev = R.current; R.current = id; P.app.show(prev, id); }
      });
      window.addEventListener('popstate', function () {
        var id = parse();
        if (id !== R.current) { var prev = R.current; R.current = id; P.app.show(prev, id); }
      });
    }
  };

  P.router = R;
})();
