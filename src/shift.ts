import { createLevel1Config } from './core/level/LevelData';
import { SimulationEngine } from './core/simulation/SimulationEngine';
import { Direction, GridCoord, PackageColor, PackageShape } from './core/types';

export type Piece = {
  type: 'belt' | 'sorter' | 'sprayer' | 'stamper';
  dir: Direction;
  filter?: 'both' | 'color' | 'shape';
};
type FixedPiece = { type: 'chute' | 'dock-a' | 'dock-b' | 'compressor'; fixed: true };
type Layout = Map<string, Piece>;
type State = 'planning' | 'running' | 'paused' | 'won' | 'lost';

export class Shift {
  readonly level = createLevel1Config();
  readonly engine = new SimulationEngine(this.level.width, this.level.height);
  readonly fixed = new Map<string, FixedPiece>();
  private layout: Layout = new Map();
  private past: Layout[] = [];
  private future: Layout[] = [];
  private remainder = 0;
  state: State = 'planning';

  constructor() {
    const { chute, obstacles, docks } = this.level;
    this.engine.placeChute(chute.coord, chute.direction, chute.schedule);
    this.fixed.set(this.key(chute.coord), { type: 'chute', fixed: true });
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
  get counts() {
    return this.level.docks.map(dock => {
      const entry = this.engine.docks.get(this.key(dock.coord))!;
      return { delivered: entry.deliveredCount, rejected: entry.rejectedCount, target: dock.targetCount };
    });
  }

  edit(coord: GridCoord, piece?: Piece) {
    if (this.state !== 'planning') return false;
    const key = this.key(coord);
    if (!this.engine.grid.isInBounds(coord) || this.fixed.has(key)) return false;
    const current = this.layout.get(key);
    if (current?.type === piece?.type && current?.dir === piece?.dir && current?.filter === piece?.filter) return false;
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
        case 'belt': this.engine.placeConveyor(coord, piece.dir); break;
        case 'sprayer': this.engine.placeSprayer(coord, piece.dir); break;
        case 'stamper': this.engine.placeStamper(coord, piece.dir); break;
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
    this.remainder = 0;
    this.state = 'planning';
  }

  toggle() {
    if (this.state === 'planning' || this.state === 'paused') this.state = 'running';
    else if (this.state === 'running') this.state = 'paused';
    else this.retry();
  }

  advance(seconds: number, beforeTick?: () => void) {
    if (this.state !== 'running' || !Number.isFinite(seconds) || seconds <= 0) return;
    this.remainder += seconds;
    const step = this.engine.fixedTimeStep;
    while (this.remainder + 1e-9 >= step) {
      this.remainder = Math.max(0, this.remainder - step);
      beforeTick?.();
      this.engine.step(step);
      const counts = this.counts;
      const resolved = counts.reduce((total, dock) => total + dock.delivered + dock.rejected, 0);
      if (counts.every(dock => dock.delivered >= dock.target)) this.state = 'won';
      else if (this.timeLeft <= 1e-9 || resolved === this.level.chute.schedule.length) this.state = 'lost';
      if (this.state !== 'running') {
        this.remainder = 0;
        break;
      }
    }
  }
}
