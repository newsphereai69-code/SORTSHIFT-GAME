import { describe, expect, it } from 'vitest';
import { campaign } from '../src/campaign';
import { Shift } from '../src/shift';
import { Build, parallelPaint, solutions } from './campaign-solutions';

function simulate(index: number, build: Build[], delta = 1 / 30) {
  const shift = new Shift(campaign[index]);
  for (const [x,y,piece] of build) expect(shift.edit({x,y}, piece), `tile ${x},${y}`).toBe(true);
  shift.toggle();
  for (let t = 0; t <= shift.level.shiftDuration && shift.state === 'running'; t += delta) shift.advance(delta);
  return shift;
}

describe('handcrafted campaign', () => {
  it.each(campaign.map((level,index) => [level.name,index] as const))('%s is solvable with base machinery', (_, index) => {
    const shift = simulate(index, solutions[index]);
    expect(shift.state).toBe('won');
    expect(shift.rejected).toBe(0);
    expect(shift.counts.every(dock => dock.delivered >= dock.target)).toBe(true);
    console.log(`${shift.level.name}: ${shift.engine.simulationTime.toFixed(2)}s / ${shift.pieces} pieces`);
  });

  it('parallel paint lines beat the bottleneck challenge without upgrades', () => {
    const single = simulate(5, solutions[5]);
    const parallel = simulate(5, parallelPaint);
    expect(parallel.state).toBe('won');
    expect(parallel.engine.simulationTime).toBeLessThan(single.engine.simulationTime);
    expect(parallel.engine.simulationTime).toBeLessThanOrEqual(campaign[5].challenge.time!);
  });

  it('rejects fragile cargo at an unpadded turn', () => {
    const build = solutions[7].map(([x,y,piece]): Build => [x,y,{...piece,padded:false}]);
    const shift = simulate(7, build);
    expect(shift.state).toBe('lost');
    expect(shift.rejected).toBe(8);
  });

  it('enforces the first contract deadline and restores the first phase on retry', () => {
    expect(simulate(8, []).state).toBe('lost');
    const shift = simulate(8, solutions[8]);
    expect(shift.phase).toBe(1);
    shift.retry();
    expect(shift.phase).toBe(0);
    expect(shift.contracts[0].acceptedColor).toBe('BROWN');
    expect(shift.counts[0].delivered).toBe(0);
  });

  it('rejects invalid floor plans and incompatible contract changes', () => {
    const level = campaign[8];
    expect(() => new Shift({...level, obstacles:[level.chute.coord]})).toThrow(/overlaps/);
    expect(() => new Shift({...level, docks:[]})).toThrow(/delivery contract/);
    expect(() => new Shift({...level, change:{at:60,docks:level.docks}})).toThrow(/contract change/);
    expect(() => new Shift({...level, chute:{...level.chute, schedule:[{time:-1,shape:level.docks[0].acceptedShape,color:level.docks[0].acceptedColor}]}})).toThrow(/schedule/);
  });

  it('rejects unavailable tools, invalid directions, and unearned conveyor capacity', () => {
    const shift = new Shift(campaign[1]);
    expect(shift.edit({x:0,y:0},{type:'stamper',dir:1})).toBe(false);
    expect(shift.edit({x:0,y:0},{type:'belt',dir:4 as 1})).toBe(false);
    const final = new Shift(campaign[9]);
    for (let x=0;x<8;x++) expect(final.edit({x,y:0},{type:'belt',dir:1})).toBe(true);
    for (let x=0;x<8;x++) if (x !== 3 && x !== 4) expect(final.edit({x,y:2},{type:'belt',dir:1})).toBe(true);
    expect(final.edit({x:0,y:3},{type:'belt',dir:1})).toBe(true);
    expect(final.edit({x:1,y:3},{type:'belt',dir:1})).toBe(true);
    expect(final.edit({x:2,y:3},{type:'belt',dir:1})).toBe(false);
  });
});
