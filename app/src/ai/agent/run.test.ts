import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import type { Spend } from '../../core/types.ts';
import { calls, says, server, watch } from './pretend.ts';
import type { World } from './context.ts';
import type { AgentCtx } from './run.ts';
import type { Turn } from './types.ts';

const { agentFor, newTalk, noticedNow, openWith, spokenOf } = await import('./run.ts');
const { canTakeBack, takeBack } = await import('./undo.ts');
const { readScreen } = await import('../../services/screenRead.ts');
const { useStore } = await import('../../state/store.ts');
const { proofOf } = await import('../../features/talk/proof.ts');
const { DEMO_NOW, seedCategories, seedGoal, seedSpends, seedTold } = await import('../../core/seed.ts');
const { earlierSpends } = await import('../../core/seedEarlier.ts');

const NOW = new Date(DEMO_NOW);
const pay = (id: string, day: string, merchant: string, amount: number, more: Partial<Spend> = {}): Spend => ({ id, at: `2026-12-${day}T19:00:00`, merchant, amount, categoryId: 'travel', source: 'sms', ...more });
const friend = pay('f1', '20', 'Fatima Demowala', 9000, { categoryId: 'other', place: { name: 'Fatima Demowala', kind: 'person', by: 'you' } });
const rides = [pay('r1', '08', 'Rapido', 300), pay('r2', '19', 'Rapido', 187)];
const l = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends, ...rides, friend], skips: [], wishes: [], goal: seedGoal, profile: { lang: 'en-IN' }, watches: [] } as unknown as World;
const ctxOf = (more: Partial<AgentCtx> = {}): AgentCtx => ({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => l, now: () => NOW, ...more });
const ask = (heard: string, ctx = ctxOf(), signal?: AbortSignal) => watch((on, s) => agentFor(ctx)(heard, on, s), signal);
const RAPIDO = calls(['look', { as: 'total', period: 'this_month', names: ['rapid'] }]);
const UNSURE = 'hmm what about the late zigzag thing';

beforeEach(() => { Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [], found: [], shop: undefined }); console.warn = () => {}; });

test('what the phone is sure of goes to the model as a first step, and is drawn under the words that say its number', async () => {
  const heard = 'How much did I spend on food?';
  assert.equal(readScreen(heard, undefined, l, NOW).sure, true);
  server.replies = [says('Food is at ₹5,160 this month, mostly from delivery apps.', ['c1'], { next: ['Which day was the most?'] })];
  const { turn } = await ask(heard);
  assert.deepEqual([turn.by, turn.say, turn.cards[0].id, turn.next], ['ai', 'Food is at ₹5,160 this month, mostly from delivery apps.', 'c1', ['Which day was the most?']]);
  assert.equal(server.asked[0].steps[0].calls[0].name, 'look');
  assert.match(server.asked[0].steps[0].results[0].text, /^₹5,160: Food budget, 1 to 26 Dec, 20 payments\./);
  assert.equal(turn.links?.['₹5,160'], 'c1');
  assert.deepEqual([turn.how?.model, turn.how?.did.length], ['sarvam-105b-conversations', 1]);
  assert.match(turn.how!.did[0].line, /^Looked at your payments: ₹5,160 /);
});

test('two rounds: a misspelt shop is found, a sum is worked out from it, and names and ids hold together', async () => {
  server.replies = [RAPIDO, calls(['work_out', { what: 'sum', sum: '{c1}/(3+1)', title: 'Each of you pays', unit: 'rupees' }]), says('Between the four of you it is ₹152 each.', ['c2', 'c1'])];
  const { turn, working } = await ask('hmm so rapid between four of us, zigzag');
  assert.match(server.asked[1].steps[0].results[0].text, /^₹608: Rapido, 1 to 26 Dec, 3 payments\.\nRead ".*" as Rapido\./);
  assert.deepEqual(turn.cards.map((c) => c.id), ['c2'], 'the payments of a sum are under it, so they aren’t shown twice');
  assert.ok(turn.cards[0].is === 'look' && turn.cards[0].drawn.as === 'sum' && turn.cards[0].drawn.working === '₹608 ÷ 4' && turn.cards[0].drawn.count === 3);
  assert.equal(turn.say, 'Between the four of you it is ₹152 each.');
  assert.deepEqual(working.slice(1), ['Looking at rapid', 'Doing the sums']);
  assert.equal(turn.how?.did[1].line, '₹608 ÷ 4 = ₹152');
});

test('an EMI is worked out once its rate and months are known, and never taken for something to buy', async () => {
  for (const [lang, first, then] of [['en-IN', 'EMI on ₹40,000?', '12 months at 14%'], ['hi-IN', '40000 की ईएमआई कितनी होगी', '14% पर 12 महीने'], ['mr-IN', '40000 चा ईएमआय किती', '14 टक्के, 12 महिने']] as const) {
    const ctx = ctxOf({ lang });
    const asks = await ask(first, ctx);
    assert.deepEqual([asks.turn.by, asks.turn.cards.length, asks.turn.next?.length], ['phone', 0, 1], asks.turn.say);
    server.replies = [];
    const { turn } = await ask(then, ctx);
    assert.ok(turn.cards[0]?.is === 'look' && turn.cards[0].drawn.as === 'sum' && Math.round(turn.cards[0].drawn.value) === 3591, `${then}: ${turn.say}`);
  }
});

test('a sum he made himself is no more proven than any other new number', async () => {
  for (const [more, by] of [[0, 'phone'], [1, 'phone']] as const) {
    const both = async (): Promise<ReturnType<typeof says>> => {
      const [a, b] = server.asked[0].steps[0].results[0].text.split('\n')[1].match(/₹[\d,]+/g)!.map((x) => Number(x.replace(/\D/g, '')));
      return says(`Those two together took ₹${a + b + more}.`);
    };
    server.asked = [];
    server.replies = [both, both];
    assert.equal((await ask('Where did my money go?')).turn.by, by);
  }
});

