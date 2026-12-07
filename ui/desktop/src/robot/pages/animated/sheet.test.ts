import { expect, test } from 'vitest';
import { cellsOf, layout, shoot, type Frame } from './sheet.ts';

test('the sheet has every feeling and reaction the look offers, then the mouth shapes', () => {
  const cells = cellsOf({ emotions: ['joy', 'sad'], reactions: ['wink'] });
  expect(cells.map(c => `${c.group}:${c.name}`).slice(0, 4)).toEqual(['Feelings:joy', 'Feelings:sad', 'Reactions:wink', 'Mouth shapes:rest']);
  expect(cells.filter(c => c.op === 'mouth')).toHaveLength(5);
  expect(cellsOf({}).every(c => c.group === 'Mouth shapes')).toBe(true);
});

test('cells wrap at the column count and each group starts a new row under its heading', () => {
  const plan = layout(['A', 'A', 'A', 'B'], { width: 100, height: 50 }, 2);
  expect(plan.heads).toEqual([{ title: 'A', y: 16 }, { title: 'B', y: 16 + 30 + 2 * 82 }]);
  expect(plan.spots).toEqual([{ x: 16, y: 46 }, { x: 126, y: 46 }, { x: 16, y: 128 }, { x: 16, y: 240 }]);
  expect([plan.width, plan.height]).toEqual([242, 240 + 50 + 22 + 16]);
  expect(layout([], { width: 100, height: 50 }, 2).spots).toEqual([]);
});

test('each pose is told, then the frame that follows is taken; a refused pose leaves its cell empty', async () => {
  const frame = (n: number): Frame => ({ width: 1, height: 1, bytes: new Uint8Array([n, 0, 0]) });
  let n = 0;
  const stop = new AbortController(), told: string[] = [], shots: [number, number][] = [];
  async function* stream() { while (!stop.signal.aborted) { yield frame(++n); await new Promise(r => setTimeout(r, 5)); } }
  const cells = cellsOf({ emotions: ['joy', 'nope'] }).slice(0, 3).map(c => ({ ...c, settle_ms: 20 }));
  await shoot(cells, stream(), async (op, value) => { told.push(`${op}:${value}`); return { ok: value !== 'nope' }; }, stop.signal, (i, f) => shots.push([i, f.bytes[0]]));
  stop.abort();
  expect(told).toEqual(['emotion:joy', 'emotion:nope', 'speaking:false']);
  expect(shots.map(s => s[0])).toEqual([0, 2]);
  expect(shots[1][1]).toBeGreaterThan(shots[0][1]);      // a later frame, not the one from before the pose
});

test('a stream that cannot be read says why', async () => {
  async function* none(): AsyncGenerator<Frame> { throw new Error('No avatar is being drawn.'); }
  await expect(shoot(cellsOf({}), none(), async () => ({ ok: true }), new AbortController().signal, () => undefined)).rejects.toThrow('No avatar is being drawn.');
});
