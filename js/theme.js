/* ==========================================================================
   Theme: light / dark toggle and the clear / tinted glass switch.
   ========================================================================== */
window.P = window.P || {};

(function () {
  var $ = P.ui.$;
  var root = document.documentElement;

  function paintModeButton() {
    var dark = root.dataset.mode === 'dark';
    var btn = $('#modeBtn');
    btn.innerHTML = dark ? P.icons.sun : P.icons.moon;
    btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  }

  function setMode(mode) {
    var swap = function () { root.dataset.mode = mode; paintModeButton(); };
    P.storage.saveMode(mode);
    if (document.startViewTransition && !P.ui.reduced()) document.startViewTransition(swap);
    else swap();
  }

  function paintGlass() {
    var g = P.store.state.glass;
    document.body.classList.toggle('tinted', g === 'tinted');
    var seg = $('#glassSeg'), on = null;
    seg.querySelectorAll('button').forEach(function (b) {
      var p = b.dataset.glass === g;
      b.setAttribute('aria-pressed', p);
      if (p) on = b;
    });
    var thumb = seg.querySelector('.thumb');
    if (on && on.offsetWidth) {
      thumb.style.width = on.offsetWidth + 'px';
      thumb.style.transform = 'translateX(' + (on.offsetLeft - 2) + 'px)';
    }
  }

  P.theme = {
    init: function () {
      paintModeButton();
      paintGlass();
      $('#modeBtn').addEventListener('click', function () { setMode(root.dataset.mode === 'dark' ? 'light' : 'dark'); });
      $('#glassSeg').addEventListener('click', function (e) {
        var b = e.target.closest('[data-glass]');
        if (!b) return;
        P.store.setPref('glass', b.dataset.glass);
        paintGlass();
      });
      /* thumb position needs real layout: repaint once fonts settle and on resize */
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(paintGlass);
      window.addEventListener('resize', paintGlass);
    },
    paintGlass: paintGlass
  };
})();
