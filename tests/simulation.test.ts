import { describe, it, expect, beforeEach } from 'vitest';
import {
  Direction,
  PackageColor,
  PackageShape,
  TileType,
  areCoordsEqual
} from '../src/core/types';
import { GridModel } from '../src/core/grid/GridModel';
import { ConveyorNode } from '../src/core/conveyor/ConveyorNode';
import { SimulationEngine } from '../src/core/simulation/SimulationEngine';

describe('A. Grid Boundaries & Placements', () => {
  let grid: GridModel;

  beforeEach(() => {
    grid = new GridModel(8, 8);
  });

  it('correctly reports bounds for valid and invalid coordinates', () => {
    expect(grid.isInBounds({ x: 0, y: 0 })).toBe(true);
    expect(grid.isInBounds({ x: 7, y: 7 })).toBe(true);
    expect(grid.isInBounds({ x: 3, y: 4 })).toBe(true);

    expect(grid.isInBounds({ x: -1, y: 0 })).toBe(false);
    expect(grid.isInBounds({ x: 0, y: -1 })).toBe(false);
    expect(grid.isInBounds({ x: 8, y: 7 })).toBe(false);
    expect(grid.isInBounds({ x: 7, y: 8 })).toBe(false);
  });

  it('rejects placement outside grid bounds', () => {
    const success = grid.setTile({ x: 10, y: 10 }, TileType.CONVEYOR);
    expect(success).toBe(false);
  });

  it('rejects demolition of fixed obstacles', () => {
    grid.setTile({ x: 3, y: 3 }, TileType.OBSTACLE);
    const clearResult = grid.clearTile({ x: 3, y: 3 });
    expect(clearResult).toBe(false);
    expect(grid.getTile({ x: 3, y: 3 })?.type).toBe(TileType.OBSTACLE);
  });

  it('allows placing, querying, and demolishing player conveyors', () => {
    expect(grid.isBuildable({ x: 2, y: 2 })).toBe(true);
    expect(grid.setTile({ x: 2, y: 2 }, TileType.CONVEYOR)).toBe(true);
    expect(grid.isBuildable({ x: 2, y: 2 })).toBe(false);
    expect(grid.isOccupied({ x: 2, y: 2 })).toBe(true);

    expect(grid.clearTile({ x: 2, y: 2 })).toBe(true);
    expect(grid.isBuildable({ x: 2, y: 2 })).toBe(true);
  });
});

describe('B. Conveyor Connections & Directionality', () => {
  it('computes correct target coordinates for all cardinal directions', () => {
    const northNode = new ConveyorNode({ coord: { x: 2, y: 2 }, direction: Direction.NORTH });
    expect(northNode.getTargetCoord()).toEqual({ x: 2, y: 1 });

    const eastNode = new ConveyorNode({ coord: { x: 2, y: 2 }, direction: Direction.EAST });
    expect(eastNode.getTargetCoord()).toEqual({ x: 3, y: 2 });

    const southNode = new ConveyorNode({ coord: { x: 2, y: 2 }, direction: Direction.SOUTH });
    expect(southNode.getTargetCoord()).toEqual({ x: 2, y: 3 });

    const westNode = new ConveyorNode({ coord: { x: 2, y: 2 }, direction: Direction.WEST });
    expect(westNode.getTargetCoord()).toEqual({ x: 1, y: 2 });
  });

  it('rejects head-on collisions while accepting orthogonal and tail feeds', () => {
    const belt = new ConveyorNode({ coord: { x: 2, y: 2 }, direction: Direction.EAST });
    // Flow is East. Package moving East (tail feed) -> ACCEPT
    expect(belt.canAcceptTravelDirection(Direction.EAST)).toBe(true);
    // Package moving West (head-on into Eastward belt) -> REJECT
    expect(belt.canAcceptTravelDirection(Direction.WEST)).toBe(false);
    // Orthogonal side merges (South or North heading) -> ACCEPT
    expect(belt.canAcceptTravelDirection(Direction.NORTH)).toBe(true);
    expect(belt.canAcceptTravelDirection(Direction.SOUTH)).toBe(true);
  });
});

