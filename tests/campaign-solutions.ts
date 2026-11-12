import { Direction } from '../src/core/types';
import { Piece } from '../src/shift';

type Point = [number, number];
export type Build = [number, number, Piece];
function line(points: Point[], equipment: Record<string, Partial<Piece>> = {}): Build[] {
  const tiles: Build[] = [];
  for (let i = 1; i < points.length; i++) {
    const [endX,endY] = points[i];
    let [x,y] = points[i-1];
    if (x !== endX && y !== endY) throw new Error('Diagonal fixture segment');
    const dx = Math.sign(endX-x), dy = Math.sign(endY-y);
    const dir = dx > 0 ? Direction.EAST : dx < 0 ? Direction.WEST : dy > 0 ? Direction.SOUTH : Direction.NORTH;
    while (x !== endX || y !== endY) {
      if (i !== 1 || x !== points[0][0] || y !== points[0][1]) {
        tiles.push([x,y,{type:'belt',dir,...equipment[[x,y].join(',')]}]);
      }
      x += dx;
      y += dy;
    }
  }
  return tiles;
}

export const parallelPaint = [
  ...line([[0,1],[2,1],[2,3],[7,3]], {'1,1':{type:'sprayer'}}),
  ...line([[0,5],[3,5],[3,3]], {'1,5':{type:'sprayer'}}),
];

export const solutions: Build[][] = [
  [...line([[1,1],[6,1]], {'2,1':{type:'sorter'}}), ...line([[2,1],[2,6],[6,6]])],
  line([[1,5],[2,5],[2,2],[6,2]]),
  line([[1,3],[6,3]], {'3,3':{type:'sprayer'}}),
  line([[6,1],[6,6],[1,6]], {'6,4':{type:'stamper'}}),
  [...line([[0,2],[7,2]], {'2,2':{type:'sorter'}}), ...line([[2,2],[2,6],[6,6]])],
  [...line([[0,1],[2,1],[2,3],[7,3]], {'5,3':{type:'sprayer'}}), ...line([[0,5],[3,5],[3,3]])],
  [...line([[0,1],[1,1],[1,2],[7,2]], {'3,2':{type:'sprayer'}}), ...line([[7,6],[6,6],[6,5],[0,5]], {'3,5':{type:'stamper'}})],
  line([[1,6],[3,6],[3,1],[1,1]], {'3,6':{padded:true},'3,1':{padded:true}}),
  [...line([[0,2],[7,2]]), ...line([[0,5],[4,5],[4,2]], {'2,5':{type:'sprayer'}})],
  [...line([[0,1],[7,1]], {'2,1':{type:'sorter'}}), ...line([[2,1],[2,4],[4,4],[4,6]]),
    ...line([[0,6],[7,6]], {'1,6':{type:'sprayer'},'2,6':{type:'stamper'}})],
];

export const alternateSolutions: Record<number, Build[]> = {
  0: [...line([[1,1],[6,1]], {'2,1':{type:'sorter'}}), ...line([[2,1],[2,5],[6,5],[6,6]])],
  1: line([[1,5],[6,5],[6,2]]),
  2: line([[1,3],[2,3],[2,4],[3,4],[3,3],[6,3]], {'3,3':{type:'sprayer'}}),
  3: line([[6,1],[6,2],[7,2],[7,6],[1,6]], {'7,4':{type:'stamper'}}),
  4: [...line([[0,2],[7,2]], {'1,2':{type:'sorter'}}), ...line([[1,2],[1,3],[2,3],[2,6],[6,6]])],
  5: solutions[5],
  6: [...line([[0,1],[1,1],[1,2],[7,2]], {'3,2':{type:'sprayer'}}), ...line([[7,6],[6,6],[6,7],[0,7],[0,5]], {'3,7':{type:'stamper'}})],
  7: line([[1,6],[4,6],[4,1],[1,1]], {'4,6':{padded:true},'4,1':{padded:true}}),
  8: [...line([[0,2],[7,2]]), ...line([[0,5],[7,5],[7,2]], {'2,5':{type:'sprayer'}})],
  9: [...line([[0,1],[7,1]], {'1,1':{type:'sorter'}}), ...line([[1,1],[1,6]]),
    ...line([[0,6],[7,6]], {'1,6':{type:'sprayer'},'2,6':{type:'stamper'}})],
};
