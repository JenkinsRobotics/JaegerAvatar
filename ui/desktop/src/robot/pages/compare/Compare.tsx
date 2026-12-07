// Compare voices: the same line in two voices from any voice systems (Chatterbox, either Kokoro, added voices), with how long each took to make, how long it runs and how loud it peaks.
import { useState } from 'react';
import { said } from '../../api.ts';
import { play, say, type Said } from '../../voices.ts';
import { useVoices } from '../voices/useVoices.ts';
import '../pages.css';

export function Compare() {
  const { found, note, setNote } = useVoices();
  const [line, setLine] = useState('Mom bought a big puppy for the whole family.'), [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState(['', '']), [made, setMade] = useState<(Said | null)[]>([null, null]);
  if (!found) return <div className="tool-page"><p>{note || 'Loading…'}</p></div>;
  const ids = picked.map((p, i) => p || found.voices[Math.min(i, found.voices.length - 1)]?.id || '');
  const compare = async () => {
    setBusy(true); setNote(''); setMade([null, null]);
    try {
      const both: Said[] = [];
      for (const id of ids) { both.push(await say(id, line)); setMade([both[0], both[1] ?? null]); }   // one after the other: they share the GPU
      for (const one of both) await play(one.wav);
    } catch (e) { setNote(said(e)); }
    finally { setBusy(false); }
  };
  return (
    <div className="tool-page">
      <header><p>One line in two voices, from the same voice system or different ones, made one after the other and then played in turn.</p></header>
      {note ? <p className="note" role="alert">{note}</p> : null}
      <div className="panel row">
        <input value={line} onChange={e => setLine(e.target.value)} maxLength={600} aria-label="The line to say" style={{ flex: 1, minWidth: 260 }} />
        <button className="primary" disabled={busy || !line.trim() || !ids[0]} onClick={() => void compare()}>{busy ? 'Making…' : 'Say it in both'}</button>
      </div>
      <div className="split" style={{ gridTemplateColumns: '1fr 1fr' }}>{ids.map((id, i) => (
        <div className="panel" key={i}><h3>{i ? 'Second voice' : 'First voice'}</h3>
          <select value={id} aria-label={i ? 'Second voice' : 'First voice'} onChange={e => setPicked(p => p.map((x, n) => n === i ? e.target.value : x))}>
            {[...new Set(found.voices.map(v => v.system))].map(system => <optgroup key={system} label={system}>{found.voices.filter(v => v.system === system).map(v => <option key={v.id} value={v.id}>{v.name}</option>)}</optgroup>)}</select>
          {made[i] ? <>
            <dl style={{ margin: '12px 0' }}><dt>Made in</dt><dd>{made[i]!.made_ms} ms</dd><dt>Runs for</dt><dd>{made[i]!.seconds} s</dd><dt>Peak level</dt><dd>{made[i]!.peak}</dd><dt>Lip closures</dt><dd>{made[i]!.marks.length || 'not known for this voice'}</dd></dl>
            <button onClick={() => void play(made[i]!.wav)}>Play again</button></> : <p><small>{busy ? 'Making…' : 'Not made yet.'}</small></p>}
        </div>))}</div>
    </div>
  );
}
