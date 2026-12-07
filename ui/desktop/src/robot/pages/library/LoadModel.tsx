// "Load .vrm or .glb": a model file becomes a pack in the library, and she wears it.
import { useRef, useState } from 'react';
import { Icon } from '../../../app-shell/AppShell';
import { said } from '../../api.ts';
import { importModel, type Imported, type Loaded } from './importModel.ts';

export function LoadModel({ limits, onLoaded, tell }: { limits: Imported; onLoaded: (model: Loaded) => void | Promise<void>; tell: (note: string) => void }) {
  const input = useRef<HTMLInputElement>(null), [part, setPart] = useState<number | null>(null);
  const load = async (file?: File) => {
    if (!file) return;
    setPart(0); tell('');
    try { await onLoaded(await importModel(file, limits, setPart)); }
    catch (e) { tell(said(e)); }
    finally { setPart(null); if (input.current) input.current.value = ''; }
  };
  return (
    <>
      <button className="bar-button" disabled={part !== null} onClick={() => input.current?.click()} title={`A humanoid VRM or rigged GLB, up to ${Math.floor(limits.largest_bytes / 1e6)} MB. It is copied into the avatar library on this machine.`}>
        <Icon name="plus" />
        <span>{part === null ? 'Load .vrm or .glb' : `Loading ${Math.round(part * 100)}%`}</span>
      </button>
      <input ref={input} type="file" accept=".vrm,.glb" hidden onChange={e => void load(e.target.files?.[0])} />
    </>
  );
}
