import { describe, expect, it, vi } from 'vitest';
import { campaign } from '../src/campaign';
import { decodeSave, loadSave, persist, purchase, recordWin, starsFor } from '../src/progression';
import { Shift } from '../src/shift';

const clean = {time:37.17, rejected:0, pieces:12};

describe('campaign progression', () => {
  it('scores a clear, accuracy, and the optional challenge independently', () => {
    const goal = campaign[0].challenge;
    expect(starsFor(clean, goal)).toBe(3);
    expect(starsFor({...clean,time:44}, goal)).toBe(2);
    expect(starsFor({...clean,time:44,rejected:1}, goal)).toBe(1);
    expect(starsFor({...clean,rejected:1}, goal)).toBe(2);
    expect(starsFor({...clean,pieces:8}, campaign[1].challenge)).toBe(2);
  });

  it('unlocks sequentially, pays milestones once and saves independent bests', () => {
    const save = decodeSave(null);
    expect(recordWin(save,1,{...clean,time:10})).toBeUndefined();
    expect(recordWin(save,0,{...clean,time:44})?.payout).toBe(55);
    expect(save.unlocked).toBe(2);
    expect(recordWin(save,0,clean)?.payout).toBe(20);
    expect(recordWin(save,0,{...clean,time:39})?.payout).toBe(0);
    expect(save.bucks).toBe(75);
    expect(save.records.level_01).toMatchObject({stars:3,time:37.17});
    expect(recordWin(save,1,{...clean,time:9,pieces:7})?.payout).toBe(80);
    expect(save.unlocked).toBe(3);
  });

  it('validates purchases and applies bought upgrades on a new shift', () => {
    const save = decodeSave(null);
    expect(purchase(save,'motor')).toBe(false);
    expect(purchase(save,'constructor')).toBe(false);
    save.bucks = 370;
    expect(purchase(save,'motor')).toBe(true);
    expect(purchase(save,'processor')).toBe(true);
    expect(purchase(save,'capacity')).toBe(true);
    expect(purchase(save,'motor')).toBe(false);
    expect(save.bucks).toBe(0);
    const shift = new Shift(campaign[9],save.upgrades);
    expect(shift.beltLimit).toBe(19);
    shift.edit({x:0,y:0},{type:'belt',dir:1});
    shift.edit({x:1,y:0},{type:'sprayer',dir:1});
    expect(shift.engine.conveyors.get('0,0')?.speed).toBe(2.2);
    expect(shift.engine.machines.get('1,0')?.processingDuration).toBeCloseTo(.425);
  });

  it('persists unlocks, upgrades, scores, and settings and recovers invalid saves', () => {
    const memory = new Map<string,string>();
    vi.stubGlobal('localStorage', {
      getItem: (key:string) => memory.get(key) ?? null,
      setItem: (key:string,value:string) => memory.set(key,value),
    });
    try {
      const save = loadSave();
      recordWin(save,0,clean);
      recordWin(save,1,{...clean,time:10,pieces:7});
      purchase(save,'motor');
      save.settings = {sound:true,speed:2,grid:false};
      expect(persist(save)).toBe(true);
      expect(loadSave()).toEqual(save);
      expect(decodeSave('{invalid')).toEqual(decodeSave(null));
      expect(decodeSave('{"version":2}')).toEqual(decodeSave(null));
      expect(decodeSave(JSON.stringify({version:1, unlocked:10, bucks:-1, records:{level_02:{stars:3,time:3,score:100}}})))
        .toEqual(decodeSave(null));
      vi.stubGlobal('localStorage', {getItem:()=>{throw Error('Disabled');},setItem:()=>{throw Error('Disabled');}});
      expect(loadSave()).toEqual(decodeSave(null));
      expect(persist(save)).toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
