import { isLater, LANGS, lettersIn, shareOf, type Lang } from './langs.ts';

// Both share their letters, so each word that only one of them has counts for it: its spelling, its ending, or the word itself.
const MARATHI = /[ळॅॲऍ]|ण्य|च्या|जास्त|बँक|होत(?:ोय|ेय|ंय|आहे)|(?:झाल|गेल|केल)(?:ंय|ाय|ेय)|मध(?:ून|्ये)|साठी|पर्यंत|पासून|[चलतक]ं$|ांत$|तेय$|्यात$|[\p{L}\p{M}]{3}[ाीूेो]च[ाीे]$|^(?:मी|तू|आई|परवा|टाक\S*|हलव\S*|वाचव\S*|दाखव\S*|बघ\S*|आहे\S*|किती|काय|करू|मला|माझ\S*|नको|नाही|पाहिजे|झाल\S*|गेल[ाीें]\S*|गेल्या|केलं|केली|केल्या|उर\S*|कधी|कुठे|कोण\S*|कस[ाे]|कशी|आणि|पण|तर|हा|करा|फक्त|एकूण|एकदा|आत्ता|तुम्ह\S*|तुमच\S*|आम्ह\S*|आमच\S*|सांग\S*|शकतो|शकते|दिल[ेाी]|दिलं|लागल\S*|घेतल\S*|ला|पुढ\S*|मागच\S*|यावर्षी|जानेवारी\S*|फेब्रुवारी\S*|महिन\S*|शिल्लक|जेवण\S*|चहा\S*)$/u;
const HINDI = /(?:.ें|ेगा|ेगी|ेंगे|[ँं]गी|[ँं]गा)$|^(?:है|हैं|हर|सिर्फ़|आप|आपक[ाेीो]|आपने|आपसे|हूँ|हूं|कितन\S*|कैस[ाेी]|क्या|क्यों|मैं|मैंने|मुझे|मेर\S*|अपन[ाेी]|नहीं|चाहिए|हु[आईए]|बच(?!त)\S*|कब|कहाँ|कहां|और|में|के|की|से|पर|लिए|सकत\S*|अगर|कर(?:ूँ|ूं)|थ[ाीे]|रह[ाीे]|गय[ाे]|ग[ईए]|यह|ये|इस|उस|अभी|ज़्यादा|ज्यादा|जनवरी|फ़रवरी|फरवरी|चाय|दिखा\S*|बता\S*|[\p{L}\p{M}]+ाओ)$/u;
/** How many words say Marathi, and how many Hindi. "ऑर्डर करू का?" ends in the word that makes it a question in Marathi. */
function signs(text: string): [mr: number, hi: number] {
  const words = text.normalize('NFC').match(/[\p{L}\p{M}]+/gu) ?? [];
  const count = (r: RegExp) => words.filter((w) => r.test(w)).length;
  return [count(MARATHI) + Number(/\S\s+\S+\s+का\s*[?？]?\s*$/.test(text)), count(HINDI)];
}

/** The answer comes in the language of the question, whatever the app is set to. Hindi typed in English letters keeps the app's own. */
export function replyLang(heard: string, app: Lang): Lang {
  const words = heard.match(/[\p{L}\p{M}]+/gu) ?? [];
  const letters = words.flatMap((w) => lettersIn(w) ?? []);
  if (!letters.length && words.length >= 3 && !romanIn(heard)) return 'en-IN';
  // Speech comes back mixed: one चाय in an English sentence doesn't make it Hindi. Two of the small words that hold a sentence together do.
  if (!letters.length || (app === 'en-IN' && letters.length * 2 < words.length && Math.max(...signs(heard)) < 2)) return app;
  const count = (l: Lang) => letters.filter((x) => x === l).length;
  const most = letters.reduce((a, b) => (count(b) > count(a) ? b : a));
  if (most !== 'hi-IN') return most;
  const [mr, hi] = signs(heard);
  if (mr !== hi) return mr > hi ? 'mr-IN' : 'hi-IN';
  return app === 'mr-IN' ? app : 'hi-IN';
}

