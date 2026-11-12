# SORTSHIFT: Factory Frenzy

Phase C implements Level 1, **First day on the line**, in the approved V2 game shell. The factory starts with a scheduled intake, two delivery docks, and a fixed compressor. Build a line and deliver 10 brown boxes and 10 red cylinders before the 60-second simulation timer expires.

```powershell
cd C:\Users\lenovo\Desktop\SORTSHIFT-V2
npm run dev
```

Open [the local game](http://127.0.0.1:5178/). Run `npm ci` first if dependencies are absent.

- Choose Inspect, Conveyor, Sorter, Remove, Sprayer or Stamper with **1–6**. Click a tile to apply the tool. Drag with Conveyor or Remove to edit multiple tiles.
- Press **R** to turn the placement direction clockwise. Press **Esc** to inspect. Tab to the floor, use arrow keys to move, and Enter to apply the current tool.
- **Ctrl+Z** undoes a build action. **Ctrl+Y** or **Ctrl+Shift+Z** redoes it. Reset Layout clears the floor and can be undone.
- Inspect a sorter to select red cylinders, any red cargo, or any cylinder. The selected cargo turns right. Other cargo goes straight. The sprayer paints red and the stamper makes cylinders.
- Clock in to start. Pause freezes cargo and simulation time. Replan or Retry resets time and cargo and keeps the layout. Construction is available in planning. The shift ends on contract completion, timeout, or when all scheduled cargo has resolved without meeting both targets.

The original fixed-step engine drives the rendered packages and dock counters. V2 adds a shift controller for construction history, lifecycle, and simulation time. The sorter admits cargo through its rear inlet. The original engine and tests were audited against the copy in the visual checkpoint. The V2 engine's sorter inlet rule is the only core change.

`npm test` runs 25 automated tests across the engine and shift controller. `npm run build` creates the production game in `dist`. To reproduce the browser interaction checks, run `npm run preview -- --host 127.0.0.1 --port 4178` and then `node tests/browser-qa.mjs` in a separate terminal with Playwright and Chrome available. Screenshots and the browser report are under `screenshots/phase-c-*`.

Layouts and history are local to the current page session. Small screens can scroll to the controls and panels. Phase C browser gameplay was verified at 1440×1000, 1366×768 and 1024×768.
