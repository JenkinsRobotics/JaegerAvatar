import type { PageDef } from '../registry.ts';
import { Sing } from './Sing.tsx';

export const page: PageDef = { id: 'sing', label: 'Sing', icon: 'audio', section: 'tools', order: 32, Page: Sing };