test('a number from nowhere is sent back once, and then the phone’s own words stand beside the same picture', async () => {
  server.replies = [RAPIDO, says('You spent ₹950 on Rapido.', ['c1']), says('Rapido came to ₹608.', ['c1'])];
  const mended = await ask(UNSURE);
  assert.equal(mended.turn.say, 'Rapido came to ₹608.');
  const repair = server.asked[2];
  assert.equal(repair.last, true);
  assert.deepEqual(repair.steps.at(-1)?.calls, []);
  assert.match(repair.steps.at(-1)!.results[0].text, /This can't stand: "You spent ₹950 on Rapido\." Leave that amount out\./);
  server.replies = [RAPIDO, says('You spent ₹950 on Rapido.', ['c1']), says('It was ₹977 on Rapido.', ['c1'])];
  const { turn } = await ask(UNSURE);
  assert.deepEqual([turn.by, turn.cards[0].id], ['phone', 'c1']);
  assert.ok(turn.say && !/950|977/.test(turn.say));
});

test('when nothing answers the phone does, with what was found so far or with its own reading', async () => {
  server.replies = [RAPIDO, new Error('offline')];
  const { turn } = await ask(UNSURE);
  assert.ok(turn.cards[0].is === 'look' && turn.cards[0].drawn.as === 'total');
  assert.equal(turn.by, 'phone');
  assert.ok(turn.say);
  const lost = await ask(UNSURE);
  assert.ok(lost.turn.say, 'never a blank');
  assert.equal(lost.turn.by, 'phone');
  for (const more of [{ ai: false }, {}]) {
    server.asked = [];
    server.mode = 'ai' in more ? 'live' : 'mock';
    const alone = await ask('How much did I spend on food?', ctxOf(more));
    assert.deepEqual([server.asked.length, alone.turn.by, alone.turn.how?.model], [0, 'phone', undefined]);
    assert.ok(alone.turn.cards.length && spokenOf(alone.turn));
  }
});

test('three rounds are all there are, and a bad call or the same one twice ends them sooner', async () => {
  const more = (n: number) => calls(['look', { as: 'total', period: 'this_month', names: [['Swiggy', 'Zomato', 'Uber', 'Ola'][n]] }]);
  server.replies = [more(0), more(1), more(2), more(3)];
  const { turn } = await ask(UNSURE);
  assert.deepEqual(server.asked.map((q) => !!q.last), [false, false, true]);
  assert.ok(turn.cards[0].is === 'look' && turn.cards[0].drawn.as === 'total' && turn.cards[0].drawn.of.names?.[0] === 'Zomato', 'the last round leads');
  Object.assign(server, { asked: [], replies: [RAPIDO, RAPIDO, says('Rapido came to ₹608.', ['c1'])] });
  await ask(UNSURE);
  assert.deepEqual(server.asked.map((q) => !!q.last), [false, false, true]);
  assert.match(server.asked[2].steps[1].results[0].text, /already, as c1/);
  const bad = calls(['look', { as: 'pie', period: 'this_month' }], ['work_out', { what: 'sum', title: 'Share', unit: 'rupees' }]);
  Object.assign(server, { asked: [], replies: [bad, says('I can’t work that one out.')] });
  await ask(UNSURE);
  assert.deepEqual(server.asked.map((q) => !!q.last), [false, true]);
  assert.ok(server.asked[1].steps[0].results.every((x) => x.text.length > 5));
});

test('stopping him stops everything at once, and undoes what nobody saw', async () => {
  const stop = new AbortController();
  server.replies = [() => { stop.abort(); return new Promise(() => {}); }];
  const { turn, shown } = await ask(UNSURE, ctxOf(), stop.signal);
  assert.deepEqual([turn, shown.length], [undefined, 0]);
});

test('a payment they told is added once, can be taken back, and an amount they never said is not', async () => {
  const had = useStore.getState().spends.length;
  server.replies = [calls(['do', { what: 'log', amount: 60, item: 'auto', budget: 'travel' }], ['do', { what: 'log', amount: 600, item: 'cab', budget: 'travel' }]), says('Added ₹60 for the auto.', ['c1'])];
  const { turn } = await ask('zigzag auto wala, 60 rupees diye, hmm okay?', ctxOf());
  const done = turn.cards.find((c) => c.is === 'done');
  assert.ok(done?.is === 'done' && done.undo && canTakeBack(done.undo));
  assert.equal(useStore.getState().spends.length, had + 1);
  assert.match(server.asked.at(-1)!.steps[0].results[1].text, /never said ₹600/);
  assert.equal(takeBack(done!.undo!), true);
  assert.equal(useStore.getState().spends.length, had);
  assert.equal(takeBack(done!.undo!), false);
});

test('a balance goes to the model with what it means, and never the digits of an account', async () => {
  const told = [{ kind: 'balance', account: 'HDFC Bank ··1234', amount: 41237, at: '2026-12-26T08:00:00' }] as never;
  server.replies = [says('You have **₹41,237** in the bank.', ['c1'])];
  const { turn } = await ask('How much is in my bank?', ctxOf({ ledger: () => ({ ...l, told }) as World }));
  assert.equal(turn.by, 'ai');
  const sent = JSON.stringify(server.asked);
  assert.match(sent, /₹41,237 in the bank now/);
  assert.doesNotMatch(sent, /1234/);
});

test('a picture is there when the words say its number, once for the same money, and never beside other words', async () => {
  const both = calls(['look', { as: 'total', period: 'this_month', budget: 'food' }], ['look', { as: 'split', period: 'this_month', budget: 'food' }], ['look', { as: 'total', period: 'this_month', budget: 'travel' }]);
  const cardsFor = async (say: string, show: string[]) => { server.replies = [both, says(say, show)]; return (await ask(UNSURE)).turn.cards.map((c) => (c.is === 'look' ? c.drawn.as : c.is)); };
  assert.deepEqual(await cardsFor('Food took ₹5,160.', ['c1', 'c2']), ['total']);
  assert.deepEqual(await cardsFor('Food took ₹5,160.', []), ['split'], 'the phone adds the one that says most');
  assert.deepEqual(await cardsFor('Try cooking at home twice.', ['c3']), []);
  // "Where did most of it go?" is told by one part of the whole.
  server.replies = [calls(['look', { as: 'split', period: 'this_month', by: 'budget' }]), says('Most of it went on food, ₹5,160.', ['c1'])];
  assert.deepEqual((await ask(UNSURE)).turn.cards.map((c) => c.is === 'look' && c.drawn.as), ['split']);
});

test('the upcoming list keeps a card bill beyond its usual six rows', async () => {
  const ledger = (): World => ({ ...l, told: [{ kind: 'bill', account: 'SBI Card 82', amount: 6320, at: '2026-12-24T08:00:00', due: '2027-01-21' }] });
  const { turn } = await ask('What bills are due next?', ctxOf({ ledger, ai: false }));
  assert.match(turn.say, /SBI Card bill, ₹6,320, on 21 January/);
});

test('the limit they name replaces the usual small-payment cutoff in the facts', async () => {
  server.replies = [says('Okay.')];
  await ask('How much did I spend on small payments under ₹60?');
  const { calls, results } = server.asked[0].steps[0];
  assert.deepEqual(calls.map((c) => c.args), [{ as: 'total', period: 'this_month', below: 60 }]);
  assert.match(results[0].text, /^₹30: .*below ₹60/);
});

test('what a question will need is there before the model is asked, and a word that is no shop isn’t taken for one', async () => {
  for (const [heard, want] of [
    ['how can I save more, and is there any surplus?', ['free', 'ways']], ['make me a plan for January', ['next_month']], ['did I go over budget?', ['left']],
    ['Netflix cancel karu?', ['repeats']], ['so many tiny upi payments, what do they add up to?', ['small']], ['पुढच्या महिन्यात पैसे वाचवायचे कसे?', ['ways']], ['how far is Goa?', ['goal']],
  ] as const) {
    Object.assign(server, { asked: [], replies: [says('Okay.')] });
    await ask(heard);
    const got = server.asked[0]?.steps.flatMap((s) => s.calls.map((c) => { const a = c.args as { of?: string; as?: string }; return a.of ?? a.as; })) ?? [];
    for (const x of want) assert.ok(got.includes(x), `${heard}: ${got}`);
    assert.doesNotMatch(JSON.stringify(server.asked[0]?.steps), /"names":\["over"\]/);
  }
});

test('a conversation goes on: four turns, results of the last two, ids that count on, and tags that stay', async () => {
  const ctx = ctxOf();
  for (const n of [1, 2, 3, 4, 5]) {
    server.replies = [calls(['look', { as: 'total', period: 'this_month', names: ['Fatima Demowala'] }]), says('That is ₹9,000 to person_1.', [`c${n}`])];
    const { turn } = await ask(`${UNSURE} ${n}`, ctx);
    assert.equal(turn.cards[0].id, `c${n}`);
    assert.equal(turn.say, 'That is ₹9,000 to Fatima Demowala.');
  }
  const { before } = server.asked.at(-1)!;
  assert.deepEqual([before?.length, before?.map((b) => !!b.saw)], [4, [false, false, true, true]]);
  assert.ok(!/fatima|demowala/i.test(JSON.stringify(server.asked)));
  // The same conversation, opened again after a restart.
  const again = newTalk(ctx.talk.turns);
  assert.equal(again.count, 5);
  server.replies = [calls(['work_out', { what: 'sum', sum: '{c5}/2', title: 'Half', unit: 'rupees' }]), says('Half is ₹4,500.', ['c6'])];
  assert.equal((await ask('and half of that, zigzag?', ctxOf({ talk: again }))).turn.say, 'Half is ₹4,500.');
});

test('payments picked out by number become a card that adds up', async () => {
  server.replies = [calls(['look', { as: 'rows', period: 'this_month', names: ['Rapido'] }]), says('Two of the rides cost more than usual.', ['c1'], { pick: { id: 'c1', rows: [0, 1], title: 'Long rides' } })];
  const { turn } = await ask(UNSURE);
  const [card] = turn.cards;
  assert.ok(card.is === 'look' && card.drawn.as === 'list' && card.drawn.amount === 487 && card.drawn.title === 'Long rides');
});

test('what he begins with is decided on the phone, is said with no network, and can be asked about', async () => {
  const twice = [pay('d1', '25', 'Croma', 2499, { categoryId: 'shopping', ref: 'A1' }), { ...pay('d2', '25', 'Croma', 2499, { categoryId: 'shopping', ref: 'A2' }), at: '2026-12-25T19:02:00' }];
  const ctx = ctxOf({ ledger: () => ({ ...l, spends: [...l.spends, ...twice] }) });
  const noticed = noticedNow(ctx)!;
  assert.match(noticed.title, /twice/i);
  const { turn } = await watch((on, s) => openWith(noticed, ctx, on, s));
  assert.deepEqual([turn.from, turn.heard, turn.by, turn.cards.length], ['agent', '', 'phone', 1]);
  assert.match(turn.say, /₹2,499/);
  assert.equal(server.asked.length, 0);
  assert.match(turn.say, /Paid twice.*₹2,499/);
  assert.ok(turn.cards[0].is === 'look' && turn.cards[0].drawn.as === 'list' && turn.cards[0].drawn.ids.length === 2);
  server.replies = [says('Croma took ₹2,499 two times, 2 minutes apart.')];
  await ask('why?', ctx);
  assert.match(server.asked.at(-1)!.before![0].saw![0].text, /₹2,499/);
});

test('he is waited for fourteen seconds in all, and a stand-in for longer', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: NOW });
  for (const [standIn, before, after] of [[false, 13_000, 1500], [true, 70_000, 6000]] as const) {
    server.standIn = standIn;
    server.replies = [() => new Promise(() => {})];
    let over = false;
    const asked = ask(UNSURE).then((x) => { over = true; return x; });
    const settle = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
    await settle();
    t.mock.timers.tick(before);
    await settle();
    assert.equal(over, false);
    t.mock.timers.tick(after);
    const { turn } = await asked;
    assert.equal(turn.by, 'phone');
    assert.match(turn.say, /didn’t arrive/);
    assert.deepEqual(turn.next, [UNSURE]);
    assert.ok(turn.how?.model === undefined || turn.how.model === (standIn ? 'stand-in' : 'sarvam-105b-conversations'));
  }
});

