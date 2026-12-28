import { count, rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';

/** What the voice is called. She speaks as a warm young woman, with respect. The name stands only here. */
export const VOICE_NAME = 'Savvy';

/** What stands on the talk screen around an answer. The answers themselves are in `screen.ts`. */
const en = {
  /** For days and parts of the day, where the name leads and not the amount. `lead` is what the money was: "on food this month". */
  most: (part: string, all: string, lead: string) => `the most: ${part} of the ${all} ${lead}`,
  /** "Fridays", as something that comes back. */
  weekday: (day: string) => `${day}s`,
  often: (now: number, before: number) => `${now === 1 ? 'Once' : now ? `${now} times` : 'Not at all'}, ${before ? `it was\u00a0${before === 1 ? 'once' : before}` : 'and not before'}`,
  than: (n: number, more: boolean) => `${rupees(n)} ${more ? 'more' : 'less'}`,
  timesThan: (n: number, more: boolean) => `${n} ${more ? 'more' : 'fewer'}`,
  payments: (n: number) => count(n, 'payment'),
  more: (n: number) => `Show ${n} more`,
  noTime: 'No time',
  soFar: (what: string) => `${what} so far`,
  /** Of a charge that comes back. */
  next: (day: string) => `Next on ${day}`,
  wasBefore: (amount: string) => `Was ${amount} before`,
  /** Why something looks odd. `was` is what it used to be. */
  odd: {
    double: () => 'Paid twice, close together', price_up: (was: string) => `Went up from ${was}`, fees: () => 'Charges and interest',
    unusual: (was: string) => `Usually about ${was} there`, first_large: () => 'First time, and a large one',
  },
  days: { weekdays: 'Weekdays', weekends: 'Weekends' },
  /** For someone who can't see the blocks. */
  picture: (n: number, each: number) => `${count(n, 'payment')}, drawn as blocks as big as each cost.${each > 1 ? ` One block stands for up to ${each} payments.` : ''}`,
  back: (what: string) => `Go back to ${what}`,
  listening: `${VOICE_NAME} is listening`,
  /** Over the microphone while it is open. It stays open until they tap. */
  tapWhenDone: 'Tap when you’re done',
  /** The recording never reached whoever writes it down. */
  noLine: 'The connection dropped. Try again, or type it.',
  noted: 'I’ll remember this',
  /** What she calls the opening of a conversation she began herself. */
  began: `${VOICE_NAME} noticed`,
  chats: {
    title: 'Chats', old: 'Earlier chats', fresh: 'New chat', today: 'Today', yesterday: 'Yesterday',
    questions: (n: number, at: string) => `${count(n, 'question')}, ${at}`,
    none: 'Nothing here yet', noneNote: 'What you ask stays here, so you can come back to it.',
    where: 'Your chats stay on this phone.', clear: 'Clear all', cleared: 'Chats cleared',
    again: (q: string) => `Show the payments again: ${q}`,
  },
  /** On the button of something that is ready. The last tap is theirs. */
  tap: { share: 'Send it', remind: 'Add to calendar' },
  from: 'From',
  /** The sheet behind her sentence: who did what. */
  how: {
    title: 'How I got this', open: 'How I got this',
    heard: ['Wrote down what you said', 'Sarvam Saaras'], chose: ['Chose what to look at', 'Sarvam 105B'], said: ['Said it aloud', 'Sarvam Bulbul'],
    test: 'A test model on this computer, in Sarvam’s place',
    alone: 'Your phone read the question and answered it alone.',
    here: 'Worked out on your phone', took: (s: string) => `${s} seconds`,
    own: ['Said by your phone’s own voice', 'So your balance never leaves it'],
    stays: 'Names, numbers, balances and pay stayed here.', sees: 'See what AI gets',
  },
  undo: 'Undo', undone: 'Taken back',
  ai: { title: 'Sarvam’s AI hears you and sees your payments.', note: 'Your name, number and people you paid stay here. What you say aloud goes to Sarvam to be written down.', on: 'Turn on', off: 'Not now' },
};
type Copy = typeof en;
const hi: Copy = {
  most: (part, all, lead) => `सबसे ज़्यादा: ${lead} ${all} में से ${part}`,
  weekday: (day) => day,
  often: (now, before) => `${now ? `${now} बार` : 'एक बार भी नहीं'}, पहले ${before ? `${before} बार` : 'कभी नहीं'}`,
  than: (n, more) => `${rupees(n)} ${more ? 'ज़्यादा' : 'कम'}`,
  timesThan: (n, more) => `${n} ${more ? 'ज़्यादा' : 'कम'}`,
  payments: (n) => `${n} पेमेंट`,
  more: (n) => `${n} और दिखाएँ`,
  noTime: 'पता नहीं',
  soFar: (what) => `अब तक ${what}`,
  next: (day) => `अगला ${day} को`,
  wasBefore: (amount) => `पहले ${amount} था`,
  odd: {
    double: () => 'थोड़ी ही देर में दो बार', price_up: (was) => `पहले ${was} था, अब बढ़ गया`, fees: () => 'चार्ज और ब्याज',
    unusual: (was) => `यहाँ आमतौर पर ${was} के आसपास`, first_large: () => 'पहली बार, और बड़ी रकम',
  },
  days: { weekdays: 'सोम-शुक्र', weekends: 'वीकेंड' },
  picture: (n, each) => `${n} पेमेंट, हर एक का खाना उतना बड़ा जितनी रकम।${each > 1 ? ` एक खाने में ${each} तक पेमेंट हैं।` : ''}`,
  back: (what) => `${what} पर वापस जाएँ`,
  listening: `${VOICE_NAME} सुन रही है`,
  tapWhenDone: 'बोल लेने के बाद टैप करें',
  noLine: 'अभी कनेक्शन नहीं मिला। फिर से बोलें, या लिख दें।',
  noted: 'यह मुझे याद रहेगा',
  began: `${VOICE_NAME} ने देखा`,
  chats: {
    title: 'बातचीत', old: 'पहले की बातचीत', fresh: 'नई बातचीत', today: 'आज', yesterday: 'कल',
    questions: (n, at) => `${n} सवाल, ${at}`,
    none: 'अभी यहाँ कुछ नहीं है', noneNote: 'आप जो पूछेंगे, वह यहाँ रहेगा। जब चाहें, वापस देखिए।',
    where: 'आपकी बातचीत इसी फ़ोन में रहती है।', clear: 'सब हटाएँ', cleared: 'बातचीत हट गई',
    again: (q) => `पेमेंट फिर दिखाएँ: ${q}`,
  },
  tap: { share: 'भेजें', remind: 'कैलेंडर में जोड़ें' },
  from: 'यहाँ से',
  how: {
    title: 'यह जवाब कैसे आया', open: 'यह जवाब कैसे आया',
    heard: ['आपकी बात लिखी', 'Sarvam Saaras'], chose: ['क्या देखना है, यह चुना', 'Sarvam 105B'], said: ['बोलकर सुनाया', 'Sarvam Bulbul'],
    test: 'इस कंप्यूटर का टेस्ट मॉडल, Sarvam की जगह',
    alone: 'आपके फ़ोन ने ही सवाल पढ़ा और जवाब दिया।',
    here: 'आपके फ़ोन पर हिसाब हुआ', took: (s) => `${s} सेकंड`,
    own: ['फ़ोन की अपनी आवाज़ में सुनाया', 'ताकि आपका बैलेंस फ़ोन से बाहर न जाए'],
    stays: 'नाम, नंबर, बैलेंस और सैलरी यहीं रहे।', sees: 'देखें AI को क्या मिलता है',
  },
  undo: 'वापस लें', undone: 'वापस ले लिया',
  ai: { title: 'Sarvam का AI आपकी बात सुनेगा और आपके पेमेंट देखेगा।', note: 'आपका नाम, नंबर और जिन लोगों को पैसे दिए, उनके नाम यहीं रहते हैं। आप जो बोलते हैं, वह लिखे जाने के लिए Sarvam को जाता है।', on: 'चालू करें', off: 'अभी नहीं' },
};
const mr: Copy = {
  most: (part, all, lead) => `सगळ्यात जास्त: ${lead} ${all} पैकी ${part}`,
  weekday: (day) => day,
  often: (now, before) => { const t = (n: number) => (n === 1 ? 'एकदा' : n ? `${n} वेळा` : 'एकदाही नाही'); return `${t(now)}, आधी ${t(before)}`; },
  than: (n, more) => `${rupees(n)} ${more ? 'जास्त' : 'कमी'}`,
  timesThan: (n, more) => `${n} ${more ? 'जास्त' : 'कमी'}`,
  payments: (n) => `${n} ${n === 1 ? 'पेमेंट' : 'पेमेंट्स'}`,
  more: (n) => `आणखी ${n} दाखवा`,
  noTime: 'माहीत नाही',
  soFar: (what) => `आतापर्यंत ${what}`,
  next: (day) => `पुढचं ${day} ला`,
  wasBefore: (amount) => `आधी ${amount} होतं`,
  odd: {
    double: () => 'थोड्याच वेळात दोनदा', price_up: (was) => `आधी ${was}, आता वाढलं`, fees: () => 'चार्जेस आणि व्याज',
    unusual: (was) => `इथे सहसा ${was} च्या आसपास`, first_large: () => 'पहिल्यांदाच, आणि मोठी रक्कम',
  },
  days: { weekdays: 'सोम-शुक्र', weekends: 'वीकेंड' },
  picture: (n, each) => `${n} ${n === 1 ? 'पेमेंट' : 'पेमेंट्स'}, प्रत्येकाचा चौकोन रकमेएवढा मोठा.${each > 1 ? ` एका चौकोनात ${each} पर्यंत पेमेंट्स आहेत.` : ''}`,
  back: (what) => `${what} वर परत जा`,
  listening: `${VOICE_NAME} ऐकते आहे`,
  tapWhenDone: 'बोलून झालं की टॅप करा',
  noLine: 'आत्ता कनेक्शन मिळालं नाही. पुन्हा बोला, किंवा लिहा.',
  noted: 'हे माझ्या लक्षात राहील',
  began: `${VOICE_NAME} ला दिसलं`,
  chats: {
    title: 'गप्पा', old: 'आधीच्या गप्पा', fresh: 'नवीन गप्पा', today: 'आज', yesterday: 'काल',
    questions: (n, at) => `${n} प्रश्न, ${at}`,
    none: 'इथे अजून काही नाही', noneNote: 'तुम्ही जे विचाराल ते इथे राहील. हवं तेव्हा पुन्हा बघा.',
    where: 'तुमच्या गप्पा याच फोनमध्ये राहतात.', clear: 'सगळं काढा', cleared: 'गप्पा काढल्या',
    again: (q) => `पेमेंट्स पुन्हा दाखवा: ${q}`,
  },
  tap: { share: 'पाठवा', remind: 'कॅलेंडरमध्ये जोडा' },
  from: 'इथून',
  how: {
    title: 'हे उत्तर कसं आलं', open: 'हे उत्तर कसं आलं',
    heard: ['तुमचं बोलणं लिहून घेतलं', 'Sarvam Saaras'], chose: ['काय बघायचं ते ठरवलं', 'Sarvam 105B'], said: ['बोलून सांगितलं', 'Sarvam Bulbul'],
    test: 'या कॉम्प्युटरवरचं टेस्ट मॉडेल, Sarvam च्या जागी',
    alone: 'तुमच्या फोननेच प्रश्न वाचला आणि उत्तर दिलं.',
    here: 'हिशोब तुमच्या फोनवर झाला', took: (s) => `${s} सेकंद`,
    own: ['फोनच्या स्वतःच्या आवाजात सांगितलं', 'म्हणजे तुमचा बॅलन्स फोनबाहेर जात नाही'],
    stays: 'नावं, नंबर, बॅलन्स आणि पगार इथेच राहिले.', sees: 'AI ला काय मिळतं ते बघा',
  },
  undo: 'मागे घ्या', undone: 'मागे घेतलं',
  ai: { title: 'Sarvam चं AI तुमचं बोलणं ऐकेल आणि तुमची पेमेंट्स पाहील.', note: 'तुमचं नाव, नंबर आणि ज्यांना पैसे दिले त्यांची नावं इथेच राहतात. तुम्ही जे बोलता ते लिहून घ्यायला Sarvam कडे जातं.', on: 'सुरू करा', off: 'आत्ता नको' },
};
export const talkCopy: Record<Lang, Copy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };
