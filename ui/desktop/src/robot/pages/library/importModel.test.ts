import { expect, test } from 'vitest';
import { refusal } from './importModel.ts';

const limits = { packs: [], largest_bytes: 128_000_000, chunk_bytes: 2_000_000 };

test('only a .vrm or .glb inside the size limit is sent', () => {
  expect(refusal({ name: 'Mika.VRM', size: 14_000_000 }, limits)).toBe('');
  expect(refusal({ name: 'robot.glb', size: 500 }, limits)).toBe('');
  expect(refusal({ name: 'mika.fbx', size: 500 }, limits)).toMatch(/\.vrm or \.glb/);
  expect(refusal({ name: 'big.vrm', size: 200_000_000 }, limits)).toMatch(/at most 128 MB/);
  expect(refusal({ name: 'none.vrm', size: 0 }, limits)).toMatch(/empty/);
});
