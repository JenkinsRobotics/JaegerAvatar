// Edit: avatar.yaml as text. Check asks the animation module's reader; Save replaces the file only with a version it accepts.
import { call, el, say } from '../api.js';

export function edit(ctx) {
  const pack = ctx.pack;
  const text = el('textarea', { id: 'yaml', value: pack.yaml, spellcheck: false, ariaLabel: `${pack.id} avatar.yaml` });
  const save = el('button', { className: 'primary', disabled: true }, 'Save');
  text.oninput = () => { save.disabled = text.value === pack.yaml; };
  const check = el('button', { onclick: async () => {
    try { const { problem } = await call(`packs/${pack.id}/check`, { text: text.value }); say(problem ? 'The reader refuses it: ' + problem : 'The reader accepts this avatar.yaml.', !!problem); }
    catch (e) { say(e.message, true); }
  } }, 'Check');
  save.onclick = async () => {
    try { await call(`packs/${pack.id}/save`, { text: text.value }); say(`Saved avatars/${pack.id}/avatar.yaml.`); ctx.reopen(); }
    catch (e) { say('Not saved. ' + e.message, true); }
  };
  return el('div', {},
    el('p', { className: 'dim' }, 'This is the development copy of the pack. The reader that plays packs decides whether a change may be saved. A look already open keeps the version it was opened with.'),
    text, el('div', { className: 'row', style: 'margin-top:8px' }, check, save));
}
