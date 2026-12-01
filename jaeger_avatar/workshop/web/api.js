// The workshop's server, called from its own page: JSON in, JSON out, and a refusal as the sentence the server gave.
export async function call(path, body) {
  let reply;
  try { reply = await fetch(path, body === undefined ? undefined : { method: 'POST', body: JSON.stringify(body) }); }
  catch { throw new Error('The workshop is not answering.'); }
  const data = await reply.json().catch(() => ({}));
  if (!reply.ok) throw new Error(data.error ?? `The workshop answered ${reply.status}.`);
  return data;
}
export const el = (tag, props = {}, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children.filter(c => c !== null && c !== undefined && c !== false)); return node; };
// What just happened, in the shell's status bar: the one place every page reports to.
let report = () => {};
export const onSay = fn => { report = fn; };
export const say = (text, bad = false) => report(text, bad);
export const size = bytes => bytes > 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
