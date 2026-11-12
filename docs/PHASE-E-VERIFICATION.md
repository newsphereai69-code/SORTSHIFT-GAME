# Phase E verification

The [balance audit](PHASE-E-BALANCE.md) records the Phase D measurements and proposed changes. Phase E keeps the original shift limits, dispatch schedules and upgrade prices. It changes the optional targets on Levels 3, 5 and 8 and adds a 12-belt rack to Level 6. All ten original three-star routes still pass with base machinery.

## Alternative routes

These runs use stock equipment. Coordinates are available in [the fixtures](../tests/campaign-solutions.ts). All ten alternative builds clear with zero rejects.

| Shift | Alternative | Time | Pieces | Stars |
| --- | --- | ---: | ---: | ---: |
| 1 | Bring cylinders into Dock B from the north instead of the west. | 37.17 s | 12 | 3 |
| 2 | Take the east flank of the wall. | 9.63 s | 7 | 3 |
| 3 | Detour south and enter the sprayer from the side. | 13.10 s | 6 | 2 |
| 4 | Take the east perimeter before turning west. | 16.35 s | 11 | 2 |
| 5 | Place the sorter one tile earlier and add an elbow. | 23.18 s | 14 | 2 |
| 6 | Share one sprayer after the merge to save a processor. | 30.00 s | 12 | 2 |
| 7 | Take the lower route around the south edge. | 15.52 s | 16 | 2 |
| 8 | Route one column farther east and pad both turns. | 11.98 s | 10 | 2 |
| 9 | Feed the late painted line directly into the dock from below. | 21.07 s | 15 | 3 |
| 10 | Divert the upper cylinders earlier and merge before the processors. | 25.53 s | 16 | 2 |

## Browser and accessibility

The production Chrome playthrough starts fresh, earns all 30 stars before purchasing upgrades, then exercises purchases, settings persistence, replay, retry, fragile failure and malformed saves. The focused browser check exercises the first guide with keyboard input, real touch events in a 390×844 emulated phone, pause/resume, sound and reduced motion. The full Level 1 touch route was built and cleared without keyboard input. Four desktop layouts were checked from 1024×768 through 1920×1080. The first-shift guide text and its background have a calculated contrast ratio of 8.57:1. The review sampled these controls and surfaces rather than auditing every color pair in the game.

The guide responds to real tile placement. It teaches the two exits, the effect of conveyor arrows and rotation, then leaves the remaining path to the player. Results distinguish the clear, accuracy, and each part of the optional goal. Personal bests and the dollar reward appear on the result. Intake holding and on-floor waiting have distinct HUD messages. The first quota countdown on Level 9 shows how many crates are still due.

Cargo sprite DOM nodes are reused between rendered frames. HUD text and progress bars update only when their values change. The production JavaScript is 59.13 kB uncompressed and 20.07 kB gzipped, per Vite. In the repeat sample after parcel-node reuse, the median was 33.3 ms and the 95th percentile was 33.5 ms across 105 intervals. The earlier sample was 33.3 ms median and 50.0 ms at the 95th percentile across 99 intervals. The short samples may vary with host load. See [browser performance and checks](../screenshots/phase-e-qa.json). This was a short headless Chrome sample of an active Level 10 run on one Windows host. Its measurements are not a device-wide frame-rate guarantee.

No external players or physical phones participated. Mobile input was verified on an emulated touch viewport. Human difficulty, enjoyment, and voluntary replay remain open questions for the [external playtest](PHASE-E-PLAYTEST.md).
