// One moment of microphone sound as a mouth pose, or null in a quiet moment.
// From the Studio's ui/studio/plugins/lipsync.js (mouthFrom). `spectrum` is in decibels, as an AnalyserNode gives it.
import { clamp, mouthPose, type Mouth } from './mouth.ts';

export function micMouth(samples: ArrayLike<number>, spectrum: ArrayLike<number>, sampleRate: number): Mouth | null {
  let energy = 0;
  for (let i = 0; i < samples.length; i++) energy += samples[i] * samples[i];
  const level = clamp((Math.sqrt(energy / samples.length) - 0.012) * 9);
  if (level < 0.03) return null;
  const hz = sampleRate / (spectrum.length * 2);
  const band = (low: number, high: number) => { let sum = 0; for (let i = Math.floor(low / hz); i < Math.min(spectrum.length, high / hz); i++) sum += 10 ** (spectrum[i] / 20); return sum; };
  const low = band(200, 900), mid = band(1500, 3000), hiss = band(4000, 8000);
  const round = low > mid * 2.7 ? 1 : 0, teeth = clamp(hiss / (low + mid + hiss + 1e-6) * 2 - 0.3) * clamp(level * 3);
  return mouthPose(level * (round ? 0.55 : 0.9) * (1 - teeth * 0.7), round ? 0 : clamp(mid / (low + 1e-6)) * level, round * level, teeth);
}
