# Campaign verification and solution guide

All ten shifts can earn three stars with base machinery. The times below come from real simulation runs built through the production UI. The reproducible tile-by-tile routes are in [the solution fixtures](../tests/campaign-solutions.ts). Coordinates there start at zero.

| Shift | Main decision | Verified time |
| --- | --- | ---: |
| 1. First Day on the Line | Send crates straight through the sorter and cylinders south around the compressor. | 37.17 s |
| 2. Wrong Way! | Turn north before the pallet wall, then turn east toward the dock. | 9.63 s |
| 3. Color Factory | Paint the single incoming crate stream red before it reaches the dock. | 12.07 s |
| 4. Shape Shifter | Stamp cylinders in the east service lane, then turn west along the bottom. | 15.32 s |
| 5. Rush Hour | Split the rapid feed. Keep a clear main line and a separate southern branch. | 23.18 s |
| 6. The Bottleneck | Paint on two separate feed lines before merging. | 17.72 s |
| 7. Double Trouble | Paint across the north lane, and stamp across the south lane in the opposite direction. | 14.48 s |
| 8. Fragile Cargo | Loop north around the storage and pad both turns. | 10.95 s |
| 9. Factory Shift | Deliver raw boxes straight to the dock first. Paint the late feed and merge it into the same line after the contract changes. | 21.07 s |
| 10. Master of Machinery | Sort the top line, paint and stamp the bottom line, then merge the cylinders before Dock B. | 17.95 s |

The shared-sprayer solution for The Bottleneck also clears the shift in 30.00 s. Its lower machine count comes at the cost of the 19-second challenge. Fragile Cargo's unpadded route rejects all eight parcels. Factory Shift fails if the first quota is unmet when the dock changes. Retry restores the original cargo requirement and resets phase counters.

## Rules and economy

Every completion earns one star. Zero rejections earn one star. The optional objective earns one star. Scores start at 1,000 points per star, add 10 points per whole or partial second saved (rounded to the nearest point), and add one point per unused tile out of 64 based on placed pieces. Best time, score, and stars are tracked independently.

The first clear pays 35 Bucks on Level 1 and increases by 5 per subsequent level. Each star above the previous best, beyond the first star, pays 20 Bucks once. Repeating an equally rated run improves the time or score when applicable. The Workshop costs 105 Bucks for motors, 120 for processor tuning, and 145 for the spare belt rack.

Phase D keeps the fixed-step engine. The new mechanics are per-parcel fragility, padded corner checks, multiple configured intakes, and a timed dock contract change. The campaign validates floor plans, spawn schedules, and contract definitions at level load. It validates persisted progress before the menu reads it.

## Browser scope

Chrome played all ten shifts through normal inputs. The clock was advanced by automation while the game still processed each fixed simulation tick. The playthrough covered first-clear unlocks, scores and stars, three purchases, reloading, an upgraded replay, retry, an invalid fragile layout, and corrupt-save recovery. Desktop gameplay captures cover 1440×1000 and 1366×768. A narrow viewport check covered the roster at 390×844. Layouts are session-only and the save is local to the browser and origin.
