# SORTSHIFT: Factory Frenzy

Build a factory line, clock in, and deliver the requested cargo before time runs out. Complete each of the ten shifts to unlock the next. The **Campaign** menu lets you replay unlocked shifts and compare stars, best scores, and best times.

```powershell
cd C:\Users\lenovo\Desktop\SORTSHIFT-V2
npm run dev
```

Open [the local game](http://127.0.0.1:5178/). Run `npm ci` first if dependencies are absent.

## Controls

On your first shift, follow or dismiss the placement guide above the floor. After a clear, the results list shows which optional requirements you met.

- Use **1–6** for Inspect, Conveyor, Sorter, Remove, Sprayer, and Stamper when the level offers them. Click a tile to apply the tool. Drag with Conveyor or Remove to edit multiple tiles.
- Press **R** to rotate the placement direction. **Esc** selects Inspect. For keyboard construction, tab to the floor, use the arrow keys to move, and press Enter to place.
- **Ctrl+Z** undoes an edit. **Ctrl+Y** or **Ctrl+Shift+Z** redoes it. Reset Layout clears construction and can be undone.
- Inspect a sorter to change its right-turn filter. Other cargo goes straight. The sprayer paints red and the stamper makes cylinders.
- On Fragile Cargo, check **Padded belts** before placing turning belts. Straight sections can use bare belts.
- Clock in to start. Pause holds the simulation. Retry and Replan clear the run and keep the layout. Opening a level from the roster starts a new layout.

## Progression

Each clear earns one star. A clean shift and meeting all listed optional requirements each add a star. Factory Bucks are awarded for first clears and improvements to a level's best star count. A level's best time and best score are recorded independently. The Workshop sells faster motors, shorter processor cycles, and three extra belts where a limit applies. Purchases take effect when you open a level.

The save stores records, unlocked levels, Bucks, purchases, sound, speed, and grid settings in versioned localStorage. Active layouts are session-only. Corrupted or incompatible saves recover to safe defaults.

## Verification

- `npm test` runs the simulation, shift, campaign, and progression suites.
- `npm run build` creates the production game in `dist`.
- Serve the build with `npm run preview -- --host 127.0.0.1 --port 4178`. With Playwright and Chrome available, run `node node_modules/vite-node/vite-node.mjs tests/campaign-browser.mjs` in a second terminal to play the full campaign through the UI. Use `SORTSHIFT_PLAYWRIGHT` if you need to provide a custom Playwright module location.
- [Phase E balance audit](docs/PHASE-E-BALANCE.md), [verified routes and checks](docs/PHASE-E-VERIFICATION.md), and [external playtest checklist](docs/PHASE-E-PLAYTEST.md).
