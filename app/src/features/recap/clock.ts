import type { Page } from '../../brain/recap/index.ts';

/** Seconds on each page. One that waits starts counting once it is answered. The last page of a recap stays. */
const SECONDS: Record<Page['is'], number> = { cover: 11, story: 14, habit: 13, unbought: 14, worth: 12, decide: 6, ahead: 14 };
export const secondsFor = (page: Page) => SECONDS[page.is];

export type Moment = { /** The recap is the page in front and the app is open. */ open: boolean; paused: boolean; held: boolean; talking: boolean; waits: boolean; last: boolean; /** Reduced motion or a screen reader. */ calm: boolean };
/** Whether time passes now. */
export const runs = (m: Moment) => m.open && !m.paused && !m.held && !m.talking && !m.waits && !m.last && !m.calm;
/** With nothing to stop, there is no Pause. */
export const canPause = (m: Pick<Moment, 'last' | 'calm'>) => !m.last && !m.calm;
