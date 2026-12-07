// The microphone, for as long as live lip sync is on: read as a mouth pose, never recorded, played or sent.
// From the Studio's ui/studio/plugins/lipsync.js (start).
import { micMouth } from './micMouth.ts';
import type { Mouth } from './mouth.ts';

export async function startMic(): Promise<{ read: () => Mouth | null; stop: () => void }> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
  const context = new AudioContext(), analyser = context.createAnalyser(), source = context.createMediaStreamSource(stream);
  analyser.fftSize = 1024; analyser.smoothingTimeConstant = 0.35;
  source.connect(analyser);                 // never connected onward: you do not hear yourself
  const samples = new Float32Array(1024), spectrum = new Float32Array(512);
  return {
    read() { analyser.getFloatTimeDomainData(samples); analyser.getFloatFrequencyData(spectrum); return micMouth(samples, spectrum, context.sampleRate); },
    stop() { source.disconnect(); stream.getTracks().forEach(t => t.stop()); void context.close(); },
  };
}
