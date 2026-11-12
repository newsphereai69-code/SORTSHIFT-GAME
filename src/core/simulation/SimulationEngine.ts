import {
  Direction,
  GridCoord,
  PackageColor,
  PackageShape,
  TileType,
  areCoordsEqual,
  getNeighborCoord
} from '../types';
import { GridModel } from '../grid/GridModel';
import { ConveyorNode } from '../conveyor/ConveyorNode';
import { SorterNode } from '../sorter/SorterNode';
import { MachineNode } from '../machine/MachineNode';
import { PackageEntity } from '../package/PackageEntity';

export interface ChuteSpawnEvent {
  time: number;
  fragile?: boolean;
  shape: PackageShape;
  color: PackageColor;
}

export interface ChuteDefinition {
  coord: GridCoord;
  direction: Direction;
  schedule: ChuteSpawnEvent[];
}

export interface DockDefinition {
  coord: GridCoord;
  acceptedShape?: PackageShape;
  acceptedColor?: PackageColor;
  deliveredCount: number;
  rejectedCount: number;
}

export type SimulationEventListener = (event: {
  type: string;
  package?: PackageEntity;
  data?: any;
}) => void;

export class SimulationEngine {
  readonly grid: GridModel;
  readonly conveyors: Map<string, ConveyorNode>;
  readonly sorters: Map<string, SorterNode>;
  readonly machines: Map<string, MachineNode>;
  readonly chutes: Map<string, ChuteDefinition>;
  readonly docks: Map<string, DockDefinition>;
  readonly packages: Map<string, PackageEntity>;

  public simulationTime: number = 0;
  public fixedTimeStep: number = 1 / 60; // 60 Hz
  private accumulator: number = 0;
  private nextPackageIndex: number = 1;
  private chuteNextSpawnIndex: Map<string, number> = new Map();
  public chuteBlockedMap: Map<string, boolean> = new Map();

  private eventListeners: SimulationEventListener[] = [];

  constructor(width: number = 8, height: number = 8) {
    this.grid = new GridModel(width, height);
    this.conveyors = new Map();
    this.sorters = new Map();
    this.machines = new Map();
    this.chutes = new Map();
    this.docks = new Map();
    this.packages = new Map();
  }

  public subscribe(listener: SimulationEventListener): () => void {
    this.eventListeners.push(listener);
    return () => {
      const idx = this.eventListeners.indexOf(listener);
      if (idx !== -1) this.eventListeners.splice(idx, 1);
    };
  }

  private emit(type: string, pkg?: PackageEntity, data?: any): void {
    for (const listener of this.eventListeners) {
      listener({ type, package: pkg, data });
    }
  }

  // --- Grid and Entity Placement ---

  public placeObstacle(coord: GridCoord): boolean {
    if (!this.grid.isInBounds(coord)) return false;
    const current = this.grid.getTile(coord);
    if (current && current.type !== TileType.EMPTY) return false;
    return this.grid.setTile(coord, TileType.OBSTACLE);
  }

  public placeChute(coord: GridCoord, direction: Direction, schedule: ChuteSpawnEvent[]): boolean {
    if (!this.grid.isInBounds(coord)) return false;
    const current = this.grid.getTile(coord);
    if (current && current.type !== TileType.EMPTY) return false;

    const key = this.grid.getKey(coord);
    this.chutes.set(key, { coord: { ...coord }, direction, schedule: [...schedule] });
    this.chuteNextSpawnIndex.set(key, 0);
    return this.grid.setTile(coord, TileType.CHUTE);
  }

  public placeDock(coord: GridCoord, acceptedShape?: PackageShape, acceptedColor?: PackageColor): boolean {
    if (!this.grid.isInBounds(coord)) return false;
    const current = this.grid.getTile(coord);
    if (current && current.type !== TileType.EMPTY) return false;

    const key = this.grid.getKey(coord);
    this.docks.set(key, {
      coord: { ...coord },
      acceptedShape,
      acceptedColor,
      deliveredCount: 0,
      rejectedCount: 0
    });
    return this.grid.setTile(coord, TileType.DOCK);
  }

  public placeConveyor(coord: GridCoord, direction: Direction, speed: number = 2.0, padded = false): boolean {
    if (!this.grid.isInBounds(coord)) return false;
    const tile = this.grid.getTile(coord);
    if (!tile) return false;

    // Only allow placing on EMPTY or replacing an existing player CONVEYOR
    if (tile.type !== TileType.EMPTY && tile.type !== TileType.CONVEYOR) {
      return false; // Cannot place on Obstacle, Chute, Dock, etc.
    }

    const key = this.grid.getKey(coord);
    this.conveyors.set(key, new ConveyorNode({ coord, direction, speed }));
    this.grid.setTile(coord, TileType.CONVEYOR, { direction, speed, padded });
    return true;
  }

  public placeSorter(coord: GridCoord, forwardDirection: Direction, divertDirection?: Direction, filter?: { shape?: PackageShape; color?: PackageColor }): boolean {
    if (!this.grid.isInBounds(coord)) return false;
    const tile = this.grid.getTile(coord);
    if (!tile) return false;

    if (tile.type !== TileType.EMPTY && tile.type !== TileType.CONVEYOR && tile.type !== TileType.SORTER) {
      return false;
    }

    const key = this.grid.getKey(coord);
    // Remove conveyor if replacing conveyor
    this.conveyors.delete(key);
    this.machines.delete(key);

    const sorter = new SorterNode({ coord, forwardDirection, divertDirection, filter });
    this.sorters.set(key, sorter);
    this.grid.setTile(coord, TileType.SORTER, {
      forwardDirection: sorter.forwardDirection,
      divertDirection: sorter.divertDirection,
      filter: sorter.filter
    });
    return true;
  }

  public placeSprayer(
    coord: GridCoord,
    direction: Direction,
    targetColor: PackageColor = PackageColor.RED,
    duration: number = 0.5
  ): boolean {
    if (!this.grid.isInBounds(coord)) return false;
    const tile = this.grid.getTile(coord);
    if (!tile) return false;

    if (
      tile.type !== TileType.EMPTY &&
      tile.type !== TileType.CONVEYOR &&
      tile.type !== TileType.SORTER &&
      tile.type !== TileType.SPRAYER &&
      tile.type !== TileType.STAMPER
    ) {
      return false;
    }

    const key = this.grid.getKey(coord);
    this.conveyors.delete(key);
    this.sorters.delete(key);

    const machine = new MachineNode({
      kind: 'SPRAYER',
      coord,
      direction,
      targetColor,
      processingDuration: duration
    });
    this.machines.set(key, machine);
    this.grid.setTile(coord, TileType.SPRAYER, { direction, targetColor, duration });
    return true;
  }

  public placeStamper(
    coord: GridCoord,
    direction: Direction,
    targetShape: PackageShape = PackageShape.CYLINDER,
    duration: number = 0.6
  ): boolean {
    if (!this.grid.isInBounds(coord)) return false;
    const tile = this.grid.getTile(coord);
    if (!tile) return false;

    if (
      tile.type !== TileType.EMPTY &&
      tile.type !== TileType.CONVEYOR &&
      tile.type !== TileType.SORTER &&
      tile.type !== TileType.SPRAYER &&
      tile.type !== TileType.STAMPER
    ) {
      return false;
    }

    const key = this.grid.getKey(coord);
    this.conveyors.delete(key);
    this.sorters.delete(key);

    const machine = new MachineNode({
      kind: 'STAMPER',
      coord,
      direction,
      targetShape,
      processingDuration: duration
    });
    this.machines.set(key, machine);
    this.grid.setTile(coord, TileType.STAMPER, { direction, targetShape, duration });
    return true;
  }

  public removeTile(coord: GridCoord): boolean {
    if (!this.grid.isInBounds(coord)) return false;
    const tile = this.grid.getTile(coord);
    if (!tile) return false;

    // Only player-removable tiles: CONVEYOR, SORTER, SPRAYER, STAMPER
    if (
      tile.type !== TileType.CONVEYOR &&
      tile.type !== TileType.SORTER &&
      tile.type !== TileType.SPRAYER &&
      tile.type !== TileType.STAMPER
    ) {
      return false;
    }

    const key = this.grid.getKey(coord);
    this.conveyors.delete(key);
    this.sorters.delete(key);
    this.machines.delete(key);
    this.grid.clearTile(coord);
    return true;
  }

  // --- Spatial Queries & Tile Occupancy ---

  /**
   * Checks whether a package is occupying or moving toward the given tile coordinate
   */
  public isTileOccupiedByPackage(coord: GridCoord, ignorePackageId?: string): boolean {
    for (const pkg of this.packages.values()) {
      if (pkg.id === ignorePackageId) continue;
      if (pkg.state === 'DELIVERED' || pkg.state === 'REJECTED') continue;

      // If package has reached target or is at current
      if (areCoordsEqual(pkg.targetCoord, coord)) {
        return true;
      }
      // If package is still leaving currentCoord (progress < 0.5), currentCoord is also occupied
      if (areCoordsEqual(pkg.currentCoord, coord) && pkg.progress < 0.5) {
        return true;
      }
    }
    return false;
  }

  /**
   * Determine whether a package can legally move to nextCoord
   */
  public canAcceptPackageAt(nextCoord: GridCoord, comingFromDir: Direction, ignorePackageId?: string): boolean {
    if (!this.grid.isInBounds(nextCoord)) {
      return false;
    }

    const tile = this.grid.getTile(nextCoord);
    if (!tile) return false;

    // Delivery Docks accept incoming packages
    if (tile.type === TileType.DOCK) {
      return !this.isTileOccupiedByPackage(nextCoord, ignorePackageId);
    }

    // Conveyors accept incoming packages if not a head-on collision
    if (tile.type === TileType.CONVEYOR) {
      const key = this.grid.getKey(nextCoord);
      const conveyor = this.conveyors.get(key);
      if (!conveyor) return false;
      if (!conveyor.canAcceptTravelDirection(comingFromDir)) return false;
      return !this.isTileOccupiedByPackage(nextCoord, ignorePackageId);
    }

    // Sorters take cargo through the rear inlet.
    if (tile.type === TileType.SORTER) {
      return this.sorters.get(this.grid.getKey(nextCoord))?.forwardDirection === comingFromDir && !this.isTileOccupiedByPackage(nextCoord, ignorePackageId);
    }

    // Sprayers and Stampers accept incoming packages if available
    if (tile.type === TileType.SPRAYER || tile.type === TileType.STAMPER) {
      const key = this.grid.getKey(nextCoord);
      const machine = this.machines.get(key);
      if (!machine) return false;
      if (!machine.canAcceptTravelDirection(comingFromDir)) return false;
      if (!machine.isAvailable()) return false;
      return !this.isTileOccupiedByPackage(nextCoord, ignorePackageId);
    }

    // All other tiles (EMPTY, OBSTACLE, CHUTE) do not accept incoming packages
    return false;
  }

  // --- Simulation Stepping & Fixed-Time Accrual ---

  public update(realDeltaSeconds: number): void {
    // Clamp delta to avoid spiral-of-death on large background pauses
    const clampedDelta = Math.min(realDeltaSeconds, 0.25);
    this.accumulator += clampedDelta;

    while (this.accumulator >= this.fixedTimeStep) {
      this.step(this.fixedTimeStep);
      this.accumulator -= this.fixedTimeStep;
    }
  }

  public getInterpolationAlpha(): number {
    return this.accumulator / this.fixedTimeStep;
  }

  public step(dt: number): void {
    this.simulationTime += dt;

    // 1. Process active machines (Sprayers & Stampers)
    this.processMachines(dt);

    // 2. Check Chute Spawns
    this.processChutes();

    // 3. Advance all moving packages
    this.advancePackages(dt);

    // 4. Resolve package transitions and arrivals
    this.resolvePackageRouting();
  }

  private processMachines(dt: number): void {
    for (const machine of this.machines.values()) {
      if (machine.state === 'PROCESSING') {
        const finished = machine.tick(dt);
        if (finished) {
          const pkg = machine.currentPackageId ? this.packages.get(machine.currentPackageId) : null;
          if (pkg) {
            if (machine.kind === 'SPRAYER' && machine.targetColor !== undefined) {
              pkg.setColor(machine.targetColor);
            } else if (machine.kind === 'STAMPER' && machine.targetShape !== undefined) {
              pkg.setShape(machine.targetShape);
            }
            this.emit('MACHINE_PROCESSED', pkg, {
              kind: machine.kind,
              coord: machine.coord,
              resultColor: pkg.color,
              resultShape: pkg.shape
            });
          }
        }
      }

      // Check if machine is waiting to output its finished package
      if (machine.state === 'WAITING_FOR_OUTPUT') {
        const nextCoord = machine.getTargetCoord();
        if (this.canAcceptPackageAt(nextCoord, machine.direction, machine.currentPackageId ?? undefined)) {
          const pkg = machine.currentPackageId ? this.packages.get(machine.currentPackageId) : null;
          if (pkg) {
            pkg.setInTransit(nextCoord);
            this.emit('PACKAGE_MOVED', pkg, { from: machine.coord, to: nextCoord });
          }
          machine.clearPackage();
        }
      }
    }
  }

