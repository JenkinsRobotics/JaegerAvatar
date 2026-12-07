// Add a voice from a sample: recorded here or chosen as a file, and only with the consent of the person it belongs to.
import { useRef, useState } from 'react';
import { said } from '../../api.ts';
import { addVoice } from '../../voices.ts';
import { toWav } from '../../wav.ts';

export function AddVoice({ added, tell }: { added: () => void; tell: (note: string) => void }) {
  const [name, setName] = useState(''), [consent, setConsent] = useState(false), [sample, setSample] = useState<Blob | null>(null);
  const [recording, setRecording] = useState(false), [busy, setBusy] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const record = async () => {
    if (recorder.current) return recorder.current.stop();
    try {
      const mic = await navigator.mediaDevices.getUserMedia({ audio: true }), parts: Blob[] = [];
      const r = recorder.current = new MediaRecorder(mic);
      r.ondataavailable = e => parts.push(e.data);
      r.onstop = () => { mic.getTracks().forEach(t => t.stop()); recorder.current = null; setRecording(false); setSample(new Blob(parts, { type: r.mimeType })); };
      r.start(); setRecording(true);
      setTimeout(() => { if (recorder.current === r) r.stop(); }, 30000);      // a sample is 3 to 60 seconds; half a minute is plenty
    } catch (e) { tell(`The microphone is not available here: ${said(e)}`); }
  };
  const add = async () => {
    if (!sample) return;
    setBusy(true);
    try { await addVoice(name, await toWav(sample)); setSample(null); setName(''); setConsent(false); tell(''); added(); }
    catch (e) { tell(said(e)); }
    finally { setBusy(false); }
  };
  return (
    <div className="panel"><h3>Add a voice</h3>
      <p>A sample of 3 to 60 seconds of clear speech. It is kept on this machine and never sent anywhere. The first added voice loads the cloning model, a download of about 3.2 GB once.</p>
      <div className="row">
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Name" maxLength={40} aria-label="Name of the voice" />
        {navigator.mediaDevices ? <button onClick={() => void record()}>{recording ? 'Stop recording' : 'Record a sample'}</button> : null}
        <label>or a file <input type="file" accept="audio/*" onChange={e => setSample(e.target.files?.[0] ?? null)} /></label>
        {sample && !recording ? <small>Sample ready ({Math.round(sample.size / 1024)} kB).</small> : null}
      </div>
      <div className="row" style={{ marginTop: 10 }}>
        <label><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} /> This is my voice, or I have the consent of the person it belongs to.</label>
        <button className="primary" disabled={!sample || !consent || busy || recording} onClick={() => void add()}>{busy ? 'Adding…' : 'Add voice'}</button>
      </div>
    </div>
  );
}
