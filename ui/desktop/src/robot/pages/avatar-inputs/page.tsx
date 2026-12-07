import type { PageDef } from '../registry.ts';
import { AvatarInputs } from './AvatarInputs.tsx';

export const page: PageDef = { id: 'avatar-inputs', label: 'Avatar inputs', icon: 'list', section: 'tools', order: 40, Page: AvatarInputs };
