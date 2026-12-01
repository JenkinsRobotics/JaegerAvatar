// The Packs space in NexusUI's shell: the same container and navigation Jaeger Agent's screen has.
import { mountAppShell } from './app-shell/app-shell.js';
import { onSay } from './api.js';
import { refresh } from './compare.js';
import { openPack } from './pack.js';
import { packList } from './packlist.js';

const PAGES = { packs: document.querySelector('#page-packs'), compare: document.querySelector('#page-compare') };
const shell = mountAppShell(document.querySelector('#app'), {
  id: 'jaeger-avatar-packs', brand: { name: 'Jaeger', suffix: 'Avatar' },
  sections: [{ id: 'packs', title: 'Packs', icon: 'library', items: [{ id: 'packs', label: 'Packs', icon: 'library' }, { id: 'compare', label: 'Compare', icon: 'layers' }] }],
  current: 'packs', onSelect: id => show(id),
  profile: { name: 'Pack workshop', detail: 'No agent here: packs only', connection: 'local' },
  status: { name: 'Jaeger Avatar · Packs', connection: 'local', message: 'Every look is drawn by the animation module', company: 'Jenkins Robotics' },
});
function show(id) { for (const [name, page] of Object.entries(PAGES)) page.hidden = name !== id; shell.setCurrent(id); }
onSay((text, bad) => shell.setStatus({ name: 'Jaeger Avatar · Packs', connection: bad ? 'waiting' : 'local', message: text || 'Every look is drawn by the animation module', company: 'Jenkins Robotics' }));

const counted = n => shell.setBadge('compare', n || undefined);
packList(openPack);
refresh(counted);
setInterval(() => refresh(counted), 1500);