/** Hindi and Marathi typed in English letters. Two such words make a sentence of it, because "se" and "par" are English too. */
const ROMAN_MR = /\b(?:kiti|majh[aeio]\w*|zal[aei]|jhal[aei]|aahe\w*|ahet?|madhe|sathi|kuthe|ks[ae]|kas[ae]|mahinya\w*|vachv\w*|vachav\w*|pahije|paishe|sang\w*|kele|kela|gele|gela|mala|amhi|tumhi|jast|kharcha|udya|vela|gel[oiy]|jato|shakt[oe]|shakat[oe]|pagar\w*|sam?pla|sam?pli|maz[aei]|magch\w*|pudhch\w*|kadhi|kay|kon|nantar|adhich\w*|bagh\w*|dakhav\w*|url[aei]|shill?ak|jevnasathi|mhanje|ahe\w*|nako|hava|havi|konat\w*|ajun|purt\w*|kelay|zalay|gheu|deu)\b/gi;
const ROMAN_HI = /\b(?:yaad|dono|paa?y(?:ega|enge|egi)|ho(?:ga|ge|gi|nge)|jaa?y(?:ega|enge|egi)|dila\w*|pehle|din|gayi|gaye|naya|nayi|bana|banao|banan[aei]|teen|paa?nch|sau|haza+r|pacha+s|hai|hain|tha|thi|kya|kitn[aei]|mer[aei]|kaise|kahan?|kyu+n?|kharch\w*|pais[ae]|kar(?:u|oon?|na|ke|do|du)|mujhe|nahi|nahin|aur|mahine|mein|ka|ki|ke|ko|pe|par|se|bacha\w*|sabse|zyada|jyada|batao|bataiye|raha|rahi|rahe|jaa?|gay[ae]|du|dun|liye|wala|wale|sakt[aei]|chahiye|rupa[iy]?ye|rupay[ae]|diy[ae]|diye|baat|karo|abhi|aaj|yaar|bhai|kab|kam|band|itna|bhi|hua|hui|aap\w*|kar|de|den[aei]|agar|toh|lu|lun|loon|sirf|hog[aei]|honge|hata\w*|jod\w*|likh\w*|rehne|arre|kal|woh?|mat|bas|usme\w*|isme\w*|kha(?:na|ne|ya|yi)|jaa?yeg[ai]|mileg[ai]|chaht[aei]|dikha\w*|apn[aei]|bol[aou]?|sahi|theek|thik|acc?h?h[aei]|phir|tak|din|haft[ae]|bhar\w*|bach[aei]\w*|tu|tum\w*|kaun\w*|kyunki|lagt[aei]|jaldi|kis\w*|hot[aei]|milt[aei]|namaste|uda(?:ya|yi|ye)|jata|jati|jate|mera|chal\w*|sala?ary)\b/gi;
/** Words nobody types in an English sentence. One of them is enough, because "swiggy kitna" is a whole question. */
const SURE = /\b(?:kitn[aei]|kiti|kyu+n?|kaise|kahan|kaun|kaunsa|kharch|kharcha|kharche|chahiye|mujhe|batao|bataiye|kuthe|kadhi|kas[ae]|majh[aei]|maz[aei]|pahije|paishe|paise|rupa[iy]?ye|shill?ak|udya|shakt[oe]|zal[aei]|sakt[aei]|gay[aie]|banao|bana (?:do|dijiye)|banan[aei]|bacha[ou])\b/i;
export function romanIn(heard: string): 'hi-IN' | 'mr-IN' | undefined {
  const count = (r: RegExp) => new Set(heard.toLowerCase().match(r) ?? []).size;
  const [mr, hi] = [count(ROMAN_MR), count(ROMAN_HI)];
  if (Math.max(mr, hi) < (SURE.test(heard) ? 1 : 2)) return undefined;
  return mr > hi ? 'mr-IN' : 'hi-IN';
}
/** "Aur Zomato?" is too short to tell, so it goes on as the question before it. */
export const goesOn = (heard: string) => heard.trim().split(/\s+/).length <= 4 && !/\b(?:the|is|what|how|and|my|for|to|was|show|which)\b/i.test(heard);
/** Hindi or Marathi in English letters, by our own lists. The server and the phone both ask this. */
export function typedIn(heard: string, before = ''): 'hi-IN' | 'mr-IN' | undefined {
  if (lettersIn(heard)) return undefined;
  return romanIn(heard) ?? (goesOn(heard) ? romanIn(before) : undefined);
}

