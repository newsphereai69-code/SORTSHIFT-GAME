import { describe, it, expect, beforeEach } from 'vitest';
import {
  Direction,
  PackageColor,
  PackageShape
} from '../src/core/types';
import { SimulationEngine } from '../src/core/simulation/SimulationEngine';

describe('Phase 3 Functional Machines: Sprayers, Stampers, Chutes & Docks', () => {
  let sim: SimulationEngine;

  beforeEach(() => {
    sim = new SimulationEngine(8, 8);
  });

  it('transforms package color using Color Sprayer with processing delay', () => {
    // Chute (1, 1) -> Sprayer (2, 1) [Target: RED, 0.5s duration] -> Conveyor (3, 1) -> Dock (4, 1) [Requires RED BOX]
    sim.placeChute({ x: 1, y: 1 }, Direction.EAST, [
      { time: 0.0, shape: PackageShape.BOX, color: PackageColor.BROWN }
    ]);

    sim.placeSprayer({ x: 2, y: 1 }, Direction.EAST, PackageColor.RED, 0.5);
    sim.placeConveyor({ x: 3, y: 1 }, Direction.EAST, 2.0);
    sim.placeDock({ x: 4, y: 1 }, PackageShape.BOX, PackageColor.RED);

    let processedEventFired = false;
    sim.subscribe((e) => {
      if (e.type === 'MACHINE_PROCESSED') {
        processedEventFired = true;
        expect(e.data?.resultColor).toBe(PackageColor.RED);
      }
    });

    // Step 2.5 seconds (150 ticks)
    for (let i = 0; i < 150; i++) {
      sim.step(1 / 60);
    }

    expect(processedEventFired).toBe(true);
    const dock = sim.docks.get('4,1');
    expect(dock?.deliveredCount).toBe(1);
    expect(dock?.rejectedCount).toBe(0);
  });

  it('transforms package shape using Hydraulic Shape Stamper', () => {
    // Chute (1, 1) [Brown Box] -> Stamper (2, 1) [Target: CYLINDER, 0.6s duration] -> Conveyor (3, 1) -> Dock (4, 1) [Requires CYLINDER]
    sim.placeChute({ x: 1, y: 1 }, Direction.EAST, [
      { time: 0.0, shape: PackageShape.BOX, color: PackageColor.BROWN }
    ]);

    sim.placeStamper({ x: 2, y: 1 }, Direction.EAST, PackageShape.CYLINDER, 0.6);
    sim.placeConveyor({ x: 3, y: 1 }, Direction.EAST, 2.0);
    sim.placeDock({ x: 4, y: 1 }, PackageShape.CYLINDER, PackageColor.BROWN);

    let stampedEventFired = false;
    sim.subscribe((e) => {
      if (e.type === 'MACHINE_PROCESSED') {
        stampedEventFired = true;
        expect(e.data?.resultShape).toBe(PackageShape.CYLINDER);
      }
    });

    for (let i = 0; i < 150; i++) {
      sim.step(1 / 60);
    }

    expect(stampedEventFired).toBe(true);
    const dock = sim.docks.get('4,1');
    expect(dock?.deliveredCount).toBe(1);
  });

  it('applies backpressure and queues incoming packages when machine is processing', () => {
    // Chute (1, 1) emits 2 packages closely spaced (t=0.0s and t=0.2s)
    // Stamper takes 1.0s to process. Second package must wait at (1, 1) / entrance without clipping
    sim.placeChute({ x: 1, y: 1 }, Direction.EAST, [
      { time: 0.0, shape: PackageShape.BOX, color: PackageColor.BROWN },
      { time: 0.2, shape: PackageShape.BOX, color: PackageColor.BROWN }
    ]);
    sim.placeConveyor({ x: 2, y: 1 }, Direction.EAST, 2.0);
    sim.placeStamper({ x: 3, y: 1 }, Direction.EAST, PackageShape.CYLINDER, 1.0);
    sim.placeConveyor({ x: 4, y: 1 }, Direction.EAST, 2.0);
    sim.placeDock({ x: 5, y: 1 }, PackageShape.CYLINDER, PackageColor.BROWN);

    // Step to t = 1.5s (90 ticks): P1 reached Stamper (3,1) and is PROCESSING. P2 reached (2,1) and is QUEUED
    for (let i = 0; i < 90; i++) {
      sim.step(1 / 60);
    }

    const packages = Array.from(sim.packages.values());
    expect(packages.length).toBe(2);

    const p1 = packages[0];
    const p2 = packages[1];

    expect(p1.targetCoord).toEqual({ x: 3, y: 1 });
    expect(p1.state).toBe('PROCESSING');

    expect(p2.targetCoord).toEqual({ x: 2, y: 1 });
    expect(p2.isBlocked).toBe(true);

    // Let simulation run to completion
    for (let i = 0; i < 240; i++) {
      sim.step(1 / 60);
    }

    const dock = sim.docks.get('5,1');
    expect(dock?.deliveredCount).toBe(2);
  });

  it('holds finished package in machine when output belt is blocked (output backpressure)', () => {
    // Chute (1, 1) -> Sprayer (2, 1) -> Conveyor (3, 1) with blocked target
    sim.placeChute({ x: 1, y: 1 }, Direction.EAST, [
      { time: 0.0, shape: PackageShape.BOX, color: PackageColor.BROWN }
    ]);
    sim.placeSprayer({ x: 2, y: 1 }, Direction.EAST, PackageColor.RED, 0.4);
    sim.placeObstacle({ x: 3, y: 1 }); // Obstacle blocks sprayer exit!

    for (let i = 0; i < 120; i++) {
      sim.step(1 / 60);
    }

    const machine = sim.machines.get('2,1');
    expect(machine?.state).toBe('WAITING_FOR_OUTPUT');

    const pkg = Array.from(sim.packages.values())[0];
    expect(pkg.color).toBe(PackageColor.RED); // Transformed, but held inside machine!
  });

  it('rejects invalid machine placement over obstacles and protected tiles', () => {
    sim.placeObstacle({ x: 3, y: 3 });
    const success = sim.placeSprayer({ x: 3, y: 3 }, Direction.EAST, PackageColor.RED);
    expect(success).toBe(false);

    sim.placeDock({ x: 5, y: 5 });
    const stamperSuccess = sim.placeStamper({ x: 5, y: 5 }, Direction.EAST, PackageShape.CYLINDER);
    expect(stamperSuccess).toBe(false);
  });

  it('guarantees zero package duplication and zero unexplained loss across multi-machine pipeline', () => {
    // 5 packages through Chute -> Sprayer -> Stamper -> Sorter -> Dock A / B
    const spawnCount = 6;
    const schedule = [];
    for (let i = 0; i < spawnCount; i++) {
      schedule.push({
        time: i * 1.5,
        shape: PackageShape.BOX,
        color: PackageColor.BROWN
      });
    }

    sim.placeChute({ x: 0, y: 0 }, Direction.EAST, schedule);
    sim.placeSprayer({ x: 1, y: 0 }, Direction.EAST, PackageColor.RED, 0.3);
    sim.placeStamper({ x: 2, y: 0 }, Direction.EAST, PackageShape.CYLINDER, 0.3);
    sim.placeConveyor({ x: 3, y: 0 }, Direction.EAST, 2.0);
    sim.placeDock({ x: 4, y: 0 }, PackageShape.CYLINDER, PackageColor.RED);

    // Run until all packages should be delivered
    for (let i = 0; i < 720; i++) { // 12 seconds
      sim.step(1 / 60);
    }

    const dock = sim.docks.get('4,0');
    expect(dock?.deliveredCount).toBe(spawnCount);
    expect(dock?.rejectedCount).toBe(0);

    // INVARIANT: every spawned package is accounted for
    const activePackages = Array.from(sim.packages.values()).filter(
      p => p.state !== 'DELIVERED' && p.state !== 'REJECTED'
    );
    expect(activePackages.length).toBe(0);
  });

  it('re-runs identical multi-machine simulation with 100% bitwise determinism', () => {
    function run() {
      const s = new SimulationEngine(8, 8);
      s.placeChute({ x: 1, y: 1 }, Direction.EAST, [
        { time: 0.0, shape: PackageShape.BOX, color: PackageColor.BROWN },
        { time: 1.0, shape: PackageShape.BOX, color: PackageColor.BROWN }
      ]);
      s.placeSprayer({ x: 2, y: 1 }, Direction.EAST, PackageColor.RED, 0.4);
      s.placeStamper({ x: 3, y: 1 }, Direction.EAST, PackageShape.CYLINDER, 0.4);
      s.placeConveyor({ x: 4, y: 1 }, Direction.EAST, 2.0);
      s.placeDock({ x: 5, y: 1 }, PackageShape.CYLINDER, PackageColor.RED);

      for (let i = 0; i < 300; i++) {
        s.step(1 / 60);
      }

      return {
        time: s.simulationTime,
        dock: s.docks.get('5,1')?.deliveredCount,
        packages: Array.from(s.packages.values()).map(p => ({
          id: p.id,
          shape: p.shape,
          color: p.color,
          x: p.currentCoord.x,
          y: p.currentCoord.y,
          progress: p.progress
        }))
      };
    }

    const run1 = run();
    const run2 = run();
    expect(run1).toEqual(run2);
  });
});
