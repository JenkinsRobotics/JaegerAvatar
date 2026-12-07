// The camera's picture and state: the browser's camera, shown here only, and only after the button is pressed.
import { useEffect, useRef } from 'react';
import { useMedia } from './useMedia.ts';

export function Camera({ agent }: { agent: string }) {
  const { stream, error, toggle } = useMedia({ video: true });
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (video.current) video.current.srcObject = stream; }, [stream]);
  const track = stream?.getVideoTracks()[0], size = track?.getSettings();
  return (
    <div>
      <div className="row"><b style={{ flex: 1 }}>Camera</b><button onClick={toggle}>{stream ? 'Stop camera' : 'Start camera'}</button></div>
      {stream ? <video ref={video} autoPlay muted playsInline aria-label="Camera preview"/> : null}
      <p><small>{error || (track ? [track.label, size?.width && `${size.width} × ${size.height}`, size?.frameRate && `${Math.round(size.frameRate)} fps`].filter(Boolean).join(' · ') : 'Off. The picture stays in this window.')}</small></p>
      {agent ? <p><small>The agent's own sight: {agent}</small></p> : null}
    </div>
  );
}
