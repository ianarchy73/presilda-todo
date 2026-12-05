/* ==========================================================================
   Storage: cookies first (as asked), with fallbacks.
   - A cookie holds ~4 KB, so the data is split across presilda_0, presilda_1, …
     with presilda_n holding the count. That's room for a few hundred tasks.
   - Chrome refuses cookies on file:// pages, and some embedded previews block
     them; then it falls back to localStorage, then to memory only.
   ========================================================================== */
window.P = window.P || {};

(function () {
  var KEY = 'presilda';
  var CHUNK = 3600;
  var https = location.protocol === 'https:';
  var ATTRS = '; path=/; max-age=315360000; ' + (https ? 'SameSite=Lax; Secure' : 'SameSite=Lax');
  var EXPIRE = '; path=/; max-age=0' + (https ? '; SameSite=Lax; Secure' : '');

  function readCookies() {
    var out = {};
    (document.cookie || '').split('; ').forEach(function (p) {
      var i = p.indexOf('=');
      if (i > 0) out[p.slice(0, i)] = p.slice(i + 1);
    });
    return out;
  }

  function cookiesWork() {
    try {
      document.cookie = KEY + '_t=1' + ATTRS;
      var ok = readCookies()[KEY + '_t'] === '1';
      document.cookie = KEY + '_t=' + EXPIRE;
      return ok;
    } catch (e) { return false; }
  }

  function localWorks() {
    try { localStorage.setItem(KEY + '_t', '1'); localStorage.removeItem(KEY + '_t'); return true; }
    catch (e) { return false; }
  }

  var mode = cookiesWork() ? 'cookie' : localWorks() ? 'local' : 'memory';

  function loadRaw() {
    try {
      if (mode === 'cookie') {
        var c = readCookies(), n = +c[KEY + '_n'] || 0, s = '';
        if (!n) return null;
        for (var i = 0; i < n; i++) s += c[KEY + '_' + i] || '';
        return decodeURIComponent(s);
      }
      if (mode === 'local') return localStorage.getItem(KEY);
    } catch (e) { console.warn('[presilda] could not read saved data', e); }
    return null;
  }

  function saveRaw(str) {
    try {
      if (mode === 'cookie') {
        var enc = encodeURIComponent(str), chunks = [], i = 0;
        while (i < enc.length) {
          var end = Math.min(i + CHUNK, enc.length);
          var pct = enc.lastIndexOf('%', end - 1);           // never split a %XX escape
          if (end < enc.length && pct > end - 3 && pct >= i) end = pct;
          chunks.push(enc.slice(i, end));
          i = end;
        }
        var old = +readCookies()[KEY + '_n'] || 0;
        chunks.forEach(function (part, k) { document.cookie = KEY + '_' + k + '=' + part + ATTRS; });
        document.cookie = KEY + '_n=' + chunks.length + ATTRS;
        for (var k = chunks.length; k < old; k++) document.cookie = KEY + '_' + k + '=' + EXPIRE;
      } else if (mode === 'local') {
        localStorage.setItem(KEY, str);
      }
    } catch (e) { console.warn('[presilda] could not save', e); }
  }

  /* the light/dark choice lives in its own small cookie so theme-boot.js can read it instantly */
  function saveMode(m) {
    try {
      if (mode === 'cookie') document.cookie = KEY + '_mode=' + m + ATTRS;
      else if (mode === 'local') localStorage.setItem(KEY + '_mode', m);
    } catch (e) {}
  }

  P.storage = {
    mode: mode,
    loadRaw: loadRaw,
    saveRaw: saveRaw,
    saveMode: saveMode,
    describe: function () {
      return mode === 'cookie' ? 'Saved in this browser’s cookies'
        : mode === 'local' ? 'Cookies are blocked here, so Presilda is saving to this browser’s local storage'
        : 'Storage is blocked here, so changes only last until you close this tab';
    }
  };
})();
