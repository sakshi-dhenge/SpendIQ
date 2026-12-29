# What Chanakya knows about money

He has 68 short facts to start from, in [refs.ts](../app/src/ai/agent/known/refs.ts). They are a head start and never the limit: he
answers beyond them, and looks on the web for whatever changes.

## Renew what is due

```
cd app && node scripts/known-due.ts        # due within 60 days
node scripts/known-due.ts 400              # everything with a date
```

It prints the page of each entry, and fails when one is out of date. `npm test` lists them as well, and fails once an entry has been out
of date for two months. Meanwhile the app is safe: an entry past its `until` isn't told, and becomes a search.

| First to expire | Until | Why |
|---|---|---|
| `tax-regimes`, `tax-deductions`, `tax-tds` | 31 January 2027 | The Budget is on 1 February |
| `save-epf` | 28 February 2027 | New withdrawal rules were approved on 19 November 2026, and we couldn't confirm that they are in force |
| `save-ppf` | 31 March 2027 | The financial year ends |
| `NO_TAX` in [extra.ts](../app/src/ai/agent/extra.ts) | 31 March 2027 | The salary without income tax in the new regime. After that day it isn't said until it is renewed |
| `ELSS_MOST` in [extra.ts](../app/src/ai/agent/extra.ts) | 31 March 2027 | What a tax-saving fund, PF and life cover lower together in the old regime. It goes with `NO_TAX` |
| 34 others | 31 December 2027 | A rule of RBI, IRDAI or the law, looked at once a year |
| 29 principles | never | "Never enter a PIN to receive money" doesn't go out of date |

To renew one: open its page, read it, correct the fact, and set `until`. If the page is gone, find the rule at the one who makes it.
Didn't read a page? Then the entry goes.

## Add one

Ask first whether it helps many people for years. A fact about one bank, one product or one season stays out, and so does a rate, a price
or anything else that moves within the year: that is what the web is for.

1. Read the page of the one who makes the rule: RBI, SEBI, IRDAI, the tax department, a government site.
2. Write `fact` in one to three short sentences that the page says. `step` and `careful` are our advice, and rest on it.
3. Name no fund, share, policy or coin to buy. The rule behind that is at the top of `refs.ts`.
4. In `asks`, say which ideas a question has to hold: `'card late'` is a card and being late. The words of an idea, in every language, are in
   [ideas.ts](../app/src/ai/agent/known/ideas.ts). Prefer a new word there to a new line in `asks`.
5. Add three questions to [asked.ts](../app/src/ai/agent/known/asked.ts), and run `node --test src/ai/agent/known/known.test.ts`.

## How good the choosing is

It matches meaning by lists of words, so it misses questions in words nobody listed. On questions it had never seen it was right in 38 of 66,
62 of 85 and 31 of 45, and nearly every miss picked nothing. That is why the model can also ask for an entry itself, in plain English
([tool.ts](../app/src/ai/agent/known/tool.ts)), and why finding nothing always leaves it free to answer. To measure again, write new
questions and run them once, before changing anything.

## Something that came out after this was written

| New | What happens |
|---|---|
| A scheme, "Yuva Udaan yojana" | Its name isn't known here, so he gets a search phrase with the name, and `myscheme.gov.in` as the place to look |
| A scam | What it asks for is old: a PIN, a code, a screen, a fee first. The entry about that is picked. "New scam" also searches for warnings |
| An app, "is Zentro Pay app safe" | He gets a search with its name, and nothing about it from memory |
| A changed rule, "RBI ka naya niyam" | A question about what is new is searched even when an entry fits |
| None of these is recognised | Nothing is picked. The model answers in general, and calls `web` by itself |
| The web finds nothing | He says what holds in general, that he couldn't check today's figure, and where it is |
