import { campaign, CampaignLevel } from './campaign';
import { assertLevel } from './validate-level';
import { SimulationEngine } from './core/simulation/SimulationEngine';
import { Direction, GridCoord, PackageColor, PackageShape } from './core/types';

export type Piece = {
  type: 'belt' | 'sorter' | 'sprayer' | 'stamper';
  dir: Direction;
  padded?: boolean;
  filter?: 'both' | 'color' | 'shape';
};
type FixedPiece = { type: 'chute' | 'dock-a' | 'dock-b' | 'compressor'; fixed: true; dir?: Direction };
type Layout = Map<string, Piece>;
type State = 'planning' | 'running' | 'paused' | 'won' | 'lost';

export class Shift {
  readonly engine: SimulationEngine;
  phase = 0;
  readonly fixed = new Map<string, FixedPiece>();
  private layout: Layout = new Map();
  private past: Layout[] = [];
  private future: Layout[] = [];
  private remainder = 0;
  state: State = 'planning';

  constructor(
    readonly level: CampaignLevel = campaign[0],
    private readonly upgrades = { motor: false, processor: false, capacity: false },
  ) {
    assertLevel(level);
    this.engine = new SimulationEngine(level.width, level.height);
    const { chute, extraChutes, obstacles, docks } = level;
    for (const feed of [chute, ...(extraChutes ?? [])]) {
      this.engine.placeChute(feed.coord, feed.direction, feed.schedule);
      this.fixed.set(this.key(feed.coord), { type: 'chute', fixed: true, dir: feed.direction });
    }
    for (const coord of obstacles) {
      this.engine.placeObstacle(coord);
      this.fixed.set(this.key(coord), { type: 'compressor', fixed: true });
    }
    for (const [index, dock] of docks.entries()) {
      this.engine.placeDock(dock.coord, dock.acceptedShape, dock.acceptedColor);
      this.fixed.set(this.key(dock.coord), { type: index === 0 ? 'dock-a' : 'dock-b', fixed: true });
    }
  }

  private key(coord: GridCoord) { return this.engine.grid.getKey(coord); }
  get tiles() { return new Map<string, Piece | FixedPiece>([...this.fixed, ...this.layout]); }
  get canUndo() { return this.state === 'planning' && this.past.length > 0; }
  get canRedo() { return this.state === 'planning' && this.future.length > 0; }
  get timeLeft() {
    const remaining = this.level.shiftDuration - this.engine.simulationTime;
    return remaining > 1e-9 ? remaining : 0;
  }
  get interpolation() { return this.remainder / this.engine.fixedTimeStep; }
  get contracts() { return this.phase === 1 ? this.level.change!.docks : this.level.docks; }
  get beltLimit() { return this.level.beltLimit === undefined ? undefined : this.level.beltLimit + (this.upgrades.capacity ? 3 : 0); }
  get belts() { return [...this.layout.values()].filter(piece => piece.type === 'belt').length; }
  get pieces() { return this.layout.size; }
  get paddedBelts() { return [...this.layout.values()].filter(piece => piece.padded).length; }
  get rejected() { return [...this.engine.packages.values()].filter(pkg => pkg.state === 'REJECTED').length; }

  get counts() {
    return this.contracts.map(dock => {
      const entry = this.engine.docks.get(this.key(dock.coord))!;
      return { delivered: entry.deliveredCount, rejected: entry.rejectedCount, target: dock.targetCount };
    });
  }

  edit(coord: GridCoord, piece?: Piece) {
    if (this.state !== 'planning') return false;
    const key = this.key(coord);
    if (!this.engine.grid.isInBounds(coord) || this.fixed.has(key)) return false;
    const current = this.layout.get(key);
    if (piece && (!this.level.tools.includes(piece.type) || ![0,1,2,3].includes(piece.dir)
      || (piece.padded && (!this.level.fragile || piece.type !== 'belt'))
      || (piece.filter !== undefined && (piece.type !== 'sorter' || !['both','color','shape'].includes(piece.filter))))) return false;
    if (piece?.type === 'belt' && current?.type !== 'belt' && this.beltLimit !== undefined && this.belts >= this.beltLimit) return false;
    if (current?.type === piece?.type && current?.dir === piece?.dir && current?.filter === piece?.filter && current?.padded === piece?.padded) return false;
    const next = new Map(this.layout);
    if (piece) next.set(key, { ...piece });
    else next.delete(key);
    this.change(next);
    return true;
  }

