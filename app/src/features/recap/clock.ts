import type { Page } from '../../brain/recap/index.ts';

/** Seconds on each page. The last one stays. */
const SECONDS: Record<Page['is'], number> = { feature: 11, headline: 10, danger: 11, loyal: 10, leak: 11, veto: 11, goal: 12, badge: 12 };
export const secondsFor = (page: Page) => SECONDS[page.is];

export type Moment = { /** The recap is the page in front and the app is open. */ open: boolean; paused: boolean; held: boolean; talking: boolean; last: boolean; /** Reduced motion or a screen reader. */ calm: boolean };
/** Whether time passes now. */
export const runs = (m: Moment) => m.open && !m.paused && !m.held && !m.talking && !m.last && !m.calm;
/** With nothing to stop, there is no Pause. */
export const canPause = (m: Pick<Moment, 'last' | 'calm'>) => !m.last && !m.calm;
