# Audit and proposed visual direction

## Audited source

Original: `C:\Users\lenovo\Desktop\SORTSHIFT` (read only throughout this task).
New project: `C:\Users\lenovo\Desktop\SORTSHIFT-V2`.

Read the game design document (including its precise Level 1 specification), technical architecture, simulation loop, grid model, conveyor/sorter interfaces, package state model, processing-machine state machine, level data, tests, texture generation and scene layout code. The architecture document contains both implemented ideas and proposed systems; it is not proof that every listed subsystem exists.

## Reuse decisions

| Area | Evidence / decision |
| --- | --- |
| SimulationEngine | Pure TypeScript with a 60 Hz accumulator, clamped frame deltas, event subscriptions and separate registries. Preserve for Phase C. |
| GridModel / ConveyorNode | Bounds, fixed tiles, directional admission and placement rules already tested. Preserve. |
| SorterNode | Compound shape/color match sends red cylinders to the configured side output; nonmatches go forward. Preserve. |
| PackageEntity | Explicit coordinate, progress, processing, queued, delivered and rejected states. Render from these in Phase C. |
| MachineNode | Sprayer and stamper processing delay and output backpressure are implemented and tested. Preserve but do not expose/integrate yet. |
| LevelData | Source of truth: 8×8, intake (1,1), docks (6,1)/(6,6), 2×2 blocked center, 20-item schedule, 60-second shift. Preserve. |
| Tests | 12 simulation tests, 7 machine tests, 1 full Level 1 solution. Copied unchanged and all passed. |
| Old visuals | Replace. Fixed 64 px tiles, origin (224,96), HUD coordinates at x=780 and y=595 create fixed-layout constraints. Do not copy the Phaser scene or generated textures. |

The running Level 1 test needs 11 conveyors plus one sorter: 3 upper-row conveyors and 8 lower-route conveyors. The design prose inconsistently counts 12/13 conveyors; actual code/tests govern implementation. The engine completes at 37.17 s in the existing test, rather than relying on the document's approximate 40-second prediction.

## Caveats for the integration phase

- Current tests verify repeatability, queuing, routing, transformations and a single complete Level 1 layout. They do not prove all arbitrary player networks correct.
- The documented alternating FIFO merge arbitration and zero-allocation pool are not established by the inspected implementation. Packages are allocated on spawn and routing iterates the package Map. Audit merge fairness before promising it.
- The simulation itself does not enforce the level clock/star lifecycle; the controller must own that boundary.
- Replacing/removing a tile occupied by a package needs an explicit controller policy before enabling live edits. The prototype has no active simulation occupants.
- Rendering must interpolate package state without mutating the core. Carry simulation events into cosmetic effects, not the other way around.
- DOM/SVG is the review renderer. It demonstrates resolution-independent assets and responsive composition without coupling this approval pass to Phaser. The SVG assets can be rasterized into a Phaser atlas or reused by an SVG renderer after approval. No renderer migration is claimed complete.

## Art direction: The Little Parcel Works

A warm, miniature industrial workshop with practical machinery and a friendly working rhythm. Colors: ink teal #192B2E, sage concrete #8C9B89, butter cream #E2C792, safety amber #F4B35E, dock mint #86B8A5 and terracotta #CE7E66. Cargo is distinguishable by shape, material and dock lettering, as well as color.

Use a slightly elevated orthographic view with shallow extruded front faces. Keep all 64 floor cells visible. Add readable silhouettes: raised intake hood, a cream sorter with a little screen and flipper arm, recessed lettered dock mouths, metal rollers with rails, and a central compressor replacing the old structural block visually while retaining its 2×2 exclusion area.

Secondary storytelling: power cabinet, inspection clipboard, tool drawers, pallet, plant, floor stencils, service pipes and overhead lamps. These occupy the margins and do not obstruct input cells. Hand-authored SVG symbols use gradients, bevels, small hardware, restrained shadows and consistent materials. No external/generated image was needed; all delivered art is original vector drawing.

Use real HTML controls and typography outside the floor. The hierarchy is title → factory → contract → tool dock. Keep diagnostic state out of the game-facing HUD. Label the prototype explicitly and do not show fake deliveries or scores.

## Scope of the approval prototype

- Interactive art and control review, with a pre-arranged route from the original Level 1 test.
- Placement/rotation/removal demonstrates interaction feedback, not game economy or budget rules.
- Moving packages are a staged loop. Layout editing pauses it; Reset restores it. Static targets are labeled as targets.
- Audio is optional, off by default, and limited to short UI taps.
- Reduced-motion preference starts the preview paused and disables fan CSS rotation.
- Small screens stack the scene, tools and panels; desktop keeps the scene and controls in the viewport.

## Visual QA and revisions

Actual Chrome captures were examined, not just generated. The first pass exposed desktop vertical overflow and a phone toolbar covering panel content. The viewport-fit pass bounds desktop height and places phone tools between the floor and panels. The lower corner was redrawn as a connected curved conveyor instead of two separated straight pieces.

Screenshots cover 1440×1000, 1366×768, 1024×768, 768×1024 and 390×844. The final browser checks verify no horizontal overflow, scene containment and desktop controls within the viewport. Narrow screens intentionally scroll vertically. Interaction checks exercise pause, grid toggle, placement, rotation, removal, protected docks, edited-loop guard, reset, inspector, help and speed. Additional checks cover keyboard tile navigation, reduced motion and touch placement.

This is an initial visual direction, not a claim of final commercial polish or full mobile playability. Review the palette, machine readability, board/HUD balance and animation feel before Phase C.

## After visual approval only

Connect `createLevel1Config` and `SimulationEngine` through a controller, preserve the original test suite, add occupancy-safe build commands, actual contract progress, fixed-step package rendering, win/retry lifecycle and sound feedback. Add transformation presentation only to the approved scope. No campaign, shop, advertisements or CrazyGames integration.
