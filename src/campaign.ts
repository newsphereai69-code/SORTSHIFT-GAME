import { createLevel1Config, LevelConfig } from './core/level/LevelData';
import { ChuteSpawnEvent } from './core/simulation/SimulationEngine';
import { Direction as D, GridCoord, PackageColor as C, PackageShape as S } from './core/types';

export type Tool = 'belt' | 'sorter' | 'sprayer' | 'stamper';
export type Challenge = { label: string; time?: number; pieces?: number; padded?: number };
type Chute = LevelConfig['chute'];
type Dock = LevelConfig['docks'][number];
export interface CampaignLevel extends LevelConfig {
  brief: string;
  tools: readonly Tool[];
  challenge: Challenge;
  extraChutes?: Chute[];
  beltLimit?: number;
  fragile?: boolean;
  change?: { at: number; docks: Dock[] };
  processorSeconds?: number;
}

const allTools = ['belt', 'sorter', 'sprayer', 'stamper'] as const;
const first = createLevel1Config();
const crate = { color: C.BROWN, shape: S.BOX };
const redCrate = { color: C.RED, shape: S.BOX };
const drum = { color: C.RED, shape: S.CYLINDER };
const brownDrum = { color: C.BROWN, shape: S.CYLINDER };
const coord = (x: number, y: number) => ({ x, y });
const wave = (count: number, gap: number, cargo: typeof crate, start = 0, fragile = false): ChuteSpawnEvent[] =>
  Array.from({ length: count }, (_, index) => ({ ...cargo, time: start + index * gap, fragile }));
const mixed = (count: number, gap: number) => wave(count, gap, crate).map((event, index) => index % 2 ? { ...event, ...drum } : event);
const feed = (x: number, y: number, direction: D, schedule: ChuteSpawnEvent[]): Chute => ({ coord: coord(x, y), direction, schedule });
const dock = (id: string, x: number, y: number, cargo: typeof crate, targetCount: number): Dock =>
  ({ id, coord: coord(x,y), acceptedColor: cargo.color, acceptedShape: cargo.shape, targetCount });
const obstacles = (...cells: [number, number][]): GridCoord[] => cells.map(([x,y]) => coord(x,y));

function level(number: number, config: Omit<CampaignLevel, 'id' | 'width' | 'height' | 'starGoals'>): CampaignLevel {
  return { ...config, id: 'level_' + String(number).padStart(2, '0'), width: 8, height: 8, starGoals: first.starGoals };
}

