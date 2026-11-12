import { describe, expect, it } from 'vitest';
import { Shift } from '../src/shift';
import { Direction, TileType } from '../src/core/types';

function buildRoute(shift: Shift) {
  shift.edit({x: 2, y: 1}, {type: 'sorter', dir: Direction.EAST});
  for (let x = 3; x <= 5; x++) shift.edit({x, y: 1}, {type: 'belt', dir: Direction.EAST});
  shift.edit({x: 2, y: 2}, {type: 'belt', dir: Direction.SOUTH});
  shift.edit({x: 2, y: 3}, {type: 'sprayer', dir: Direction.SOUTH});
  shift.edit({x: 2, y: 4}, {type: 'stamper', dir: Direction.SOUTH});
  shift.edit({x: 2, y: 5}, {type: 'belt', dir: Direction.SOUTH});
  for (let x = 2; x <= 5; x++) shift.edit({x, y: 6}, {type: 'belt', dir: Direction.EAST});
}

describe('Level 1 shift controller', () => {
  it('applies edits, history and reset directly to the simulation grid', () => {
    const shift = new Shift();
    expect(shift.edit({x: 1, y: 1}, {type: 'belt', dir: Direction.EAST})).toBe(false);
    const coord = {x: 2, y: 1};
    shift.edit(coord, {type: 'belt', dir: Direction.EAST});
    shift.edit(coord, {type: 'sorter', dir: Direction.SOUTH, filter: 'color'});
    expect(shift.engine.sorters.get('2,1')?.filter).toEqual({color:'RED', shape:undefined});
    shift.undo();
    expect(shift.engine.conveyors.get('2,1')?.direction).toBe(Direction.EAST);
    shift.redo();
    expect(shift.engine.grid.getTile(coord)?.type).toBe(TileType.SORTER);
    shift.resetLayout();
    expect(shift.engine.sorters.size).toBe(0);
    expect(shift.engine.chutes.size).toBe(1);
    shift.undo();
    expect(shift.engine.sorters.size).toBe(1);
  });

  it('pauses simulation time and allows a clean retry while retaining construction', () => {
    const shift = new Shift();
    buildRoute(shift);
    shift.toggle();
    shift.advance(4);
    shift.toggle();
    const before = shift.engine.simulationTime;
    shift.advance(10);
    expect(shift.engine.simulationTime).toBe(before);
    expect(shift.edit({x: 0, y: 0}, {type: 'belt', dir: Direction.EAST})).toBe(false);
    shift.toggle();
    shift.advance(40);
    expect(shift.state).toBe('won');
    shift.retry();
    expect(shift.state).toBe('planning');
    expect(shift.engine.packages.size).toBe(0);
    expect(shift.counts.map(dock => dock.delivered)).toEqual([0, 0]);
    expect(shift.engine.machines.size).toBe(2);
    expect(shift.timeLeft).toBe(60);
  });

  it('produces the same winning tick and totals across different frame cadences', () => {
    function run(delta: number) {
      const shift = new Shift();
      buildRoute(shift);
      const processed = new Set<string>();
      shift.engine.subscribe(event => {
        if (event.type === 'MACHINE_PROCESSED') processed.add(event.data.kind);
      });
      shift.toggle();
      for (let i = 0; i < 60 / delta && shift.state === 'running'; i++) shift.advance(delta);
      expect(shift.state).toBe('won');
      expect(shift.counts.map(({delivered, rejected}) => [delivered, rejected])).toEqual([[10, 0], [10, 0]]);
      expect(processed.size).toBe(2);
      return shift.engine.simulationTime;
    }
    expect(run(1 / 120)).toBe(run(1 / 24));
  });

  it('times out a blocked intake at the actual 60-second simulation boundary', () => {
    const shift = new Shift();
    shift.toggle();
    shift.advance(120);
    expect(shift.state).toBe('lost');
    expect(shift.timeLeft).toBe(0);
    expect(shift.engine.simulationTime).toBeCloseTo(60, 9);
    expect(shift.engine.chuteBlockedMap.get('1,1')).toBe(true);
  });

  it('rejects cargo at the wrong dock and fails once the full manifest is resolved', () => {
    const shift = new Shift();
    for (let x = 2; x <= 5; x++) shift.edit({x,y:1}, {type:'belt', dir:Direction.EAST});
    shift.toggle();
    shift.advance(60);
    expect(shift.state).toBe('lost');
    expect(shift.counts[0]).toMatchObject({delivered:10, rejected:10});
    expect(shift.timeLeft).toBeGreaterThan(0);
  });
});
