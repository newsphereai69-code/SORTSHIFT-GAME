import { CampaignLevel } from './campaign';
import { getNeighborCoord, GridCoord, PackageColor, PackageShape } from './core/types';

const key = ({ x, y }: GridCoord) => x + ',' + y;
const isCount = (value: number) => Number.isInteger(value) && value > 0;
const colors = [PackageColor.BROWN, PackageColor.RED];
const shapes = [PackageShape.BOX, PackageShape.CYLINDER];

export function assertLevel(level: CampaignLevel) {
  const fail = (reason: string): never => { throw new Error(`Invalid level ${level.id}: ${reason}`); };
  if (level.width !== 8 || level.height !== 8) fail('the factory floor must be 8×8');
  if (!Number.isFinite(level.shiftDuration) || level.shiftDuration <= 0) fail('invalid shift duration');
  const feeds = [level.chute, ...(level.extraChutes ?? [])];
  const fixed = [...feeds.map(feed => feed.coord), ...level.docks.map(dock => dock.coord), ...level.obstacles];
  const inBounds = ({x,y}: GridCoord) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < level.width && y < level.height;
  if (fixed.some(cell => !inBounds(cell)) || new Set(fixed.map(key)).size !== fixed.length) fail('fixed equipment overlaps or is outside the floor');

  for (const feed of feeds) {
    if (![0,1,2,3].includes(feed.direction)) fail('invalid intake direction');
    const output = getNeighborCoord(feed.coord, feed.direction);
    if (!inBounds(output) || level.obstacles.some(cell => key(cell) === key(output)) || feeds.some(input => key(input.coord) === key(output))) fail('intake has no usable exit');
    if (!feed.schedule.length || feed.schedule.some((item, index) => !Number.isFinite(item.time)
      || item.time < 0 || item.time >= level.shiftDuration || (index > 0 && item.time < feed.schedule[index-1].time)
      || !shapes.includes(item.shape) || !colors.includes(item.color) || (item.fragile && !level.fragile))) fail('invalid cargo schedule');
  }

  function validateDocks(docks: CampaignLevel['docks']) {
    if (docks.length < 1 || docks.length > 2 || new Set(docks.map(dock => dock.id)).size !== docks.length
      || docks.some(dock => !isCount(dock.targetCount) || !colors.includes(dock.acceptedColor) || !shapes.includes(dock.acceptedShape))) fail('invalid delivery contract');
  }
  validateDocks(level.docks);
  if (level.change) {
    const { at, docks } = level.change;
    validateDocks(docks);
    if (!Number.isFinite(at) || at <= 0 || at >= level.shiftDuration || docks.length !== level.docks.length
      || docks.some((dock, index) => key(dock.coord) !== key(level.docks[index].coord) || dock.id !== level.docks[index].id)) fail('contract change must use the same docks during the shift');
  }
  const schedule = feeds.flatMap(feed => feed.schedule);
  const quota = (docks: CampaignLevel['docks']) => docks.reduce((total, dock) => total + dock.targetCount, 0);
  if (quota(level.docks) + (level.change ? quota(level.change.docks) : 0) > schedule.length) fail('not enough scheduled cargo');
  if (level.beltLimit !== undefined && (!isCount(level.beltLimit) || level.beltLimit > 64)) fail('invalid conveyor capacity');
  if (level.processorSeconds !== undefined && (!Number.isFinite(level.processorSeconds) || level.processorSeconds <= 0)) fail('invalid processor time');
}
