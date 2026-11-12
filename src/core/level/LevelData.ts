import { Direction, GridCoord, PackageColor, PackageShape } from '../types';
import { ChuteSpawnEvent } from '../simulation/SimulationEngine';

export interface LevelConfig {
  id: string;
  name: string;
  width: number;
  height: number;
  shiftDuration: number;
  chute: {
    coord: GridCoord;
    direction: Direction;
    schedule: ChuteSpawnEvent[];
  };
  docks: {
    id: string;
    coord: GridCoord;
    acceptedShape: PackageShape;
    acceptedColor: PackageColor;
    targetCount: number;
  }[];
  obstacles: GridCoord[];
  starGoals: {
    oneStarDelivered: number;
    twoStarMaxErrors: number;
    threeStarTimeLimit: number;
  };
}

export function createLevel1Config(): LevelConfig {
  const schedule: ChuteSpawnEvent[] = [];

  // 1. Initial pacing (0s to 20s): 10 packages every 2.0s
  for (let i = 0; i < 10; i++) {
    const isBox = i % 2 === 0;
    schedule.push({
      time: i * 2.0,
      shape: isBox ? PackageShape.BOX : PackageShape.CYLINDER,
      color: isBox ? PackageColor.BROWN : PackageColor.RED
    });
  }

  // 2. Surge pacing (20s to 30s): 8 packages every 1.25s
  for (let i = 0; i < 8; i++) {
    const isBox = (i + 10) % 2 === 0;
    schedule.push({
      time: 20.0 + i * 1.25,
      shape: isBox ? PackageShape.BOX : PackageShape.CYLINDER,
      color: isBox ? PackageColor.BROWN : PackageColor.RED
    });
  }

  // 3. Final cooldown pacing: 2 packages
  schedule.push({
    time: 30.0,
    shape: PackageShape.BOX,
    color: PackageColor.BROWN
  });
  schedule.push({
    time: 32.0,
    shape: PackageShape.CYLINDER,
    color: PackageColor.RED
  });

  return {
    id: 'level_01',
    name: 'Level 1: First Day on the Line',
    width: 8,
    height: 8,
    shiftDuration: 60.0,
    chute: {
      coord: { x: 1, y: 1 },
      direction: Direction.EAST,
      schedule
    },
    docks: [
      {
        id: 'dock_a',
        coord: { x: 6, y: 1 },
        acceptedShape: PackageShape.BOX,
        acceptedColor: PackageColor.BROWN,
        targetCount: 10
      },
      {
        id: 'dock_b',
        coord: { x: 6, y: 6 },
        acceptedShape: PackageShape.CYLINDER,
        acceptedColor: PackageColor.RED,
        targetCount: 10
      }
    ],
    obstacles: [
      { x: 3, y: 3 },
      { x: 3, y: 4 },
      { x: 4, y: 3 },
      { x: 4, y: 4 }
    ],
    starGoals: {
      oneStarDelivered: 15,
      twoStarMaxErrors: 1,
      threeStarTimeLimit: 50.0
    }
  };
}

