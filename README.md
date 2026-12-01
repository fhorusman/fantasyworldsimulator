# Chronicle Atlas (Fantasy World Simulator)

A seeded, yearly-tick fantasy world simulation shown on a zoomable map. Kingdoms, peoples, religions,
gods, heroes and monsters make their own history, and the same seed always gives the same history.

Built with [three.js](https://threejs.org/) 0.169.0 and bundled with [esbuild](https://esbuild.github.io/)
into one self-contained HTML page.

Playable page: https://claude.ai/artifact/EZ95PLATnyo9hFvza5LMwf

## Quick start

```bash
npm install
node build.mjs
```

Then open `dist/chronicle-atlas-standalone.html` in a browser. No server is needed. The page asks
Google Fonts for its typefaces, so offline it uses fallback fonts.

To load a particular world, add `#seed-<seed>` to the end of the address, for example `#seed-4242`.

## Developing in VS Code

### 1. Install the tools

| Tool | Notes |
|---|---|
| [Node.js](https://nodejs.org/) | A current LTS version or newer (checked with 24.12.0). It includes npm. |
| [VS Code](https://code.visualstudio.com/) | Its built-in debugger handles both Node and the browser. |
| [Git](https://git-scm.com/) | On Windows it also installs Git Bash. |
| Chrome or Edge | For running and debugging the page. |

No VS Code extension is required.

### 2. Open the project

Open the folder that holds `package.json` (**File > Open Folder**), or run `code .` inside it. If you
open a parent folder, the commands and debug settings below will not find their files.

Open a terminal with **Ctrl+`** and run `npm install`. The lock file pins the package versions.

### 3. The edit, build, view loop

1. Edit files in `src/`.
2. Run `node build.mjs`.
3. Reload `dist/chronicle-atlas-standalone.html` in the browser (**F5** in the browser).

There is no watch mode or dev server, so rebuild after each change. Do not edit files in `dist/`:
every build overwrites them.

The build writes two files:

| File | Use |
|---|---|
| `dist/chronicle-atlas-standalone.html` | A complete page that opens from disk. Use this while developing. |
| `dist/chronicle-atlas.html` | The same content without the outer HTML wrapper, for publishing. |

### 4. Work on the simulation without a browser

The code in `src/sim/` and `src/gen/` runs directly in Node, with no build step. This is the fastest
way to try a change to the rules.

```bash
node test/run.mjs 1 100        # seed 1, 100 years
node test/run.mjs 1,42 50 v    # two seeds, 50 years, verbose
```

It prints population, realms, wars and event counts, plus the time taken per year.

### 5. Debug in VS Code

#### Node code (simulation, world generation, tests)

The quickest way:

1. Click in the margin left of a line number to set a breakpoint, for example in `tick()` in
   `src/sim/engine.js`.
2. Press **Ctrl+Shift+P** and choose **Debug: JavaScript Debug Terminal**.
3. In that terminal, run `node test/run.mjs 1 20`.

Execution stops at the breakpoint. **F10** steps over, **F11** steps into and **F5** continues.

#### Saved debug settings (F5)

Create `.vscode/launch.json`:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Sim: seed 1, 100 years",
      "program": "${workspaceFolder}/test/run.mjs",
      "args": ["1", "100"],
      "cwd": "${workspaceFolder}",
      "skipFiles": ["<node_internals>/**"]
    },
    {
      "type": "node",
      "request": "launch",
      "name": "Node: current file",
      "program": "${file}",
      "cwd": "${workspaceFolder}",
      "skipFiles": ["<node_internals>/**"]
    },
    {
      "type": "chrome",
      "request": "launch",
      "name": "Page in Chrome (build first)",
      "url": "file:///${workspaceFolder}/dist/chronicle-atlas-standalone.html#seed-4242",
      "webRoot": "${workspaceFolder}"
    }
  ]
}
```

Pick a configuration in the **Run and Debug** view (**Ctrl+Shift+D**), then press **F5**. For Edge,
change `"type": "chrome"` to `"type": "msedge"`.

#### Browser code (`src/ui/`, `src/render/`)

`node build.mjs` minifies the code and writes no source map, so breakpoints in `src/` will not bind
in the page as normally built. To debug it, change these options in the `build()` call in
`build.mjs` for the time being:

```js
minify: false, sourcemap: 'inline',
```

Rebuild, then start the Chrome configuration or open the browser's developer tools (**F12**). If a
breakpoint in VS Code stays grey, set it in the developer tools' **Sources** panel instead, or add a
`debugger;` line to the code. **Undo these changes before you publish or commit.**

#### Optional: build with a keyboard shortcut

Create `.vscode/tasks.json`, and **Ctrl+Shift+B** will build the page:

```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "Build page",
      "type": "shell",
      "command": "node build.mjs",
      "group": { "kind": "build", "isDefault": true },
      "problemMatcher": []
    }
  ]
}
```

`.gitignore` excludes everything in `.vscode/` except `extensions.json`, so `launch.json` and
`tasks.json` stay on your computer. To share them, add `!.vscode/launch.json` and
`!.vscode/tasks.json` to `.gitignore`.

## Testing

`npm test` is not set up. Run the scripts in `test/` directly from the project root. Most accept
`[seeds] [years]`, with seeds separated by commas, for example `node test/economy.mjs 1,2 200`.

### Node checks

| Command | What it checks | Rough time |
|---|---|---|
| `node test/guide.mjs` | The dictionary covers the map and every record can be reached | under 1.5 min |
| `node test/reach.mjs` | No event links peoples who cannot reach each other | under 1.5 min |
| `node test/names.mjs` | Name pools and regnal numbers | under 1.5 min |
| `node test/economy.mjs` | The treasury follows the ruler's character | about 2 min |
| `node test/probe3.mjs` | 500 years on 5 seeds, and determinism | 3 min or more |
| `node test/frontiers.mjs` | Garrisons, claims and border clashes | about 4 min |
| `node test/rulers.mjs` | Different rulers make different choices | about 4 min |
| `node test/audit.mjs` | Causes of war and succession paths | about 4 min |
| `node test/balance.mjs` | Pace of history over several worlds | 3 min or more |
| `node test/peoples.mjs` | Racial traits and age groups | not recorded |

Times depend on your computer. While working, run the checks related to your change. Run the long
ones at the end of a stage.

### Browser checks (Playwright)

Install once:

```bash
npm install -D playwright
npx playwright install chromium
```

The first command adds Playwright to `package.json` and the lock file.

Build first, then run a check. Add `phone` to test a phone-sized screen (`mouse.cjs` is desktop only).

```bash
node build.mjs
node test/ui.cjs
node test/ui.cjs phone
```

| Script | Covers |
|---|---|
| `ui.cjs` | Main interface |
| `journal.cjs` | Journal, records, summaries, guide and tooltips |
| `people.cjs` | Rulers' names and gender marks |
| `court.cjs` | Ruler cards and traits |
| `frontiers.cjs` | Frontier posts and garrisons |
| `mouse.cjs` | Mouse control of the map |

The scripts save screenshots in `test/`. Open them in VS Code to check the screens you changed.

#### Map renderer screenshots

Run these in Git Bash. Windows PowerShell 5.1 mangles the quoted JSON argument.

```bash
npx esbuild test/map.js --bundle --format=iife --outfile=test/map.bundle.js
node test/shot2.cjs '[["a",[2560,1600],5120]]'
```

`test/map.bundle.js` is generated output, so do not commit it.

## Project layout

```
.
├── build.mjs        Bundles everything into dist/
├── src/
│   ├── core/        Seeded random numbers and name generation
│   ├── gen/         World generation: terrain, climate, regions, resources
│   ├── sim/         The yearly simulation
│   ├── render/      The three.js map and the symbols drawn over it
│   ├── ui/          Page shell, panels, chronicle, tooltips, dictionary
│   └── version.js   Version number
├── test/            Node checks and Playwright browser checks
├── docs/            Design notes
├── dist/            Build output (not in Git)
├── ROADMAP.md       Stages, scope and status
├── CHANGELOG.md     Version history
├── PROGRESS.md      Module overview
└── CLAUDE.md        Instructions for Claude Code
```

The world is a grid of 512 x 320 cells, each 10 km across.

### Where to start for common changes

| To change | Look in |
|---|---|
| The yearly tick and event records | `src/sim/engine.js` |
| Peoples and their nature | `src/sim/defs.js`, `src/sim/peoples.js`, `src/sim/demography.js` |
| Ruler traits and decisions | `src/sim/traits.js`, `src/sim/rulers.js` |
| War and its causes | `src/sim/war.js`, `src/sim/causes.js` |
| Money | `src/sim/finance.js` |
| Travel, supply and fleets | `src/sim/logistics.js` |
| Frontiers and garrisons | `src/sim/frontiers.js` |
| Map appearance | `src/render/` |
| Explanations in the guide and tooltips | `src/ui/dictionary.js`, `src/ui/tooltip.js` |
| Page structure and style | `src/ui/page.html`, `src/ui/style.css` |

## Development rules

- **Keep the simulation deterministic.** The same seed must always give the same history. Never use
  `Math.random` in world generation or simulation; use the seeded generator in `src/core/rng.js`.
- **Move money only through the ledger.** Use `earn`, `spend` or `transferGold`, so every change shows
  in the realm's accounts.
- **Explain what you add.** A new marker, line, category or term needs an entry in
  `src/ui/dictionary.js`. A new kind of clickable thing also needs a case in `describeItem` in
  `src/ui/tooltip.js`.
- **Work on one roadmap stage at a time.** Read that stage's section in `ROADMAP.md` first. The
  "State after stage N" notes there describe how earlier systems connect.

## Versions and releases

Stage N is released as version `1.N`. A fix between stages is `1.N.1`. The number is set in
`src/version.js`.

To finish a stage:

1. Make sure the tests pass.
2. Add new terms to `src/ui/dictionary.js` and the tooltips.
3. Set the version in `src/version.js`.
4. Rebuild with `node build.mjs`.
5. Update `ROADMAP.md` and `CHANGELOG.md`.
6. Commit and tag:

   ```bash
   git add -A
   git status          # check what will be committed
   git commit -m "v1.9: technology, faith and magic"
   git tag v1.9
   ```

7. Publish `dist/chronicle-atlas.html` to the playable page.

VS Code's **Source Control** view (**Ctrl+Shift+G**) shows your changes and lets you commit them.
Create the tag from the terminal or the Command Palette (**Git: Create Tag**).

## Troubleshooting

| Problem | Fix |
|---|---|
| `Cannot find package 'esbuild'` or `'three'` | Run `npm install` in the project root. |
| `Cannot find module 'playwright'` | Install it as shown under **Browser checks**. |
| Playwright reports a missing browser | Run `npx playwright install chromium`. |
| The page shows an old version | Run `node build.mjs` again, then reload. |
| A test cannot find a file under `dist/` or `test/` | Run it from the project root, after building. |
| PowerShell blocks `npm` or `npx` because scripts are disabled | Use `npm.cmd` and `npx.cmd`, or switch the terminal to Git Bash or Command Prompt. |
| Breakpoints stay grey in browser code | See **Browser code** under **Debug in VS Code**. |
