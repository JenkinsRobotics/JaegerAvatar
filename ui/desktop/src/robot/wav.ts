// Any sound the browser can read (a recording, a chosen file) as mono 16-bit WAV in base64: what the backend takes.
export async function toWav(sound: Blob): Promise<string> {
  const context = new AudioContext();
  try {
    const heard = await context.decodeAudioData(await sound.arrayBuffer());
    const mono = new Float32Array(heard.length);
    for (let c = 0; c < heard.numberOfChannels; c++) heard.getChannelData(c).forEach((v, i) => { mono[i] += v / heard.numberOfChannels; });
    const out = new DataView(new ArrayBuffer(44 + mono.length * 2)), rate = heard.sampleRate;
    const text = (at: number, s: string) => [...s].forEach((ch, i) => out.setUint8(at + i, ch.charCodeAt(0)));
    text(0, 'RIFF'); out.setUint32(4, 36 + mono.length * 2, true); text(8, 'WAVEfmt '); out.setUint32(16, 16, true);
    out.setUint16(20, 1, true); out.setUint16(22, 1, true); out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true);
    out.setUint16(32, 2, true); out.setUint16(34, 16, true); text(36, 'data'); out.setUint32(40, mono.length * 2, true);
    mono.forEach((v, i) => out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true));
    let binary = '';
    const bytes = new Uint8Array(out.buffer);
    for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(binary);
  } finally { void context.close(); }
}
