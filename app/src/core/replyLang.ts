import type { Lang } from './types.ts';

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
  const ours = words.filter((w) => /[\u0900-\u097f]/.test(w)).length;
  if (!ours && words.length >= 3 && !romanIn(heard)) return 'en-IN';
  // Speech comes back mixed: one चाय in an English sentence doesn't make it Hindi.
  if (!ours || (app === 'en-IN' && ours * 2 < words.length)) return app;
  const [mr, hi] = signs(heard);
  if (mr !== hi) return mr > hi ? 'mr-IN' : 'hi-IN';
  return app === 'en-IN' ? 'hi-IN' : app;
}

/** Hindi and Marathi typed in English letters. Two such words make a sentence of it, because "se" and "par" are English too. */
const ROMAN_MR = /\b(?:kiti|majh[aeio]\w*|zal[aei]|jhal[aei]|aahe\w*|ahet?|madhe|sathi|kuthe|ks[ae]|kas[ae]|mahinya\w*|vachv\w*|vachav\w*|pahije|paishe|sang\w*|kele|kela|gele|gela|mala|amhi|tumhi|jast|kharcha|udya|vela|gel[oiy]|jato|shakt[oe]|shakat[oe]|pagar\w*|sam?pla|sam?pli|maz[aei]|magch\w*|pudhch\w*|kadhi|kay|kon|nantar|adhich\w*|bagh\w*|dakhav\w*|url[aei]|shill?ak|jevnasathi|mhanje|ahe\w*|nako|hava|havi|konat\w*|ajun|purt\w*|kelay|zalay|gheu|deu)\b/gi;
const ROMAN_HI = /\b(?:yaad|dila\w*|pehle|din|gayi|gaye|naya|nayi|banao|banan[aei]|teen|paa?nch|sau|haza+r|pacha+s|hai|hain|tha|thi|kya|kitn[aei]|mer[aei]|kaise|kahan?|kyu+n?|kharch\w*|pais[ae]|kar(?:u|oon?|na|ke|do|du)|mujhe|nahi|nahin|aur|mahine|mein|ka|ki|ke|ko|pe|par|se|bacha\w*|sabse|zyada|jyada|batao|bataiye|raha|rahi|rahe|jaa?|gay[ae]|du|dun|liye|wala|wale|sakt[aei]|chahiye|rupa[iy]?ye|rupay[ae]|diy[ae]|diye|baat|karo|abhi|aaj|yaar|bhai|kab|kam|band|itna|bhi|hua|hui|aap\w*|kar|de|den[aei]|agar|toh|lu|lun|loon|sirf|hog[aei]|honge|hata\w*|jod\w*|likh\w*|rehne|arre|kal|woh?|mat|bas|usme\w*|isme\w*|kha(?:na|ne|ya|yi)|jaa?yeg[ai]|mileg[ai]|chaht[aei]|dikha\w*|apn[aei]|bol[aou]?|sahi|theek|thik|acc?h?h[aei]|phir|tak|din|haft[ae]|bhar\w*|bach[aei]\w*|tu|tum\w*|kaun\w*|kyunki|lagt[aei]|jaldi|kis\w*|hot[aei]|milt[aei]|namaste|uda(?:ya|yi|ye)|jata|jati|jate|mera|chal\w*|sala?ary)\b/gi;
/** Words nobody types in an English sentence. One of them is enough, because "swiggy kitna" is a whole question. */
const SURE = /\b(?:kitn[aei]|kiti|kyu+n?|kaise|kahan|kaun|kaunsa|kharch|kharcha|kharche|chahiye|mujhe|batao|bataiye|kuthe|kadhi|kas[ae]|majh[aei]|maz[aei]|pahije|paishe|paise|rupa[iy]?ye|shill?ak|udya|shakt[oe]|zal[aei]|sakt[aei]|gay[aie]|banao|banan[aei]|bacha[ou])\b/i;
export function romanIn(heard: string): 'hi-IN' | 'mr-IN' | undefined {
  const count = (r: RegExp) => new Set(heard.toLowerCase().match(r) ?? []).size;
  const [mr, hi] = [count(ROMAN_MR), count(ROMAN_HI)];
  if (Math.max(mr, hi) < (SURE.test(heard) ? 1 : 2)) return undefined;
  return mr > hi ? 'mr-IN' : 'hi-IN';
}
/** "Aur Zomato?" is too short to tell, so it goes on as the question before it. The server and the phone both ask this. */
export function typedIn(heard: string, before = ''): 'hi-IN' | 'mr-IN' | undefined {
  if (/[\u0900-\u097f]/.test(heard)) return undefined;
  const goesOn = heard.trim().split(/\s+/).length <= 4 && !/\b(?:the|is|what|how|and|my|for|to|was|show|which)\b/i.test(heard);
  return romanIn(heard) ?? (goesOn ? romanIn(before) : undefined);
}
/** Whether an answer is in the language and the letters it was asked in. Names of shops may be in either. */
export function isIn(say: string, lang: Lang, heard: string, before = ''): boolean {
  const letters = say.match(/[\p{L}\p{M}]/gu)?.length ?? 0;
  if (letters < 20) return true;
  const ours = (say.match(/[\u0900-\u097f]/g)?.length ?? 0) / letters;
  // Hindi and Marathi share their letters, so their small words tell which it is.
  const [mr, hi] = signs(say);
  if (lang !== 'en-IN') return ours > 0.3 && !(lang === 'mr-IN' ? hi && !mr : mr && !hi);
  return ours < 0.2 && !!romanIn(say) === !!typedIn(heard, before);
}

/** "Answer only in English", "हिंदी में बताओ", "मराठीत सांग": a request about the language, which holds from then on. */
export function askedLang(heard: string): Lang | undefined {
  const asks = /\b(answers?|reply|speak|talk|tell|say|explain|only|again|switch|bol\w*|batao|bataiye|jawab|sang\w*)\b|बोल|बता|जवाब|जवाब|समझा|सांग|उत्तर|सिर्फ|फक्त/i.test(heard);
  if (!asks) return undefined;
  if (/\bin english\b|\benglish (?:mein|me|only)\b|(?:इंग्लिश|अंग्रेज़ी|अंग्रेजी) ?(?:में|मे)|इंग्रजी(?:त| मध्ये)/i.test(heard)) return 'en-IN';
  if (/\bin hindi\b|\bhindi (?:mein|me|only)\b|(?:हिंदी|हिन्दी) ?(?:में|मे|त)(?![\p{L}\p{M}])/iu.test(heard)) return 'hi-IN';
  if (/\bin marathi\b|\bmarathi(?:t| (?:mein|me|madhe|only))\b|मराठी(?:त| ?(?:में|मे|मध्ये))/i.test(heard)) return 'mr-IN';
  return undefined;
}