export const campaign: readonly CampaignLevel[] = [
  { ...first, name: 'First Day on the Line', tools: allTools, brief: 'Route the mixed intake to two docks. A sorter turns red cylinders to its right.',
    challenge: { label: 'Finish in 40 seconds', time: 40 } },
  level(2, {
    name: 'Wrong Way!', brief: 'Choose either side of the storage wall. Rotate each corner belt toward the next tile.',
    shiftDuration: 24, chute: feed(1,5,D.EAST,wave(6,1.1,crate)),
    docks: [dock('a',6,2,crate,6)], obstacles: obstacles([3,3],[4,3],[5,3],[3,4],[4,4],[5,4]),
    tools: ['belt'], challenge: { label: 'Build with at most 7 pieces', pieces: 7 },
  }),
  level(3, {
    name: 'Color Factory', brief: 'The dock needs red boxes. Feed every brown box through a sprayer.',
    shiftDuration: 24, chute: feed(1,3,D.EAST,wave(8,1,crate)),
    docks: [dock('a',6,3,redCrate,8)], obstacles: obstacles([2,2],[3,2],[4,2],[5,2],[4,4]),
    tools: ['belt','sprayer'], challenge: { label: 'Finish in 13 seconds with at most 4 pieces', time: 13, pieces: 4 },
  }),
  level(4, {
    name: 'Shape Shifter', brief: 'Feed brown boxes down the service lane and stamp them into cylinders. Keep the original color.',
    shiftDuration: 25, chute: feed(6,1,D.SOUTH,wave(8,1,crate)),
    docks: [dock('a',1,6,brownDrum,8)], obstacles: obstacles([4,2],[5,2],[4,3],[5,3],[4,4],[5,4],[4,5],[5,5]),
    tools: ['belt','stamper'], challenge: { label: 'Build with at most 9 pieces', pieces: 9 },
  }),
  level(5, {
    name: 'Rush Hour', brief: 'A burst of 24 parcels arrives faster than one belt can carry it. Keep both sorter exits clear.',
    shiftDuration: 28, chute: feed(0,2,D.EAST,mixed(24,.28)),
    docks: [dock('a',7,2,crate,12),dock('b',6,6,drum,12)],
    obstacles: obstacles([0,4],[1,4],[3,3],[4,3],[5,3],[5,4],[5,5]),
    tools: ['belt','sorter'], challenge: { label: 'Finish in 24 seconds with at most 13 pieces', time: 24, pieces: 13 },
  }),
  level(6, {
    name: 'The Bottleneck', brief: 'Merge two busy feeds into the paint line. One sprayer takes 1.1 seconds per box. Parallel sprayers can shorten the queues.',
    shiftDuration: 34, chute: feed(0,1,D.EAST,wave(7,.65,crate)),
    extraChutes: [feed(0,5,D.EAST,wave(7,.65,crate,.25))], processorSeconds: 1.1,
    docks: [dock('a',7,3,redCrate,14)], obstacles: obstacles([1,2],[1,4],[4,2],[4,4],[5,2],[5,4]),
    tools: ['belt','sprayer'], beltLimit: 12, challenge: { label: 'Finish in 19 seconds. Try parallel paint lanes', time: 19 },
  }),
  level(7, {
    name: 'Double Trouble', brief: 'Paint the upper feed red and stamp the lower feed into brown cylinders. Keep the routes separate.',
    shiftDuration: 24, chute: feed(0,1,D.EAST,wave(8,.85,crate)),
    extraChutes: [feed(7,6,D.WEST,wave(8,.9,crate,.2))],
    docks: [dock('a',7,2,redCrate,8),dock('b',0,5,brownDrum,8)],
    obstacles: obstacles([2,1],[3,3],[4,3],[4,4],[5,4],[5,6]),
    tools: ['belt','sprayer','stamper'], challenge: { label: 'Build with at most 14 pieces', pieces: 14 },
  }),
  level(8, {
    name: 'Fragile Cargo', brief: 'A sharp turn on a bare belt breaks fragile cargo. Enable padded belts and pad each turning tile.',
    shiftDuration: 24, chute: feed(1,6,D.EAST,wave(8,.9,drum,0,true)),
    docks: [dock('a',1,1,drum,8)], obstacles: obstacles([1,2],[1,3],[1,4],[1,5],[2,3],[2,4]),
    tools: ['belt'], fragile: true, challenge: { label: 'Use at most 8 pieces and 2 padded belts', pieces: 8, padded: 2 },
  }),
  level(9, {
    name: 'Factory Shift', brief: 'Deliver six brown boxes before second 9. Then the same dock switches to red boxes. Paint the second feed before it joins the line.',
    shiftDuration: 26, chute: feed(0,2,D.EAST,wave(6,.75,crate)),
    extraChutes: [feed(0,5,D.EAST,wave(6,.7,crate,9))],
    docks: [dock('a',7,2,crate,6)], change: { at: 9, docks: [dock('a',7,2,redCrate,6)] },
    obstacles: obstacles([1,3],[2,3],[3,3],[5,4],[6,4]),
    tools: ['belt','sprayer'], challenge: { label: 'Finish in 22 seconds', time: 22 },
  }),
  level(10, {
    name: 'Master of Machinery', brief: 'Sort the upper intake and transform the lower feed. Join both cylinder lines without blocking the sorter. Watch the conveyor rack limit.',
    shiftDuration: 27, chute: feed(0,1,D.EAST,mixed(16,.55)),
    extraChutes: [feed(0,6,D.EAST,wave(8,.68,crate,.35))],
    docks: [dock('a',7,1,crate,8),dock('b',7,6,drum,16)],
    obstacles: obstacles([3,2],[4,2],[3,3],[4,3],[5,4],[5,5],[2,5]),
    tools: allTools, beltLimit: 16, challenge: { label: 'Finish in 20 seconds', time: 20 },
  }),
];
