import {
  Direction,
  GridCoord,
  PackageColor,
  PackageShape,
  getNeighborCoord,
  getOppositeDirection
} from '../types';

export type MachineKind = 'SPRAYER' | 'STAMPER';
export type MachineState = 'IDLE' | 'PROCESSING' | 'WAITING_FOR_OUTPUT';

export interface MachineConfig {
  kind: MachineKind;
  coord: GridCoord;
  direction: Direction;
  processingDuration?: number;
  targetColor?: PackageColor;
  targetShape?: PackageShape;
}

export class MachineNode {
  readonly kind: MachineKind;
  readonly coord: GridCoord;
  direction: Direction;
  processingDuration: number;
  targetColor?: PackageColor;
  targetShape?: PackageShape;

  state: MachineState = 'IDLE';
  currentPackageId: string | null = null;
  elapsedProcessingTime: number = 0;

  constructor(config: MachineConfig) {
    this.kind = config.kind;
    this.coord = { ...config.coord };
    this.direction = config.direction;
    this.processingDuration = config.processingDuration ?? (config.kind === 'SPRAYER' ? 0.5 : 0.6);
    this.targetColor = config.targetColor;
    this.targetShape = config.targetShape;
  }

  public getTargetCoord(): GridCoord {
    return getNeighborCoord(this.coord, this.direction);
  }

  public canAcceptTravelDirection(travelDir: Direction): boolean {
    // Rejects head-on collision (opposite of machine output direction)
    return travelDir !== getOppositeDirection(this.direction);
  }

  public isAvailable(): boolean {
    return this.state === 'IDLE' && this.currentPackageId === null;
  }

  public startProcessing(pkgId: string): void {
    this.currentPackageId = pkgId;
    this.state = 'PROCESSING';
    this.elapsedProcessingTime = 0;
  }

  public tick(dt: number): boolean {
    if (this.state !== 'PROCESSING') return false;

    this.elapsedProcessingTime += dt;
    if (this.elapsedProcessingTime >= this.processingDuration) {
      this.state = 'WAITING_FOR_OUTPUT';
      return true; // Just finished processing!
    }
    return false;
  }

  public clearPackage(): void {
    this.currentPackageId = null;
    this.state = 'IDLE';
    this.elapsedProcessingTime = 0;
  }
}

