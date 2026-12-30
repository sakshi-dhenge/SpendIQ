import { z } from 'zod';
import { ApiError } from './errors.ts';
import type { Sarvam } from './sarvam.ts';
import type { Settings } from './settings.ts';

const words = (most: number) => z.string().trim().max(most).refine((s) => !/@|\p{Nd}{6}/u.test(s));
/** What they asked and the talk just before it, with names already taken out by the phone. */
const request = z.strictObject({ heard: words(500).min(1), before: z.array(z.strictObject({ heard: words(500), say: words(300) })).max(2).optional() });
export type PlainRequest = z.infer<typeof request>;

declare module './provider.ts' {
  interface Provider { plain?(request: PlainRequest): Promise<{ english?: string }> }
}

export function readPlain(value: unknown): PlainRequest {
  const checked = request.safeParse(value);
  if (!checked.success) throw new ApiError(422, 'Send one question without private details.', { retryable: false });
  return checked.data;
}

const PROMPT = `Somebody in India talks to their money app, in any Indian language, in its own letters or typed in English ones. Write what they mean now as one complete, plain English sentence that is understood without the talk before it.
When now goes on from before ("and last month?", "why?", "no, in December", "5000?", one name alone), take what is missing from there: the thing, the place, the person, the budget, the time. What now says itself always wins. When now begins something new, take nothing from before.
Keep every amount, in digits. Keep every shop, every tag like person_1, and every time ("this month", "yesterday"). A question stays a question, and "I" stays "I". Add nothing else, explain nothing and never answer it. Write only the sentence.`;
const SHOWN: [now: string, english: string, before?: PlainRequest['before']][] = [
  ['nanna dudda elli hogtide?', 'Where is my money going?'],
  ['ஐநூறு ரூபாய்க்கு சாப்பாடு ஆர்டர் பண்ணலாமா?', 'Can I order food for ₹500?'],
  ['aur pichhle mahine?', 'How much did I spend on groceries last month?', [{ heard: 'kirane pe kitna gaya?', say: 'Kirane par is mahine ₹2,100 gaye.' }]],
  ['এত বেশি কেন?', 'Why did I spend so much on travel this month?', [{ heard: 'এই মাসে যাতায়াতে কত?', say: 'এই মাসে যাতায়াতে ₹1,900 গেছে।' }]],
  ['5000?', 'Can I lend person_1 ₹5,000?', [{ heard: 'person_1 wants 15000, should i give', say: 'No. Only ₹8,000 is free.' }]],
  ['he says it was 20 only', 'person_2 says I gave him only ₹20,000. Is that right?', [{ heard: 'did i give person_2 25k', say: 'Yes, ₹25,000 on 4 October.' }]],
  ['when is my salary', 'When does my salary come?', [{ heard: 'swiggy this month?', say: 'Swiggy took ₹900.' }]],
];
const asked = ({ heard, before }: PlainRequest) => [...(before ?? []).map((t) => `before: ${JSON.stringify(t)}`), `now: ${JSON.stringify(heard)}`].join('\n');

/** The question in plain English, for the phone to work out what it can before anybody answers. Somebody waits, so it has one short try. */
export async function plain(sarvam: Pick<Sarvam, 'chat'>, request: PlainRequest, model: Settings['agentModel']): Promise<{ english?: string }> {
  const { content } = await sarvam.chat({
    model, reasoning_effort: null, temperature: 0, max_tokens: 120,
    messages: [{ role: 'system', content: PROMPT }, ...SHOWN.flatMap(([heard, english, before]) => [{ role: 'user' as const, content: asked({ heard, ...(before && { before }) }) }, { role: 'assistant' as const, content: english }]), { role: 'user', content: asked(request) }],
  }, Date.now() + 2_000, { retry: false, timeoutMs: 2_000 });
  const line = (content ?? '').trim().split('\n')[0].replace(/^["“]|["”]$/g, '').trim();
  return line && line.length <= 300 && !/[\u0900-\u0dff]/.test(line) ? { english: line } : {};
}
