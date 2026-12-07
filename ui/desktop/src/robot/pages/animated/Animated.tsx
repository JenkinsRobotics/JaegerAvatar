// How this is animated: the way the look the agent wears moves, a face sheet of everything it can show, and the
// files its pack ships. Read-only, apart from the avatar making each face while its sheet is drawn.
import { useEffect, useState } from 'react';
import { call, said } from '../../api.ts';
import { avatar, type Avatar } from '../../avatar.ts';
import { looks as loadLooks, type Look, type Offers } from '../../players.ts';
import { PackFiles } from '../demo/PackFiles.tsx';
import { FaceSheet } from './FaceSheet.tsx';
import { styleOf } from './styles.ts';
import '../pages.css';

type Worn = { pack: string; representation: string };

export function Animated({ go }: { go: (id: string) => void }) {
  const [worn, setWorn] = useState<Worn>(), [looks, setLooks] = useState<Look[]>([]), [stage, setStage] = useState<(Avatar & { renderer?: string }) | null>(null), [note, setNote] = useState('');
  useEffect(() => {
    call<{ avatar: Worn }>('/api/settings').then(s => setWorn(s.avatar), e => setNote(said(e)));
    loadLooks().then(setLooks, e => setNote(said(e)));
    void avatar().then(setStage);
  }, []);
  const look = looks.find(l => l.pack === worn?.pack && l.key === worn?.representation), style = look ? styleOf(look.adapter) : undefined;
  const name = stage?.name || worn?.pack || 'The avatar', offers: Partial<Offers> = stage?.offers || {};
  return (
    <div className="tool-page">
      <header><h2>How {name} is animated</h2><p>Every look is also a way of animating a character. This is how the one the agent wears moves, every face it can make, and the files its pack ships.</p></header>
      {note ? <p className="note" role="alert">{note}</p> : null}
      <div className="panel"><h3>{style?.name ?? (look ? look.adapter : 'Loading…')}</h3>
        {style ? <p>{style.how}</p> : look ? <p>No description of this way of animating has been written yet.</p> : null}
        <dl>
          {style ? <><dt>Moved by</dt><dd>{style.moves}</dd><dt>Good at</dt><dd>{style.good}</dd><dt>Hard part</dt><dd>{style.hard}</dd></> : null}
          {worn ? <><dt>Look</dt><dd>{worn.pack} / {worn.representation}{look ? ` · ${[look.format, look.adapter].filter(Boolean).join(' · ')}` : ''}</dd></> : null}
          {stage?.renderer ? <><dt>Drawn with</dt><dd>{stage.renderer}</dd></> : null}
          {stage?.stream ? <><dt>Frames</dt><dd>{stage.stream.width} × {stage.stream.height} at {stage.stream.fps} a second</dd></> : null}
        </dl>
        <div className="row" style={{ marginTop: 12 }}><button onClick={() => go('demo')}>Try its other looks in Pack demo</button></div>
      </div>
      {offers.emotions?.length ? <FaceSheet key={`${worn?.pack}/${worn?.representation}`} offers={offers} name={worn ? `${worn.pack}-${worn.representation}` : 'avatar'} />
        : <div className="panel"><h3>Face sheet</h3><p>{stage ? 'This look offers no feelings to step through: a look made of fixed pictures or clips has its faces in the files below.' : 'No avatar is on stage.'}</p></div>}
      {worn ? <div className="panel"><h3>Files in this pack</h3><PackFiles pack={worn.pack} /></div> : null}
    </div>
  );
}
