// A face the tracker saw, as what the engine can be told: where she looks, and her mouth.
// From the Studio's ui/studio/plugins/webcam/index.js (faceToPuppet): the same blendshapes, gains and mirroring.
// Mirrored: turn to your right and she turns to the viewer's right. Up is positive, as the engine's gaze is.
//
// The engine takes no head pose, so the turn of your head is added to your eyes' direction: its rig turns her head
// after her eyes on its own. Blink, brows, smile and head roll are measured by the tracker and have nowhere to go.
import { clamp, mouthPose, type Mouth } from './mouth.ts';

export type FaceResult = { faceBlendshapes?: { categories: { categoryName: string; score: number }[] }[]; facialTransformationMatrixes?: { data: ArrayLike<number> }[] };
export type Head = { yaw: number; pitch: number };
export type FaceControls = { gaze: [number, number]; mouth: Mouth | null; head: Head };

const HEAD_GAIN = 1.6, MOUTH_OPENS_AT = 0.06;
const hundredth = (x: number) => Math.round(x * 100) / 100;

/** `rest` is the head pose taken as facing the camera (the first one seen); null when no face was read. */
export function faceToControls(result: FaceResult | null | undefined, rest?: Head): FaceControls | null {
  const shapes = result?.faceBlendshapes?.[0]?.categories;
  if (!Array.isArray(shapes) || shapes.some(c => !Number.isFinite(c.score))) return null;
  const by = Object.fromEntries(shapes.map(c => [c.categoryName, c.score])), get = (name: string) => by[name] ?? 0;
  const m = result?.facialTransformationMatrixes?.[0]?.data, head = { yaw: 0, pitch: 0 };
  if (m) {
    if (m.length !== 16 || !Array.from(m).every(Number.isFinite)) return null;
    head.yaw = clamp(-Math.asin(clamp(m[8], -1, 1)) * HEAD_GAIN, -1, 1);
    head.pitch = clamp(Math.atan2(m[9], m[10]) * HEAD_GAIN, -1, 1);
  }
  const eyesX = -clamp((get('eyeLookOutLeft') - get('eyeLookInLeft') + get('eyeLookInRight') - get('eyeLookOutRight')) * 0.8, -1, 1);
  const eyesY = clamp((get('eyeLookUpLeft') + get('eyeLookUpRight') - get('eyeLookDownLeft') - get('eyeLookDownRight')) * 0.7, -1, 1);
  const jaw = clamp(get('jawOpen') * 1.5);
  return {
    head,
    gaze: [hundredth(clamp(eyesX + head.yaw - (rest?.yaw ?? 0), -1, 1)), hundredth(clamp(eyesY + head.pitch - (rest?.pitch ?? 0), -1, 1))],
    mouth: jaw < MOUTH_OPENS_AT ? null : mouthPose(jaw, (get('mouthStretchLeft') + get('mouthStretchRight')) * 0.8, get('mouthPucker') + get('mouthFunnel')),
  };
}
