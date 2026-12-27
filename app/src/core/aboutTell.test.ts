import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyBook, idOf, notice, remove, tell } from './about.ts';
import { noticedFrom } from './aboutNotice.ts';
import { withoutSample, withSample } from './aboutSample.ts';
import { readAnything } from './aboutTell.ts';
import { knowCopy } from '../i18n/know.ts';
import type { Lang } from './types.ts';

const NOW = new Date('2026-12-20T19:00:00');
const LANGS: Lang[] = ['en-IN', 'hi-IN', 'mr-IN'];
const ids = (s: string) => readAnything(s, NOW).map((t) => `${idOf(t)}=${JSON.stringify(t.value)}`);

test('a new fact is read in each language, and the page’s own examples work', () => {
  for (const l of LANGS) for (const s of [knowCopy[l].tell.sample, knowCopy[l].tell.hint]) assert.deepEqual(ids(s), ['shoeSize="9"'], s);
  assert.deepEqual(ids('3 of us share groceries'), ['splits:groceries=3']);
  assert.deepEqual(ids('किराना हम तीन लोग मिलकर लेते हैं'), ['splits:groceries=3']);
  assert.deepEqual(ids('किराणा आम्ही तीन जण वाटून घेतो'), ['splits:groceries=3']);
  assert.deepEqual(ids('Rent is 12000 on the 3rd'), ['bill:rent={"amount":12000,"day":3}']);
  assert.deepEqual(ids('My salary comes on the 5th'), ['payday=5']);
  assert.deepEqual(ids('I am saving for a phone, 20000 by June'), ['goal={"name":"Phone","amount":20000,"by":"2027-06-30"}']);
});

test('a sentence we can’t place never replaces a goal or a payday', () => {
  for (const s of ['I like rainy days', 'My sister is visiting on the 5th', 'मुझे चाय पसंद है', 'मला पाऊस आवडतो']) assert.deepEqual(ids(s), [], s);
});

test('the sample answers come and go without touching what the person said, changed or removed', () => {
  const mine = tell(emptyBook, [{ key: 'shoeSize', value: '9' }], 'said', NOW);
  for (const l of LANGS) {
    const once = withSample({ book: mine, verdicts: [] }, l);
    assert.deepEqual(withSample(once, l), once);
    assert.equal(once.book.facts.length, 7);
    // Opening the app again works the same way, after "worth it" has been worked out from those answers.
    const seen = { ...once, book: notice(once.book, noticedFrom({ spends: [], skips: [], categories: [], verdicts: once.verdicts }, NOW), NOW) };
    assert.equal(withSample(seen, l).verdicts.length, once.verdicts.length);
    assert.deepEqual(withoutSample(once), { book: mine, verdicts: [] });
  }
  const changed = tell(remove(withSample({ book: mine, verdicts: [] }, 'en-IN').book, 'bill:rent'), [{ key: 'splits', subject: 'groceries', value: 2 }], 'chose', NOW);
  const again = withSample({ book: changed, verdicts: [] }, 'hi-IN').book;
  assert.equal(again.facts.some((f) => idOf(f) === 'bill:rent'), false);
  assert.deepEqual(again.facts.filter((f) => f.key === 'splits').map((f) => f.value), [2]);
});
