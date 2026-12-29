import { isNameless } from '../core/details.ts';
import { placeOf } from '../core/merchants.ts';
import { shownName } from '../core/payeeName.ts';
import type { Lang } from '../core/types.ts';
import { inEvery } from './every.ts';

/** Names that banks or we gave, by the name they are stored under, in words people know. ICCL is the clearing house that collects every mutual fund's SIP. */
export const payeeNames = inEvery<Record<string, string>>('payeeNames', {
  'en-IN': { 'Unknown payee': 'Unknown payee', 'ATM cash': 'Cash from an ATM', 'Indian Clearing Corporation': 'Mutual funds (ICCL)' },
  'hi-IN': { 'Unknown payee': 'नाम नहीं मिला', 'ATM cash': 'ATM से नकद', 'Indian Clearing Corporation': 'म्यूचुअल फ़ंड (ICCL)' },
  'mr-IN': { 'Unknown payee': 'नाव मिळालं नाही', 'ATM cash': 'ATM मधून रोख', 'Indian Clearing Corporation': 'म्युच्युअल फंड (ICCL)' },
});

/** A payee as it is shown. Payments are matched by the stored name, so this never goes back into the ledger. For one payment, `titleOf` in `details.ts` also knows what to call it when nobody was named. */
export function payeeName(name: string, lang: Lang): string {
  const place = placeOf(name);
  const names = payeeNames[lang];
  return names[name] ?? names[place?.name ?? ''] ?? (place?.sure || isNameless(name) ? name : shownName(name));
}
