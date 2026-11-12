import { Direction, GridCoord, PackageColor, PackageShape, getNeighborCoord } from '../types';
import { PackageEntity } from '../package/PackageEntity';

export interface SorterFilter {
  shape?: PackageShape;
  color?: PackageColor;
}

export interface SorterConfig {
  coord: GridCoord;
  forwardDirection: Direction;
  divertDirection?: Direction; // Defaults to 90 degrees clockwise (Right)
  filter?: SorterFilter;
}

export class SorterNode {
  readonly coord: GridCoord;
  forwardDirection: Direction;
  divertDirection: Direction;
  filter: SorterFilter;

  constructor(config: SorterConfig) {
    this.coord = { ...config.coord };
    this.forwardDirection = config.forwardDirection;
    // Default divert direction is 90 deg clockwise (Right turn relative to forward)
    this.divertDirection = config.divertDirection ?? ((config.forwardDirection + 1) % 4);
    this.filter = config.filter ?? { shape: PackageShape.CYLINDER, color: PackageColor.RED };
  }

  public matchesFilter(pkg: PackageEntity): boolean {
    if (this.filter.shape !== undefined && pkg.shape !== this.filter.shape) {
      return false;
    }
    if (this.filter.color !== undefined && pkg.color !== this.filter.color) {
      return false;
    }
    return true;
  }

  public getTargetCoordForPackage(pkg: PackageEntity): GridCoord {
    const isMatch = this.matchesFilter(pkg);
    const chosenDirection = isMatch ? this.divertDirection : this.forwardDirection;
    return getNeighborCoord(this.coord, chosenDirection);
  }

  public getForwardTargetCoord(): GridCoord {
    return getNeighborCoord(this.coord, this.forwardDirection);
  }

  public getDivertTargetCoord(): GridCoord {
    return getNeighborCoord(this.coord, this.divertDirection);
  }
}

