/* Runs in <head> before CSS paints: picks light/dark so the page never flashes the wrong mode. */
(function () {
  var mode = null;
  try {
    var m = document.cookie.match(/(?:^|; )presilda_mode=(light|dark)/);
    if (m) mode = m[1];
  } catch (e) {}
  if (!mode) { try { mode = localStorage.getItem('presilda_mode'); } catch (e) {} }
  if (mode !== 'light' && mode !== 'dark') {
    mode = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.setAttribute('data-mode', mode);
})();
