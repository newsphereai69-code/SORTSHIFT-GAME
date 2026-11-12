# Phase E campaign balance audit

Baseline recorded before gameplay edits from Phase D commit `27ee794`, tagged `phase-e-baseline`. Reproduce the measurements with `node node_modules/vite-node/vite-node.mjs tests/balance-measure.mjs` in the baseline code plus the measurement script. The same fixed-step simulator drives the game. These are fixture measurements, not observations of human play.

Actions include each placement, clockwise rotation, tool selection, padding toggle and Clock In. They exclude deliberation, errors, undo and UI navigation. Throughput is accepted parcels divided by seconds from Clock In to victory. Peak queue is the largest simultaneous count of blocked parcels on the floor. Intake hold is measured separately because scheduled cargo waiting off the board is not lost.

| Shift | Base time / deadline | Actions / pieces | Parcels/s | Peak queue / intake hold | Required machinery | Phase D optional star |
| --- | --- | --- | ---: | --- | --- | --- |
| 1. First Day on the Line | 37.17 / 60 s | 19 / 12 | 0.54 | 0 / 0 s | Belts, sorter | ≤40 s |
| 2. Wrong Way! | 9.63 / 24 s | 13 / 7 | 0.62 | 0 / 0 s | Belts | ≤7 pieces |
| 3. Color Factory | 12.07 / 24 s | 8 / 4 | 0.66 | 1 / 4.43 s | Belts, sprayer | ≤13 s |
| 4. Shape Shifter | 15.32 / 25 s | 14 / 9 | 0.52 | 2 / 3.35 s | Belts, stamper | ≤9 pieces |
| 5. Rush Hour | 23.18 / 28 s | 21 / 13 | 1.04 | 0 / 17.38 s | Belts, sorter | ≤24 s |
| 6. The Bottleneck | 17.72 / 34 s | 24 / 12 | 0.79 | 1 / 10.82 s | Belts, sprayer(s) | ≤19 s |
| 7. Double Trouble | 14.48 / 24 s | 30 / 14 | 1.10 | 5 / 3.27 s | Belts, sprayer, stamper | ≤14 pieces |
| 8. Fragile Cargo | 10.95 / 24 s | 20 / 8 | 0.73 | 0 / 0 s | Belts, padded turns | ≤8 pieces |
| 9. Factory Shift | 21.07 / 26 s | 19 / 12 | 0.57 | 1 / 5.05 s | Belts, sprayer | ≤22 s |
| 10. Master of Machinery | 17.95 / 27 s | 33 / 18 | 1.34 | 1 / 10.92 s | Belts, sorter, sprayer, stamper | ≤20 s |

All baseline stars follow the clear, clean delivery and optional goal model. Failure occurs at timeout, when all parcels resolve and the quota cannot be met, or on Level 9 when the first quota misses the change. Misroutes are rejected. Level 8 rejects cargo on bare turning belts. Level 10 has 16 belts, with 15 used by its baseline solution.

- **1:** Three machines appear in the tool strip before the player understands routing. The first shift needs a contextual sequence. The existing deadline and 40-second goal have room for a working alternate route.
- **2:** The drop in actions is appropriate for a rotation tutorial. The east and west sides of the wall both offer seven-piece routes. The brief currently directs players north without pointing out the choice of flanks.
- **3:** The short corridor introduces one new machine. The timer alone rewards a direct route without explaining its footprint. Tie its optional star to both the existing 13-second target and four placed pieces.
- **4:** Another transformation exercise, but a bend and the opposite orientation raise build complexity. Keep the nine-piece goal. A wider detour should still clear.
- **5:** The visible intake backs up for 17.38 seconds on a winning route. This is expected surge behavior, but the HUD treats it like a fault. Distinguish an intake holding cargo from on-floor blockage. Keep the 28-second limit and add a 13-piece requirement to the optional 24-second star so a quick but sprawling route has a tradeoff.
- **6:** A shared sprayer clears at 30.00 seconds, with nine parcels blocked at once. Parallel sprayers cut 12.28 seconds with the same 12 pieces. The base single layout uses 11 belts and the parallel layout 10. Add a 12-belt rack so both remain viable and the rack upgrade supports longer staging routes here as well as the final shift.
- **7:** The second processing route increases build actions from 24 to 30. The shape and color constraints differ, and the 14-piece target already rewards separate compact lanes.
- **8:** Padding every belt solves the rule with no tradeoff. Keep the eight-piece target and add at most two padded belts for the optional star. Four padding toggles in the fixture show that controls must stay accessible on touch.
- **9:** Phase one completes at 7.53 seconds against the 9-second change, a 1.47-second buffer. The second phase can use a wider merge on the same layout. Keep the deadline and make the remaining first-phase quota explicit.
- **10:** The largest build and highest aggregate throughput. Keep the rack limit and timing. A shorter upper branch or a longer lower merge can change queue patterns without changing machine recipes.

## Workshop baseline and proposed changes

Prices remain 105 for motors, 120 for tuning, and 145 for the rack. Three-star clears through Level 2 yield 155 Bucks, enough for one purchase, and the maximum available campaign reward remains 975 Bucks. The motor reduces the unchanged Level 5 fixture from 23.18 to 21.97 seconds and Level 10 from 17.95 to 16.90. Processor tuning cuts the parallel Level 6 fixture from 17.72 to 16.67 seconds; the final fixture remains limited by routing. The rack currently adds three belts on Level 10 only. Giving it a second relevant level makes it useful before the finale. Keep all three rates and prices, and show stock versus upgraded values in the Workshop.

Valid Phase D saves contain a wallet that can be derived from first clears and maximum stars minus purchases. The existing decoder accepts arbitrary integer balances up to 2,000 independently of those records. Reconcile currency to earned milestones and affordable purchases on load. Keep v1 records and earned stars, including stars earned under the earlier goals. A fresh completion evaluates the current goal. The clear and star milestone formula continues to pay only once per improvement.

Focus replay work on goal feedback and useful alternative layouts. A separate challenge mode would duplicate the current roster goals before external playtesting establishes whether that is useful.
