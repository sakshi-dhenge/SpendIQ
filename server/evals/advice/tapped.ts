/**
 * The questions the app itself offers to tap, asked by each person of the live demo and by visitors who made a month of their own. These
 * are the first ones a newcomer asks, so not one of them may fail. They are read by eye.
 */
import { askCopy } from '../../../app/src/i18n/found.ts';
import { agentCopy } from '../../../app/src/i18n/agent.ts';
import { coachCopy } from '../../../app/src/i18n/coach.ts';
import { PEOPLE as DEMO, peopleCopy } from '../../../app/src/i18n/people.ts';
import { budgetWords } from '../../../app/src/i18n/words.ts';
import { hasGoal } from '../../../app/src/core/money.ts';
import { PEOPLE, type Case } from './cases.ts';
import './lives.ts';

const { ideas } = coachCopy['en-IN'], { tryThese, opening } = agentCopy['en-IN'], look = askCopy['en-IN'];
const food = budgetWords['en-IN'].food;
const WHO = ['salaried', 'student', 'emis', 'family', 'you-firstjob', 'you-family', 'you-high', 'you-stipend', 'you-nogoal'] as const;
const offered = (who: string): string[] => {
  const l = PEOPLE[who as keyof typeof PEOPLE] as { goal: { name: string } }, own = DEMO.find(({ id }) => id === (who === 'salaried' ? 'sample' : who));
  return [...new Set([
    ...(own ? peopleCopy['en-IN'][own.id].asks : []), ideas.left, ideas.next, ideas.most, ideas.save, ...(hasGoal(l.goal as never) ? [ideas.goal(l.goal.name)] : []), ideas.carry('January'),
    ...tryThese, opening.why(food), look.bill, look.plans, look.shop('Swiggy'), look.where(food), look.less(food), look.versus(food),
  ])];
};
export const TAPPED: Case[] = WHO.flatMap((who) => offered(who).map((say, i): Case => ({ id: `tap-${who}-${i + 1}`, who: who as Case['who'], lang: 'en-IN', turns: [[say]], rubric: 'Tapped, not typed', stranger: true })));
