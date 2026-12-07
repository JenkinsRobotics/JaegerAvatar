// Personality: the expression dials of the character the agent wears, each where her pack puts it. Turning one changes
// how she talks; it is kept by the backend apart from the pack (backend/personality.py), and Her own gives the pack's back.
import { useEffect, useState } from 'react';
import { call, said } from '../../api.ts';
import '../pages.css';

type Dial = { name: string; own: number; value: number; low: string; high: string };
type State = { pack: string; profile: string; applied: boolean; each_turn: boolean; manner: string; waiting: string; dials: Dial[] };
const percent = (v: number) => `${Math.round(v * 100)}%`;
const SLIDER = { flex: 1, minWidth: 160, padding: 0, border: 0, background: 'none', accentColor: 'var(--aether-color-accent)' };

export function Personality({ go }: { go: (id: string) => void }) {
  const [state, setState] = useState<State>(), [note, setNote] = useState('');
  useEffect(() => { call<State>('/api/personality').then(setState, e => setNote(said(e))); }, []);
  const turn = (dial: string, value: number | null) => call<State>('/api/personality', { dial, value }).then(s => { setState(s); setNote(s.waiting); }, e => setNote(said(e)));
  const slide = (name: string, value: number) => setState(s => s && { ...s, dials: s.dials.map(d => (d.name === name ? { ...d, value } : d)) });
  if (!state) return <div className="tool-page"><p className={note ? 'note' : ''} role="status">{note || 'Loading…'}</p></div>;
  return (
    <div className="tool-page">
      <header><h2>Personality</h2><p>How {state.pack.replaceAll('_', ' ')}{state.profile ? ` (${state.profile.replaceAll('_', ' ')})` : ''} talks. Each dial starts where the pack puts it; turning one is your choice for this character and is not written to the pack.</p></header>
      {note ? <p className="note" role="alert">{note}</p> : null}
      {!state.applied ? <p className="note">The agent is not playing this character, so the dials tell it nothing yet. <button onClick={() => go('character')}>Activate it on the Character page</button></p> : null}
      <div className="panel"><h3>Personality dials</h3>
        {state.dials.length ? state.dials.map(d => (
          <div className="row" key={d.name} style={{ marginBottom: 8 }}>
            <span style={{ width: 96, textTransform: 'capitalize' }}>{d.name}</span>
            <input type="range" min="0" max="1" step="0.05" value={d.value} style={SLIDER} aria-label={d.name}
              title={`Low: ${d.low}\nHigh: ${d.high}\nHer own: ${percent(d.own)}. Double click to go back to it.`}
              onChange={e => slide(d.name, +e.target.value)} onPointerUp={e => void turn(d.name, +e.currentTarget.value)} onKeyUp={e => void turn(d.name, +e.currentTarget.value)}
              onDoubleClick={() => void turn(d.name, null)} />
            <output style={{ width: 44, textAlign: 'right' }}>{percent(d.value)}</output>
            <button disabled={d.value === d.own} title={`The pack's value: ${percent(d.own)}`} onClick={() => void turn(d.name, null)}>Her own</button>
          </div>)) : <p>This character's pack names no expression traits, so there is nothing to turn.</p>}
      </div>
      <div className="panel"><h3>What she is told</h3>
        <p>{state.manner || 'No dial is near an end: she talks as she is written.'}</p>
        <small>{state.each_turn ? 'Said with each turn, so a dial turned changes her next reply in the same conversation.'
          : 'The voice engine is off, so this is in her prompt: a dial turned restarts the agent, which takes as long as loading its model.'} A dial near the middle says nothing.</small>
      </div>
    </div>
  );
}
