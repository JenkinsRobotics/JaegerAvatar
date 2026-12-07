import type { PageDef } from '../registry.ts';
import { Voices } from './Voices.tsx';

export const page: PageDef = { id: 'voices', label: 'Voices', icon: 'mic', section: 'tools', order: 30, Page: Voices };
