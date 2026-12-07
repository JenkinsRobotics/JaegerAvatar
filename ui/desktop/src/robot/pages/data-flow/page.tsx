import type { PageDef } from '../registry.ts';
import { DataFlow } from './DataFlow.tsx';

export const page: PageDef = { id: 'data-flow', label: 'Data flow', icon: 'workflow', section: 'tools', order: 42, Page: DataFlow };