describe('C. Simulation Package Movement & Delivery', () => {
  let sim: SimulationEngine;

  beforeEach(() => {
    sim = new SimulationEngine(8, 8);
  });

  it('moves package along a straight conveyor line and delivers to dock', () => {
    // Chute at (1, 1) -> (2, 1) -> (3, 1) -> Dock at (4, 1)
    sim.placeChute({ x: 1, y: 1 }, Direction.EAST, [
      { time: 0.0, shape: PackageShape.BOX, color: PackageColor.BROWN }
    ]);
    sim.placeConveyor({ x: 2, y: 1 }, Direction.EAST, 2.0);
    sim.placeConveyor({ x: 3, y: 1 }, Direction.EAST, 2.0);
    sim.placeDock({ x: 4, y: 1 }, PackageShape.BOX, PackageColor.BROWN);

    const deliveredEvents: any[] = [];
    sim.subscribe((e) => {
      if (e.type === 'PACKAGE_DELIVERED') deliveredEvents.push(e);
    });

    // Step simulation for 3 seconds (180 ticks at 60 Hz)
    for (let i = 0; i < 180; i++) {
      sim.step(1 / 60);
    }

    expect(deliveredEvents.length).toBe(1);
    expect(deliveredEvents[0].package.id).toBe('pkg_1');
    const dock = sim.docks.get('4,1');
    expect(dock?.deliveredCount).toBe(1);
    expect(dock?.rejectedCount).toBe(0);
  });

  it('rejects package with incorrect color or shape at dock', () => {
    sim.placeChute({ x: 1, y: 1 }, Direction.EAST, [
      { time: 0.0, shape: PackageShape.CYLINDER, color: PackageColor.RED }
    ]);
    sim.placeConveyor({ x: 2, y: 1 }, Direction.EAST, 2.0);
    sim.placeDock({ x: 3, y: 1 }, PackageShape.BOX, PackageColor.BROWN); // Only accepts Brown Box!

    const rejectedEvents: any[] = [];
    sim.subscribe((e) => {
      if (e.type === 'PACKAGE_REJECTED') rejectedEvents.push(e);
    });

    for (let i = 0; i < 120; i++) {
      sim.step(1 / 60);
    }

    expect(rejectedEvents.length).toBe(1);
    const dock = sim.docks.get('3,1');
    expect(dock?.rejectedCount).toBe(1);
    expect(dock?.deliveredCount).toBe(0);
  });
});

describe('D. Queueing & Collision Prevention (No Overlapping)', () => {
  it('queues trailing package when lead conveyor is blocked and unblocks when free', () => {
    const sim = new SimulationEngine(8, 8);
    // Chute at (1, 1), Conveyor at (2, 1), Conveyor at (3, 1) (ends abruptly without exit)
    sim.placeChute({ x: 1, y: 1 }, Direction.EAST, [
      { time: 0.0, shape: PackageShape.BOX, color: PackageColor.BROWN },
      { time: 0.5, shape: PackageShape.BOX, color: PackageColor.BROWN }
    ]);
    sim.placeConveyor({ x: 2, y: 1 }, Direction.EAST, 2.0);
    sim.placeConveyor({ x: 3, y: 1 }, Direction.EAST, 2.0);
    // (4, 1) is empty, so package at (3, 1) will stall and block

    // Run until first package reaches (3, 1) and second queues at (2, 1)
    for (let i = 0; i < 180; i++) {
      sim.step(1 / 60);
    }

    const packages = Array.from(sim.packages.values());
    expect(packages.length).toBe(2);

    const p1 = packages[0];
    const p2 = packages[1];

    // Both packages must be blocked at different tiles
    expect(p1.isBlocked).toBe(true);
    expect(p1.targetCoord).toEqual({ x: 3, y: 1 });

    expect(p2.isBlocked).toBe(true);
    expect(p2.targetCoord).toEqual({ x: 2, y: 1 });

    // STRICT INVARIANT: packages do NOT occupy the same coordinate
    expect(areCoordsEqual(p1.targetCoord, p2.targetCoord)).toBe(false);

    // Now place a dock at (4, 1) to open the bottleneck
    sim.placeDock({ x: 4, y: 1 }, PackageShape.BOX, PackageColor.BROWN);

    // Step further: p1 should deliver, p2 should advance to (3, 1) then deliver
    for (let i = 0; i < 180; i++) {
      sim.step(1 / 60);
    }

    const dock = sim.docks.get('4,1');
    expect(dock?.deliveredCount).toBe(2);
  });
});

