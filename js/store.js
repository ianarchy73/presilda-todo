/* ==========================================================================
   Store: the app's data and every change to it. Each change saves immediately.
   Saved in a compact shape (short keys) to make the most of cookie space.
   ========================================================================== */
window.P = window.P || {};

(function () {
  /* tame, solid task colours derived from Apple's system palette */
  var COLORS = [
    { name: 'Blue',     hex: '#3D7BE8' },
    { name: 'Indigo',   hex: '#5E5CE6' },
    { name: 'Purple',   hex: '#9B5DD6' },
    { name: 'Pink',     hex: '#DB4C7E' },
    { name: 'Orange',   hex: '#E8833A' },
    { name: 'Green',    hex: '#3BA55C' },
    { name: 'Teal',     hex: '#2E9EB3' },
    { name: 'Graphite', hex: '#6E6E73' }
  ];

  var uid = function () { return Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 6); };

  function load() {
    var state = { glass: 'clear', activeCollapsed: false, doneCollapsed: false, tasks: [] };
    try {
      var d = JSON.parse(P.storage.loadRaw());
      if (!d) return state;
      state.glass = d.g === 'tinted' ? 'tinted' : 'clear';
      state.activeCollapsed = !!d.ac;
      state.doneCollapsed = !!d.dc;
      state.tasks = (d.t || []).map(function (t) {
        return {
          id: t.i, name: t.n, color: t.c | 0, created: t.cr || 0, done: t.d || null,
          steps: (t.s || []).map(function (s) { return { id: s.i, name: s.n, done: !!s.d }; })
        };
      });
    } catch (e) { console.warn('[presilda] saved data unreadable, starting fresh', e); }
    return state;
  }

  var S = load();

  function save() {
    var d = {
      g: S.glass, ac: S.activeCollapsed ? 1 : 0, dc: S.doneCollapsed ? 1 : 0,
      t: S.tasks.map(function (t) {
        var o = { i: t.id, n: t.name, c: t.color, cr: t.created,
          s: t.steps.map(function (s) { return s.done ? { i: s.id, n: s.name, d: 1 } : { i: s.id, n: s.name }; }) };
        if (t.done) o.d = t.done;
        return o;
      })
    };
    P.storage.saveRaw(JSON.stringify(d));
  }

  /* a task is done exactly when it has steps and all are checked */
  function syncDone(t) {
    var all = t.steps.length > 0 && t.steps.every(function (s) { return s.done; });
    t.done = all ? (t.done || Date.now()) : null;
    return all;
  }

  P.store = {
    COLORS: COLORS,
    state: S,

    task: function (id) { return S.tasks.find(function (t) { return t.id === id; }) || null; },
    step: function (t, sid) { return t.steps.find(function (s) { return s.id === sid; }) || null; },
    color: function (t) { return (COLORS[t.color] || COLORS[0]).hex; },
    pct: function (t) {
      if (!t.steps.length) return 0;
      return Math.round(t.steps.filter(function (s) { return s.done; }).length / t.steps.length * 100);
    },
    active: function () { return S.tasks.filter(function (t) { return !t.done; }).sort(function (a, b) { return b.created - a.created; }); },
    completed: function () { return S.tasks.filter(function (t) { return t.done; }).sort(function (a, b) { return b.done - a.done; }); },

    addTask: function (name, color, stepNames) {
      var t = { id: uid(), name: name, color: color, created: Date.now(), done: null,
        steps: stepNames.map(function (n) { return { id: uid(), name: n, done: false }; }) };
      S.tasks.push(t); save();
      return t;
    },
    updateTask: function (t, patch) { Object.assign(t, patch); save(); },
    deleteTask: function (t) {
      var i = S.tasks.indexOf(t);
      S.tasks.splice(i, 1); save();
      return function undo() { S.tasks.splice(i, 0, t); save(); };
    },

    addStep: function (t, name) { t.steps.push({ id: uid(), name: name, done: false }); syncDone(t); save(); },
    renameStep: function (t, s, name) { s.name = name; save(); },
    /* returns true if this toggle just completed the whole task */
    toggleStep: function (t, s) {
      var was = !!t.done;
      s.done = !s.done;
      var all = syncDone(t); save();
      return all && !was;
    },
    deleteStep: function (t, s) {
      var i = t.steps.indexOf(s);
      t.steps.splice(i, 1); syncDone(t); save();
      return function undo() { t.steps.splice(i, 0, s); syncDone(t); save(); };
    },

    setPref: function (key, value) { S[key] = value; save(); }
  };
})();
