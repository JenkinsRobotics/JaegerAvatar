/** The demo reel's buttons: Play, then the chapter with its progress, Pause and Stop. `compact` is one button for a toolbar. */
import { useState } from 'react';
import { pauseReel, playReel, stopEverything, useReel } from './reel.ts';

export function ReelControl({ compact }: { compact?: boolean }) {
  const reel = useReel(), [song, setSong] = useState(false);   // off until asked for: the singer is a large model to start
  if (compact) return <button type="button" title={reel.playing ? reel.label : 'Play the demo reel'} aria-pressed={reel.playing}
    onClick={() => reel.playing ? stopEverything() : void playReel(false)}>{reel.playing ? 'Stop reel' : 'Play reel'}</button>;
  return <div className="reel">
    {reel.playing ? <>
      <p role="status">{reel.label}{reel.paused ? ' · paused after this line' : ''}</p>
      <progress value={reel.at} max={1} aria-label="Reel progress" />
      <div className="row"><button onClick={pauseReel}>{reel.paused ? 'Resume' : 'Pause'}</button><button onClick={stopEverything}>Stop</button></div>
    </> : <div className="row"><button className="primary" onClick={() => void playReel(song)}>Play reel</button>
      <label><input type="checkbox" checked={song} onChange={e => setSong(e.target.checked)} /> Sung finale</label></div>}
    {reel.note && <p className="note" role="status">{reel.note}</p>}
  </div>;
}
