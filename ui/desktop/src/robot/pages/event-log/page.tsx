import type { PageDef } from '../registry.ts';
import { EventLog } from './EventLog.tsx';

export const page: PageDef = { id: 'event-log', label: 'Event log', icon: 'history', section: 'tools', order: 41, Page: EventLog };
