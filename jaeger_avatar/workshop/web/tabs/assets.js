// Assets: everything the pack holds, by kind. A picture or clip is shown as the file it is; "Play" hands a file the
// animation module can play to the preview window.
import { el, size } from '../api.js';

const ORDER = ['picture', 'video', 'model', 'sound', 'script', 'data', 'other'];
const TITLES = { picture: 'Pictures', video: 'Video', model: '3D models', sound: 'Sound', script: 'Scripts and code', data: 'Data', other: 'Other files' };

function card(f, pack, ctx) {
  const url = `packs/${pack.id}/file?path=${encodeURIComponent(f.path)}`, name = f.path.split('/').pop();
  const face = f.kind === 'picture' ? el('img', { src: url, alt: '', loading: 'lazy' })
    : f.kind === 'video' ? el('video', { src: url, muted: true, loop: true, playsInline: true, preload: 'metadata', onmouseenter: e => e.target.play(), onmouseleave: e => e.target.pause() })
    : el('div', { className: 'glyph' }, name.split('.').pop());
  return el('div', { className: 'asset', title: f.path }, face, el('b', {}, name), el('small', {}, `${size(f.bytes)} · ${f.path.split('/').slice(0, -1).join('/') || 'pack root'}`),
    f.played ? el('button', { onclick: () => ctx.go('preview', { asset: f.path }) }, 'Play') : null);
}

export function assets(ctx) {
  const p = ctx.pack;
  const groups = ORDER.map(kind => [kind, p.files.filter(f => f.kind === kind)]).filter(([, files]) => files.length);
  return el('div', {},
    el('p', { className: 'dim' }, `${p.files.length} files, ${size(p.bytes)}. Play opens one file in the preview window, played by the animation module.`),
    ...groups.flatMap(([kind, files]) => [el('h2', {}, `${TITLES[kind]} (${files.length})`), el('div', { className: 'assets' }, ...files.map(f => card(f, p, ctx)))]));
}
