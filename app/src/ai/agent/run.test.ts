import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import type { Spend } from '../../core/types.ts';
import { calls, says, server, watch } from './pretend.ts';
import type { World } from './context.ts';
import type { AgentCtx } from './run.ts';

const { agentFor, newTalk, noticedNow, openWith, spokenOf } = await import('./run.ts');
const { canTakeBack, takeBack } = await import('./undo.ts');
const { readScreen } = await import('../../services/screenRead.ts');
const { useStore } = await import('../../state/store.ts');
const { DEMO_NOW, seedCategories, seedGoal, seedSpends } = await import('../../core/seed.ts');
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

test('the phone is sure: its picture comes first, goes to the model as a first step, and the turn keeps its id', async () => {
  const heard = 'How much did I spend on food?';
  assert.equal(readScreen(heard, undefined, l, NOW).sure, true);
  server.replies = [says('Food is at ₹5,160 this month, mostly from delivery apps.', ['c1'], { next: ['Which day was the most?'] })];
  const { turn, shown } = await ask(heard);
  assert.equal(shown[0].by, 'phone');
  assert.ok(shown[0].cards.length && shown[0].id === turn.id);
  assert.deepEqual([turn.by, turn.say, turn.cards[0].id, turn.next], ['ai', 'Food is at ₹5,160 this month, mostly from delivery apps.', 'c1', ['Which day was the most?']]);
  assert.equal(server.asked[0].steps[0].calls[0].name, 'look');
  assert.match(server.asked[0].steps[0].results[0].text, /^₹5,160: Food budget, 1 to 26 Dec, 20 payments\./);
  assert.deepEqual([turn.how?.model, turn.how?.did.length], ['sarvam-105b', 1]);
  assert.match(turn.how!.did[0].line, /^Looked at your payments: ₹5,160 /);
});

test('two rounds: a misspelt shop is found, a sum is worked out from it, and names and ids hold together', async () => {
  server.replies = [RAPIDO, calls(['work_out', { what: 'sum', sum: '{c1}/(3+1)', title: 'Each of you pays', unit: 'rupees' }]), says('Between the four of you it is ₹152 each.', ['c2', 'c1'])];
  const { turn, shown, working } = await ask('hmm so rapid between four of us, zigzag');
  assert.match(server.asked[1].steps[0].results[0].text, /^₹608: Rapido, 1 to 26 Dec, 3 payments\.\nRead ".*" as Rapido\./);
  assert.deepEqual(turn.cards.map((c) => c.id), ['c2'], 'the payments of a sum are under it, so they aren’t shown twice');
  assert.ok(turn.cards[0].is === 'look' && turn.cards[0].drawn.as === 'sum' && turn.cards[0].drawn.working === '₹608 ÷ 4' && turn.cards[0].drawn.count === 3);
  assert.equal(turn.say, 'Between the four of you it is ₹152 each.');
  assert.equal(shown[0].cards[0].id, 'c1', 'the first picture is shown as soon as it exists');
  assert.deepEqual(working.slice(1), ['Looking at rapid', 'Doing the sums']);
  assert.equal(turn.how?.did[1].line, '₹608 ÷ 4 = ₹152');
});

test('a number from nowhere is sent back once, and then the phone’s own words stand beside the same picture', async () => {
  server.replies = [RAPIDO, says('You spent ₹950 on Rapido.', ['c1']), says('Rapido came to ₹608.', ['c1'])];
  const mended = await ask(UNSURE);
  assert.equal(mended.turn.say, 'Rapido came to ₹608.');
  const repair = server.asked[2];
  assert.equal(repair.last, true);
  assert.deepEqual(repair.steps.at(-1)?.calls, []);
  assert.match(repair.steps.at(-1)!.results[0].text, /₹?950.* is in no result/);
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

test('stopping her stops everything at once, and undoes what nobody saw', async () => {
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

test('a balance is drawn and said on the phone, and the model is never told it', async () => {
  const told = [{ kind: 'balance', account: 'HDFC Bank ··1234', amount: 41237, at: '2026-12-26T08:00:00' }] as never;
  const ctx = ctxOf({ ledger: () => ({ ...l, told }) as World });
  server.replies = [calls(['status', { of: 'bank' }]), says('It’s on your screen.', ['c1'])];
  const { turn } = await ask(UNSURE, ctx);
  server.replies = [says('I can’t see that.')];
  await ask('hmm and zigzag then?', ctx);
  const heardBy = JSON.stringify(server.asked);
  const shown = turn.cards[0].is === 'answer' ? turn.cards[0].a : undefined;
  assert.ok(shown?.here && turn.here, JSON.stringify(shown));
  assert.match(shown!.headline, /41,?237|₹/);
  assert.ok(!/41,?237/.test(heardBy));
  assert.ok(spokenOf(turn).includes(shown!.headline));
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

test('what she begins with is decided on the phone, is said with no network, and can be asked about', async () => {
  const twice = [pay('d1', '25', 'Croma', 2499, { categoryId: 'shopping', ref: 'A1' }), { ...pay('d2', '25', 'Croma', 2499, { categoryId: 'shopping', ref: 'A2' }), at: '2026-12-25T19:02:00' }];
  const ctx = ctxOf({ ledger: () => ({ ...l, spends: [...l.spends, ...twice] }) });
  const noticed = noticedNow(ctx)!;
  assert.match(noticed.title, /twice/i);
  const { turn } = await watch((on, s) => openWith(noticed, ctx, on, s));
  assert.deepEqual([turn.from, turn.heard, turn.by, turn.cards.length], ['savvy', '', 'phone', 1]);
  assert.match(turn.say, /₹2,499/);
  assert.equal(server.asked.length, 0);
  assert.equal(turn.lead, 'words');
  assert.match(turn.say, /Paid twice.*₹2,499/);
  assert.ok(turn.cards[0].is === 'look' && turn.cards[0].drawn.as === 'list' && turn.cards[0].drawn.ids.length === 2);
  server.replies = [says('Croma took ₹2,499 two times, 2 minutes apart.')];
  await ask('why?', ctx);
  assert.match(server.asked.at(-1)!.before![0].saw![0].text, /₹2,499/);
});

test('she is waited for fourteen seconds in all, and a stand-in for longer', async (t) => {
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
    assert.ok(turn.how?.model === undefined || turn.how.model === (standIn ? 'stand-in' : 'sarvam-105b'));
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
        assert.equal(start.say, 'Food went ₹79 over. Travel has room for it.');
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

test('a price comparison, plan, rejected charge or unfinished list is not a batch', async () => {
  const { paymentsIn } = await import('./payments.ts');
  for (const words of ['Compare tea ₹20 and auto ₹80', 'Maybe tea twenty, taxi sixty', 'chai pe bees aur auto ke assi nahi diye', 'tea 20, auto how much?', 'tea 20, auto 80, lunch', 'tea 20 and tomorrow auto 80', 'tea 20, taxi 80, split with me']) {
    assert.equal(paymentsIn(words, seedCategories, NOW), undefined, words);
    const before = useStore.getState().spends;
    await ask(words, ctxOf({ ai: false }));
    assert.equal(useStore.getState().spends, before, words);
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
