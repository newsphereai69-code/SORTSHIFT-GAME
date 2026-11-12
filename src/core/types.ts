/**
 * Direction enum representing orthogonal cardinal directions
 * Stored as 0=NORTH, 1=EAST, 2=SOUTH, 3=WEST
 */
export enum Direction {
  NORTH = 0,
  EAST = 1,
  SOUTH = 2,
  WEST = 3
}

export interface GridCoord {
  readonly x: number;
  readonly y: number;
}

export function areCoordsEqual(a: GridCoord, b: GridCoord): boolean {
  return a.x === b.x && a.y === b.y;
}

export function getOffsetInDirection(dir: Direction): GridCoord {
  switch (dir) {
    case Direction.NORTH: return { x: 0, y: -1 };
    case Direction.EAST:  return { x: 1, y: 0 };
    case Direction.SOUTH: return { x: 0, y: 1 };
    case Direction.WEST:  return { x: -1, y: 0 };
  }
}

export function getOppositeDirection(dir: Direction): Direction {
  return (dir + 2) % 4;
}

export function getNeighborCoord(coord: GridCoord, dir: Direction): GridCoord {
  const offset = getOffsetInDirection(dir);
  return { x: coord.x + offset.x, y: coord.y + offset.y };
}

export enum TileType {
  EMPTY = 'EMPTY',
  OBSTACLE = 'OBSTACLE',
  CONVEYOR = 'CONVEYOR',
  CHUTE = 'CHUTE',
  DOCK = 'DOCK',
  SORTER = 'SORTER',
  SPRAYER = 'SPRAYER',
  STAMPER = 'STAMPER'
}

export enum PackageShape {
  BOX = 'BOX',
  CYLINDER = 'CYLINDER',
  PRISM = 'PRISM'
}

export enum PackageColor {
  BROWN = 'BROWN',
  RED = 'RED',
  BLUE = 'BLUE',
  GREEN = 'GREEN'
}

export interface PackageData {
  id: string;
  shape: PackageShape;
  color: PackageColor;
  currentCoord: GridCoord;
  targetCoord: GridCoord;
  progress: number; // 0.0 to 1.0 between currentCoord and targetCoord
  isBlocked: boolean;
}

export interface ChuteConfig {
  coord: GridCoord;
  direction: Direction;
  spawnSchedule: { time: number; shape: PackageShape; color: PackageColor }[];
}

export interface DockConfig {
  coord: GridCoord;
  acceptedShape?: PackageShape;
  acceptedColor?: PackageColor;
  deliveredCount: number;
  requiredCount: number;
}

export interface SimulationEvent {
  type: 'PACKAGE_SPAWNED' | 'PACKAGE_MOVED' | 'PACKAGE_DELIVERED' | 'PACKAGE_REJECTED' | 'CONVEYOR_JAMMED';
  packageId: string;
  data?: any;
}