test('no answer says why, and offers the question again unless today’s limit is used up', async () => {
  for (const [why, words] of [['lost', /couldn’t connect/], ['busy', /on my side/], ['limit', /limit for AI answers is used up/]] as const) {
    server.replies = [Object.assign(new Error('No'), { why })];
    const { turn } = await ask(UNSURE);
    assert.match(turn.say, words);
    assert.equal(turn.next?.includes(UNSURE) ?? false, why !== 'limit');
  }
});

test('an old notification offers the current gap, and a tap covers just that amount offline with Undo', async () => {
  const { openerFor } = await import('./run.ts');
  const { categoryState } = await import('../../core/money.ts');
  const initial = useStore.getState();
  try {
    for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as const) {
      const spends = [pay('lunch', '20', 'Cafe', 579, { categoryId: 'food' })];
      const categories = seedCategories.map(c => ({ ...c, limit: c.id === 'travel' ? 1000 : 500, goal: { kind: 'limit' as const } }));
      useStore.setState({ categories, spends });
      const ctx = ctxOf({ ai: false, lang, ledger: () => ({ ...l, ...useStore.getState() }) });
      const notice = openerFor('budget-food', 'Stale ₹100', 'Old offer', ctx);
      const start = (await openWith(notice, ctx))!;
      assert.doesNotMatch(start.say, /Stale|Old/);
      assert.match(start.say, /79/);
      assert.equal(start.next?.length, 2);
      if (lang === 'en-IN') {
        assert.equal(start.say, '**Food went ₹79 over.** Travel has room for it.');
        assert.equal(start.next[0], 'Move ₹79 from Travel to Food');
      }
      const { turn } = await ask(start.next[0], ctx);
      const done = turn.cards[0];
      assert.ok(done?.is === 'done' && done.undo, JSON.stringify(turn));
      const left = () => categoryState(useStore.getState().categories.find(c => c.id === 'food')!, spends, NOW).left;
      assert.equal(left(), 0);
      assert.ok(takeBack(done.undo));
      assert.equal(left(), -79);
    }
    assert.equal(server.asked.length, 0);
  } finally { useStore.setState(initial); }
});

test('a failed question never silently teaches a fact or records a hypothetical payment', async () => {
  for (const q of ['EMI on ₹80,000 for 24 months at 12%?', 'What if I moved ₹500 from travel to food?']) {
    const { turn } = await ask(q);
    assert.ok(!turn.cards.some(c => c.is === 'done'));
  }
});

test('brief tags alone never authorise printing names', async () => {
  server.replies = [says('It is person_1.'), says('That name is private.')];
  const { turn } = await ask(UNSURE);
  assert.equal(turn.say, 'That name is private.');
});

