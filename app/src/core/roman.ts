/**
 * Hindi and Marathi written in English letters, the way people type them: "₹600 is mahine Metro par". Somebody who asks in those
 * letters is answered in them. Every sentence we have is written once, in Devanagari, and spelled here. Words that came from
 * English go back to their own spelling, with whatever ending Marathi put on them, and the commonest words are spelled as people do.
 */

const table = (rows: string) => new Map(rows.trim().split(/\s*[\n,]\s*/).filter(Boolean).map((x) => x.split('=') as [string, string]));

const COMMON = table(`
नहीं=nahi, यह=yeh, वह=woh, वो=woh, कुछ=kuch, अच्छा=accha, अच्छी=acchi, अच्छे=acche, पिछले=pichle, पिछला=pichla, पिछली=pichli, छह=chhe, दोनों=dono, पूरा=poora, पूरे=poore, पूरी=poori, फिर=phir, चाय=chai, लाख=lakh, वर=var, काय=kay, हुआ=hua, अतिरिक्त=extra, दोपहर=dopahar, बातचीत=baatcheet
बिलात=billat, बिलातले=billatle, बिलानंतर=billanantar, बिलासाठी=billasathi, बिलापर्यंत=billaparyant, बिलांनंतरही=billanantarhi
जगहों=jagahon, जगहें=jagahein, वक़्त=waqt, वक्त=waqt, ख़त्म=khatam, खत्म=khatam, करोड़=crore, हज़ार=hazaar, रुपये=rupaye, रुपए=rupaye, चीज़=cheez, चीज़ें=cheezein, चीज़ों=cheezon, बिलकुल=bilkul, हफ़्ता=hafta, हफ़्ते=hafte, फक्त=fakta, त्यात=tyat, यात=yat, दिखा=dikha
आप=aap, आपकी=aapki, मैंने=maine, पूछ=pooch, पूछिए=poochiye, पूछें=poochein, डेढ़=dedh, सिर्फ़=sirf, सिर्फ=sirf, शायद=shayad, कृपया=kripya, स्वतः=svata
जनवरी=January, फ़रवरी=February, फरवरी=February, मार्च=March, अप्रैल=April, मई=May, जून=June, जुलाई=July, अगस्त=August, सितंबर=September, अक्टूबर=October, अक्तूबर=October, नवंबर=November, दिसंबर=December
सफ़र=travel, सफर=travel, प्रवासा=pravasa, किराना=groceries, किराने=groceries, नो=no, फी=fee, फीस=fees, लेट=late, टिप=tip, सेव=save, सेव्ह=save, टूल=tool, गुड=good, ड्यू=due, लोन=loan, कार्डों=cards, बिलों=bills, बिलं=bills, बिल=bill, जिम=gym, चार्जेस=charges, शेयर=share, शेअर=share, कॉस्ट=cost, कवर=cover, कव्हर=cover
`);
/** The start of a word is enough for these: "बजेटमध्ये" is "budgetmadhye", and "पेमेंट्स" is "payments". */
const FROM_ENGLISH = [...table(`
वर्चुअल=virtual, व्हर्च्युअल=virtual, वॉलेट=wallet,
पेमेंट=payment, जास्त=jast, आणि=ani, हीच=hich, आणखी=ankhi, इंटरनेट=internet, कैशबैक=cashback, कॅशबॅक=cashback, ज़ोमैटो=zomato, झोमॅटो=zomato, असिस्टेंट=assistant, असिस्टंट=assistant, टीम=team, डिज़ाइन=design, डिझाइन=design, फ़्री=free, फ्री=free, प्रोटोटाइप=prototype, सर्व्हर=server, ढूँढकर=dhoondhkar, इनमें=inmein, राइड=ride, राईड=ride, बजट=budget, बजेट=budget, बैंक=bank, बँक=bank, कार्ड=card, ऑर्डर=order, सैलरी=salary, शॉपिंग=shopping, सब्सक्रिप्शन=subscription, सबस्क्रिप्शन=subscription, मिनिमम=minimum, क्रेडिट=credit, डेबिट=debit, लिमिट=limit, स्कोर=score, स्कोअर=score
बैलेंस=balance, बॅलन्स=balance, अकाउंट=account, मैसेज=message, मेसेज=message, ईमेल=email, फ़ोन=phone, फोन=phone, ऐप=app, ॲप=app, पेज=page, टैप=tap, टॅप=tap, प्लान=plan, प्लॅन=plan, रिन्यू=renew, डेमो=demo, फंड=fund, फ़ंड=fund, म्यूचुअल=mutual, म्युच्युअल=mutual, इंडेक्स=index
इमरजेंसी=emergency, इमर्जन्सी=emergency, इंश्योरेंस=insurance, इन्शुरन्स=insurance, टर्म=term, टैक्स=tax, टॅक्स=tax, शेअर्स=shares, बॉन्ड=bond, बाँड=bond, चार्ज=charge, कैश=cash, कॅश=cash, फिक्स्ड=fixed, डिपॉज़िट=deposit, डिपॉझिट=deposit, यूनिट=unit, युनिट=unit, स्टेटमेंट=statement
वीकेंड=weekend, विकेंड=weekend, डिलीवरी=delivery, डिलिव्हरी=delivery, कैब=cab, कॅब=cab, ऑटो=auto, मेट्रो=metro, पेट्रोल=petrol, कैलेंडर=calendar, कॅलेंडर=calendar, मेन्यू=menu, कैंसल=cancel, कॅन्सल=cancel, ऑनलाइन=online, ऑनलाईन=online, कनेक्शन=connection, कंप्यूटर=computer, कॉम्प्युटर=computer
मॉडल=model, मॉडेल=model, सर्वर=server, सेकंड=second, नंबर=number, ट्रिप=trip, मॉर्निंग=morning, ईवनिंग=evening, फ़ूड=food, फूड=food, स्क्रीन=screen, टैग=tag, टॅग=tag, वेब=web, लिंक=link, स्कॅन=scan, स्कैन=scan, रिचार्ज=recharge, कंट्रोल=control, प्रोफ़ाइल=profile, प्रोफाइल=profile
चॅट=chat, चैट=chat, हॉस्पिटल=hospital, सिनेमा=cinema, करेंसी=currency, निफ्टी=Nifty, यूपीआई=UPI, यूपीआय=UPI, एसआईपी=SIP, एसआयपी=SIP, ईएमआई=EMI, ईएमआय=EMI, एफडी=FD, रिमाइंडर=reminder
वर्चुअल=virtual, व्हर्च्युअल=virtual, वॉलेट=wallet, ऑफ़र=offer, ऑफर=offer, एक्स्ट्रा=extra, ट्रांसफ़र=transfer, ट्रान्सफर=transfer, ऑटोपे=autopay, रेफ़रेंस=reference, रेफरन्स=reference, हिस्ट्री=history, अलर्ट=alert, बाउंस=bounce, बाउन्स=bounce, स्ट्रीमिंग=streaming, स्टोरेज=storage, मैंडेट=mandate, मँडेट=mandate, पॉइंट=point, लिमिट=limit
कॉफ़ी=coffee, कॉफी=coffee, स्नैक्स=snacks, स्नॅक्स=snacks, चॉकलेट=chocolate, रेस्टोरेंट=restaurant, रेस्टॉरंट=restaurant, हेडफ़ोन=headphone, ईयरफ़ोन=earphone, शर्ट=shirt, पैक=pack, पॅक=pack, कॉलेज=college, कार्ट=cart, विशलिस्ट=wishlist
इनबॉक्स=inbox, बॉक्स=box, प्लैटफ़ॉर्म=platform, नोटिफ़िकेशन=notification, नोटिफिकेशन=notification, फ़िल्टर=filter, फिल्टर=filter, फ़ोटो=photo, फ़ाइल=file, फाइल=file, परमिशन=permission, सेटिंग=setting, कैटेगरी=category, कॅटेगरी=category, कॉपी=copy, पासवर्ड=password, रिकॉर्डिंग=recording, रेकॉर्डिंग=recording, कॉल=call, शॉर्टकट=shortcut, कनेक्ट=connect, सैंपल=sample, सॅम्पल=sample
जानेवारी=January, फेब्रुवारी=February, एप्रिल=April, जुलै=July, ऑगस्ट=August, सप्टेंबर=September, ऑक्टोबर=October, नोव्हेंबर=November, डिसेंबर=December
`)].sort((a, b) => b[0].length - a[0].length);

