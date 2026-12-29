import { answerTo, type WorthPage } from '../brain/recap/index.ts';
import { useAbout } from './about.ts';

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Saves whether something they bought was worth it, under the name it already has. A new answer takes the place of the last. */
export function answerWorth(page: WorthPage, worth: boolean) {
  if (answerTo(page, useAbout.getState().verdicts) !== undefined) takeWorthBack(page);
  const { verdicts, judge } = useAbout.getState();
  judge(verdicts.find((v) => same(v.subject, page.bought.item))?.subject ?? page.bought.item, worth);
}

/** Takes back the newest answer about this purchase, and what was learned from it. */
export function takeWorthBack(page: WorthPage) {
  const { verdicts, refresh } = useAbout.getState();
  const mine = verdicts.findLast((v) => same(v.subject, page.bought.item) && new Date(v.at) >= page.bought.on);
  if (!mine) return;
  useAbout.setState({ verdicts: verdicts.filter((v) => v !== mine) });
  refresh();
}