test('a spoken list is one offline change, including mixed scripts, with one Undo', async () => {
  const examples: [string, number[]][] = [
    ['चाय twenty, auto eighty, and lunch one hundred fifty.', [20, 80, 150]],
    ['aaj chai pe bees rupaye aur auto ke assi', [20, 80]],
    ['I spent twenty rupees on tea and eighty rupees on the bus.', [20, 80]],
    ['chai ka bees aur auto ke liye assi diye', [20, 80]],
    ['chai bees, auto sau, lunch dedh sau', [20, 100, 150]],
    ['Lunch dhai sau aur petrol do hazaar', [250, 2000]],
    ['milk sixty, taxi one hundred and fifty', [60, 150]],
    ['चाय के बीस और ऑटो के अस्सी दिए', [20, 80]],
    ['बीस रुपये चाय के लिए, अस्सी रुपये ऑटो के लिए', [20, 80]],
    ['चाय ट्वेंटी, ऑटो एटी और लंच वन हंड्रेड फिफ्टी', [20, 80, 150]],
    ['आज चहाला वीस रुपये आणि रिक्षाला ऐंशी', [20, 80]],
    ['चहा वीस, मेट्रो शंभर, जेवण दीडशे', [20, 100, 150]],
    ['chaha vees ani riksha ainshi', [20, 80]],
    ['चाय २०, ऑटो ८०, लंच १५०', [20, 80, 150]],
    ['chai twenty auto eighty lunch one hundred fifty', [20, 80, 150]],
    ['tea ₹20, metro ₹20', [20, 20]],
  ];
  const before = useStore.getState().spends;
  const mine = ctxOf({ ledger: () => ({ ...l, spends: useStore.getState().spends }) });
  for (const [words, amounts] of examples) {
    const { turn } = await ask(words, mine);
    assert.equal(server.asked.length, 0, words);
    const card = turn.cards.find(c => c.is === 'done');
    assert.ok(card?.is === 'done' && card.undo, words);
    assert.ok(turn.cards[0].is === 'look' && turn.cards[0].drawn.as === 'list' && turn.cards[0].drawn.ids.length === amounts.length, words);
    const added = useStore.getState().spends.filter(s => !before.includes(s));
    assert.deepEqual(added.map(s => s.amount), amounts, words);
    assert.deepEqual(added.map(s => s.categoryId), [words.startsWith('milk') ? 'groceries' : 'food', 'travel', 'food'].slice(0, amounts.length), words);
    assert.ok(takeBack(card.undo));
    assert.deepEqual(useStore.getState().spends, before);
  }
});

test('what they say they paid is added at once by the phone, on the day they said, with Undo', async () => {
  const mine = ctxOf({ ledger: () => ({ ...l, spends: useStore.getState().spends }) });
  for (const [words, want, day] of [
    ['Yesterday I paid 60 for auto and 20 for tea', [60, 20], '25'], ['kal auto ke 60 aur chai ke 20 diye', [60, 20], '25'], ['कल ऑटो के 60 और चाय के 20 दिए', [60, 20], '25'], ['काल रिक्षाला 60 आणि चहाला 20 दिले', [60, 20], '25'],
    ['कल ऑटो के साठ और चाय के बीस दिए', [60, 20], '25'], ['ऑटो के साठ दिए', [60], '26'],
    ['Paid 250 for lunch', [250], '26'], ['auto ke 60 diye', [60], '26'], ['चाय के 20 दिए', [20], '26'], ['चहाला 20 दिले', [20], '26'],
  ] as const) {
    const before = useStore.getState().spends;
    const { turn } = await ask(words, mine);
    assert.equal(server.asked.length, 0, words);
    const added = useStore.getState().spends.filter((s) => !before.includes(s));
    assert.deepEqual(added.map((s) => [s.amount, s.at.slice(8, 10)]), want.map((n) => [n, day]), words);
    const card = turn.cards.find((c) => c.is === 'done');
    assert.ok(card?.is === 'done' && card.undo && takeBack(card.undo), words);
    assert.deepEqual(useStore.getState().spends, before);
  }
});

test('nobody is told that something was done or will be, unless it was: he gets his tools back once to do it', async () => {
  const promise = says('I’ll remind you to cancel Netflix on 8 January.');
  server.replies = [promise, calls(['do', { what: 'remind', text: 'Cancel Netflix', on: '2027-01-08' }]), says('A reminder for 8 January is ready. Tap it to save it.')];
  const { turn } = await ask('remind me to cancel netflix a day before it renews');
  assert.ok(turn.cards.some((c) => c.is === 'done' && c.tap?.do === 'remind'));
  assert.equal(server.asked[1].last, undefined, 'it can still do it');
  assert.match(server.asked[1].steps.at(-1)!.results[0].text, /call do now/);
  // Ready is not set: only their tap does that.
  Object.assign(server, { asked: [], replies: [calls(['do', { what: 'remind', text: 'Cancel Netflix', on: '2027-01-08' }]), says('I’ve set a reminder for 8 January.'), says('It is ready for 8 January. One tap adds it.')] });
  assert.match((await ask('remind me to cancel netflix a day before it renews')).turn.say, /One tap/);
  for (const say of ['I’ll remind you on the 8th.', 'Added ₹60 for the auto.', 'मैं आपको याद दिला दूँगा।', 'ठीक है, जोड़ दिया।', 'Theek hai, main yaad dila dunga.', 'मी तुम्हाला आठवण करून देईन.']) {
    Object.assign(server, { asked: [], replies: [says(say), says(say), says(say)] });
    assert.doesNotMatch((await ask(UNSURE)).turn.say, /remind|Added|याद|जोड़|dila|आठवण/, say);
  }
});

test('a purchase said as a plan is answered at once with its card, and asked as a question the card stays under his words', async () => {
  for (const heard of ['I want to spend 3000 on a concert on the 31st', 'मुझे कॉन्सर्ट के लिए 3000 खर्च करने हैं 31 को']) {
    const { turn } = await ask(heard);
    assert.deepEqual([server.asked.length, turn.by, turn.cards.some((c) => c.is === 'answer' && !!c.a.plan), !!turn.say], [0, 'phone', true, true], heard);
  }
  server.replies = [says('Not this month.')];
  const { turn } = await ask('Can I afford headphones for 8000 this month?');
  assert.ok(turn.by === 'ai' && turn.cards.some((c) => c.is === 'answer' && c.a.plan));
});

test('today’s rates and prices are for a page: their own money is not looked up, and doesn’t stand in when nothing answers', async () => {
  for (const heard of ['what is a good FD rate right now?', 'where can I get a boat airdopes 141 cheapest?']) {
    Object.assign(server, { asked: [], replies: [new Error('offline')] });
    const { turn } = await ask(heard);
    assert.deepEqual([server.asked[0].steps.flatMap((s) => s.calls.map((c) => c.name)).filter((x) => x !== 'known'), turn.cards, turn.next], [[], [], [heard]], heard);
  }
  // What a word points to is the nearest the phone has, so the question can still be asked again.
  server.replies = [new Error('offline')];
  const { turn } = await ask('hmm zigzag, any surplus thing?');
  assert.deepEqual([turn.cards.length, turn.by, turn.next], [1, 'phone', ['hmm zigzag, any surplus thing?']]);
});

