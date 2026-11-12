import { GridCoord, PackageColor, PackageShape } from '../types';

export type PackageState = 'SPAWNED' | 'MOVING' | 'QUEUED' | 'PROCESSING' | 'DELIVERED' | 'REJECTED';

export interface PackageConfig {
  id: string;
  shape: PackageShape;
  color: PackageColor;
  spawnCoord: GridCoord;
  speed?: number;
  fragile?: boolean;
}

export class PackageEntity {
  readonly id: string;
  readonly fragile: boolean;
  shape: PackageShape;
  color: PackageColor;
  
  currentCoord: GridCoord;
  targetCoord: GridCoord;
  progress: number; // 0.0 to 1.0
  speed: number;    // tiles per second
  state: PackageState;
  isBlocked: boolean;

  constructor(config: PackageConfig) {
    this.id = config.id;
    this.fragile = config.fragile ?? false;
    this.shape = config.shape;
    this.color = config.color;
    this.currentCoord = { ...config.spawnCoord };
    this.targetCoord = { ...config.spawnCoord };
    this.progress = 0.0;
    this.speed = config.speed ?? 2.0;
    this.state = 'SPAWNED';
    this.isBlocked = false;
  }

  public setInTransit(nextCoord: GridCoord, speed?: number): void {
    this.currentCoord = { ...this.targetCoord };
    this.targetCoord = { ...nextCoord };
    this.progress = 0.0;
    if (speed !== undefined) {
      this.speed = speed;
    }
    this.state = 'MOVING';
    this.isBlocked = false;
  }

  public setBlocked(): void {
    this.isBlocked = true;
    this.state = 'QUEUED';
  }

  public setProcessing(): void {
    this.state = 'PROCESSING';
    this.isBlocked = false;
  }

  public setColor(newColor: PackageColor): void {
    this.color = newColor;
  }

  public setShape(newShape: PackageShape): void {
    this.shape = newShape;
  }

  public unblock(): void {
    this.isBlocked = false;
    this.state = 'MOVING';
  }

  public advance(dt: number): boolean {
    if (this.isBlocked || this.state === 'PROCESSING' || this.state === 'DELIVERED' || this.state === 'REJECTED') {
      return false;
    }

    this.progress += this.speed * dt;
    if (this.progress >= 1.0) {
      this.progress = 1.0;
      return true; // Reached targetCoord!
    }
    return false;
  }

  public markDelivered(): void {
    this.state = 'DELIVERED';
    this.progress = 1.0;
    this.currentCoord = { ...this.targetCoord };
  }

  public markRejected(): void {
    this.state = 'REJECTED';
    this.progress = 1.0;
    this.currentCoord = { ...this.targetCoord };
  }
}
