// The face sheet: every feeling, reaction and mouth shape of the avatar on stage, each as one frame from the real
// engine, laid out as a labelled grid on one canvas. shoot() tells the avatar each pose in turn and takes the frame
// that follows; the pictures are the engine's own, never drawn here.
import type { Offers } from '../../players.ts';

export type Cell = { group: string; name: string; op: string; value: unknown; settle_ms: number };
export type Frame = { width: number; height: number; bytes: Uint8Array };

const mouth = (viseme: string, shape: object, vowels: object = {}) => ({ jaw: 0, wide: 0, round: 0, teeth: 0, shut: 0, tuck: 0, ...shape, vowels, viseme });
// The Studio's mouth setpoints (ui/studio/exhibit.js MOUTHS), as avatar-control/v1 mouth values.
const MOUTHS: [string, unknown][] = [['"aa"', mouth('aa', { jaw: .75 }, { aa: .8 })], ['"ee"', mouth('ee', { jaw: .32, wide: .9 }, { ee: .8 })],
  ['"oo"', mouth('ou', { jaw: .3, round: .9 }, { ou: .8 })], ['m / b / p', mouth('p', { jaw: .7, shut: 1 })], ['f / v', mouth('f', { jaw: .7, tuck: 1 })]];

/** Every pose to shoot, in the sheet's order. A feeling is given time to settle; a reaction is caught on its way. */
export const cellsOf = (offers: Partial<Offers>): Cell[] => [
  ...(offers.emotions ?? []).map(name => ({ group: 'Feelings', name, op: 'emotion', value: name, settle_ms: 900 })),
  ...(offers.reactions ?? []).map(name => ({ group: 'Reactions', name, op: 'reaction', value: name, settle_ms: 600 })),
  { group: 'Mouth shapes', name: 'rest', op: 'speaking', value: false, settle_ms: 400 },
  ...MOUTHS.map(([name, value]) => ({ group: 'Mouth shapes', name, op: 'mouth', value, settle_ms: 400 })),
];

const PAD = 16, HEAD = 30, LABEL = 22, GAP = 10;
export type Layout = { width: number; height: number; heads: { title: string; y: number }[]; spots: { x: number; y: number }[] };

/** Where each cell goes: a heading above each group, `columns` cells a row, the name under each picture. */
export function layout(groups: string[], cell: { width: number; height: number }, columns: number): Layout {
  const heads: Layout['heads'] = [], spots: Layout['spots'] = [];
  let y = PAD, column = 0;
  groups.forEach((group, i) => {
    if (group !== groups[i - 1]) {
      if (i) y += cell.height + LABEL + GAP;
      heads.push({ title: group, y }); y += HEAD; column = 0;
    } else if (++column === columns) { column = 0; y += cell.height + LABEL + GAP; }
    spots.push({ x: PAD + column * (cell.width + GAP), y });
  });
  return { width: PAD * 2 + columns * cell.width + (columns - 1) * GAP, height: groups.length ? y + cell.height + LABEL + PAD : PAD * 2, heads, spots };
}

const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** Tell the avatar each pose and hand back the frame that follows it. The stream is read the whole time, so a frame
 *  is never an old one waiting in the pipe. Ends early when `signal` aborts or the stream ends. */
export async function shoot(cells: Cell[], stream: AsyncIterable<Frame>, tell: (op: string, value: unknown) => Promise<{ ok: boolean; error?: string }>,
  signal: AbortSignal, shot: (index: number, frame: Frame) => void): Promise<void> {
  let latest: Frame | undefined, count = 0, ended = false, failed: unknown;
  void (async () => { try { for await (const frame of stream) { latest = frame; count++; } } catch (e) { failed = e; } finally { ended = true; } })();
  const fresh = async () => { const seen = count; while (count === seen && !ended && !signal.aborted) await pause(30); };
  await fresh();
  for (let i = 0; i < cells.length && !ended && !signal.aborted; i++) {
    const told = await tell(cells[i].op, cells[i].value);
    if (!told.ok) continue;                      // a pose this look refuses leaves its cell empty
    await pause(cells[i].settle_ms);
    await fresh();
    if (latest && !signal.aborted) shot(i, latest);
  }
  if (failed && !signal.aborted) throw failed;   // why the stream ended, as the error it gave
}

/** An empty sheet of the layout's size: dark, with each group's heading. */
export function begin(canvas: HTMLCanvasElement, plan: Layout): CanvasRenderingContext2D {
  canvas.width = plan.width; canvas.height = plan.height;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#05070b'; g.fillRect(0, 0, plan.width, plan.height);
  g.fillStyle = '#8b94a7'; g.font = '600 13px system-ui, sans-serif'; g.textAlign = 'left';
  for (const head of plan.heads) g.fillText(head.title, PAD, head.y + 18);
  return g;
}

/** One frame (RGB bytes) into its cell of the sheet, with its name under it. */
export function paint(g: CanvasRenderingContext2D, frame: Frame, spot: { x: number; y: number }, cell: { width: number; height: number }, name: string) {
  const scratch = document.createElement('canvas'); scratch.width = frame.width; scratch.height = frame.height;
  const image = new ImageData(frame.width, frame.height), px = image.data;
  for (let i = 0, o = 0; i < frame.bytes.length; i += 3, o += 4) { px[o] = frame.bytes[i]; px[o + 1] = frame.bytes[i + 1]; px[o + 2] = frame.bytes[i + 2]; px[o + 3] = 255; }
  scratch.getContext('2d')!.putImageData(image, 0, 0);
  g.drawImage(scratch, spot.x, spot.y, cell.width, cell.height);
  g.fillStyle = '#c9d1e0'; g.font = '12px system-ui, sans-serif'; g.textAlign = 'center';
  g.fillText(name.replaceAll('_', ' '), spot.x + cell.width / 2, spot.y + cell.height + 15, cell.width);
}
