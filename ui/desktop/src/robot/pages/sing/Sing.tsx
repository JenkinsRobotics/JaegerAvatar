// Sing: a lyric sung in any voice, by the avatar (her speaker, her mouth) or just heard here.
import { useEffect, useRef, useState } from 'react';
import { said } from '../../api.ts';
import { play } from '../../voices.ts';
import { sing, singer, singerAudio, singerStart, singerStatus, singerStop, stopPerforming, STYLES, type Singer, type Style, type Sung } from '../../sing.ts';
import { useVoices } from '../voices/useVoices.ts';
import '../pages.css';

const wait = (ms: number) => new Promise(done => setTimeout(done, ms));

export function Sing() {
  const { found, note, setNote } = useVoices();
  const [lyric, setLyric] = useState('Tiny little lights are glowing, wires humming soft and low.');
  const [voice, setVoice] = useState(''), [style, setStyle] = useState<Style>('tune'), [busy, setBusy] = useState(''), [made, setMade] = useState<Sung | null>(null);
  const [lyra, setLyra] = useState<Singer | null>(null), [melody, setMelody] = useState('glow'), [phase, setPhase] = useState('');
  const job = useRef('');
  useEffect(() => { singer().then(setLyra, () => {}); return () => { if (job.current) void singerStop(job.current).catch(() => {}); }; }, []);
  if (!found) return <div className="tool-page"><p>{note || 'Loading…'}</p></div>;
  const kokoroOnly = STYLES.find(s => s.id === style)!.kokoroOnly;
  const voices = found.voices.filter(v => !kokoroOnly || v.id.startsWith('kokoro:'));
  const id = voices.some(v => v.id === voice) ? voice : (voices.find(v => v.id.startsWith('kokoro:')) ?? voices[0])?.id ?? '';   // Kokoro first: it is the quick one, and the only one for two of the styles
  const run = async (what: string, work: () => Promise<Sung>) => {
    setBusy(what); setNote('');
    try { const song = await work(); setMade(song); if (!song.performed) await play(song.wav); }
    catch (e) { setNote(said(e)); }
    finally { setBusy(''); setPhase(''); job.current = ''; }
  };
  const fromLyra = (perform: boolean) => run(perform ? 'lyra-avatar' : 'lyra-here', async () => {
    const started = await singerStart(lyric, id, melody, 104); job.current = started.id;
    for (;;) {
      const now = await singerStatus(started.id);
      if (now.status === 'ready') return { ...await singerAudio(started.id, perform), made_ms: 0, style: 'sung' as Style };
      if (now.status === 'error' || now.status === 'stopped') throw new Error(now.phase || 'The song was stopped.');
      setPhase(now.phase || ''); await wait(1000);
    }
  });
  const stop = () => { void stopPerforming().catch(() => {}); if (job.current) void singerStop(job.current).catch(() => {}); void play('').catch(() => {}); };
  return (
    <div className="tool-page">
      <header><p>A lyric sung in a voice. “As the avatar” plays it from the agent’s speaker with her mouth moving to it; “Hear it here” plays it in this window only.</p></header>
      {note ? <p className="note" role="alert">{note}</p> : null}
      <div className="panel">
        <textarea value={lyric} onChange={e => setLyric(e.target.value)} maxLength={600} rows={3} aria-label="The lyric" style={{ width: '100%', boxSizing: 'border-box' }} />
        <div className="row" style={{ marginTop: 10 }}>
          <label>How <select value={style} onChange={e => setStyle(e.target.value as Style)}>{STYLES.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
          <label>Voice <select value={id} onChange={e => setVoice(e.target.value)}>
            {[...new Set(voices.map(v => v.system))].map(system => <optgroup key={system} label={system}>{voices.filter(v => v.system === system).map(v => <option key={v.id} value={v.id}>{v.name}</option>)}</optgroup>)}</select></label>
          <button className="primary" disabled={!!busy || !lyric.trim() || !id} onClick={() => void run('avatar', () => sing(id, lyric, style, true))}>{busy === 'avatar' ? 'Making…' : 'Sing as the avatar'}</button>
          <button disabled={!!busy || !lyric.trim() || !id} onClick={() => void run('here', () => sing(id, lyric, style, false))}>{busy === 'here' ? 'Making…' : 'Hear it here'}</button>
          <button onClick={stop}>Stop</button>
        </div>
        <p><small>{STYLES.find(s => s.id === style)!.about}{made ? ` Last song: ${made.seconds} s${made.made_ms ? `, made in ${made.made_ms} ms` : ''}.` : ''}</small></p>
      </div>
      <div className="panel"><h3>The JaegerLyra singer</h3>
        {lyra?.available ? <>
          <p><small>A singing model (SoulX-Singer) sings the lyric to a melody. It takes a while; one song at a time.</small></p>
          <div className="row">
            <label>Melody <select value={melody} onChange={e => setMelody(e.target.value)}>{Object.entries(lyra.melodies).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
            <button disabled={!!busy || !lyric.trim()} onClick={() => void fromLyra(true)}>{busy === 'lyra-avatar' ? phase || 'Singing…' : 'Sing as the avatar'}</button>
            <button disabled={!!busy || !lyric.trim()} onClick={() => void fromLyra(false)}>{busy === 'lyra-here' ? phase || 'Singing…' : 'Hear it here'}</button>
          </div></> : <p><small>Not installed on this machine. {lyra?.why}</small></p>}
      </div>
    </div>
  );
}