const CONSONANT: Record<string, string> = Object.fromEntries(Object.entries({
  क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n',
  प: 'p', फ: 'f', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ऱ: 'r', ल: 'l', ळ: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h', क़: 'k', ख़: 'kh', ग़: 'g', ज़: 'z', ड़: 'd', ढ़: 'dh', फ़: 'f',
}).map(([k, v]) => [k.normalize('NFD'), v]));
const VOWEL: Record<string, string> = { अ: 'a', आ: 'aa', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ऋ: 'ri', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ऑ: 'o', ॲ: 'a', ऍ: 'a' };
const SIGN: Record<string, string> = { 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'a' };
const HALANT = '्';
const NUKTA = '़';
const LONG: Record<string, string> = { a: 'aa', i: 'ee', u: 'oo' };

type Sound = { s: string; v: boolean; /** The short "a" that no letter writes, and that speech often drops. */ silent?: true };
function soundsOf(word: string): Sound[] {
  const out: Sound[] = [];
  const letters = [...word.replace(/ज्ञ/g, 'ग्य').normalize('NFD')];
  for (let i = 0; i < letters.length; i++) {
    const c = letters[i + 1] === NUKTA ? letters[i] + letters[++i] : letters[i];
    if (CONSONANT[c]) {
      out.push({ s: CONSONANT[c], v: false });
      const next = letters[i + 1];
      if (next === HALANT) i++;
      else if (next && SIGN[next]) { out.push({ s: SIGN[next], v: true }); i++; }
      else out.push({ s: 'a', v: true, silent: true });
    } else if (VOWEL[c] ?? SIGN[c]) out.push({ s: VOWEL[c] ?? SIGN[c], v: true });
    else if (c === 'ं' || c === 'ँ') out.push({ s: 'n', v: false });
  }
  return out;
}
/** "Karana" is said "karna", and "bachata" "bachta". */
function spoken(all: Sound[], marathi: boolean): Sound[] {
  const out = [...all];
  // "Lakshya" and "purna" keep the last one, because nobody could say them without it.
  const hard = out.length > 3 && !out.at(-2)!.v && !out.at(-3)!.v && (marathi ? /^[yrvn]$/ : /^[yr]$/).test(out.at(-2)!.s);
  if (out.length > 2 && out.at(-1)!.silent && !hard) out.pop();
  for (let i = out.length - 3; i > 1; i--) {
    const next = out[i + 2].v || out[i + 2].s !== 'y' ? out[i + 2] : out[i + 3];
    if (out[i].silent && !out[i - 1].v && out[i - 2].v && !out[i + 1].v && next?.v && !(next !== out[i + 2] && out[i + 1].s === 'r')) out.splice(i, 1);
  }
  return out;
}

