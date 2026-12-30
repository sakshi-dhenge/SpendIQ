import { count, rupees } from '../core/format.ts';
import { inEvery } from './every.ts';

/** What the voice is called. He speaks as a warm, wise man, with respect. The name stands only here. */
export const VOICE_NAME = 'Chanakya';
/** The same name as somebody says it in Hindi or Marathi. */
export const VOICE_NAMES = [VOICE_NAME, 'चाणक्य'];

/** What stands on the talk screen around an answer. The answers themselves are in `screen.ts`. */
const en = {
  /** How many payments there were, and how many before. */
  often: (now: number, before: number) => `${now ? count(now, 'payment') : 'No payments'}, ${before || 'none'} before`,
  than: (n: number, more: boolean) => `${rupees(n)} ${more ? 'more' : 'less'}`,
  timesThan: (n: number, more: boolean) => `${n} ${more ? 'more' : 'fewer'}`,
  payments: (n: number) => count(n, 'payment'),
  more: (n: number) => `Show ${n} more`,
  /** The last row of a few payments, which opens all of them. */
  all: (n: number) => `All ${n} payments`,
  /** Over what made two amounts differ. */
  changed: 'What changed',
  ask: `Ask ${VOICE_NAME}`, stop: 'Stop', aloud: 'Read it aloud', /** Under an answer of the phone, while AI is off. */ alone: 'Answered on this phone. Sarvam is off.', latest: 'Go to the latest answer',
  /** The first line of an empty chat. Compared with the same days of the month before. */
  hello: { title: 'Ask me anything', lighter: (n: number, month: string) => `You’ve spent **${rupees(n)} less** than by this day in ${month}.`, heavier: (n: number, month: string) => `You’ve spent **${rupees(n)} more** than by this day in ${month}.`, left: (n: number) => `You have **${rupees(n)}** left to spend this month.` },
  /** The line under an answer: what it rests on. */
  proof: { from: (what: string) => `From ${what}`, bank: 'your bank and cards', noticed: 'what I know about you', sum: 'The sum', pages: 'Pages read', none: 'This came from general knowledge, not from your payments.' },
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
  listening: `${VOICE_NAME} is listening`,
  /** Over the microphone while it is open. It stays open until they tap. */
  tapWhenDone: 'Tap when you’re done',
  /** Nothing new for some seconds. */
  slow: 'This is taking longer than usual. I’m still on it.',
  /** What they said is recorded and wasn’t written down: no connection, something on our side, or today’s limit is used up. */
  unheard: {
    lost: 'I couldn’t connect. Check your internet, then tap here to send what you said.',
    busy: 'The problem is on my side. In a minute, tap here to send what you said.',
    limit: 'I’ve reached today’s limit for listening. You can still type your question.',
  },
  /** The same where the recording isn’t kept, on a card with a field right under it. */
  noLine: 'I can’t listen right now. You can type it here.',
  /** Android gives the microphone to a call alone. */
  taken: 'Another app is using the microphone, probably a call. Ask me again when it ends, or type here.',
  /** They stopped it while it was being written down. */
  resend: 'Tap here to send what you said.',
  /** Of a month that isn't over: what is likely still to come. */
  likely: (n: number) => `about ${rupees(n)} more`,
  /** What he calls the opening of a conversation he began himself. */
  began: `${VOICE_NAME} noticed`,
  chats: {
    title: 'Chats', old: 'Earlier chats', fresh: 'New chat', today: 'Today', yesterday: 'Yesterday',
    none: 'Nothing here yet', noneNote: 'What you ask stays here, so you can come back to it.',
    where: 'Your chats are saved only on this phone.', clear: 'Clear all', cleared: 'Chats cleared',
  },
  /** On the button of something that is ready. The last tap is theirs. */
  tap: { share: 'Send it', remind: 'Add to calendar' },
  /** The sheet behind his sentence: who did what. */
  how: {
    title: 'How I got this', open: 'How I got this',
    heard: ['Wrote down what you said', 'Sarvam Saaras'], chose: ['Chose what to look at', 'Sarvam 105B'], said: ['Said it aloud', 'Sarvam Bulbul'],
    test: 'A test model on this computer, in Sarvam’s place',
    alone: 'Your phone read the question and answered it alone.',
    here: 'Worked out on your phone', took: (s: string) => `${s} seconds`,
    stays: 'People’s names, phone numbers and account numbers stayed here, unless you said one aloud.', sees: 'See what AI gets',
    /** The public demo has no server, so this says what Sarvam would do for the question just asked, and that it hasn't. */
    sarvam: {
      open: 'How Sarvam does this', note: 'This demo has no server, so your phone answered alone and Sarvam was not called. With Sarvam on, the same question goes like this.',
      heard: 'Saaras v4 writes down what you say', mixed: 'Eleven languages, also mixed in one sentence', chose: 'Sarvam 105B chooses what to look at', tools: (names: string) => `Tools: ${names}`, knows: 'It knows this one, so it needs no tool',
      phone: 'Your phone works out every amount', said: 'Bulbul v4 says it aloud',
    },
  },
  undo: 'Undo', undone: 'Taken back',
  ai: { title: 'Sarvam’s AI hears you and sees your payments.', note: 'It gets shops, dates and amounts, and your balance and pay when a question needs them. Names, phone numbers and account numbers stay here, unless you say them aloud. Once a day I also look for patterns in what you spent.', on: 'Turn on', off: 'Not now',
    /** In an invented month. What they say and type is still their own. */
    sample: { title: 'Sarvam’s AI will see these payments.', note: 'The person and the payments are invented. Your question goes to Sarvam, and the recording if you speak. Once a day I also look for patterns in what was spent.' } },
};
type Copy = typeof en;
const hi: Copy = {
  often: (now, before) => `${now ? `${now} पेमेंट` : 'कोई पेमेंट नहीं'}, पहले ${before || 'कोई नहीं'}`,
  than: (n, more) => `${rupees(n)} ${more ? 'ज़्यादा' : 'कम'}`,
  timesThan: (n, more) => `${n} ${more ? 'ज़्यादा' : 'कम'}`,
  payments: (n) => `${n} पेमेंट`,
  more: (n) => `${n} और दिखाएँ`,
  all: (n) => `सभी ${n} पेमेंट`,
  changed: 'क्या बदला',
  ask: `${VOICE_NAME} से पूछें`, stop: 'रोकें', aloud: 'पढ़कर सुनाएँ', alone: 'जवाब इसी फ़ोन ने दिया। Sarvam बंद है।', latest: 'सबसे नए जवाब पर जाएँ',
  hello: { title: 'कुछ भी पूछिए', lighter: (n, month) => `${month} में इस दिन तक जितना खर्च था, उससे अब तक **${rupees(n)} कम** है।`, heavier: (n, month) => `${month} में इस दिन तक जितना खर्च था, उससे अब तक **${rupees(n)} ज़्यादा** है।`, left: (n) => `इस महीने खर्च के लिए **${rupees(n)}** बाकी हैं।` },
  proof: { from: (what) => `${what} से`, bank: 'आपके बैंक और कार्ड', noticed: 'आपके बारे में जो मुझे पता है', sum: 'हिसाब', pages: 'जो पेज पढ़े', none: 'यह आम जानकारी है, आपके पेमेंट से नहीं।' },
  noTime: 'पता नहीं',
  soFar: (what) => `अब तक ${what}`,
  next: (day) => `अगला ${day} को`,
  wasBefore: (amount) => `पहले ${amount} था`,
  odd: {
    double: () => 'थोड़ी ही देर में दो बार', price_up: (was) => `पहले ${was} था, अब बढ़ गया`, fees: () => 'चार्ज और ब्याज',
    unusual: (was) => `यहाँ आमतौर पर ${was} के आसपास`, first_large: () => 'पहली बार, और बड़ी रकम',
  },
  days: { weekdays: 'सोम-शुक्र', weekends: 'वीकेंड' },
  listening: `${VOICE_NAME} सुन रहा है`,
  tapWhenDone: 'बोल लेने के बाद टैप करें',
  slow: 'इस बार थोड़ा ज़्यादा समय लग रहा है। मैं देख रहा हूँ।',
  unheard: {
    lost: 'कनेक्ट नहीं हो पाया। इंटरनेट देख लीजिए, फिर यहाँ टैप करके अपनी बात भेजिए।',
    busy: 'दिक्कत मेरी तरफ़ है। एक मिनट बाद यहाँ टैप करके अपनी बात भेजिए।',
    limit: 'आज बोलकर पूछने की लिमिट पूरी हो गई। आप अब भी लिखकर पूछ सकते हैं।',
  },
  noLine: 'अभी सुन नहीं पा रहा। यहाँ लिख सकते हैं।',
  taken: 'माइक अभी किसी और ऐप के पास है, शायद कॉल चल रही है। कॉल के बाद फिर पूछिए या यहाँ लिख दीजिए।',
  resend: 'यहाँ टैप करके अपनी बात भेजिए।',
  likely: (n) => `करीब ${rupees(n)} और`,
  began: `${VOICE_NAME} ने देखा`,
  chats: {
    title: 'बातचीत', old: 'पहले की बातचीत', fresh: 'नई बातचीत', today: 'आज', yesterday: 'कल',
    none: 'अभी यहाँ कुछ नहीं है', noneNote: 'आपके सवाल यहाँ रहेंगे। जब चाहें, वापस देखिए।',
    where: 'आपकी बातचीत सिर्फ़ इसी फ़ोन में सेव है।', clear: 'सब हटाएँ', cleared: 'बातचीत हट गई',
  },
  tap: { share: 'भेजें', remind: 'कैलेंडर में जोड़ें' },
  how: {
    title: 'यह जवाब कैसे आया', open: 'यह जवाब कैसे आया',
    heard: ['आपकी बात लिखी', 'Sarvam Saaras'], chose: ['क्या देखना है, यह चुना', 'Sarvam 105B'], said: ['बोलकर सुनाया', 'Sarvam Bulbul'],
    test: 'इस कंप्यूटर का टेस्ट मॉडल, Sarvam की जगह',
    alone: 'आपके फ़ोन ने ही सवाल पढ़ा और जवाब दिया।',
    here: 'आपके फ़ोन पर हिसाब हुआ', took: (s) => `${s} सेकंड`,
    stays: 'लोगों के नाम, फ़ोन नंबर और खाते के नंबर यहीं रहे।', sees: 'देखें AI को क्या मिलता है',
    sarvam: {
      open: 'Sarvam यह कैसे करता है', note: 'इस डेमो में सर्वर नहीं है, इसलिए आपके फ़ोन ने अकेले जवाब दिया और Sarvam को नहीं बुलाया गया। Sarvam चालू हो, तो यही सवाल ऐसे जाता है।',
      heard: 'Saaras v4 आपकी बात लिखता है', mixed: 'ग्यारह भाषाएँ, एक ही वाक्य में मिली हुई भी', chose: 'Sarvam 105B चुनता है कि क्या देखना है', tools: (names) => `टूल: ${names}`, knows: 'यह उसे पता है, इसलिए टूल नहीं चाहिए',
      phone: 'हर रकम का हिसाब आपका फ़ोन करता है', said: 'Bulbul v4 बोलकर सुनाता है',
    },
  },
  undo: 'वापस लें', undone: 'वापस ले लिया',
  ai: { title: 'Sarvam का AI आपकी बात सुनेगा और आपके पेमेंट देखेगा।', note: 'दुकानें, तारीख़ें और रकम जाती हैं, और सवाल के लिए ज़रूरी हो तो बैलेंस और सैलरी भी। लोगों के नाम, फ़ोन नंबर और खाते के नंबर यहीं रहते हैं, जब तक आप उन्हें बोलकर न बताएँ। दिन में एक बार यह भी देखता हूँ कि पैसे कहाँ और कब जाते हैं।', on: 'चालू करें', off: 'अभी नहीं',
    sample: { title: 'Sarvam का AI ये पेमेंट देखेगा।', note: 'यह व्यक्ति और ये पेमेंट काल्पनिक हैं। आपका सवाल Sarvam को जाता है, और बोलकर पूछें तो रिकॉर्डिंग भी। दिन में एक बार यह भी देखता हूँ कि पैसे कहाँ और कब गए।' } },
};
const mr: Copy = {
  often: (now, before) => `${now ? `${now} ${now === 1 ? 'पेमेंट' : 'पेमेंट्स'}` : 'एकही पेमेंट नाही'}, आधी ${before || 'एकही नाही'}`,
  than: (n, more) => `${rupees(n)} ${more ? 'जास्त' : 'कमी'}`,
  timesThan: (n, more) => `${n} ${more ? 'जास्त' : 'कमी'}`,
  payments: (n) => `${n} ${n === 1 ? 'पेमेंट' : 'पेमेंट्स'}`,
  more: (n) => `आणखी ${n} दाखवा`,
  all: (n) => `सर्व ${n} पेमेंट्स`,
  changed: 'काय बदललं',
  ask: `${VOICE_NAME} ला विचारा`, stop: 'थांबवा', aloud: 'वाचून दाखवा', alone: 'उत्तर याच फोनने दिलं. Sarvam बंद आहे.', latest: 'सगळ्यात नव्या उत्तराकडे जा',
  hello: { title: 'काहीही विचारा', lighter: (n, month) => `${month} मध्ये या दिवसापर्यंत झालेल्या खर्चापेक्षा आत्ता **${rupees(n)} कमी** खर्च झाला आहे.`, heavier: (n, month) => `${month} मध्ये या दिवसापर्यंत झालेल्या खर्चापेक्षा आत्ता **${rupees(n)} जास्त** खर्च झाला आहे.`, left: (n) => `या महिन्यात खर्चासाठी **${rupees(n)}** बाकी आहेत.` },
  proof: { from: (what) => `${what} यावरून`, bank: 'तुमची बँक आणि कार्ड', noticed: 'तुमच्याबद्दल मला जे माहीत आहे', sum: 'हिशोब', pages: 'वाचलेली पानं', none: 'ही सर्वसाधारण माहिती आहे, तुमच्या पेमेंट्सवरून नाही.' },
  noTime: 'माहीत नाही',
  soFar: (what) => `आतापर्यंत ${what}`,
  next: (day) => `पुढचं ${day} ला`,
  wasBefore: (amount) => `आधी ${amount} होतं`,
  odd: {
    double: () => 'थोड्याच वेळात दोनदा', price_up: (was) => `आधी ${was}, आता वाढलं`, fees: () => 'चार्जेस आणि व्याज',
    unusual: (was) => `इथे सहसा ${was} च्या आसपास`, first_large: () => 'पहिल्यांदाच, आणि मोठी रक्कम',
  },
  days: { weekdays: 'सोम-शुक्र', weekends: 'वीकेंड' },
  listening: `${VOICE_NAME} ऐकतो आहे`,
  tapWhenDone: 'बोलून झालं की टॅप करा',
  slow: 'नेहमीपेक्षा थोडा जास्त वेळ लागतोय. मी बघतो आहे.',
  unheard: {
    lost: 'कनेक्ट होता आलं नाही. इंटरनेट तपासा आणि मग इथे टॅप करून तुमचं बोलणं पाठवा.',
    busy: 'अडचण माझ्या बाजूला आहे. एका मिनिटाने इथे टॅप करून तुमचं बोलणं पाठवा.',
    limit: 'आजची बोलून विचारण्याची लिमिट संपली. तुम्ही अजूनही लिहून विचारू शकता.',
  },
  noLine: 'आत्ता ऐकता येत नाही. इथे लिहिता येईल.',
  taken: 'मायक्रोफोन सध्या दुसऱ्या ॲपकडे आहे, बहुतेक कॉल सुरू आहे. कॉल संपल्यावर पुन्हा विचारा किंवा इथे लिहा.',
  resend: 'इथे टॅप करून तुमचं बोलणं पाठवा.',
  likely: (n) => `साधारण ${rupees(n)} आणखी`,
  began: `${VOICE_NAME} ला दिसलं`,
  chats: {
    title: 'चॅट्स', old: 'आधीचे चॅट्स', fresh: 'नवीन चॅट', today: 'आज', yesterday: 'काल',
    none: 'इथे अजून काही नाही', noneNote: 'तुम्ही जे विचाराल ते इथे राहील. हवं तेव्हा पुन्हा बघा.',
    where: 'तुमचे चॅट्स फक्त याच फोनमध्ये सेव्ह आहेत.', clear: 'सगळं काढा', cleared: 'चॅट्स काढले',
  },
  tap: { share: 'पाठवा', remind: 'कॅलेंडरमध्ये जोडा' },
  how: {
    title: 'हे उत्तर कसं आलं', open: 'हे उत्तर कसं आलं',
    heard: ['तुमचं बोलणं लिहून घेतलं', 'Sarvam Saaras'], chose: ['काय बघायचं ते ठरवलं', 'Sarvam 105B'], said: ['बोलून सांगितलं', 'Sarvam Bulbul'],
    test: 'या कॉम्प्युटरवरचं टेस्ट मॉडेल, Sarvam च्या जागी',
    alone: 'तुमच्या फोननेच प्रश्न वाचला आणि उत्तर दिलं.',
    here: 'हिशोब तुमच्या फोनवर झाला', took: (s) => `${s} सेकंद`,
    stays: 'लोकांची नावं, फोन नंबर आणि खात्याचे नंबर इथेच राहिले.', sees: 'AI ला काय मिळतं ते बघा',
    sarvam: {
      open: 'Sarvam हे कसं करतं', note: 'या डेमोमध्ये सर्व्हर नाही, म्हणून तुमच्या फोनने एकट्याने उत्तर दिलं आणि Sarvam ला बोलावलं नाही. Sarvam सुरू असेल तर हाच प्रश्न असा जातो.',
      heard: 'Saaras v4 तुमचं बोलणं लिहून घेतं', mixed: 'अकरा भाषा, एकाच वाक्यात मिसळलेल्या असल्या तरी', chose: 'Sarvam 105B काय बघायचं ते ठरवतं', tools: (names) => `टूल्स: ${names}`, knows: 'हे त्याला माहीत आहे, म्हणून टूल लागत नाही',
      phone: 'प्रत्येक रकमेचा हिशोब तुमचा फोन करतो', said: 'Bulbul v4 ते बोलून सांगतं',
    },
  },
  undo: 'मागे घ्या', undone: 'मागे घेतलं',
  ai: { title: 'Sarvam चं AI तुमचं बोलणं ऐकेल आणि तुमची पेमेंट्स पाहील.', note: 'दुकानं, तारखा आणि रकमा जातात, आणि प्रश्नासाठी गरज असेल तर बॅलन्स आणि पगारही. लोकांची नावं, फोन नंबर आणि खात्याचे नंबर इथेच राहतात, जोपर्यंत तुम्ही ते बोलून सांगत नाही. दिवसातून एकदा पैसे कुठे आणि कधी जातात तेही बघतो.', on: 'सुरू करा', off: 'आत्ता नको',
    sample: { title: 'Sarvam चं AI ही पेमेंट्स पाहील.', note: 'ही व्यक्ती आणि ही पेमेंट्स काल्पनिक आहेत. तुमचा प्रश्न Sarvam कडे जातो, आणि बोलून विचारलं तर रेकॉर्डिंगही. दिवसातून एकदा पैसे कुठे आणि कधी गेले तेही बघतो.' } },
};
export const talkCopy = inEvery<Copy>('talkCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr });

/** Under the first questions, and under how an answer was made. The whole of it is in docs/TERMS.md. */
export const termsCopy = inEvery<string>('termsCopy', {
  'en-IN': 'General information, not investment advice.', 'hi-IN': 'यह सामान्य जानकारी है, निवेश की सलाह नहीं।', 'mr-IN': 'ही सर्वसाधारण माहिती आहे, गुंतवणुकीचा सल्ला नाही.',
});
