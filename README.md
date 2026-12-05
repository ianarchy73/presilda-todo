# Presilda

A personal to-do list shaped like a mandala chart. Each task sits in the middle,
and the steps that make it happen sit around it like petals. Check the petals off
and the middle fills up.

Plain HTML, CSS and JavaScript. No build step, no framework, no server.
Data is stored in your browser's cookies.

## Run it

**Quickest way:** double-click `index.html`.
Chrome doesn't allow cookies on files opened this way, so Presilda falls back to
local storage. A note at the bottom of the home screen shows which one it's using.

**Same setup as when it's hosted (real cookies):** start a tiny local server in this folder:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Project layout

```
index.html            page structure (home screen + task screen)
assets/icon.svg       favicon
css/
  tokens.css          colours (light + dark), radii, weights, motion timings
  base.css            reset, buttons, segmented control, squircle outline styles
  home.css            header, stats, task cards
  task.css            the mandala: core task, glass petals, empty slots
  sheet.css           dialogs and toasts
  motion.css          keyframes, view transitions, reduced-motion rules
js/                   (loaded in this order, all attach to window.P)
  theme-boot.js       sets light/dark before first paint
  icons.js            inline SF-Symbols–style icons
  squircle.js         Apple continuous corners for every .sq element
  storage.js          cookie storage, chunked, with fallbacks
  store.js            the data and every change to it
  ui.js               escaping, dates, FLIP animations, sheets, toasts
  theme.js            light/dark toggle, clear/tinted glass switch
  router.js           which screen is showing (+ #task-id in the URL)
  home.js             home screen
  task.js             task screen (mandala), check / flip / delete
  dialogs.js          new task, add/edit subtask, edit task, history
  app.js              boot, screen transitions, keyboard shortcuts
```

Want to change the look? Most of it lives in `css/tokens.css`.

## How it works

- **Add task** → name it and pick a colour → list its steps (press Return for the next one).
- **Inside a task**: hover a step to get the check button. Double-click a step to flip it
  and get edit / delete. Double-click the middle block to rename, recolour or delete the task.
- When every step is checked, the task moves to **Done**.
- On the home screen, the chevron next to **In progress** collapses it to one row. The chevron
  next to **Done** hides finished tasks behind a **View history** button.
- Shortcuts: `N` adds a task (or a step, inside a task). `Esc` closes or goes back.

## Branches

```
feature/<name>  ──►  comb  ──►  dev  ──►  main
 one feature         combine     test       live, always working
```

| Branch | Purpose | Rule |
|---|---|---|
| `main` | The real product. GitHub Pages deploys this. | Only merge from `dev`, and only after testing. |
| `dev` | Testing. | Only merge from `comb`. Click through everything here before going to `main`. |
| `comb` | Where finished features get combined. | Merge `feature/*` branches here and fix any conflicts. |
| `feature/<name>` | One feature, e.g. `feature/drag-to-reorder`. | Branch off `comb`, merge back into `comb`. |

Day to day:

```bash
# start a feature
git switch comb && git pull
git switch -c feature/drag-to-reorder
# …work, commit…
git push -u origin feature/drag-to-reorder

# combine it
git switch comb && git merge feature/drag-to-reorder && git push

# promote to testing, then to live
git switch dev  && git merge comb && git push
git switch main && git merge dev  && git push     # GitHub Pages redeploys
```

## Put it online for free

**GitHub Pages** (already set up in `.github/workflows/pages.yml`):
1. Push this repo to GitHub. On a free account, the repo needs to be **public** for Pages to work.
2. Go to repo **Settings → Pages → Source** and choose **GitHub Actions**.
3. Every push to `main` deploys to `https://<your-username>.github.io/<repo-name>/`.

**Cloudflare Pages** (good if you want the repo private, or a link for every branch):
connect the repo, leave the build command empty, set the output directory to `/`, and
set the production branch to `main`. Every other branch (`dev`, `comb`, `feature/*`) gets its
own preview URL.

Heads-up: cookies belong to one browser on one device. Your laptop and your phone each
keep their own separate list. Syncing between them needs a backend (for example Supabase or
Firebase), which would replace `js/storage.js`.
