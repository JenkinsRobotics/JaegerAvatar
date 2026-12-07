import type { PageDef } from '../registry.ts';
import { Tracking } from './Tracking.tsx';

export const page: PageDef = { id: 'tracking', label: 'Tracking', icon: 'camera', section: 'tools', order: 33, Page: Tracking };
