import { placeOf } from '../core/merchants.ts';
import type { Lang } from '../core/types.ts';

/** Names that banks or we gave, by the name they are stored under, in words people know. */
const SHOWN: Record<string, Record<Lang, string>> = {
  'Unknown payee': { 'en-IN': 'Unknown payee', 'hi-IN': 'नाम नहीं मिला', 'mr-IN': 'नाव मिळालं नाही' },
  // The clearing house that collects every mutual fund's SIP.
  'Indian Clearing Corporation': { 'en-IN': 'Mutual funds (ICCL)', 'hi-IN': 'म्यूचुअल फ़ंड (ICCL)', 'mr-IN': 'म्युच्युअल फंड (ICCL)' },
};

/** A payee as it is shown. Payments are matched by the stored name, so this never goes back into the ledger. */
export const payeeName = (name: string, lang: Lang): string => (SHOWN[name] ?? SHOWN[placeOf(name)?.name ?? ''])?.[lang] ?? name;