/** The words that make a sentence English, and what people buy and pay here, which is called the same in every language. */
const ENGLISH = new Set(`a about account add after again all already alright am amount an and any anything app are around as at auto autopay away back bad balance bank be because been before best better between big bigger biggest bill bills biryani book bought budget budgets bus but buy buying by cab can cancel card cards cash cashback change charge charged charges chai cheap cheaper cheapest check clothes coffee come coming compare cook cost could credit cut daily date day days debit december did dinner do does doing done down due each eat eating electricity else emi emis end enough ever every expense expenses explain extra far fee feel few find first food for free friday friend friends from fuel fund gave get gift give go goal going gold good got groceries grocery had half has have he hello help her here hey hi high him his home hospital house how i if in instead insurance interest into invest investment is it its january january's just keep know last later least left less let like limit list loan long look lot low lower lunch made make many march maximum may me mean medicine milk minimum monday money month monthly months more most movie much must my mutual need never new next no not november now october of off offer ok okay old on once one only open or order ordered orders other our out over paid pay payday paying payment payments people percent phone pizza plan please possible price prices put quarter question rate rather read really recharge reduce remind reminder rent repeat right safe salary same saturday save saved saving savings say see send sent set she shoes shop shopping should show since sip skip small so some something spend spending spends spent split start still stop subscription subscriptions sunday sure take tax tea tell than thank thanks that the their them then there these they thing things think this those through thursday till time to today together told tomorrow too total track transaction transactions travel trip tuesday two under until up upi us use used using usual usually very wait want was watch way we wednesday week weekend weekends weekly weeks well went were what when where whether which while who whole why will with without work worth would year yearly years yes yesterday yet you your`.split(' '));
const latin = (text: string) => text.toLowerCase().match(/[a-z]+/g) ?? [];
/** Somebody typed it in English letters and it isn't plainly English, so the server asks which language it is. `shops` are names in it that say nothing. */
export function needsAsking(heard: string, shops: string[] = []): boolean {
  if (lettersIn(heard)) return false;
  const named = new Set(shops.flatMap(latin));
  // A capital in the middle is a name: "Goa", "Netflix".
  const words = latin(heard.replace(/(?<=\S\s+)\p{Lu}\p{Ll}+/gu, ' ')).filter((w) => w.length > 1 && !named.has(w));
  const english = words.filter((w) => ENGLISH.has(w)).length;
  const others = new Set(words.filter((w) => !ENGLISH.has(w))).size;
  return others >= 2 && others >= english;
}
/** Nearly half the words of any English answer are in the list, and hardly any of a Tamil one in English letters. */
const isEnglish = (say: string) => { const words = latin(say); return words.filter((w) => ENGLISH.has(w)).length > words.length * 0.45; };

/** Whether an answer is in the language and the letters it was asked in. Names of shops may be in either. `typed` is what the server found the question to be in, when our lists didn't know. */
export function isIn(say: string, lang: Lang, heard: string, before = '', typed?: Lang): boolean {
  const letters = say.match(/[\p{L}\p{M}]/gu)?.length ?? 0;
  if (letters < 20) return true;
  // Hindi and Marathi share their letters, so their small words tell which it is.
  const [mr, hi] = signs(say);
  if (lang !== 'en-IN') return shareOf(say, lang) > 0.3 && !(lang === 'mr-IN' ? hi && !mr : lang === 'hi-IN' && mr && !hi);
  if (shareOf(say, 'en-IN') <= 0.8) return false;
  const own = typedIn(heard, before) ?? typed;
  return own && isLater(own) ? !isEnglish(say) : !!romanIn(say) === !!(own && own !== 'en-IN');
}

