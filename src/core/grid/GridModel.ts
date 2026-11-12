import { GridCoord, TileType } from '../types';

export interface GridTile {
  coord: GridCoord;
  type: TileType;
  metadata?: Record<string, any>;
}

export class GridModel {
  readonly width: number;
  readonly height: number;
  private tiles: Map<string, GridTile>;

  constructor(width: number = 8, height: number = 8) {
    if (width <= 0 || height <= 0) {
      throw new Error(`Invalid grid dimensions: ${width}x${height}`);
    }
    this.width = width;
    this.height = height;
    this.tiles = new Map();

    // Initialize all tiles as EMPTY
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const key = this.getKey({ x, y });
        this.tiles.set(key, { coord: { x, y }, type: TileType.EMPTY });
      }
    }
  }

  public getKey(coord: GridCoord): string {
    return `${coord.x},${coord.y}`;
  }

  public parseKey(key: string): GridCoord {
    const [x, y] = key.split(',').map(Number);
    return { x, y };
  }

  public isInBounds(coord: GridCoord): boolean {
    return coord.x >= 0 && coord.x < this.width && coord.y >= 0 && coord.y < this.height;
  }

  public getTile(coord: GridCoord): GridTile | null {
    if (!this.isInBounds(coord)) return null;
    return this.tiles.get(this.getKey(coord)) ?? null;
  }

  public isOccupied(coord: GridCoord): boolean {
    const tile = this.getTile(coord);
    if (!tile) return true; // Out of bounds is considered occupied/blocked
    return tile.type !== TileType.EMPTY;
  }

  public isBuildable(coord: GridCoord): boolean {
    const tile = this.getTile(coord);
    if (!tile) return false;
    return tile.type === TileType.EMPTY;
  }

  public setTile(coord: GridCoord, type: TileType, metadata?: Record<string, any>): boolean {
    if (!this.isInBounds(coord)) {
      return false;
    }
    const current = this.getTile(coord);
    // Cannot overwrite fixed OBSTACLE, CHUTE, or DOCK unless explicit clearing
    if (current && (current.type === TileType.OBSTACLE || current.type === TileType.CHUTE || current.type === TileType.DOCK)) {
      if (type !== TileType.EMPTY) {
        return false;
      }
    }
    this.tiles.set(this.getKey(coord), { coord, type, metadata: metadata ? { ...metadata } : undefined });
    return true;
  }

  public clearTile(coord: GridCoord): boolean {
    if (!this.isInBounds(coord)) return false;
    const current = this.getTile(coord);
    if (!current) return false;
    // Protected tiles (OBSTACLE, CHUTE, DOCK) cannot be cleared by player demolition
    if (current.type === TileType.OBSTACLE || current.type === TileType.CHUTE || current.type === TileType.DOCK) {
      return false;
    }
    this.tiles.set(this.getKey(coord), { coord, type: TileType.EMPTY });
    return true;
  }

  public getNeighbors(coord: GridCoord): GridTile[] {
    const deltas = [
      { x: 0, y: -1 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
      { x: -1, y: 0 }
    ];
    const neighbors: GridTile[] = [];
    for (const d of deltas) {
      const neighborCoord = { x: coord.x + d.x, y: coord.y + d.y };
      const tile = this.getTile(neighborCoord);
      if (tile) neighbors.push(tile);
    }
    return neighbors;
  }

  public getAllTiles(): GridTile[] {
    return Array.from(this.tiles.values());
  }
}
