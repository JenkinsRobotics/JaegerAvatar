import { expect, test } from 'vitest';
import { GREEN, toRgba } from './chromaKey';

test('the green behind her becomes see-through, she stays, and nothing changes without the key', () => {
  const rgb = new Uint8Array([...GREEN, 250, 240, 230, 2, 170, 60, 60, 190, 120]), out = new Uint8ClampedArray(16);
  toRgba(rgb, out, true);
  expect(out[3]).toBe(0);                                   // the green itself
  expect([...out.slice(4, 8)]).toEqual([250, 240, 230, 255]);   // her
  expect(out[11]).toBe(0);                                  // green, a little off (a video encoder, a colour profile)
  expect(out[15]).toBeGreaterThan(0); expect(out[15]).toBeLessThan(255);   // an edge: partly there
  expect(out[13]).toBe(120);                                // and its green cast is taken out
  toRgba(rgb, out, false);
  expect([...out.slice(0, 4)]).toEqual([...GREEN, 255]);
});
