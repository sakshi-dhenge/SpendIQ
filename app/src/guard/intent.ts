import { clearSharedPayloads, getSharedPayloads } from 'expo-sharing';
import { shareQuestion } from '../core/shared.ts';

let visit = 0;

/** Expo sends the same link on launch and on a new intent. Its resolved payload API would visit the URL. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  // Asking can move money between budgets, so a question that arrives from another app is never asked for them.
  if (/^([\w.+-]+:\/\/)?\/*ask\/?\?/i.test(path)) return '/ask';
  if (path !== 'spendiq://expo-sharing') return path;
  const ask = `/ask?share=${++visit}`;
  try {
    const payloads = getSharedPayloads();
    const [one] = payloads;
    if (payloads.length !== 1 || one.mimeType !== 'text/plain' || !['text', 'url'].includes(one.shareType)) return ask;
    const q = shareQuestion(one.value);
    return q ? `${ask}&q=${encodeURIComponent(q)}` : ask;
  } catch {
    return ask;
  } finally {
    clearSharedPayloads();
  }
}
