import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { isLater, LANGS, type Lang } from '../../core/langs.ts';
import { loadWords } from '../../i18n/load.ts';
import { calls, server, watch } from './pretend.ts';
import { SAMPLE_NOW, sample } from './people.ts';

const { agentFor, newTalk } = await import('./run.ts');
for (const l of LANGS.filter(isLater)) await loadWords(l);

/** What a stranger asks first, and answers a model gave to it: what is true is said as it is, and what is false is sent back, in every language. */

beforeEach(() => { Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [], found: [], shop: undefined, lead: undefined, voiced: [] }); console.warn = () => {}; });
const chat = (lang: Lang) => { const talk = newTalk(); return async (heard: string) => (await watch((on, s) => agentFor({ talk, lang, ai: true, ledger: () => sample, now: () => SAMPLE_NOW })(heard, on, s))).turn; };


test('the phone never says a sum under a title the model gave it, unless the title is so', async () => {
  const ask = chat('ml-IN');
  server.replies = [calls(['look', { as: 'total', period: 'this_month' }]), calls(['work_out', { what: 'sum', sum: '14260-5160-2350-4100-1700', title: 'ബഡ്ജറ്റുകളിൽ ബാക്കി', unit: 'rupees' }]), new Error('lost'), new Error('lost')];
  const turn = await ask('ഈ മാസം എന്റെ പണം എവിടെ പോകുന്നു?');
  assert.doesNotMatch(turn.say, /950/);
  assert.match(turn.say, /14,260/);
});

