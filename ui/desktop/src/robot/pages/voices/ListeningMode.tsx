// How the agent listens: in turns (half duplex), interruptible, or full duplex. The modes are Jaeger Agent's own; the
// backend says which can run on this machine (backend/voice/listening.py).
import { useEffect, useState } from 'react';
import { call, said } from '../../api.ts';

type Mode = { id: string; name: string; about: string; ready: boolean; why: string };

export function ListeningMode({ tell }: { tell: (note: string) => void }) {
  const [found, setFound] = useState<{ mode: string; modes: Mode[] } | null>(null), [busy, setBusy] = useState(false);
  useEffect(() => { call<{ mode: string; modes: Mode[] }>('/api/voice/modes').then(setFound, e => tell(said(e))); }, [tell]);
  if (!found) return null;
  const choose = (mode: string) => {
    setBusy(true);
    call('/api/settings/patch', { changes: { voice: { audio_mode: mode } } }).then(() => { setFound({ ...found, mode }); tell(''); }, e => tell(said(e))).finally(() => setBusy(false));
  };
  return (
    <div className="panel"><h3>How the agent listens</h3>
      <p>Used when voice is on. To compare two modes, hold the same conversation in each.</p>
      {found.modes.map(m => (
        <label key={m.id} style={{ display: 'block', margin: '8px 0', opacity: m.ready ? 1 : .6 }}>
          <input type="radio" name="listening" checked={found.mode === m.id} disabled={busy || !m.ready} onChange={() => choose(m.id)} /> <b>{m.name}</b> · {m.about}
          {m.why ? <small> {m.why}</small> : null}
        </label>))}
    </div>
  );
}