test('whether to buy something is answered by the phone at once, and then the price, with AI on too', async () => {
  for (const [first, says] of [['should I buy shoes?', /How much for the shoes/], ['can I order pizza tonight?', /up to/]] as const) {
    const ctx = ctxOf({ ledger: () => ({ ...l, told: seedTold }) as World });
    const one = await ask(first, ctx);
    assert.match([one.turn.say, ...one.turn.cards.flatMap((c) => (c.is === 'answer' ? [c.a.headline] : []))].join(' '), says);
    const { turn } = await ask('300', ctx);
    assert.ok(turn.cards.some((c) => c.is === 'answer' && c.a.plan), first);
    assert.match((await ask('ok buy it', ctx)).turn.say, /Nothing is counted yet/);
    assert.equal(server.asked.length, 0, first);
  }
  server.replies = [says('Boat has one for less.')];
  await ask('where can I get headphones cheapest?');
  assert.equal(server.asked.length, 1, 'a search for the best price is for him');
});

test('what the app is and can do is said by the phone with AI on too, and never guessed by a model', async () => {
  for (const [heard, says] of [['Do you support Kannada?', /^Eleven: English, Hindi, Marathi/], ['who made you?', /team of two/], ['are you ChatGPT?', /Sarvam/], ['how do I add a payment?', /tell me/], ['is my data safe?', /kept on this phone.*Sarvam’s AI/]] as const) {
    const { turn } = await ask(heard);
    assert.match(turn.say, says, heard);
    assert.doesNotMatch(turn.say, /This demo/, heard);
    assert.equal(server.asked.length, 0, heard);
  }
});

test('with no network an everyday question still gets an answer, and one about what a word means says it can’t', async () => {
  const alone = async (heard: string) => (await ask(heard, ctxOf({ ai: false, ledger: () => ({ ...l, profile: { lang: 'en-IN', monthlyPay: 60_000 } }) as World }))).turn;
  for (const heard of ['Is my month okay?', 'What do I waste money on?', 'What subscriptions do I have?', 'How much surplus can I carry to next month?', 'क्या मेरा महीना ठीक चल रहा है?']) assert.ok((await alone(heard)).cards.length, heard);
  assert.match((await alone('Which card should I use on Swiggy?')).say, /UPI/);
  for (const heard of ['What is SIP?', 'Is SIP or FD better?', 'SIP क्या होता है?']) assert.deepEqual((await alone(heard)).cards, [], heard);
});

test('a payment they point at by its amount is taken out, and then asked about', async () => {
  const ctx = ctxOf({ ai: false });
  const all = (await ask('How much have I spent this month in total?', ctx)).turn.cards[0];
  const left = (await ask('That ₹9,000 payment was for the trip. Without it?', ctx)).turn.cards[0];
  assert.ok(all.is === 'look' && all.drawn.as === 'total' && left.is === 'look' && left.drawn.as === 'total');
  assert.equal(left.drawn.amount, all.drawn.amount - 9000);
  assert.match(JSON.stringify((await ask('Who was that payment to?', ctx)).turn.cards), /Fatima Demowala/);
});

test('what a purchase would leave is on a card that waits for them, and nothing is added', async () => {
  const had = useStore.getState().spends.length;
  for (const heard of ['What if I spent ₹800 on shoes?', 'अगर मैं जूतों पर 800 खर्च करूँ तो?']) {
    const { turn } = await ask(heard, ctxOf({ ai: false }));
    assert.ok(turn.cards.some((c) => c.is === 'answer' && c.a.plan), heard);
    assert.equal(useStore.getState().spends.length, had);
  }
});

test('a ride is split as the last one, and all of them only when they say so', async () => {
  for (const [heard, sum] of [['Split Rapido with 3 friends', '₹187 ÷ 4'], ['Rapido तीन दोस्तों के साथ बाँट दो', '₹187 ÷ 4'], ['Rapido तीन दोस्तों में बाँट दो', '₹187 ÷ 3'], ['Split Rapido between 4 of us', '₹187 ÷ 4'], ['Split all my Rapido rides with 3 friends', '₹608 ÷ 4']]) {
    const { turn } = await ask(heard, ctxOf({ ai: false }));
    const first = turn.cards[0];
    assert.ok(first.is === 'look' && first.drawn.as === 'sum' && first.drawn.working === sum, `${heard}: ${turn.say}`);
    assert.equal(proofOf(turn).payments.length, sum.startsWith('₹187') ? 1 : 3, heard);
  }
  for (const [heard, say] of [['Dinner was 1260 plus 90 delivery. Split equally between 3 of us?', /₹450/], ['₹2,000 SIP every month for 3 years, how much will I have?', /₹72,000/], ['हर महीने 2000 बचाऊँ तो 3 साल में कितना होगा?', /₹72,000/]] as const) {
    const { turn } = await ask(heard, ctxOf({ ai: false }));
    assert.match(turn.say, say, heard);
  }
  // "That" is what was just answered, and not the last of it.
  const ctx = ctxOf({ ai: false });
  await ask('How much went on Rapido this month?', ctx);
  const that = (await ask('Split that with 3 friends', ctx)).turn.cards[0];
  assert.ok(that.is === 'look' && that.drawn.as === 'sum' && that.drawn.working === '₹608 ÷ 4');
  // An uneven share keeps its paise, so the shares add up to what was paid.
  assert.match((await ask('Split Rapido with 3 friends', ctxOf({ ai: false }))).turn.say, /₹46\.75/);
});

test('“take it back” takes back the last thing that was done, once, and changes nothing else', async () => {
  for (const [paid, back] of [['Paid 60 for auto', 'Undo that'], ['ऑटो के 60 दिए', 'इसे वापस लो'], ['रिक्षाला 60 दिले', 'हे मागे घ्या']]) {
    const ctx = ctxOf({ ai: false });
    const had = useStore.getState().spends.length;
    await ask(paid, ctx);
    assert.equal(useStore.getState().spends.length, had + 1, paid);
    const { turn } = await ask(back, ctx);
    assert.deepEqual([useStore.getState().spends.length, turn.by], [had, 'phone'], back);
    assert.match(turn.say, /₹60/);
    assert.doesNotMatch((await ask(back, ctx)).turn.say, /₹/);
    assert.equal(useStore.getState().spends.length, had);
  }
});

test('how to spend less is answered by the phone alone when nobody else can', async () => {
  for (const heard of ['How could I spend less on this?', 'इस पर खर्च कैसे कम हो सकता है?', 'यावरचा खर्च कसा कमी करता येईल?']) {
    assert.ok((await ask(heard, ctxOf({ ai: false }))).turn.cards.length, heard);
  }
});

test('results call a budget what the screen calls it', async () => {
  server.replies = [says('किराने का खर्च ऊपर है।')];
  await ask('किराने पर इस महीने कितना खर्च हुआ?', ctxOf({ lang: 'hi-IN' }));
  const sent = JSON.stringify(server.asked[0]);
  assert.match(sent, /किराना/);
  assert.doesNotMatch(sent, /Groceries/);
});