  private processChutes(): void {
    for (const [key, chute] of this.chutes.entries()) {
      const nextIndex = this.chuteNextSpawnIndex.get(key) ?? 0;
      if (nextIndex >= chute.schedule.length) {
        if (this.chuteBlockedMap.get(key)) {
          this.chuteBlockedMap.set(key, false);
          this.emit('CHUTE_UNBLOCKED', undefined, { chuteCoord: chute.coord });
        }
        continue;
      }

      const scheduledItem = chute.schedule[nextIndex];
      if (this.simulationTime >= scheduledItem.time) {
        // Target tile is the tile in front of the chute
        const targetCoord = getNeighborCoord(chute.coord, chute.direction);

        // Check if target tile can accept the package
        if (this.canAcceptPackageAt(targetCoord, chute.direction)) {
          if (this.chuteBlockedMap.get(key)) {
            this.chuteBlockedMap.set(key, false);
            this.emit('CHUTE_UNBLOCKED', undefined, { chuteCoord: chute.coord });
          }

          const pkgId = `pkg_${this.nextPackageIndex++}`;
          const pkg = new PackageEntity({
            id: pkgId,
            shape: scheduledItem.shape,
            color: scheduledItem.color,
            spawnCoord: chute.coord, fragile: scheduledItem.fragile
          });
          pkg.setInTransit(targetCoord);
          this.packages.set(pkgId, pkg);
          this.chuteNextSpawnIndex.set(key, nextIndex + 1);

          this.emit('PACKAGE_SPAWNED', pkg, { chuteCoord: chute.coord });
        } else {
          // If target tile is blocked, the chute holds the spawn and signals blocked
          if (!this.chuteBlockedMap.get(key)) {
            this.chuteBlockedMap.set(key, true);
            this.emit('CHUTE_BLOCKED', undefined, { chuteCoord: chute.coord });
          }
        }
      }
    }
  }

  private advancePackages(dt: number): void {
    for (const pkg of this.packages.values()) {
      if (pkg.state === 'MOVING') {
        pkg.advance(dt);
      }
    }
  }

