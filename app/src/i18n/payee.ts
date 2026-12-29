import { isNameless } from '../core/details.ts';
import { placeOf } from '../core/merchants.ts';
import { shownName } from '../core/payeeName.ts';
import type { Lang } from '../core/types.ts';

/** Names that banks or we gave, by the name they are stored under, in words people know. */
const SHOWN: Record<string, Record<Lang, string>> = {
  'Unknown payee': { 'en-IN': 'Unknown payee', 'hi-IN': 'नाम नहीं मिला', 'mr-IN': 'नाव मिळालं नाही' },
  'ATM cash': { 'en-IN': 'Cash from an ATM', 'hi-IN': 'ATM से नकद', 'mr-IN': 'ATM मधून रोख' },
  // The clearing house that collects every mutual fund's SIP.
  'Indian Clearing Corporation': { 'en-IN': 'Mutual funds (ICCL)', 'hi-IN': 'म्यूचुअल फ़ंड (ICCL)', 'mr-IN': 'म्युच्युअल फंड (ICCL)' },
};

/** A payee as it is shown. Payments are matched by the stored name, so this never goes back into the ledger. For one payment, `titleOf` in `details.ts` also knows what to call it when nobody was named. */
export function payeeName(name: string, lang: Lang): string {
  const place = placeOf(name);
  const ours = SHOWN[name] ?? SHOWN[place?.name ?? ''];
  return ours?.[lang] ?? (place?.sure || isNameless(name) ? name : shownName(name));
}
