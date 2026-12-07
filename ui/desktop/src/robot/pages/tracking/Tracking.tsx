// Tracking: perform as the avatar. Your face turns her eyes and opens her mouth; your voice moves her mouth.
// Both read the camera or microphone in this page and send only gaze and mouth commands (avatar-control/v1).
import { useEffect, useRef, useState } from 'react';
import { said } from '../../api.ts';
import { tell } from '../../avatar.ts';
import { EVERY_MS, sender } from './sender.ts';
import { startMic } from './mic.ts';
import { startWebcam } from './webcam.ts';
import '../pages.css';

const blocked = (e: unknown, what: string) => (e instanceof DOMException && e.name === 'NotAllowedError' ? `The ${what} is blocked. Allow it for this app, then try again.` : `The ${what} could not be opened: ${said(e)}`);

export function Tracking({ go }: { go: (id: string) => void }) {
  const [note, setNote] = useState(''), [cam, setCam] = useState<'off' | 'starting' | 'on'>('off'), [camStatus, setCamStatus] = useState(''), [mic, setMic] = useState<'off' | 'starting' | 'on'>('off');
  const send = useRef<ReturnType<typeof sender>>(), stopCam = useRef<() => void>(), stopMic = useRef<() => void>();
  useEffect(() => {
    const s = send.current = sender(tell, setNote);
    return () => {                                    // leaving the page lets go of the camera, the microphone and her face
      const held = stopCam.current || stopMic.current;
      stopCam.current?.(); stopMic.current?.(); s.close();
      if (held) { void tell('gaze', [0, 0]); void tell('speaking', false); }
    };
  }, []);

  const camOff = (why = '') => {
    stopCam.current?.(); stopCam.current = undefined;
    send.current?.put('gaze', [0, 0]);
    if (!stopMic.current) send.current?.mouth(null);
    setCam('off'); setCamStatus(why);
  };
  const camera = async () => {
    if (cam !== 'off') return camOff();
    setCam('starting'); setCamStatus('Loading the face tracker…'); setNote('');
    try {
      stopCam.current = await startWebcam(face => {
        send.current?.put('gaze', face ? face.gaze : [0, 0]);
        if (!stopMic.current) send.current?.mouth(face ? face.mouth : null);       // with lip sync on, her mouth is your voice's
      }, setCamStatus, camOff);
      setCam('on');
    } catch (e) { setCam('off'); setCamStatus(''); setNote(blocked(e, 'camera')); }
  };

  const micOff = () => { stopMic.current?.(); stopMic.current = undefined; send.current?.mouth(null); setMic('off'); };
  const microphone = async () => {
    if (mic !== 'off') return micOff();
    setMic('starting'); setNote('');
    try {
      const heard = await startMic(), timer = setInterval(() => send.current?.mouth(heard.read()), EVERY_MS);
      stopMic.current = () => { clearInterval(timer); heard.stop(); };
      setMic('on');
    } catch (e) { setMic('off'); setNote(blocked(e, 'microphone')); }
  };

  return (
    <div className="tool-page">
      <header><p>Perform as the avatar on stage. The camera and microphone are read in this window only: no picture and no sound is recorded or sent, only where she should look and how her mouth is shaped.</p></header>
      {note ? <p className="note" role="alert">{note}</p> : null}
      <div className="panel"><h3>Webcam tracking</h3>
        <div className="row">
          <button className={cam === 'on' ? 'primary' : undefined} aria-pressed={cam === 'on'} disabled={cam === 'starting'} onClick={() => void camera()}>{cam === 'on' ? 'Webcam tracking: on' : cam === 'starting' ? 'Starting…' : 'Webcam tracking'}</button>
          <small role="status">{camStatus}</small>
        </div>
        <p><small>She looks where you face and look, mirrored, and her mouth opens with yours. Sit facing the camera when you turn it on: that pose is taken as straight ahead. Her head follows her eyes as her rig decides; your blink, brows, smile and head tilt are not passed on, because the engine has no command for them yet. A look without eyes to turn or a mouth to shape ignores what it cannot show.</small></p>
      </div>
      <div className="panel"><h3>Live mic lip sync</h3>
        <div className="row">
          <button className={mic === 'on' ? 'primary' : undefined} aria-pressed={mic === 'on'} disabled={mic === 'starting'} onClick={() => void microphone()}>{mic === 'on' ? 'Live mic lip sync: on' : mic === 'starting' ? 'Starting…' : 'Live mic lip sync'}</button>
        </div>
        <p><small>Your voice moves her mouth, with no AI in the loop. While she speaks a line of her own, stay quiet: her voice and yours would both move her mouth.</small></p>
      </div>
      <div className="panel"><h3>Timing and display</h3>
        <p><small>Frames a second, the picture’s size and WebGPU or WebGL are in Display settings. The engine holds its anime looks on twos (12 drawings a second) and draws LED faces with eyes and mouth; it has no setting for either yet, so there is no switch for them here.</small></p>
        <div className="row"><button onClick={() => go('display-settings')}>Open Display settings</button></div>
      </div>
    </div>
  );
}
