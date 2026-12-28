import { parentPort } from 'node:worker_threads';
import { dayKey } from '../src/core/money.ts';
import { asRead, END, live, type Broken, type Lived } from './months.ts';
import { checkMail } from './once.ts';
import { everyone } from './people.ts';
import { score } from './score.ts';

export type Job = { i: number; finance: boolean };
let people: ReturnType<typeof everyone> | undefined;
/** Lives one person's quarter three ways: read all at once at the end, read daily, and read daily while they use the app. */
async function one({ i, finance }: Job) {
  const person = (people ??= everyone(finance))[i];
  const broken: Broken[] = [];
  const mail = person.textsOnly ? undefined : await checkMail(person, broken);
  const once = asRead((await live(person, 'once', broken)).rows);
  const daily = asRead((await live(person, 'daily', broken)).rows);
  const only = (x: string[], y: string[]) => { const rest = [...y]; return x.filter((k) => { const at = rest.indexOf(k); if (at >= 0) rest.splice(at, 1); return at < 0; }); };
  const [justOnce, justDaily] = [only(once, daily), only(daily, once)];
  if (justOnce.length || justDaily.length) broken.push({ rule: 'paths', who: person.who, day: dayKey(new Date(END)), what: `only all at once: ${justOnce.slice(0, 3).join('; ') || 'none'} (${justOnce.length}). Only daily: ${justDaily.slice(0, 3).join('; ') || 'none'} (${justDaily.length})` });
  const lived = await live(person, 'lived', broken);
  const { cards, notUnderstood, said, unsaid, held }: Lived = lived;
  return { who: person.who, mail, messages: person.inbox.length, payments: person.paid.length, broken, lived: { cards, notUnderstood, said, unsaid, held, planted: person.plants.length }, ...score(lived) };
}
export type Result = Awaited<ReturnType<typeof one>>;

// The types are used from outside a worker too, where there is nobody to run for.
parentPort?.on('message', async (job: Job) => parentPort!.postMessage(await one(job)));
