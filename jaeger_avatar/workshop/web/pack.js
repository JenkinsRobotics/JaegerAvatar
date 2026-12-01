// One pack opened up: its name and state, and the sub-tabs that show how it works, preview it, list its assets and edit it.
import { call, el, say, size } from './api.js';
import { overview } from './tabs/overview.js';
import { previewTab } from './tabs/preview.js';
import { assets } from './tabs/assets.js';
import { edit } from './tabs/edit.js';
import { checks } from './tabs/checks.js';

const pane = document.querySelector('#pack');
const TABS = [['overview', 'How it works', overview], ['preview', 'Preview', previewTab], ['assets', 'Assets', assets], ['edit', 'Edit', edit], ['checks', 'Checks and files', checks]];
let tab = 'overview';

export async function openPack(id, want) {
  let pack;
  try { pack = await call(`packs/${id}`); } catch (e) { return say(e.message, true); }
  if (want) tab = want.tab;
  const body = el('div', { className: 'tab' });
  const bar = el('div', { className: 'subtabs', role: 'tablist' });
  const ctx = { pack, reopen: () => openPack(id), go: (name, more) => { tab = name; show(more); } };
  const show = more => {
    bar.replaceChildren(...TABS.map(([name, label]) => el('button', { role: 'tab', ariaSelected: String(name === tab), onclick: () => { tab = name; show(); } }, label)));
    body.replaceChildren(TABS.find(([name]) => name === tab)[2](ctx, more ?? want?.more));
    want = null;
  };
  pane.replaceChildren(
    el('div', { className: 'pack-head' }, el('h1', {}, pack.name), el('span', { className: 'dim' }, `avatars/${pack.id} · version ${pack.version || '—'} · ${pack.looks.length} looks · ${size(pack.bytes)}`),
      pack.problem ? el('span', { className: 'bad' }, 'The reader refuses this pack') : el('span', { className: 'good' }, 'The reader accepts this pack')),
    bar, body);
  show();
}
