import { expect, test, vi } from 'vitest';
import { faceToControls, type FaceResult } from './faceControls.ts';
import { micMouth } from './micMouth.ts';
import { sender } from './sender.ts';

const face = (scores: Record<string, number>, matrix?: number[]): FaceResult => ({
  faceBlendshapes: [{ categories: Object.entries(scores).map(([categoryName, score]) => ({ categoryName, score })) }],
  ...(matrix ? { facialTransformationMatrixes: [{ data: matrix }] } : {}),
});
const turned = (yaw_rad: number) => { const m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; m[8] = Math.sin(yaw_rad); m[10] = Math.cos(yaw_rad); return m; };

test('a still face looks straight ahead with her mouth left alone', () => {
  expect(faceToControls(face({ jawOpen: 0.01 }), { yaw: 0, pitch: 0 })).toMatchObject({ gaze: [0, 0], mouth: null });
});

test('eyes and head turn the look, mirrored, up positive, inside -1..1', () => {
  // The tracker names eyes by the person's own left and right: looking to your left is out on the left eye, in on the right.
  expect(faceToControls(face({ eyeLookOutLeft: 0.5, eyeLookInRight: 0.5 }))!.gaze).toEqual([-0.8, 0]);
  expect(faceToControls(face({ eyeLookUpLeft: 0.5, eyeLookUpRight: 0.5 }))!.gaze).toEqual([0, 0.7]);
  const head = faceToControls(face({}, turned(0.25)))!;
  expect(head.head.yaw).toBeCloseTo(-0.4);
  expect(head.gaze).toEqual([-0.4, 0]);
  expect(faceToControls(face({}, turned(0.25)), head.head)!.gaze).toEqual([0, 0]);          // the resting pose is taken out
  expect(faceToControls(face({ eyeLookOutLeft: 1, eyeLookInRight: 1 }, turned(1)))!.gaze).toEqual([-1, 0]);
});

test('an open mouth is a whole engine mouth command', () => {
  const { mouth } = faceToControls(face({ jawOpen: 0.4, mouthPucker: 0.5 }))!;
  expect(mouth).toEqual({ jaw: 0.6, wide: 0, round: 0.5, teeth: 0, shut: 0, tuck: 0, vowels: {}, viseme: 'open' });
});

test('what is not a face reading is nothing to send', () => {
  expect(faceToControls(null)).toBeNull();
  expect(faceToControls({ faceBlendshapes: [] })).toBeNull();
  expect(faceToControls(face({ jawOpen: NaN }))).toBeNull();
  expect(faceToControls(face({}, [1, 2, 3]))).toBeNull();
});

test('the microphone opens her mouth with the voice and leaves it in silence', () => {
  const spectrum = new Float32Array(512).fill(-100);
  expect(micMouth(new Float32Array(1024), spectrum, 48000)).toBeNull();
  const loud = Float32Array.from({ length: 1024 }, (_, i) => 0.2 * Math.sin(i / 5));
  const pose = micMouth(loud, spectrum, 48000)!;
  expect(pose.jaw).toBeGreaterThan(0.2);
  for (const v of [pose.jaw, pose.wide, pose.round, pose.teeth]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
});

test('the sender sends the newest of each kind once, and closes her mouth once', async () => {
  vi.useFakeTimers();
  const told: [string, unknown][] = [];
  const s = sender(async (op, value) => { told.push([op, value]); return { ok: true }; }, () => {}, 50);
  s.mouth(null);                                          // nothing was opened: nothing to close
  s.put('gaze', [0.1, 0]); s.put('gaze', [0.2, 0]);
  await vi.advanceTimersByTimeAsync(60);
  s.put('gaze', [0.2, 0]);                                // unchanged
  const open = faceToControls(face({ jawOpen: 0.4 }))!.mouth!;
  s.mouth(open); s.mouth(null); s.mouth(null);
  await vi.advanceTimersByTimeAsync(60);
  s.close(); vi.useRealTimers();
  expect(told).toEqual([['gaze', [0.2, 0]], ['speaking', false]]);
});
