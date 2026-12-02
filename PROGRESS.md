# Fantasy World Simulator - build progress

Stack: three.js 0.169.0, bundled with esbuild 0.23.1 into one self-contained HTML page.

## Stages
1. [done] core libs (src/core)
2. [done] seeded world generation (src/gen) - 512x320 cells, 10 km each
3. [done] simulation (src/sim) - tested: node test/probe3.mjs  (500 years x 5 seeds + determinism)
4. [done] map renderer (src/render): terrain, rivers, glyphs, icons, routes, detail (1 km towns), overlay, map
      screenshot test: npx esbuild test/map.js --bundle --format=iife --outfile=test/map.bundle.js && node test/shot2.cjs '[["a",[2560,1600],5120]]'
      API: createMap(container,{onPick,onHover,onView}) -> setWorld(world,feat,sim), refresh(), set({mode,style,groups,layers,eventYears,eventCats,insets}), select(), focus(x,y,widthKm), zoomBy(f), overview()
5. [done] interface (src/ui): top bar, layers, chronicle, realms, gods, census, inspector, mobile
      build: node build.mjs -> dist/chronicle-atlas.html   browser test: node test/ui.cjs [phone]
6. [done] requirement review (test/audit.mjs), mouse test (test/mouse.cjs), published
      Ideas for later: save/load, per-realm population charts, richer building art

Install after unpacking: npm i three@0.169.0 esbuild@0.23.1

Enhancement stages (see ROADMAP.md): stage 1 done (v1.1), stage 2 done (v1.2), stage 3 done (v1.3), stage 4 done (v1.4), stage 5 done (v1.5), stage 6 done (v1.6), stage 7 done (v1.7), stage 8 done (v1.8), stage 9 done (v1.9), stage 10 done (v1.10), stage 11 done (v1.11). Next: stage 12. Version history: CHANGELOG.md.
Stage 14 done (v1.14): biographies. Next: stage 15 (settlers). Wonders and lost knowledge are stage 17.
