import type { PageDef } from '../registry.ts';
import { Compare } from './Compare.tsx';

export const page: PageDef = { id: 'compare', label: 'Compare voices', icon: 'waveform', section: 'tools', order: 31, Page: Compare };
