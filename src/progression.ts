import { campaign, Challenge } from './campaign';

export const saveKey = 'sortshift.campaign.v1';
export const workshop = {
  motor: { name: 'Conveyor motors', cost: 105, effect: 'Belts carry cargo 10% faster.' },
  processor: { name: 'Processor tuning', cost: 120, effect: 'Sprayers and stampers take 15% less time.' },
  capacity: { name: 'Spare belt rack', cost: 145, effect: 'Adds three belts on levels with a belt limit.' },
} as const;

export type Upgrade = keyof typeof workshop;
export type Upgrades = Record<Upgrade, boolean>;
type RecordEntry = { stars: number; time: number; score: number };
export type Save = {
  version: 1;
  unlocked: number;
  bucks: number;
  upgrades: Upgrades;
  settings: { sound: boolean; speed: 1 | 2; grid: boolean };
  records: Record<string, RecordEntry>;
};
type Result = { time: number; rejected: number; pieces: number };

const fresh = (): Save => ({
  version: 1, unlocked: 1, bucks: 0, upgrades: {motor:false, processor:false, capacity:false},
  settings: {sound:false, speed:1, grid:true}, records: {},
});

const object = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const finite = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;

export function decodeSave(raw: string | null): Save {
  const save = fresh();
  if (!raw) return save;
  try {
    const input = object(JSON.parse(raw));
    if (input.version !== 1) return save;
    const records = object(input.records);
    for (const level of campaign) {
      const record = object(records[level.id]);
      if (!finite(record.stars, 1, 3) || !Number.isInteger(record.stars)
        || !finite(record.time, .01, level.shiftDuration + .01) || !finite(record.score, 0, 10000)
        || !Number.isInteger(record.score)) break;
      save.records[level.id] = {stars:record.stars, time:record.time, score:record.score};
    }
    save.unlocked = Math.min(campaign.length, Object.keys(save.records).length + 1);
    if (finite(input.bucks, 0, 2000) && Number.isInteger(input.bucks)) save.bucks = input.bucks;
    const upgrades = object(input.upgrades);
    for (const key of Object.keys(workshop) as Upgrade[]) save.upgrades[key] = upgrades[key] === true;
    const settings = object(input.settings);
    save.settings = {sound:settings.sound === true, speed:settings.speed === 2 ? 2 : 1, grid:settings.grid !== false};
    return save;
  } catch {
    return save;
  }
}

export function loadSave(): Save {
  try { return decodeSave(localStorage.getItem(saveKey)); }
  catch { return fresh(); }
}

export function persist(save: Save): boolean {
  try { localStorage.setItem(saveKey, JSON.stringify(save)); return true; }
  catch { return false; }
}

export function starsFor(result: Result, challenge: Challenge) {
  const goal = (challenge.time === undefined || result.time <= challenge.time + 1e-9)
    && (challenge.pieces === undefined || result.pieces <= challenge.pieces);
  return 1 + Number(result.rejected === 0) + Number(goal);
}

export function recordWin(save: Save, index: number, result: Result) {
  const level = campaign[index];
  if (!level || index >= save.unlocked || !finite(result.time, .01, level.shiftDuration + .01)
    || !Number.isInteger(result.rejected) || result.rejected < 0
    || !Number.isInteger(result.pieces) || result.pieces < 0 || result.pieces > 64) return;
  const stars = starsFor(result, level.challenge);
  const old = save.records[level.id];
  const score = stars * 1000 + Math.max(0, Math.round((level.shiftDuration - result.time) * 10)) + (64 - result.pieces);
  const payout = (old ? 0 : 35 + index * 5) + Math.max(0, stars - Math.max(1, old?.stars ?? 1)) * 20;
  save.records[level.id] = {stars:Math.max(old?.stars ?? 0, stars), time:Math.min(old?.time ?? Infinity, result.time), score:Math.max(old?.score ?? 0, score)};
  save.unlocked = Math.min(campaign.length, Math.max(save.unlocked, index + 2));
  save.bucks += payout;
  return {stars, payout, score};
}

export function purchase(save: Save, key: string): boolean {
  if (!Object.hasOwn(workshop, key)) return false;
  const upgrade = key as Upgrade;
  const {cost} = workshop[upgrade];
  if (save.upgrades[upgrade] || save.bucks < cost) return false;
  save.bucks -= cost;
  save.upgrades[upgrade] = true;
  return true;
}
