/* ==========================================================================
   Dialogs: new task (name → steps), add/edit subtask, edit task, history.
   ========================================================================== */
window.P = window.P || {};

(function () {
  var esc = P.ui.esc, store = P.store, icons = P.icons, sheet = P.ui.sheet;

  function swatches(selected) {
    return '<div class="swatches" role="radiogroup" aria-label="Colour">' + store.COLORS.map(function (c, i) {
      return '<button type="button" class="sw" style="--c:' + c.hex + '" data-ci="' + i + '" aria-label="' + c.name + '" aria-pressed="' + (i === selected) + '"></button>';
    }).join('') + '</div>';
  }
  function bindSwatches(root, onPick) {
    root.querySelectorAll('.sw').forEach(function (b) {
      b.addEventListener('click', function () {
        onPick(+b.dataset.ci);
        root.querySelectorAll('.sw').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      });
    });
  }
  function shake(el) {
    el.focus();
    if (!P.ui.reduced()) el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 280 });
  }

  /* ---------- New task, step 1: name + colour ---------- */
  function newTask(draft) {
    draft = draft || { name: '', color: store.state.tasks.length % store.COLORS.length, steps: [] };
    sheet(
      '<form novalidate><h3>New task</h3><p class="lede">What do you want to get done?</p>' +
      '<input class="inp" id="tName" placeholder="Task name" maxlength="120" autocomplete="off" value="' + esc(draft.name) + '">' +
      '<label class="field">Colour</label>' + swatches(draft.color) +
      '<div class="actions"><button type="button" class="btn btn-plain" data-cancel>Cancel</button>' +
      '<button type="submit" class="btn btn-primary">Next</button></div></form>',
      function (body, close) {
        var input = body.querySelector('#tName');
        bindSwatches(body, function (i) { draft.color = i; });
        body.querySelector('[data-cancel]').addEventListener('click', close);
        body.querySelector('form').addEventListener('submit', function (e) {
          e.preventDefault();
          draft.name = input.value.trim();
          if (!draft.name) { shake(input); return; }
          stepsFor(draft);
        });
      });
  }

  /* ---------- New task, step 2: list the steps ---------- */
  function stepsFor(draft) {
    sheet(
      '<form novalidate><h3>What makes this happen?</h3>' +
      '<p class="lede">List the steps for “' + esc(draft.name) + '”. Press Return for the next one.</p>' +
      '<div class="steps"></div>' +
      '<button type="button" class="btn btn-plain addrow">' + icons['plus-sm'] + 'Add step</button>' +
      '<div class="actions"><button type="button" class="btn btn-plain left" data-back>Back</button>' +
      '<button type="submit" class="btn btn-primary">Create task</button></div></form>',
      function (body, close) {
        var box = body.querySelector('.steps'), form = body.querySelector('form');
        var renumber = function () { box.querySelectorAll('.n').forEach(function (n, i) { n.textContent = i + 1; }); };
        var collect = function () {
          return Array.prototype.map.call(box.querySelectorAll('input'), function (i) { return i.value.trim(); }).filter(Boolean);
        };
        var create = function () {
          var steps = collect();
          var t = store.addTask(draft.name, draft.color, steps);
          close();
          P.home.render(false);
          P.router.go(t.id);
        };

        function addRow(after, value, focus) {
          var row = document.createElement('div');
          row.className = 'steprow';
          row.innerHTML = '<span class="n"></span><input class="inp" placeholder="Step" maxlength="120" autocomplete="off">' +
            '<button type="button" class="x" aria-label="Remove step">' + icons.x + '</button>';
          if (after) after.after(row); else box.appendChild(row);
          var input = row.querySelector('input');
          input.value = value || '';
          renumber();

          input.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (input.value.trim()) {
                var next = row.nextElementSibling;
                if (next) next.querySelector('input').focus(); else addRow(row, '', true);
              } else if (collect().length) {
                create();
              }
            } else if (e.key === 'Backspace' && !input.value && box.children.length > 1) {
              e.preventDefault();
              var prev = row.previousElementSibling || row.nextElementSibling;
              row.remove(); renumber();
              prev.querySelector('input').focus();
            }
          });
          row.querySelector('.x').addEventListener('click', function () {
            if (box.children.length > 1) { row.remove(); renumber(); } else input.value = '';
          });
          if (focus) input.focus();
          box.scrollTop = box.scrollHeight;
        }

        var seed = draft.steps.length ? draft.steps : ['', '', ''];
        seed.forEach(function (v) { addRow(null, v, false); });
        setTimeout(function () { box.querySelector('input').focus(); }, 0);

        body.querySelector('.addrow').addEventListener('click', function () { addRow(null, '', true); });
        body.querySelector('[data-back]').addEventListener('click', function () {
          draft.steps = Array.prototype.map.call(box.querySelectorAll('input'), function (i) { return i.value; });
          newTask(draft);
        });
        form.addEventListener('submit', function (e) { e.preventDefault(); create(); });
      });
  }

  /* ---------- Add or edit one subtask ---------- */
  function step(t, s) {
    if (!t) return;
    sheet(
      '<form novalidate><h3>' + (s ? 'Edit subtask' : 'Add subtask') + '</h3>' +
      '<label class="field" for="sName">Subtask name</label>' +
      '<input class="inp" id="sName" maxlength="120" autocomplete="off" value="' + (s ? esc(s.name) : '') + '">' +
      '<div class="actions"><button type="button" class="btn btn-plain" data-cancel>Cancel</button>' +
      '<button type="submit" class="btn btn-primary">Confirm</button></div></form>',
      function (body, close) {
        var input = body.querySelector('#sName');
        body.querySelector('[data-cancel]').addEventListener('click', close);
        body.querySelector('form').addEventListener('submit', function (e) {
          e.preventDefault();
          var v = input.value.trim();
          if (!v) { shake(input); return; }
          if (s) store.renameStep(t, s, v); else store.addStep(t, v);
          close();
          P.task.render();
        });
      });
  }

  /* ---------- Edit task: rename, recolour, delete ---------- */
  function editTask(t) {
    var color = t.color;
    sheet(
      '<form novalidate><h3>Edit task</h3>' +
      '<label class="field" for="tName">Task name</label>' +
      '<input class="inp" id="tName" maxlength="120" autocomplete="off" value="' + esc(t.name) + '">' +
      '<label class="field">Colour</label>' + swatches(color) +
      '<div class="actions"><button type="button" class="btn btn-danger left" data-delete>' + icons.trash + 'Delete</button>' +
      '<button type="button" class="btn btn-plain" data-cancel>Cancel</button>' +
      '<button type="submit" class="btn btn-primary">Save</button></div></form>',
      function (body, close) {
        var input = body.querySelector('#tName');
        bindSwatches(body, function (i) { color = i; });
        body.querySelector('[data-cancel]').addEventListener('click', close);
        body.querySelector('[data-delete]').addEventListener('click', function () {
          var undo = store.deleteTask(t);
          close();
          P.router.go(null);
          P.ui.toast('Task deleted', function () { undo(); P.app.render(); });
        });
        body.querySelector('form').addEventListener('submit', function (e) {
          e.preventDefault();
          var v = input.value.trim();
          if (!v) { shake(input); return; }
          store.updateTask(t, { name: v, color: color });
          close();
          P.task.render();
        });
      });
  }

  /* ---------- History: everything you've finished ---------- */
  function history() {
    var done = store.completed();
    var groups = [], byKey = {};
    done.forEach(function (t) {
      var k = new Date(t.done).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
      if (!byKey[k]) { byKey[k] = []; groups.push([k, byKey[k]]); }
      byKey[k].push(t);
    });
    var list = done.length ? groups.map(function (g) {
      return '<h4>' + esc(g[0]) + '</h4>' + g[1].map(function (t) {
        var n = t.steps.length;
        return '<button type="button" class="hrow" data-id="' + esc(t.id) + '" style="--c:' + store.color(t) + '">' +
          '<i></i><b>' + esc(t.name) + '</b><span>' + n + ' step' + (n === 1 ? '' : 's') + ' · ' + P.ui.fmtDate(t.done) + '</span></button>';
      }).join('');
    }).join('') : '<p style="color:var(--label-2);padding:8px">Nothing finished yet.</p>';

    sheet(
      '<h3>History</h3><p class="lede" style="margin-bottom:0">' + done.length + ' finished task' + (done.length === 1 ? '' : 's') + '</p>' +
      '<div class="hist">' + list + '</div>' +
      '<div class="actions"><button type="button" class="btn btn-fill" data-close>Close</button></div>',
      function (body, close) {
        body.querySelector('[data-close]').addEventListener('click', close);
        body.querySelectorAll('.hrow').forEach(function (b) {
          b.addEventListener('click', function () { close(); P.router.go(b.dataset.id); });
        });
      });
  }

  P.dialogs = { newTask: function () { newTask(); }, step: step, editTask: editTask, history: history };
})();
