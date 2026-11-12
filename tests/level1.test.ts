import { describe, it, expect } from 'vitest';
import { Direction, PackageShape, PackageColor } from '../src/core/types';
import { SimulationEngine } from '../src/core/simulation/SimulationEngine';
import { createLevel1Config } from '../src/core/level/LevelData';

describe('Level 1: First Day on the Line End-to-End Solvability Test', () => {
  it('solves Level 1 with 3 stars (20/20 delivered, 0 errors, within 50s limit)', () => {
    const config = createLevel1Config();
    const sim = new SimulationEngine(config.width, config.height);

    // Place pre-existing obstacles
    for (const obs of config.obstacles) {
      sim.placeObstacle(obs);
    }

    // Place Chute
    sim.placeChute(config.chute.coord, config.chute.direction, config.chute.schedule);

    // Place Docks
    for (const dock of config.docks) {
      sim.placeDock(dock.coord, dock.acceptedShape, dock.acceptedColor);
    }

    // --- Player Solution Layout ---
    // 1. Sorter at (2, 1) facing East, Diverting South for Red Cylinders
    sim.placeSorter({ x: 2, y: 1 }, Direction.EAST, Direction.SOUTH, {
      shape: PackageShape.CYLINDER,
      color: PackageColor.RED
    });

    // 2. Path A (Brown Crates): straight East along row 1: (3,1) -> (4,1) -> (5,1)
    sim.placeConveyor({ x: 3, y: 1 }, Direction.EAST, 2.0);
    sim.placeConveyor({ x: 4, y: 1 }, Direction.EAST, 2.0);
    sim.placeConveyor({ x: 5, y: 1 }, Direction.EAST, 2.0);
    // Dock A is at (6, 1)

    // 3. Path B (Red Cylinders): South down column 2: (2,2) -> (2,3) -> (2,4) -> (2,5)
    sim.placeConveyor({ x: 2, y: 2 }, Direction.SOUTH, 2.0);
    sim.placeConveyor({ x: 2, y: 3 }, Direction.SOUTH, 2.0);
    sim.placeConveyor({ x: 2, y: 4 }, Direction.SOUTH, 2.0);
    sim.placeConveyor({ x: 2, y: 5 }, Direction.SOUTH, 2.0);

    // Corner at (2,6) turns East along row 6: (2,6) -> (3,6) -> (4,6) -> (5,6)
    sim.placeConveyor({ x: 2, y: 6 }, Direction.EAST, 2.0);
    sim.placeConveyor({ x: 3, y: 6 }, Direction.EAST, 2.0);
    sim.placeConveyor({ x: 4, y: 6 }, Direction.EAST, 2.0);
    sim.placeConveyor({ x: 5, y: 6 }, Direction.EAST, 2.0);
    // Dock B is at (6, 6)

    let totalDelivered = 0;
    let totalRejected = 0;
    let finishTime = 0;

    sim.subscribe((e) => {
      if (e.type === 'PACKAGE_DELIVERED') {
        totalDelivered++;
        if (totalDelivered === 20) {
          finishTime = sim.simulationTime;
        }
      } else if (e.type === 'PACKAGE_REJECTED') {
        totalRejected++;
      }
    });

    // Step simulation up to the 60.0s shift limit (3600 ticks at 60Hz)
    const ticks = Math.round(config.shiftDuration * 60);
    for (let i = 0; i < ticks; i++) {
      sim.step(1 / 60);
      if (totalDelivered === 20) break;
    }

    // Check Results
    expect(totalDelivered).toBe(20);
    expect(totalRejected).toBe(0);

    const dockA = sim.docks.get('6,1');
    const dockB = sim.docks.get('6,6');
    expect(dockA?.deliveredCount).toBe(10);
    expect(dockB?.deliveredCount).toBe(10);

    // 3-Star threshold check: must be completed in under 50.0 seconds!
    expect(finishTime).toBeGreaterThan(0);
    expect(finishTime).toBeLessThan(config.starGoals.threeStarTimeLimit);

    console.log(`[Level 1 Test] All 20 packages delivered successfully in ${finishTime.toFixed(2)}s (3-Star limit: ${config.starGoals.threeStarTimeLimit}s)!`);
  });
});
