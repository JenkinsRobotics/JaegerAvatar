import type { PageDef } from '../registry.ts';
import { Personality } from './Personality.tsx';

export const page: PageDef = { id: 'personality', label: 'Personality', icon: 'gauge', section: 'workspace', order: 22, Page: Personality };