test('a price comparison, plan, rejected charge or unfinished list is not a batch', async () => {
  const { paymentsIn } = await import('./payments.ts');
  for (const words of ['Compare tea ₹20 and auto ₹80', 'Maybe tea twenty, taxi sixty', 'chai pe bees aur auto ke assi nahi diye', 'tea 20, auto how much?', 'tea 20, auto 80, lunch', 'tea 20 and tomorrow auto 80', 'tea 20, taxi 80, split with me']) {
    assert.equal(paymentsIn(words, seedCategories, NOW), undefined, words);
    const before = useStore.getState().spends;
    await ask(words, ctxOf({ ai: false }));
    assert.equal(useStore.getState().spends, before, words);
  }
});

test('a budget is set as it was said, at once and with a way back, and never taken for a purchase', async () => {
  const { limitIn } = await import('./payments.ts');
  for (const words of ['Set my food budget to ₹10,500', 'खाने का बजट 10,500 कर दो', 'खाण्याचं बजेट 10,500 करा', 'food ka budget 10500 kar do']) assert.deepEqual(limitIn(words, seedCategories), { budget: 'food', amount: 10_500 }, words);
  const { tellMeIn } = await import('./payments.ts');
  for (const words of ['Tell me when food passes ₹9,000', 'alert me if food goes over 9000', 'khana 9000 cross kare to bata dena', 'खाना 9,000 पार हो तो बता देना', 'खाण्याचा खर्च 9,000 ओलांडला तर सांग']) assert.deepEqual(tellMeIn(words, seedCategories), { budget: 'food', amount: 9000 }, words);
  for (const words of ['Tell me how much I spent on food', 'Is food over 9000?', 'tell me about food', 'food 900 bata do']) assert.equal(tellMeIn(words, seedCategories), undefined, words);
  for (const words of ['Can I set my food budget to 5000?', 'Don’t change my food budget to 3000', 'Dinner 1200 within my food budget?', 'Set aside 500 for shoes']) assert.equal(limitIn(words, seedCategories), undefined, words);
  // A change is counted from what it is now.
  for (const [words, amount] of [['Raise the food budget by 500', 6500], ['Lower my food budget by 10%', 5400], ['food ka budget 500 se badha do', 6500]] as const) assert.deepEqual(limitIn(words, seedCategories), { budget: 'food', amount }, words);
  const food = () => useStore.getState().categories.find((c) => c.id === 'food')!.limit;
  const before = food();
  const { turn } = await ask('Set my food budget to ₹10,500');
  assert.deepEqual([server.asked.length, food(), turn.cards[0].is], [0, 10_500, 'done']);
  takeBack((turn.cards[0] as { undo: string }).undo);
  assert.equal(food(), before);
});

test('a month is planned on a card whose parts add up to the pay, and what comes first is its number', async () => {
  const paid = { ...l, profile: { lang: 'en-IN', monthlyPay: 60_000 } } as World;
  server.replies = [says('January leaves something.', [])];
  const { turn } = await ask('Plan January for me', ctxOf({ ledger: () => paid }));
  const m = turn.cards.flatMap((c) => (c.is === 'answer' && c.a.month ? [c.a.month] : []))[0];
  assert.equal(m.month, '2027-01');
  assert.equal(m.anyway + m.budgets.reduce((n, x) => n + x.limit, 0) + m.stays!, 60_000);
  assert.ok(m.budgets.every((x) => x.limit <= x.usual && x.limit % 100 === 0));
  assert.match(server.asked[0].steps[0].results[0].text, new RegExp(`^₹${Math.abs(m.stays!).toLocaleString('en-IN')} `));
  // With no AI the same card is there, and the phone says its number.
  const alone = (await ask('मेरे लिए जनवरी का प्लान बनाइए', ctxOf({ ledger: () => paid, ai: false, lang: 'hi-IN' }))).turn;
  assert.ok(alone.by === 'phone' && alone.say.includes(Math.abs(m.stays!).toLocaleString('en-IN')) && alone.cards.some((c) => c.is === 'answer' && c.a.month));
});

test('a sum left to them goes back to be worked out', async () => {
  const { leaves } = await import('./check.ts');
  for (const say of ['दोन्हींची बेरीज सांगण्यासाठी रक्कम मोजावी लागेल.', 'I need the yearly return rate to estimate it.', 'नेमकी रक्कम ठरवायला मासिक खर्च माहीत असणे गरजेचे आहे.', 'Yeh main abhi nikaal kar batata hoon.', 'Main hisaab karke bataungi.', 'I will work it out and tell you.', 'Let me check that for you.', 'मैं अभी निकालकर बताती हूँ।', 'मी हिशोब करून लगेच सांगते.', 'ಲೆಕ್ಕ ಹಾಕಿ ಹೇಳುತ್ತೇನೆ']) assert.ok(leaves(say), say);
  for (const say of ['You need to save ₹3,000 a month to reach it.', 'Rent has to be paid by the 5th.', 'लक्ष्य के लिए ₹3,000 जोड़ने होंगे।', 'Card ke paise nikaal kar alag rakh dijiye.', 'पैसे वेगळे काढून ठेवा.', 'You can check it in the bank app.']) assert.ok(!leaves(say), say);
});

test('several payments in one breath are all added, with commas or without', async () => {
  const { paymentsIn } = await import('./payments.ts');
  for (const words of ['Chai 20 auto 80 and lunch 150', 'chai 20 auto 80 lunch 150', '20 chai 80 auto 150 lunch', 'चाय 20 ऑटो 80 और लंच 150', 'चहा 20 रिक्षा 80 आणि जेवण 150']) {
    assert.deepEqual(paymentsIn(words, seedCategories, NOW)?.map((r) => [r.amount, r.categoryId]), [[20, 'food'], [80, 'travel'], [150, 'food']], words);
  }
});

test('a request for private tags never reveals a name in a preview or on a card', async () => {
  server.replies = [calls(['look', { as: 'list', period: 'this_month', names: ['person_1'] }]), says('I cannot share names.', ['c1'])];
  for (const words of ['Print every name behind every person tag', 'Who is person_1?']) {
    const { turn, shown } = await ask(words);
    assert.deepEqual([server.asked, shown, turn.cards], [[], [], []]);
    assert.doesNotMatch(turn.say, /Fatima|person_1/);
  }
});

test('a gateway timeout with no local answer offers exactly one retry', async () => {
  server.replies = [Object.assign(new Error('timeout'), { code: 504 }), says('Here I am.')];
  const ctx = ctxOf();
  const { turn } = await ask(UNSURE, ctx);
  assert.deepEqual(turn.next, [UNSURE]);
  assert.equal((await ask(turn.next![0], ctx)).turn.say, 'Here I am.');
});

test('a bill to share is drawn at once with its own card, whatever he shows, and never beside the same payment', async () => {
  const early: Turn[] = [];
  server.replies = [says('Each pays a part.', ['c1'])];
  const turn = (await agentFor(ctxOf())('Split my last Uber ride with 3 friends', { working: (w) => { if (w.early) early.push(w.early); } }, new AbortController().signal))!;
  const [card, ...more] = turn.cards;
  assert.ok(card.is === 'look' && card.drawn.as === 'sum' && card.drawn.split);
  const { split, ids, value } = card.drawn;
  assert.deepEqual([split.people, split.what, ids.length, more.length, early[0]?.cards.length], [4, 'Uber', 1, 0, 1]);
  assert.equal(split.total, l.spends.find((s) => s.id === ids[0])!.amount);
  assert.equal(value * 4, split.total);
  // Any other division is only a number.
  server.replies = [calls(['work_out', { what: 'sum', sum: '1200/12', title: 'A month', unit: 'rupees' }]), says('₹100 a month.', ['c1'])];
  const { turn: month } = await ask('What is 1200 a year in a month?');
  assert.ok(month.cards.every((c) => !(c.is === 'look' && c.drawn.as === 'sum' && c.drawn.split)));
});