/** What each language is called in a request for it, in English letters and its own: "in Tamil", "Tamil mein", "தமிழில்". */
const CALLED: Record<Lang, [latin: string, own: string]> = {
  'en-IN': ['english', '(?:इंग्लिश|अंग्रेज़ी|अंग्रेजी|इंग्रजी)(?: ?(?:में|मे|मध्ये)|त)|ইংরেজিতে|ஆங்கிலத்தில்|ఇంగ్లీషులో|ఇంగ్లీష్‌?లో|ಇಂಗ್ಲಿಷ್‌?ನಲ್ಲಿ|ഇംഗ്ലീഷിൽ|અંગ્રેજીમાં|ਅੰਗਰੇਜ਼ੀ ਵਿੱਚ|ਅੰਗਰੇਜ਼ੀ ਵਿੱਚ|ଇଂରାଜୀରେ'],
  'hi-IN': ['hindi', '(?:हिंदी|हिन्दी) ?(?:में|मे|त)(?![\\p{L}\\p{M}])|হিন্দিতে|ஹிந்தியில்|இந்தியில்|హిందీలో|ಹಿಂದಿಯಲ್ಲಿ|ഹിന്ദിയിൽ|હિન્દીમાં|ਹਿੰਦੀ ਵਿੱਚ|ହିନ୍ଦୀରେ'],
  'mr-IN': ['marathi', 'मराठी(?:त| ?(?:में|मे|मध्ये))'],
  'bn-IN': ['bengali|bangla', '(?:बंगाली|बांग्ला|बंगला) ?(?:में|मे|त)|বাংলায়|বাংলায়'],
  'ta-IN': ['tamil', '(?:तमिल|तमिळ) ?(?:में|मे|मध्ये)|तमिळमध्ये|தமிழில்'],
  'te-IN': ['telugu', '(?:तेलुगु|तेलुगू|तेलगू) ?(?:में|मे|त|मध्ये)|తెలుగులో'],
  'kn-IN': ['kannada', '(?:कन्नड़|कन्नड़|कन्नड) ?(?:में|मे|मध्ये)|ಕನ್ನಡದಲ್ಲಿ'],
  'ml-IN': ['malayalam', '(?:मलयालम|मल्याळम) ?(?:में|मे|मध्ये)|മലയാളത്തിൽ'],
  'gu-IN': ['gujarati', 'गुजराती ?(?:में|मे|त)|ગુજરાતીમાં'],
  'pa-IN': ['punjabi|panjabi', 'पंजाबी ?(?:में|मे|त)|ਪੰਜਾਬੀ ਵਿੱਚ|ਪੰਜਾਬੀ ਚ'],
  'od-IN': ['odia|oriya', '(?:ओड़िया|ओड़िया|उड़िया|उड़िया|ओडिया) ?(?:में|मे|त)|ଓଡ଼ିଆରେ|ଓଡ଼ିଆରେ'],
};
const REQUESTS = LANGS.map((lang): [Lang, RegExp] => {
  const [name, own] = CALLED[lang];
  return [lang, new RegExp(`\\bin (?:${name})\\b|\\b(?:${name})(?:t|la|lo| (?:mein|me|madhe|only|la|lo|alli|il|vich|re|ma|te))\\b|${own}`, 'iu')];
});
/** "Answer only in English", "हिंदी में बताओ", "தமிழில் சொல்": a request about the language, which holds from then on. */
export function askedLang(heard: string): Lang | undefined {
  // In the eight languages the ending itself says it, so a short sentence with one is a request.
  const asks = /\b(answers?|reply|speak|talk|tell|say|explain|only|again|switch|bol\w*|batao|bataiye|jawab|sang\w*)\b|बोल|बता|जवाब|जवाब|समझा|सांग|उत्तर|सिर्फ|फक्त/i.test(heard)
    || (/[\u0980-\u0d7f]/.test(heard) && heard.trim().split(/\s+/).length <= 4);
  return asks ? REQUESTS.find(([, r]) => r.test(heard))?.[0] : undefined;
}
