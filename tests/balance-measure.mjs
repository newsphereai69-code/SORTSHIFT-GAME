import { campaign } from '../src/campaign.ts';
import { Shift } from '../src/shift.ts';
import { solutions, parallelPaint } from './campaign-solutions.ts';

export function measure(index, build, upgrades) {
  const shift = new Shift(campaign[index], upgrades);
  let direction = shift.level.chute.direction;
  let tool = 'inspect', rotations = 0, selections = 0, padToggles = 0, padded = false;
  for (const [x,y,piece] of build) {
    rotations += (piece.dir - direction + 4) % 4;
    direction = piece.dir;
    if (piece.type !== tool) { selections++; tool = piece.type; }
    if (Boolean(piece.padded) !== padded) { padToggles++; padded = !padded; }
    if (!shift.edit({x,y},piece)) throw new Error('Invalid fixture tile ' + [index,x,y]);
  }
  shift.toggle();
  let peakQueue = 0, intakeBlockedTicks = 0;
  let firstQuota = null;
  const count = campaign[index].docks.reduce((sum,dock) => sum + dock.targetCount, 0);
  const phaseCount = campaign[index].change?.docks.reduce((sum,dock) => sum + dock.targetCount,0) ?? 0;
  while (shift.state === 'running') {
    shift.advance(1 / 60);
    if (phaseCount && firstQuota === null && shift.phase === 0 && shift.counts.every(dock => dock.delivered >= dock.target)) {
      firstQuota = Number(shift.engine.simulationTime.toFixed(2));
    }
    const waiting = [...shift.engine.packages.values()].filter(pkg => pkg.isBlocked).length;
    peakQueue = Math.max(peakQueue, waiting);
    if ([...shift.engine.chuteBlockedMap.values()].some(Boolean)) intakeBlockedTicks++;
  }
  const time = shift.engine.simulationTime;
  return {state:shift.state,time:+time.toFixed(2), placements:build.length,rotations,selections,padToggles,
    totalActions:build.length+rotations+selections+padToggles+1, belts:shift.belts, peakQueue,
    intakeBlocked:+(intakeBlockedTicks/60).toFixed(2), throughput:+((count+phaseCount)/time).toFixed(2),firstQuota};
}

const motor = {motor:true,processor:false,capacity:false};
const processor = {motor:false,processor:true,capacity:false};
const rows = solutions.map((build,index) => {
  const layout = index === 5 ? parallelPaint : build;
  return {level:index+1,...measure(index,layout),motor:measure(index,layout,motor).time,
    tuned:measure(index,layout,processor).time};
});
console.log(JSON.stringify({rows,singlePaint:measure(5,solutions[5])},null,2));