  private resolvePackageRouting(): void {
    for (const pkg of this.packages.values()) {
      if (pkg.state === 'DELIVERED' || pkg.state === 'REJECTED' || pkg.state === 'PROCESSING') {
        continue;
      }

      // If package reached its target tile (progress == 1.0)
      if (pkg.progress >= 1.0) {
        const atCoord = pkg.targetCoord;
        const key = this.grid.getKey(atCoord);
        const tile = this.grid.getTile(atCoord);

        if (!tile) {
          pkg.markRejected();
          this.emit('PACKAGE_REJECTED', pkg, { reason: 'OUT_OF_BOUNDS' });
          continue;
        }

        // --- At Delivery Dock ---
        if (tile.type === TileType.DOCK) {
          const dock = this.docks.get(key);
          if (dock) {
            const matchesShape = dock.acceptedShape === undefined || dock.acceptedShape === pkg.shape;
            const matchesColor = dock.acceptedColor === undefined || dock.acceptedColor === pkg.color;

            if (matchesShape && matchesColor) {
              dock.deliveredCount++;
              pkg.markDelivered();
              this.emit('PACKAGE_DELIVERED', pkg, { dockCoord: atCoord });
            } else {
              dock.rejectedCount++;
              pkg.markRejected();
              this.emit('PACKAGE_REJECTED', pkg, { dockCoord: atCoord, reason: 'MISMATCH' });
            }
          }
          continue;
        }

        // --- At Sorter ---
        if (tile.type === TileType.SORTER) {
          const sorter = this.sorters.get(key);
          if (sorter) {
            const nextCoord = sorter.getTargetCoordForPackage(pkg);
            // Direction the package will travel into the next tile
            const travelDir = this.getDirectionBetween(atCoord, nextCoord);

            if (this.canAcceptPackageAt(nextCoord, travelDir, pkg.id)) {
              pkg.setInTransit(nextCoord);
              this.emit('PACKAGE_MOVED', pkg, { from: atCoord, to: nextCoord });
            } else {
              pkg.setBlocked();
              this.emit('PACKAGE_BLOCKED', pkg, { at: atCoord });
            }
          }
          continue;
        }

        // --- At Conveyor ---
        if (tile.type === TileType.CONVEYOR) {
          const conveyor = this.conveyors.get(key);
          if (conveyor) {
            const nextCoord = conveyor.getTargetCoord();
            const travelDir = conveyor.direction;
            const arrival = this.getDirectionBetween(pkg.currentCoord, atCoord);
            if (pkg.fragile && arrival !== travelDir && tile.metadata?.padded !== true) {
              pkg.markRejected();
              this.emit('PACKAGE_REJECTED', pkg, { coord: atCoord, reason: 'FRAGILE_TURN' });
              continue;
            }

            if (this.canAcceptPackageAt(nextCoord, travelDir, pkg.id)) {
              pkg.setInTransit(nextCoord, conveyor.speed);
              this.emit('PACKAGE_MOVED', pkg, { from: atCoord, to: nextCoord });
            } else {
              pkg.setBlocked();
              this.emit('PACKAGE_BLOCKED', pkg, { at: atCoord });
            }
          }
          continue;
        }

        // --- At Machine (Sprayer / Stamper) ---
        if (tile.type === TileType.SPRAYER || tile.type === TileType.STAMPER) {
          const machine = this.machines.get(key);
          if (machine && machine.isAvailable()) {
            machine.startProcessing(pkg.id);
            pkg.setProcessing();
            this.emit('MACHINE_PROCESSING_START', pkg, {
              kind: machine.kind,
              coord: atCoord,
              duration: machine.processingDuration
            });
          } else {
            pkg.setBlocked();
            this.emit('PACKAGE_BLOCKED', pkg, { at: atCoord });
          }
          continue;
        }

        // If at unhandled tile
        pkg.setBlocked();
      } else if (pkg.isBlocked) {
        // Try to unblock if target tile is now free
        const atCoord = pkg.targetCoord;
        const key = this.grid.getKey(atCoord);
        const tile = this.grid.getTile(atCoord);

        if (tile?.type === TileType.CONVEYOR) {
          const conveyor = this.conveyors.get(key);
          if (conveyor) {
            const nextCoord = conveyor.getTargetCoord();
            if (this.canAcceptPackageAt(nextCoord, conveyor.direction, pkg.id)) {
              pkg.unblock();
              pkg.setInTransit(nextCoord, conveyor.speed);
              this.emit('PACKAGE_MOVED', pkg, { from: atCoord, to: nextCoord });
            }
          }
        } else if (tile?.type === TileType.SORTER) {
          const sorter = this.sorters.get(key);
          if (sorter) {
            const nextCoord = sorter.getTargetCoordForPackage(pkg);
            const travelDir = this.getDirectionBetween(atCoord, nextCoord);
            if (this.canAcceptPackageAt(nextCoord, travelDir, pkg.id)) {
              pkg.unblock();
              pkg.setInTransit(nextCoord);
              this.emit('PACKAGE_MOVED', pkg, { from: atCoord, to: nextCoord });
            }
          }
        } else if (tile?.type === TileType.SPRAYER || tile?.type === TileType.STAMPER) {
          const machine = this.machines.get(key);
          if (machine && machine.isAvailable()) {
            machine.startProcessing(pkg.id);
            pkg.setProcessing();
            this.emit('MACHINE_PROCESSING_START', pkg, {
              kind: machine.kind,
              coord: atCoord,
              duration: machine.processingDuration
            });
          }
        }
      }
    }
  }

  private getDirectionBetween(from: GridCoord, to: GridCoord): Direction {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    if (dx > 0) return Direction.EAST;
    if (dx < 0) return Direction.WEST;
    if (dy > 0) return Direction.SOUTH;
    return Direction.NORTH;
  }

  public reset(): void {
    this.simulationTime = 0;
    this.accumulator = 0;
    this.nextPackageIndex = 1;
    this.packages.clear();
    for (const key of this.chuteNextSpawnIndex.keys()) {
      this.chuteNextSpawnIndex.set(key, 0);
    }
    for (const dock of this.docks.values()) {
      dock.deliveredCount = 0;
      dock.rejectedCount = 0;
    }
    for (const machine of this.machines.values()) {
      machine.clearPackage();
    }
    this.chuteBlockedMap.clear();
  }
}
