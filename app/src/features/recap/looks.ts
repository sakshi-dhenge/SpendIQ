import type { Look } from './look.ts';
import { paper } from './paper/index.tsx';
import { plain } from './plain/index.tsx';

/** Every look there is. Add yours here. */
export const LOOKS: Look[] = [plain, paper];

export const lookBy = (id: string | undefined): Look | undefined => LOOKS.find((x) => x.id === id);
