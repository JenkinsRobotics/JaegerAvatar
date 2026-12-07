// The browser's own microphone or camera, opened only by toggle() (a button press) and closed by it or on leaving.
import { useEffect, useRef, useState } from 'react';

export function useMedia(want: MediaStreamConstraints) {
  const [stream, setStream] = useState<MediaStream | null>(null), [error, setError] = useState('');
  const open = useRef<MediaStream | null>(null);
  const close = () => { open.current?.getTracks().forEach(t => t.stop()); open.current = null; setStream(null); };
  useEffect(() => close, []);
  const toggle = async () => {
    if (open.current) return close();
    setError('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('This window cannot open a microphone or camera.');
      open.current = await navigator.mediaDevices.getUserMedia(want);
      setStream(open.current);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  };
  return { stream, error, toggle };
}
