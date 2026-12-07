// The avatar's voice for a recording. Her voice is played by the backend on the machine's speaker and never reaches
// this page, so the backend hands out what the speaker plays (backend/avatar_sound.py, GET /api/avatar/sound) and it
// is laid into a sound track here. The track goes to the recorder only, never to this page's speakers: it is already
// being heard.

export type SoundFrame = { type: string; rate?: number; pcm: Uint8Array };

/** The stream's frames from its bytes as they arrive: a 4-byte big-endian length, that much JSON, then `bytes` of sound. */
export function soundParser() {
  let held = new Uint8Array(0);
  return (more: Uint8Array): SoundFrame[] => {
    const joined = new Uint8Array(held.length + more.length); joined.set(held); joined.set(more, held.length); held = joined;
    const found: SoundFrame[] = [];
    for (;;) {
      if (held.length < 4) return found;
      const n = new DataView(held.buffer).getUint32(0);
      if (n > 65536) throw new Error("Invalid sound stream");
      if (held.length < 4 + n) return found;
      const head = JSON.parse(new TextDecoder().decode(held.subarray(4, 4 + n))), end = 4 + n + (head.bytes || 0);
      if (held.length < end) return found;
      found.push({ type: head.type, rate: head.rate, pcm: held.slice(4 + n, end) }); held = held.slice(end);
    }
  };
}

/** A sound track of what she says until `signal` aborts. Call it in the click that starts the recording (WebKit only
 *  lets a click start sound). `ended` rejects when the backend hands out no sound: the track is then silent. */
export function recordSound(signal: AbortSignal, url = "/api/avatar/sound") {
  const ctx = new AudioContext(), out = ctx.createMediaStreamDestination(), live = new Set<AudioBufferSourceNode>();
  let at = 0;
  void ctx.resume();
  const lay = ({ type, rate, pcm }: SoundFrame) => {
    if (type === "cut") { live.forEach(s => { try { s.stop(); } catch { /* already ended */ } }); live.clear(); at = 0; }
    if (type !== "audio" || !rate || pcm.length < 2) return;
    const n = pcm.length >> 1, view = new DataView(pcm.buffer), buf = ctx.createBuffer(1, n, rate), ch = buf.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = view.getInt16(i * 2, true) / 32768;
    const src = ctx.createBufferSource();
    src.buffer = buf; src.connect(out);
    at = Math.max(at, ctx.currentTime + 0.02); src.start(at); at += buf.duration;     // a frame arrives as the speaker starts it
    live.add(src); src.onended = () => live.delete(src);
  };
  const ended = (async () => {
    const reply = await fetch(url, { signal });
    if (!reply.ok || !reply.body) throw new Error("This backend does not hand out her voice.");
    const reader = reply.body.getReader(), parse = soundParser();
    for (;;) {
      const { done, value } = await reader.read();
      if (done || !value) return;
      parse(value).forEach(lay);
    }
  })();
  signal.addEventListener("abort", () => void ctx.close().catch(() => undefined), { once: true });
  return { track: out.stream.getAudioTracks()[0], ended };
}
