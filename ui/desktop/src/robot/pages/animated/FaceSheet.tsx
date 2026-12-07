// The face sheet of the avatar on stage: the engine is told each pose and one of its frames is kept (sheet.ts).
// The avatar really makes each face while the sheet is drawn, and is given its feeling back afterwards.
import { useEffect, useRef, useState } from 'react';
import { said } from '../../api.ts';
import { avatar, tell } from '../../avatar.ts';
import type { Offers } from '../../players.ts';
import { frames } from '../../StreamView';
import { begin, cellsOf, layout, paint, shoot, type Layout } from './sheet.ts';

const CELL = 150, COLUMNS = 6;

export function FaceSheet({ offers, name }: { offers: Partial<Offers>; name: string }) {
  const canvas = useRef<HTMLCanvasElement>(null), stop = useRef<AbortController>();
  const [note, setNote] = useState(''), [busy, setBusy] = useState(false), [drawn, setDrawn] = useState(false);
  useEffect(() => () => stop.current?.abort(), []);
  const cells = cellsOf(offers);
  async function draw() {
    const control = new AbortController(); stop.current = control;
    setBusy(true); setDrawn(false); setNote('Waiting for the avatar’s frames…');
    const before = (await avatar())?.state?.emotion;
    let plan: Layout | undefined, g: CanvasRenderingContext2D | undefined, cell = { width: CELL, height: CELL };
    try {
      await shoot(cells, frames('/api/avatar/stream', control.signal), tell, control.signal, (i, frame) => {
        if (!canvas.current) return;
        if (!plan || !g) {                      // the first frame says how tall a cell is
          cell = { width: CELL, height: Math.round(CELL * frame.height / frame.width) };
          plan = layout(cells.map(c => c.group), cell, COLUMNS); g = begin(canvas.current, plan);
        }
        paint(g, frame, plan.spots[i], cell, cells[i].name);
        setDrawn(true); setNote(`${i + 1} of ${cells.length}: ${cells[i].name}`);
      });
      setNote(control.signal.aborted ? 'Stopped.' : plan ? '' : 'This look took none of the poses.');
    } catch (e) { if (!control.signal.aborted) setNote(said(e)); }
    control.abort();
    await tell('speaking', false);
    if (before) await tell('emotion', before);
    setBusy(false);
  }
  const save = () => canvas.current?.toBlob(blob => {
    if (!blob) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${name}-face-sheet.png`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, 'image/png');
  return (
    <div className="panel"><h3>Face sheet</h3>
      <p>Every feeling, reaction and mouth shape, each as a frame from the engine. The avatar makes each face while the sheet is drawn (about {Math.ceil(cells.length * 0.9)} seconds) and gets its feeling back afterwards.</p>
      <div className="row" style={{ marginBottom: 12 }}>
        {busy ? <button onClick={() => stop.current?.abort()}>Stop</button> : <button className="primary" onClick={() => void draw()}>{drawn ? 'Draw again' : 'Draw the sheet'}</button>}
        <button disabled={busy || !drawn} onClick={save}>Export PNG</button>
        <span role="status">{note}</span>
      </div>
      <canvas ref={canvas} width={0} height={0} aria-label={`Face sheet of ${name}`} style={{ display: drawn ? 'block' : 'none', maxWidth: '100%', borderRadius: 6 }} />
    </div>
  );
}
