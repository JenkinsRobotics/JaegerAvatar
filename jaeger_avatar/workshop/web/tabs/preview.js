// The preview window: one look, drawn by the animation module on a stream of its own, with controls to try what it
// offers. No agent is involved: the commands a person presses here are the ones an agent would send.
import { el, say } from '../api.js';
import { controls } from '../controls.js';
import { isPreview, keepForCompare, list, preview, tell } from '../players.js';

const SIZES = [64, 128, 256, 512];

export function previewTab(ctx, more) {
  const p = ctx.pack, bodies = p.looks.filter(l => l.body);
  if (!bodies.length) return el('p', { className: 'dim' }, 'This pack has no look that opens as a body.');
  const look = el('select', { ariaLabel: 'Look' }, ...bodies.map(l => el('option', { value: l.key, selected: l.key === (more?.look ?? p.default_look) }, `${l.key.replaceAll('_', ' ')} · ${l.adapter}`)));
  const px = el('select', { ariaLabel: 'Stream size' }, ...SIZES.map(s => el('option', { value: s, selected: s === 256 }, `${s} × ${s}`)));
  const win = el('div', { className: 'window' }), side = el('div', {}), status = el('p', { className: 'bad' });
  let row = null, offered = '', timer = null;
  const send = (op, value) => row ? tell(row.id, op, value) : Promise.resolve();

  const open = async (name, pixels) => {
    win.replaceChildren(); side.replaceChildren(el('p', { className: 'dim' }, 'Opening…')); offered = '';
    try { row = await preview(name, pixels); } catch (e) { row = null; side.replaceChildren(); return say(e.message, true); }
    win.replaceChildren(el('iframe', { src: row.viewer, title: `${name} preview` }));
    say(`${name}${more?.asset ? '' : ' is in the preview window'}.`);
  };
  const start = () => open(more?.asset ? `asset:avatars/${p.id}/${more.asset}` : `${p.id}/${look.value}`, +px.value);
  const poll = async () => {                       // what a live look offers arrives once its page has loaded it
    if (!win.isConnected) return clearInterval(timer);
    if (!row) return;
    const mine = (await list().catch(() => [])).find(r => r.id === row.id && isPreview(r.id));
    if (!mine) return;
    status.textContent = mine.status;
    const now = JSON.stringify(mine.offers);
    if (now !== offered) { offered = now; side.replaceChildren(controls(send, mine.offers)); }
  };
  look.onchange = px.onchange = () => { more = null; start(); };
  timer = setInterval(poll, 1000); start();
  return el('div', {},
    el('div', { className: 'row' }, more?.asset ? el('b', {}, `One file: ${more.asset}`) : look, px,
      el('button', { onclick: () => { if (!row) return; keepForCompare(); row = null; say('Kept for Compare. The preview window is free.'); win.replaceChildren(el('p', { className: 'dim', style: 'padding:14px' }, 'Kept for Compare. Choose a look to preview another.')); side.replaceChildren(); } }, 'Add to compare'),
      el('small', {}, 'Drawn by the animation module. No agent is running it.')),
    status,
    el('div', { className: 'preview', style: 'margin-top:12px' }, win, side));
}
