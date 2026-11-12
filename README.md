# SORTSHIFT: Factory Frenzy — visual prototype

Phase A + B review build, 12 November 2026. Created in `C:\Users\lenovo\Desktop\SORTSHIFT-V2`. The original `SORTSHIFT` directory is untouched. The underscore-named attached workspace is not the implementation directory.

## Run

```powershell
cd C:\Users\lenovo\Desktop\SORTSHIFT-V2
npm install
npm run dev
```

Open http://127.0.0.1:5178/. Dependencies are already present on this machine. For a production build: `npm run build`; serve it with `npm run preview -- --host 127.0.0.1 --port 4178`.

## Review scope

The prototype includes original layered SVG machinery and props, an 8-by-8 factory floor, a responsive HUD, roller conveyors and a connected corner, a two-fan compressor, staged animated cargo, contract presentation, machine inspection, belt/sorter placement, rotation, removal, protected fixed equipment, grid toggle, speed and pause controls, optional interface sound, keyboard navigation and reduced-motion support.

**This is not yet the playable simulation.** The package loop is staged and follows the showcase layout. Editing pauses and clears the staged loop; Reset layout restores it. Contract targets are static, not fabricated live results. Sprayers, stampers, timers, scoring and victory are intentionally not integrated. Campaign, shop, advertising and SDK work are excluded. Visual approval is the next gate.

### Controls

- 1: inspect. 2: conveyor. 3: sorter. 4: remove.
- Click a tile to use the selected tool. Drag to place/remove multiple tiles.
- R: rotate the next piece. Escape: inspect.
- Space on the page: pause/resume. Focused buttons retain normal Space behavior.
- Tab to the floor, arrow keys to move among tiles, Enter to use the selected tool.
- Reset layout: restores the showcase arrangement and staged package preview.

Desktop uses a bounded viewport layout. Phones/tablets stack the full floor, tools, then contract panels; scrolling is intentional. SVG tiles remain small on narrow phones; touch zoom / enlarged editing is deferred to gameplay integration.

## Files

- `assets/factory-sprites.svg`: original reusable vector assets; no external artwork or fonts.
- `src/main.js`: presentation-only scene, staged animation and layout editing.
- `src/style.css`: responsive game shell.
- `src/core/`: byte-identical copy of the original pure TypeScript engine, unused by the visual prototype.
- `tests/*.test.ts`: byte-identical original simulation tests.
- `tests/browser-qa.mjs`: Chrome visual/interaction QA. Uses the bundled Playwright runtime on this machine.
- `screenshots/`: actual browser captures and machine-readable QA output.
- `docs/AUDIT-AND-DIRECTION.md`: findings, visual brief and next-phase integration boundaries.

## Validation

`npm test`: 20 tests across 3 files. The original Level 1 solution delivers all 20 packages with zero errors in 37.17 seconds. `npm run build` compiles the copied core/tests and builds the prototype; it does not claim simulation integration.

`node tests/browser-qa.mjs` checks multiple viewports and controls against the local development server. Browser QA uses an installed Chrome. No network assets are required to run the game. See `screenshots/browser-checks.json` for the captured checks and `screenshots/source-integrity.json` for original/copied file hashes.
