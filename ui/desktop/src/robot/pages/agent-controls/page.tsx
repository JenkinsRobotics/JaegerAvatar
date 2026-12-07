import type { PageDef } from '../registry.ts';
import { AgentControls } from './AgentControls.tsx';

export const page: PageDef = { id: 'agent-controls', label: 'Agent controls', icon: 'brain', section: 'workspace', order: 23, Page: AgentControls };
