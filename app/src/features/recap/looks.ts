import type { Look } from './look.ts';
import { magazine } from './magazine/index.tsx';
import { paper } from './paper/index.tsx';
import { plain } from './plain/index.tsx';
import { story } from './story/index.tsx';

/** Every look there is. Add yours here. */
export const LOOKS: Look[] = [plain, paper, story, magazine];

export const lookBy = (id: string | undefined): Look | undefined => LOOKS.find((x) => x.id === id);