function spelledOut(word: string, marathi: boolean): string {
  // The dot on the last letter only says "it" in Marathi, where it is typed as an "a": "झालं" is "zala".
  const sounds = spoken(soundsOf(marathi ? word.replace(/(?<=[क-हऱऴ])ं$/, 'ा').replace(/ं$/, '').replace(/ंय$/, 'य') : word), marathi);
  const single = sounds.filter((x) => x.v).length === 1;
  let out = '';
  sounds.forEach(({ s, v, silent }, i) => {
    const [before, after, then] = [sounds[i - 1], sounds[i + 1], sounds[i + 2]];
    const nasal = i === sounds.length - 2 && after.s === 'n' && /[ंँ]$/.test(word);
    if (!v) {
      if (s === 'n' && after && /^[bpm]/.test(after.s) && /[ंँ]/.test(word)) out += 'm';
      else out += s === 'v' && !marathi && after?.s === 'a' ? 'w' : marathi && s === 'jh' && i === 0 && after?.s === 'a' && !after.silent ? 'z' : s;
      return;
    }
    // "Chahiye", "jayega", "gaye": two vowels that meet are joined.
    if (s === 'e' && before?.v && /[ai]$/.test(out)) out += 'y';
    if (silent) { out += after?.s === 'h' && then && !then.v ? 'e' : s; return; }
    if (nasal) { out += s === 'e' ? 'ei' : single && /[ाू]/.test(word) ? LONG[s] ?? s : s; return; }
    // One long vowel between two consonants is written long: "saal", "teen", "door".
    out += single && before && after && /[ाीू]/.test(word) ? LONG[s] ?? s : s;
  });
  return out.replace(/a{3,}/g, 'aa');
}
function one(word: string, marathi: boolean): string {
  const known = COMMON.get(word);
  if (known) return known;
  const [stem, english] = FROM_ENGLISH.find(([x]) => word.startsWith(x)) ?? [];
  if (!stem) return spelledOut(word, marathi);
  // The plural of an English word is English too: "पेमेंट्समध्ये" is "paymentsmadhye".
  const [many, rest] = word.startsWith('्स', stem.length) ? ['s', word.slice(stem.length + 2)] : ['', word.slice(stem.length)];
  return english + many + (rest.length === 1 ? CONSONANT[rest.normalize('NFD')] ?? spelledOut(rest, marathi) : rest && spelledOut(rest, marathi));
}

const WORD = /[\u0900-\u0963\u0970-\u097f]+/g;
/** Everything in Devanagari in the text, in English letters. Names in English, numbers and amounts stay as they are. */
export const roman = (text: string, marathi = false, sentences = false): string => text.replace(WORD, (w, at: number) => {
  const said = one(w, marathi);
  return sentences && /(?:^|[.?!।][*”]*\s+|\n)[\s*“-]*$/.test(text.slice(0, at)) ? said[0].toUpperCase() + said.slice(1) : said;
}).replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966)).replace(/\s*[।॥]/g, '.');