  private apply(next: Layout) {
    for (const key of this.layout.keys()) this.engine.removeTile(this.engine.grid.parseKey(key));
    for (const [key, piece] of next) {
      const coord = this.engine.grid.parseKey(key);
      switch (piece.type) {
        case 'belt': this.engine.placeConveyor(coord, piece.dir, this.upgrades.motor ? 2.2 : 2, piece.padded); break;
        case 'sprayer': this.engine.placeSprayer(coord, piece.dir, PackageColor.RED, (this.level.processorSeconds ?? .5) * (this.upgrades.processor ? .85 : 1)); break;
        case 'stamper': this.engine.placeStamper(coord, piece.dir, PackageShape.CYLINDER, .6 * (this.upgrades.processor ? .85 : 1)); break;
        case 'sorter':
          this.engine.placeSorter(coord, piece.dir, undefined, {
            color: piece.filter === 'shape' ? undefined : PackageColor.RED,
            shape: piece.filter === 'color' ? undefined : PackageShape.CYLINDER,
          });
          break;
      }
    }
    this.layout = next;
  }

  private change(next: Layout) {
    this.past.push(this.layout);
    this.future = [];
    this.apply(next);
  }

  undo() {
    if (!this.canUndo) return;
    this.future.push(this.layout);
    this.apply(this.past.pop()!);
  }

  redo() {
    if (!this.canRedo) return;
    this.past.push(this.layout);
    this.apply(this.future.pop()!);
  }

  resetLayout() {
    if (this.state === 'planning' && this.layout.size) this.change(new Map());
  }

  retry() {
    this.engine.reset();
    this.phase = 0;
    this.setDockRequirements(this.level.docks);
    this.remainder = 0;
    this.state = 'planning';
  }

  toggle() {
    if (this.state === 'planning' || this.state === 'paused') this.state = 'running';
    else if (this.state === 'running') this.state = 'paused';
    else this.retry();
  }

  private setDockRequirements(docks: CampaignLevel['docks']) {
    for (const dock of docks) {
      const destination = this.engine.docks.get(this.key(dock.coord))!;
      destination.acceptedColor = dock.acceptedColor;
      destination.acceptedShape = dock.acceptedShape;
      destination.deliveredCount = 0;
    }
  }

  advance(seconds: number, beforeTick?: () => void) {
    if (this.state !== 'running' || !Number.isFinite(seconds) || seconds <= 0) return;
    this.remainder += seconds;
    const step = this.engine.fixedTimeStep;
    while (this.remainder + 1e-9 >= step) {
      this.remainder = Math.max(0, this.remainder - step);
      const change = this.level.change;
      if (change && this.phase === 0 && this.engine.simulationTime + step + 1e-9 >= change.at) {
        if (!this.counts.every(dock => dock.delivered >= dock.target)) {
          this.state = 'lost';
          this.remainder = 0;
          break;
        }
        this.phase = 1;
        this.setDockRequirements(change.docks);
      }
      beforeTick?.();
      this.engine.step(step);
      const finalPhase = !change || this.phase === 1;
      const completed = [...this.engine.packages.values()].filter(pkg => pkg.state === 'DELIVERED' || pkg.state === 'REJECTED').length;
      const scheduled = this.level.chute.schedule.length + (this.level.extraChutes ?? []).reduce((sum, feed) => sum + feed.schedule.length, 0);
      if (finalPhase && this.counts.every(dock => dock.delivered >= dock.target)) this.state = 'won';
      else if (!this.timeLeft || completed === scheduled) this.state = 'lost';
      if (this.state !== 'running') {
        this.remainder = 0;
        break;
      }
    }
  }
}
