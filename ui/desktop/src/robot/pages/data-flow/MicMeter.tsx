// The microphone's level, live. The agent does not report its own microphone's level (its engine's "mic" events are
// not passed on), so this is the browser's microphone, measured here, and only after the button is pressed.
// ponytail: the peak of each animation frame on a native <meter>; no waveform, no device choice (the Studio had both).
import { useEffect, useRef } from 'react';
import { useMedia } from './useMedia.ts';

export function MicMeter({ agent }: { agent: string }) {
  const { stream, error, toggle } = useMedia({ audio: true });
  const meter = useRef<HTMLMeterElement>(null);
  useEffect(() => {
    if (!stream) return;
    const context = new AudioContext(), analyser = context.createAnalyser(), data = new Uint8Array(analyser.fftSize);
    context.createMediaStreamSource(stream).connect(analyser);
    let frame = 0;
    const draw = () => {
      frame = requestAnimationFrame(draw);
      analyser.getByteTimeDomainData(data);
      let peak = 0;
      for (const v of data) peak = Math.max(peak, Math.abs(v - 128) / 128);
      if (meter.current) meter.current.value = peak;
    };
    draw();
    return () => { cancelAnimationFrame(frame); void context.close(); if (meter.current) meter.current.value = 0; };
  }, [stream]);
  return (
    <div>
      <div className="row"><b style={{ flex: 1 }}>Microphone</b><button onClick={toggle}>{stream ? 'Stop microphone' : 'Start microphone'}</button></div>
      <p><meter ref={meter} min={0} max={1} high={0.9} optimum={0.4} aria-label="Microphone level"/></p>
      <small>{error || (stream ? stream.getAudioTracks()[0]?.label : 'Off. The level is measured in this window; the sound goes nowhere.')}</small>
      {agent ? <p><small>The agent's own microphone: {agent}</small></p> : null}
    </div>
  );
}