describe('E. Smart Sorter Logic', () => {
  it('correctly sorts brown boxes forward and red cylinders to the right', () => {
    const sim = new SimulationEngine(8, 8);
    // Chute at (1, 1) -> Sorter at (2, 1)
    // Forward (East) -> Conveyor at (3, 1) -> Dock A at (4, 1)
    // Divert (South) -> Conveyor at (2, 2) -> Dock B at (2, 3)
    sim.placeChute({ x: 1, y: 1 }, Direction.EAST, [
      { time: 0.0, shape: PackageShape.BOX, color: PackageColor.BROWN },
      { time: 1.0, shape: PackageShape.CYLINDER, color: PackageColor.RED }
    ]);

    sim.placeSorter({ x: 2, y: 1 }, Direction.EAST, Direction.SOUTH, {
      shape: PackageShape.CYLINDER,
      color: PackageColor.RED
    });

    sim.placeConveyor({ x: 3, y: 1 }, Direction.EAST, 2.0);
    sim.placeDock({ x: 4, y: 1 }, PackageShape.BOX, PackageColor.BROWN);

    sim.placeConveyor({ x: 2, y: 2 }, Direction.SOUTH, 2.0);
    sim.placeDock({ x: 2, y: 3 }, PackageShape.CYLINDER, PackageColor.RED);

    for (let i = 0; i < 240; i++) {
      sim.step(1 / 60);
    }

    const dockA = sim.docks.get('4,1');
    const dockB = sim.docks.get('2,3');

    expect(dockA?.deliveredCount).toBe(1);
    expect(dockA?.rejectedCount).toBe(0);

    expect(dockB?.deliveredCount).toBe(1);
    expect(dockB?.rejectedCount).toBe(0);
  });
});

describe('F. Determinism & Framerate Independence', () => {
  it('produces identical state over 600 ticks across independent runs', () => {
    function runSimulation() {
      const sim = new SimulationEngine(8, 8);
      sim.placeChute({ x: 1, y: 1 }, Direction.EAST, [
        { time: 0.0, shape: PackageShape.BOX, color: PackageColor.BROWN },
        { time: 0.5, shape: PackageShape.CYLINDER, color: PackageColor.RED },
        { time: 1.0, shape: PackageShape.BOX, color: PackageColor.BROWN }
      ]);
      sim.placeSorter({ x: 2, y: 1 }, Direction.EAST, Direction.SOUTH);
      sim.placeConveyor({ x: 3, y: 1 }, Direction.EAST, 2.0);
      sim.placeConveyor({ x: 2, y: 2 }, Direction.SOUTH, 2.0);
      sim.placeDock({ x: 4, y: 1 }, PackageShape.BOX, PackageColor.BROWN);
      sim.placeDock({ x: 2, y: 3 }, PackageShape.CYLINDER, PackageColor.RED);

      for (let i = 0; i < 600; i++) {
        sim.step(1 / 60);
      }

      return {
        time: sim.simulationTime,
        dockA: sim.docks.get('4,1')?.deliveredCount,
        dockB: sim.docks.get('2,3')?.deliveredCount,
        packages: Array.from(sim.packages.values()).map(p => ({
          id: p.id,
          state: p.state,
          x: p.currentCoord.x,
          y: p.currentCoord.y,
          progress: p.progress
        }))
      };
    }

    const run1 = runSimulation();
    const run2 = runSimulation();

    expect(run1).toEqual(run2);
  });

  it('executes identical number of simulation ticks regardless of render delta times', () => {
    const simA = new SimulationEngine(8, 8);
    const simB = new SimulationEngine(8, 8);

    // simA updated at simulated 60 FPS (delta = 1/60s = 0.01666s per frame)
    for (let i = 0; i < 60; i++) {
      simA.update(1 / 60);
    }

    // simB updated at simulated 15 FPS (delta = 1/15s = 0.06666s per frame, lagging display)
    for (let i = 0; i < 15; i++) {
      simB.update(1 / 15);
    }

    // Both should have progressed simulation time by exactly 1.0 second
    expect(Math.abs(simA.simulationTime - 1.0)).toBeLessThan(0.0001);
    expect(Math.abs(simB.simulationTime - 1.0)).toBeLessThan(0.0001);
  });
});
