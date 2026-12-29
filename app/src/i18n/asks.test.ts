import assert from 'node:assert/strict';
import { test } from 'node:test';
import { questionsOf } from '../brain/found/day.ts';
import { ideasFor } from '../brain/now.ts';
import { voiceOut } from '../ai/outbound.ts';
import { answer } from '../core/ask.ts';
import { isLater, LANGS } from '../core/langs.ts';
import { replyLang } from '../core/replyLang.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends } from '../core/seed.ts';
import { routesOffline, settle } from '../services/route.ts';
import { agentCopy } from './agent.ts';
import { sameAsked } from './asks.ts';
import { loadWords } from './load.ts';
import { PEOPLE, peopleCopy } from './people.ts';

const LATER = LANGS.filter(isLater);
for (const l of LATER) assert.ok(await loadWords(l), `${l} has its words`);
const now = new Date(DEMO_NOW);

test('every question the app offers to tap is found again as the English one, so the phone can answer it alone', () => {
  for (const lang of LATER) {
    const l = { categories: seedCategories, spends: seedSpends, skips: seedSkips, wishes: [], goal: seedGoal, profile: { ...seedProfile, lang } };
    const en = { ...l, profile: { ...seedProfile, lang: 'en-IN' as const } };
    assert.deepEqual(ideasFor(l, now).map((q) => sameAsked(q, lang)), ideasFor(en, now), lang);
    assert.deepEqual(questionsOf(l, now).map((q) => sameAsked(q.line, lang)), questionsOf(en, now).map((q) => q.line), lang);
    assert.deepEqual(agentCopy[lang].tryThese.map((q) => sameAsked(q, lang)), agentCopy['en-IN'].tryThese, lang);
    // Two questions may be one sentence here and two in English, so any of the English ones will do.
    const english = PEOPLE.flatMap(({ id }) => peopleCopy['en-IN'][id].asks);
    for (const q of PEOPLE.flatMap(({ id }) => peopleCopy[lang][id].asks)) { const same = sameAsked(q, lang); assert.ok(same && (english.includes(same) || !isLater(replyLang(same, 'en-IN'))), `${lang}: ${q}`); }
    assert.equal(sameAsked(agentCopy[lang].opening.stop('Netflix'), lang), agentCopy['en-IN'].opening.stop('Netflix'), lang);
    const read = ideasFor(l, now).map((x) => sameAsked(x, lang)!).map((q) => settle(routesOffline(q, seedCategories)[0], q, undefined, now, seedCategories).kind);
    assert.deepEqual(read, ['left', 'next_debit', 'goal'], lang);
  }
  assert.equal(sameAsked('How much is left this month?', 'en-IN'), undefined);
  assert.equal(sameAsked('எனக்கு ஒரு கேள்வி', 'ta-IN'), undefined);
});

test('what is said aloud in the later languages has digits that Sarvam can read, and no sign or account in it', () => {
  const l = { categories: seedCategories, spends: seedSpends, skips: seedSkips, wishes: [], goal: seedGoal, profile: seedProfile };
  for (const lang of LATER) for (const kind of ['left', 'goal', 'today', 'top_category', 'next_debit'] as const) {
    const { text } = answer({ kind }, l, now, lang);
    const line = voiceOut(text, lang, []);
    assert.ok(line, `${lang}: ${text}`);
    assert.doesNotMatch(line.text, /[₹%@{}]|\p{Nd}{6}/u, `${lang}: ${line.text}`);
  }
  assert.equal(voiceOut('கணக்கு 1234567890', 'ta-IN', []), undefined);
});
