import { Direction, GridCoord, getNeighborCoord, getOppositeDirection } from '../types';

export interface ConveyorConfig {
  coord: GridCoord;
  direction: Direction;
  speed?: number; // tiles per second, default 2.0
}

export class ConveyorNode {
  readonly coord: GridCoord;
  direction: Direction;
  speed: number;

  constructor(config: ConveyorConfig) {
    this.coord = { ...config.coord };
    this.direction = config.direction;
    this.speed = config.speed ?? 2.0;
  }

  /**
   * Get the target coordinate where this conveyor pushes packages
   */
  public getTargetCoord(): GridCoord {
    return getNeighborCoord(this.coord, this.direction);
  }

  /**
   * Check if this conveyor can accept a package traveling in travelDir
   * Accepts same direction (tail feed) and perpendicular directions (side merges)
   * Rejects only head-on collisions (opposite of conveyor flow)
   */
  public canAcceptTravelDirection(travelDir: Direction): boolean {
    return travelDir !== getOppositeDirection(this.direction);
  }


  /**
   * Determine if this conveyor forms a corner given an incoming direction
   */
  public isCorner(incomingDir: Direction): boolean {
    // If incoming direction is not opposite of output direction, it's a 90 degree turn
    return incomingDir !== getOppositeDirection(this.direction);
  }
}