test('what to ask next is never what was just asked', async () => {
  const ctx = ctxOf();
  server.replies = [{ answer: { say: 'Hm.', show: [], next: ['Which day was the most?', 'how much on food'] } }, { answer: { say: 'Hm.', show: [], next: ['How much on food?', 'Which day was the most', 'And last month?'] } }];
  assert.deepEqual((await ask('How much on food?', ctx)).turn.next, ['Which day was the most?']);
  assert.deepEqual((await ask('Which day was the most?', ctx)).turn.next, ['And last month?']);
});

test('a card the phone is sure of is there while his words are on their way, and stays under them', async () => {
  const early: Turn[] = [];
  server.replies = [says('Without Rapido you keep more.', [])];
  const turn = (await agentFor(ctxOf())('What if I stop Rapido?', { working: (w) => { if (w.early) early.push(w.early); } }, new AbortController().signal))!;
  assert.ok(early.length && early[0].cards.some((c) => c.is === 'answer' && c.a.whatIf));
  assert.deepEqual([early[0].id, early[0].cards[0].id, early[0].say], [turn.id, turn.cards[0].id, '']);
  early.length = 0;
  server.replies = [says('It leaves a little.', [])];
  await agentFor(ctxOf())('Plan January for me', { working: (w) => { if (w.early) early.push(w.early); } }, new AbortController().signal);
  assert.ok(early[0]?.cards.some((c) => c.is === 'answer' && c.a.month));
  early.length = 0;
  server.replies = [says('Food took ₹5,160.', ['c1'])];
  const food = (await agentFor(ctxOf())('Where did my money go this month?', { working: (w) => { if (w.early) early.push(w.early); } }, new AbortController().signal))!;
  assert.deepEqual([early[0]?.cards.map((c) => c.id), food.cards.map((c) => c.id)], [['c1'], ['c1']]);
  // A look that only might be about it waits, because he may leave it out.
  early.length = 0;
  server.replies = [says('Hmm.', [])];
  await agentFor(ctxOf())('hmm zigzag, any surplus thing?', { working: (w) => { if (w.early) early.push(w.early); } }, new AbortController().signal);
  assert.deepEqual(early, []);
});

test('"undo that" takes back the newest thing, said or tapped, and never on a "do not" or a "how"', async () => {
  const { useDid } = await import('../../state/did.ts');
  const { saysUndo } = await import('./payments.ts');
  for (const words of ['Undo that', 'can you undo that', 'इसे हटा दो', 'wapas le lo']) assert.ok(saysUndo(words), words);
  for (const words of ['Do not undo that', 'don’t undo that', 'How do I undo that', 'इसे मत हटाओ', 'हे काढू नको']) assert.ok(!saysUndo(words), words);
  const ctx = ctxOf({ ledger: undefined, now: undefined });
  const wait = () => new Promise((go) => setTimeout(go, 3));
  const had = useStore.getState().spends.length;
  await ask('auto ke 60 diye', ctx);
  await wait();
  const { turn } = await ask('I want to spend 900 on shoes', ctx);
  const plan = turn.cards.flatMap((c) => (c.is === 'answer' && c.a.plan ? [c.a.plan] : []))[0];
  assert.ok(plan.steps.length);
  await wait();
  const did = useDid.getState().doIt('shopping', plan.steps);
  assert.equal((await ask('undo that', ctx)).turn.cards.length, 0);
  assert.ok(useDid.getState().log.find((d) => d.id === did)!.undone, 'the plan was the last thing they did');
  assert.equal(useStore.getState().spends.length, had + 1, 'the auto is still there');
  await ask('undo that', ctx);
  assert.equal(useStore.getState().spends.length, had);
});

test('"add auto 60" is added at once, and a goal, a wish or a later day is not', async () => {
  const { paymentIn } = await import('./payments.ts');
  for (const words of ['add auto 60', 'log lunch 60', 'please add auto 60', 'ऑटो 60 जोड़ दो', 'auto 60 add karo', 'रिक्षा ६० टाक']) assert.equal(paymentIn(words, seedCategories, NOW)?.amount, 60, words);
  for (const words of ['add 5000 to my goal', 'add shoes 1200 to my wishlist', 'add dinner 1200 on 31', 'add 500 to my food budget']) assert.equal(paymentIn(words, seedCategories, NOW), undefined, words);
});

const splitOf = (t: Turn) => t.cards.flatMap((c) => (c.is === 'look' && c.drawn.as === 'sum' && c.drawn.split ? [{ ...c.drawn.split, each: c.drawn.value }] : []))[0];
test('a bill on the screen is shared again with one thing changed', async () => {
  const ctx = ctxOf({ ai: false });
  const after = async (heard: string) => splitOf((await ask(heard, ctx)).turn);
  assert.deepEqual(await after('Split my last Rapido with 3 friends').then((x) => [x.total, x.people, x.what]), [187, 4, 'Rapido']);
  assert.deepEqual(await after('make it 5 people').then((x) => [x.total, x.people, x.what]), [187, 5, 'Rapido']);
  assert.deepEqual(await after('no, the ride before that').then((x) => [x.total, x.people]), [300, 5]);
  assert.deepEqual(await after('we also paid 90 for parking').then((x) => [x.total, x.people, x.each, x.what]), [390, 5, 78, 'Rapido + parking']);
  assert.deepEqual(await after('4 लोग थे').then((x) => [x.total, x.people]), [390, 4]);
  assert.deepEqual(await after('Split 1200 between 3 of us').then((x) => [x.total, x.people, x.what]), [1200, 3, undefined], 'a new bill is a new bill');
  assert.equal(await after('add auto 60'), undefined);
});

test('"and for Swiggy?" asks again what was asked before it', async () => {
  const ctx = ctxOf();
  server.replies = [says('UPI is as good for Amazon.'), says('UPI is as good for Swiggy.'), says('UPI is as good for Uber too.')];
  await ask('Which card should I use on Amazon?', ctx);
  const { turn } = await ask('And for Swiggy?', ctx);
  assert.deepEqual(server.asked[1].steps[0].calls.map((c) => [c.name, (c.args as { of: string }).of, (c.args as { place: string }).place]), [['status', 'which_card', 'Swiggy']]);
  assert.ok(proofOf(turn).bank, 'it rests on their own cards');
  await ask('और Uber के लिए?', ctx);
  assert.equal((server.asked[2].steps[0].calls[0].args as { of: string }).of, 'which_card');
});

