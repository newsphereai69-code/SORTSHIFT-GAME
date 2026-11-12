import { describe, expect, it } from 'vitest';
import { campaign } from '../src/campaign';
import { decodeSave, goalResults, purchase, recordWin, starsFor } from '../src/progression';
import { Shift } from '../src/shift';
import { alternateSolutions, solutions, parallelPaint } from './campaign-solutions';

function run(index: number, build: typeof solutions[number], upgrades?: {motor:boolean;processor:boolean;capacity:boolean}) {
  const shift = new Shift(campaign[index], upgrades);
  for (const [x,y,piece] of build) expect(shift.edit({x,y},piece), `L${index+1} tile ${x},${y}`).toBe(true);
  shift.toggle();
  shift.advance(60);
  return shift;
}

const result = (shift: Shift) => ({
  time: shift.engine.simulationTime, pieces: shift.pieces, rejected: shift.rejected, padded: shift.paddedBelts,
});

describe('Phase E balance', () => {
  it.each(campaign.map((level,index) => [level.name,index] as const))('%s still earns all three stars with stock machinery', (_, index) => {
    const shift = run(index,index === 5 ? parallelPaint : solutions[index]);
    expect(shift.state).toBe('won');
    expect(starsFor(result(shift), shift.level.challenge)).toBe(3);
  });

  it.each(Object.keys(alternateSolutions).map(Number))('level index %s has another working build', index => {
    const shift = run(index, alternateSolutions[index]);
    expect(shift.state).toBe('won');
    expect(shift.rejected).toBe(0);
    console.log('Alternate',index+1,shift.engine.simulationTime.toFixed(2),shift.pieces,starsFor(result(shift),shift.level.challenge));
  });

  it('requires both timing and footprint, and counts padded belts independently', () => {
    const color = run(2,solutions[2]);
    const base = result(color);
    expect(goalResults({...base,pieces:5},color.level.challenge).map(goal => goal.passed)).toEqual([true,false]);
    expect(starsFor({...base,pieces:5},color.level.challenge)).toBe(2);
    const paddedEverywhere = solutions[7].map(([x,y,piece]): typeof solutions[number][number] => [x,y,{...piece,padded:true}]);
    const fragile = run(7,paddedEverywhere);
    expect(fragile.state).toBe('won');
    expect(fragile.paddedBelts).toBe(8);
    expect(starsFor(result(fragile),fragile.level.challenge)).toBe(2);
  });

  it('makes spare capacity useful on the bottleneck without requiring it', () => {
    const stock = run(5,parallelPaint);
    const expanded = run(5,parallelPaint,{motor:false,processor:false,capacity:true});
    expect(stock.beltLimit).toBe(12);
    expect(expanded.beltLimit).toBe(15);
    expect(expanded.engine.simulationTime).toBe(stock.engine.simulationTime);
  });

  it('derives currency from validated milestone records and retains valid legacy stars', () => {
    const save = decodeSave(null);
    recordWin(save,0,{time:39,rejected:0,pieces:12});
    recordWin(save,1,{time:10,rejected:0,pieces:7});
    expect(purchase(save,'motor')).toBe(true);
    const recovered = decodeSave(JSON.stringify({...save,bucks:1999,upgrades:{...save.upgrades,processor:true}}));
    expect(recovered.bucks).toBe(50);
    expect(recovered.upgrades).toEqual({motor:true,processor:false,capacity:false});
    expect(recovered.records).toEqual(save.records);
    expect(recordWin(recovered,0,{time:38,rejected:0,pieces:12})).toMatchObject({payout:0,bestTime:true,bestScore:true});
    expect(recovered.bucks).toBe(50);
    expect(purchase({...save,bucks:NaN},'capacity')).toBe(false);
  });
});
