import { count } from '../core/format.ts';
import { inEvery } from './every.ts';

const en = {
  locked: 'This PDF is locked', password: 'Statement password', unlock: 'Open statement', retry: 'That password didn’t work. Try again.',
  local: 'Your phone uses the password once to open this PDF. It isn’t saved or sent.',
  preview: 'This is all Sarvam gets', why: 'Your phone hid personal details and replaced names with tags. Only this copy goes to Sarvam to read the payments.', zoom: 'Zoom in', fit: 'Fit page', next: 'Next',
  send: 'Read it', later: 'Not now', page: (i: number, n: number) => `Page ${i} of ${n}`,
  picture: 'This is a scan. Choose a PDF with selectable text or add payments by hand.',
  invalid: 'I couldn’t read this table. Try a PDF from your bank or add payments by hand.',
  unavailable: 'Open a bank PDF in the SpendIQ phone app, or add payments by hand.',
  done: 'Done', fresh: 'New payments', total: (n: number) => `${count(n, 'payment')} in this statement`,
  split: (old: number, added: number) => `You already had ${old}. ${added} ${added === 1 ? 'is' : 'are'} new.`,
  dates: (days: string) => `I couldn’t verify all payments on ${days}.`,
  failed: 'Sarvam couldn’t read the table. I kept only the payments I could verify here.',
  check: 'Check before adding', more: 'Show more',
};
export type StatementCopy = typeof en;

const hi: typeof en = {
  locked: 'इस PDF पर पासवर्ड है', password: 'स्टेटमेंट का पासवर्ड', unlock: 'स्टेटमेंट खोलें', retry: 'पासवर्ड सही नहीं है। फिर से डालिए।',
  local: 'फ़ोन इस PDF को खोलने के लिए एक बार पासवर्ड इस्तेमाल करता है। इसे न सहेजा जाता है, न भेजा जाता है।',
  preview: 'Sarvam को सिर्फ़ यही दिखेगा', why: 'आपके फ़ोन ने निजी जानकारी छिपाकर नामों की जगह टैग लगाए हैं। भुगतान पढ़ने के लिए सिर्फ़ यही कॉपी जाएगी।', zoom: 'बड़ा करें', fit: 'पूरा पेज', next: 'आगे',
  send: 'इसे पढ़ें', later: 'अभी नहीं', page: (i, n) => `${n} में से पेज ${i}`,
  picture: 'यह स्कैन है। ऐसी PDF चुनिए जिसमें शब्द चुन सकें या खर्च ख़ुद लिखिए।',
  invalid: 'यह तालिका पढ़ नहीं पाया। बैंक से मिली PDF चुनिए या खर्च ख़ुद लिखिए।',
  unavailable: 'बैंक की PDF फ़ोन पर SpendIQ में खोलिए या खर्च ख़ुद लिखिए।',
  done: 'हो गया', fresh: 'नए भुगतान', total: (n) => `इस स्टेटमेंट में ${n} भुगतान`,
  split: (old, added) => `${old} पहले से दर्ज थे। ${added} नए हैं।`, dates: (days) => `इन तारीख़ों के सभी भुगतान जाँच नहीं पाया। ${days}।`,
  failed: 'Sarvam तालिका पढ़ नहीं पाया। सिर्फ़ वही भुगतान जोड़े जो यहाँ जाँच पाया।',
  check: 'जोड़ने से पहले जाँचें', more: 'और दिखाएँ',
};
const mr: typeof en = {
  locked: 'या PDF ला पासवर्ड आहे', password: 'स्टेटमेंटचा पासवर्ड', unlock: 'स्टेटमेंट उघडा', retry: 'पासवर्ड चुकला. पुन्हा टाका.',
  local: 'ही PDF उघडण्यासाठी फोन एकदाच पासवर्ड वापरतो. तो जतन केला जात नाही किंवा कुठेही पाठवला जात नाही.',
  preview: 'Sarvam ला एवढंच दिसेल', why: 'तुमच्या फोनने खासगी माहिती लपवली आणि नावांऐवजी टॅग लावले. पेमेंट वाचण्यासाठी फक्त हीच प्रत जाईल.', zoom: 'मोठं करा', fit: 'पूर्ण पान', next: 'पुढे',
  send: 'हे वाचा', later: 'आत्ता नको', page: (i, n) => `${n} पैकी पान ${i}`,
  picture: 'ही स्कॅन केलेली प्रत आहे. शब्द निवडता येतील अशी PDF निवडा किंवा खर्च स्वतः लिहा.',
  invalid: 'हा तक्ता वाचता आला नाही. बँकेची PDF निवडा किंवा खर्च स्वतः लिहा.',
  unavailable: 'बँकेची PDF फोनवर SpendIQ मध्ये उघडा किंवा खर्च स्वतः लिहा.',
  done: 'झालं', fresh: 'नवीन पेमेंट', total: (n) => `या स्टेटमेंटमध्ये ${n} पेमेंट`,
  split: (old, added) => `${old} आधीच नोंदवली होती. ${added} नवीन आहेत.`, dates: (days) => `या तारखांची सर्व पेमेंट तपासता आली नाहीत. ${days}.`,
  failed: 'Sarvam ला तक्ता वाचता आला नाही. इथे तपासता आली तेवढीच पेमेंट जोडली.',
  check: 'जोडण्याआधी तपासा', more: 'आणखी दाखवा',
};
export const statementCopy = inEvery<StatementCopy>('statementCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr });
