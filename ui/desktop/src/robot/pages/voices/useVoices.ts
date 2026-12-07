// The voice list, asked again while a voice model is still loading.
import { useCallback, useEffect, useState } from 'react';
import { said } from '../../api.ts';
import { listVoices, type Voices } from '../../voices.ts';

export function useVoices() {
  const [found, setFound] = useState<Voices | null>(null), [note, setNote] = useState('');
  const load = useCallback(() => listVoices().then(setFound, e => setNote(said(e))), []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!found || (found.kokoro !== 'loading' && found.clone !== 'loading')) return;
    const t = setTimeout(load, 1500);
    return () => clearTimeout(t);
  }, [found, load]);
  return { found, note, setNote, load };
}
