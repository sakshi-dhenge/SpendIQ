import { type Answer, MOST, type Sheet } from '../brain/forAI.ts';

type Way = Sheet['ways'][number];
type Say = { evening: string; late: string; orders: string; cabs: string; plan: string; twice: string; other: string };
const WORDS: Record<Sheet['lang'], Say> = {
  'en-IN': {
    evening: 'Most orders on {it} come in the evening. Have dinner sorted on two of those days.',
    late: 'Most orders on {it} come late at night. Keep something ready at home for two of those nights.',
    orders: 'Pick two days to eat at home before you open {it}.',
    cabs: 'Pick two trips you know about in advance, and take the metro.',
    plan: 'If you can’t remember opening {it} this month, let it go before it renews.',
    twice: 'Keep the one you open most, and let {it} go.',
    other: '{it} is worth a look this month.',
  },
  'hi-IN': {
    evening: '{it} पर ज़्यादातर ऑर्डर शाम को होते हैं। उनमें से दो दिन रात का खाना पहले से तय रखें।',
    late: '{it} पर ज़्यादातर ऑर्डर देर रात होते हैं। दो रातों के लिए घर पर कुछ तैयार रखें।',
    orders: '{it} खोलने से पहले दो दिन घर पर खाना तय कर लें।',
    cabs: 'जो दो सफ़र पहले से पता हों, उनके लिए मेट्रो लें।',
    plan: 'इस महीने {it} खोलना याद न आए, तो रिन्यू होने से पहले बंद कर दें।',
    twice: 'जो ज़्यादा खोलते हैं वही रखें, और {it} बंद कर दें।',
    other: '{it} इस महीने देखने लायक है।',
  },
  'mr-IN': {
    evening: '{it} वरच्या बहुतेक ऑर्डर संध्याकाळी होतात. त्यातले दोन दिवस रात्रीचं जेवण आधीच ठरवून ठेवा.',
    late: '{it} वरच्या बहुतेक ऑर्डर उशिरा रात्री होतात. दोन रात्रींसाठी घरी काहीतरी तयार ठेवा.',
    orders: '{it} उघडण्याआधी दोन दिवस घरी जेवायचं ठरवा.',
    cabs: 'जे दोन प्रवास आधीच माहीत असतील, त्यांच्यासाठी मेट्रो घ्या.',
    plan: 'या महिन्यात {it} उघडल्याचं आठवत नसेल, तर रिन्यू होण्याआधी बंद करा.',
    twice: 'जे जास्त उघडता तेच ठेवा, आणि {it} बंद करा.',
    other: '{it} या महिन्यात एकदा बघण्यासारखं आहे.',
  },
};

function lineFor(s: Sheet, w: Way): string | undefined {
  const say = WORDS[s.lang];
  if (w.kind === 'cabs') return say.cabs;
  if (!w.about) return undefined;
  const hours = s.places.find((p) => p.tag === w.about)?.hours;
  const line = w.kind === 'orders' ? (hours === 'evening' ? say.evening : hours === 'late_night' ? say.late : say.orders)
    : w.kind === 'plan' ? say.plan : w.kind === 'twice' ? say.twice : say.other;
  return line.replace('{it}', `{${w.about}}`);
}

/** Without a key: set sentences that use the sheet the way a model would, what can't wait first. The same sheet always gives the same tips. */
export function sampleTips(s: Sheet): Answer {
  const ways = s.ways.map((w, i) => ({ w, i, say: lineFor(s, w) })).filter((x) => x.say)
    .sort((a, b) => Number(!!b.w.soon) - Number(!!a.w.soon) || (b.w.saves?.share ?? 0) - (a.w.saves?.share ?? 0) || a.i - b.i);
  return { ways: ways.slice(0, MOST.picks).map(({ w, say }) => ({ way: w.tag, say: say! })), sample: true };
}