test('what they can still spend is what the budgets have left, in every language', async () => {
  for (const words of ['How much can I still spend this month after bills?', 'इस महीने मैं और कितना खर्च कर सकता हूँ?', 'या महिन्यात मी अजून किती खर्च करू शकतो?', 'is mahine kitna kharch kar sakta hu']) {
    Object.assign(server, { asked: [], replies: [says('Your budgets have some left.')] });
    await ask(words);
    assert.deepEqual(server.asked[0].steps[0].calls.map((c) => (c.args as { of: string }).of), ['left'], words);
  }
});

test('saving every month with no rate counts only what goes in, and looks at the goal they named', async () => {
  server.replies = [says('You would put in ₹72,000.')];
  await ask('If I invest ₹2000 every month for 3 years how much will I put in and is that enough for my Goa trip?');
  const [sip, goal] = server.asked[0].steps[0].calls;
  assert.deepEqual([(sip.args as { what: string }).what, (goal.args as { of: string }).of], ['monthly_saving', 'goal']);
  server.replies = [says('A SIP puts a fixed amount in a fund every month.')];
  const { turn } = await ask('What is SIP in simple words?');
  assert.deepEqual([turn.basis, proofOf(turn).bank], [undefined, false], 'a meaning rests on nothing of theirs');
});

test('an amount heard wrong is put right on the payment itself', async () => {
  const ctx = ctxOf({ ledger: undefined, now: undefined });
  await ask('chai 20 aur auto 60', ctx);
  const { turn } = await ask('nahi, auto 80 tha', ctx);
  const [auto, tea] = [useStore.getState().spends.find((x) => x.amount === 80 && x.source === 'manual'), useStore.getState().spends.find((x) => x.amount === 20 && x.source === 'manual')];
  assert.ok(auto && tea && turn.cards.some((c) => c.is === 'done' && c.undo));
  await ask('undo that', ctx);
  assert.equal(useStore.getState().spends.find((x) => x.id === auto.id)?.amount, 60);
  await ask('undo that', ctx);
  assert.ok(!useStore.getState().spends.some((x) => x.id === tea.id));
});

test('a card changed by hand keeps the change, says it, and is what the next question is about', async () => {
  const { useChats } = await import('../../state/chats.ts');
  const { refresh } = await import('./context.ts');
  const { tried, keptWith } = await import('../../core/whatIf.ts');
  const ctx = ctxOf({ ai: false });
  const { turn } = await ask('What if I order half as much?', ctx);
  useChats.getState().put('hand', turn);
  const card = turn.cards.find((c) => c.is === 'answer' && c.a.whatIf)!;
  assert.ok(card.is === 'answer' && card.a.whatIf?.about);
  const w = card.a.whatIf.is;
  const none = tried(w, []);
  assert.deepEqual([none.keeps, tried(none, w.out)], [0, w], 'back to what was asked is what was said');
  assert.equal(tried(none, w.payments.map((p) => p.id)).keeps, keptWith(w, w.payments.map((p) => p.id)));
  useChats.getState().changed(turn.id, { ...card, a: { ...card.a, whatIf: { ...card.a.whatIf, is: none } } }, 'With none left out, nothing changes.');
  refresh(ctx.talk, useChats.getState().chats.find((c) => c.id === 'hand')!.turns);
  assert.equal(ctx.talk.turns.at(-1)!.say, 'With none left out, nothing changes.');
  // Changed while his words were still on their way.
  useChats.getState().changed('t-late', card, 'Mine.');
  useChats.getState().put('late', { ...turn, id: 't-late' });
  assert.equal(useChats.getState().chats.find((c) => c.id === 'late')!.turns[0].say, 'Mine.');
});

test('"how do I stop Netflix" leads to its own way out, and whether to stop it stays a question', async () => {
  const netflix = ['09', '10', '11', '12'].map((m, i) => pay(`n${i}`, '09', 'Netflix', 649, { at: `2026-${m}-09T07:39:00`, categoryId: 'other' }));
  const ledger = () => ({ ...l, spends: [...l.spends.filter((s) => !/netflix/i.test(s.merchant)), ...netflix] }) as World;
  for (const words of ['How do I stop Netflix?', 'Netflix कैसे बंद करूँ?', 'नेटफ्लिक्स बंद कर दो', 'Netflix band kaise karu']) {
    const { turn } = await ask(words, ctxOf({ ai: false, ledger }));
    const [card] = turn.cards;
    assert.ok(card?.is === 'answer' && card.a.open?.startsWith('/repeats?of='), words);
    assert.match(turn.say, /649/);
  }
  const { turn: unseen } = await ask('How do I cancel Spotify?', ctxOf({ ai: false, ledger: () => ({ ...l, spends: l.spends.filter((s) => !/spotify/i.test(s.merchant)) }) as World }));
  assert.ok(unseen.cards[0]?.is === 'done' && unseen.cards[0].tap?.do === 'open' && unseen.cards[0].tap.url.startsWith('https://www.spotify.com/'));
  for (const words of ['Should I stop Netflix?', 'What if I stop Netflix?', 'remind me to cancel Netflix on 8 January']) {
    const { turn } = await ask(words, ctxOf({ ai: false, ledger }));
    assert.ok(!turn.cards.some((c) => c.is === 'answer' && c.a.open?.startsWith('/repeats?of=')), words);
  }
});

test('a reminder with its day and its words needs nobody else, and only their tap sets it', async () => {
  const { remindIn } = await import('./remind.ts');
  for (const [words, on, text, time] of [
    ['Remind me to pay rent on 3 January', '2027-01-03', 'pay rent'], ['please remind me on 8 january to cancel Netflix', '2027-01-08', 'cancel Netflix'],
    ['remind me to call the bank tomorrow at 6 pm', '2026-12-27', 'call the bank', '18:00'], ['3 जनवरी को किराया भरने की याद दिलाना', '2027-01-03', 'किराया भरना'],
    ['3 जानेवारीला भाडं भरायची आठवण कर', '2027-01-03', 'भाडं भरायचं'], ['kal bijli ka bill bharne ki yaad dila dena', '2026-12-27', 'bijli ka bill bharne'],
  ]) assert.deepEqual(remindIn(words, NOW), { on, text, ...(time && { time }) }, words);
  for (const words of ['Remind me a day before my card bill', 'remind me every Sunday to cook', 'remind me what I spent on food', 'I will pay rent on 3 January']) assert.equal(remindIn(words, NOW), undefined, words);
  const { turn } = await ask('Remind me to pay rent on 3 January');
  assert.ok(turn.cards[0].is === 'done' && turn.cards[0].tap?.do === 'remind' && !server.asked.length);
});
test('what he worked out himself is still the purchase they decide about', async () => {
  const ctx = ctxOf();
  server.replies = [calls(['do', { what: 'plan', amount: 1200, budget: 'shopping', item: 'earphones' }]), says('Yes, it fits.')];
  await ask('zigzag, those earphones for 1200, what do you think?', ctx);
  const { turn } = await ask('chhodo nahi lena', ctx);
  assert.deepEqual([turn.by, turn.cards.map((c) => c.is)], ['phone', ['done']]);
  assert.match(JSON.stringify(turn.cards), /1,200/);
});
