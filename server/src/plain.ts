import { z } from 'zod';
import { ApiError } from './errors.ts';
import type { Sarvam } from './sarvam.ts';
import type { Settings } from './settings.ts';

/** What they asked, with names already taken out by the phone. */
const request = z.strictObject({ heard: z.string().trim().min(1).max(500).refine((s) => !/@|\p{Nd}{6}/u.test(s)) });
export type PlainRequest = z.infer<typeof request>;

declare module './provider.ts' {
  interface Provider { plain?(request: PlainRequest): Promise<{ english?: string }> }
}

export function readPlain(value: unknown): PlainRequest {
  const checked = request.safeParse(value);
  if (!checked.success) throw new ApiError(422, 'Send one question without private details.', { retryable: false });
  return checked.data;
}

const PROMPT = `Somebody in India said something to their money app, in an Indian language, in its own letters or typed in English ones. Write the same thing as one plain, natural English sentence, the way people ask it in English.
Keep every amount, in digits. Keep every shop, every tag like person_1, and every time ("this month", "yesterday"). A question stays a question, and "I" stays "I". Add nothing, explain nothing and never answer it. Write only the sentence.`;
const SHOWN: [string, string][] = [
  ['nanna dudda elli hogtide?', 'Where is my money going?'],
  ['पगारातून किती बचत करू?', 'How much of my salary should I save?'],
  ['ஐநூறு ரூபாய்க்கு சாப்பாடு ஆர்டர் பண்ணலாமா?', 'Can I order food for ₹500?'],
  ['আর Zomato?', 'And Zomato?'],
];

/** The question in plain English, for the phone to work out what it can before anybody answers. Somebody waits, so it has one short try. */
export async function plain(sarvam: Pick<Sarvam, 'chat'>, { heard }: PlainRequest, model: Settings['agentModel']): Promise<{ english?: string }> {
  const { content } = await sarvam.chat({
    model, reasoning_effort: null, temperature: 0, max_tokens: 120,
    messages: [{ role: 'system', content: `${PROMPT}\n\n${SHOWN.map(([a, b]) => `${a} → ${b}`).join('\n')}` }, { role: 'user', content: heard }],
  }, Date.now() + 2_000, { retry: false, timeoutMs: 2_000 });
  const line = (content ?? '').trim().split('\n')[0].replace(/^["“]|["”]$/g, '').trim();
  return line && line.length <= 300 && !/[\u0900-\u0dff]/.test(line) ? { english: line } : {};
}
