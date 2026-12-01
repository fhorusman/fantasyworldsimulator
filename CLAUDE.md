# Chronicle Atlas (Fantasy World Simulator)

You are an expert in three.js. This is a seeded, yearly-tick fantasy world simulation
(kingdoms, races, religions, gods, heroes, monsters) shown on a zoomable map.

## Where to look
- `ROADMAP.md`: stages, scope and status. Read only the section for the current stage.
- `CHANGELOG.md`: version history.
- `PROGRESS.md`: module overview.
- `docs/design-notes.md`: design notes (add the file there).
- `src/{core,gen,sim,render,ui}`; the version is set in `src/version.js`.

## Commands
- First time: `npm install` (three 0.169.0, esbuild 0.23.1; the lock file pins them)
- Build: `node build.mjs` -> `dist/chronicle-atlas.html` and `-standalone.html`
- Shorter checks (about 40-80 s each): `node test/guide.mjs`, `node test/reach.mjs`, `node test/names.mjs`
- Long checks (3 minutes or more each): `node test/probe3.mjs`, `node test/frontiers.mjs`,
  `node test/rulers.mjs`, `node test/balance.mjs`. Raise the command timeout or run them in the background.
- Browser checks need Playwright (`npm i -D playwright && npx playwright install chromium`):
  `node test/<name>.cjs [phone]` after a build

## Rules
- The same seed must always give the same history.
- One roadmap stage per session.
- Label every checkpoint with a version number: stage N is 1.N, a fix after it is 1.N.1.
- A stage ends with: tests pass, new terms in `src/ui/dictionary.js` and tooltips, page rebuilt,
  `ROADMAP.md` and `CHANGELOG.md` updated, a git commit tagged `v<version>`.
- Published page: https://claude.ai/artifact/EZ95PLATnyo9hFvza5LMwf
  To update it, publish `dist/chronicle-atlas.html` to that URL (read the artifact first).

## Keep usage low
- Search before reading; do not read `src/ui/dictionary.js` or other large files in full.
- Show only failures and the summary lines of test output.
- Run long checks once, at the end of a stage.
- Look at screenshots only for screens that changed.
