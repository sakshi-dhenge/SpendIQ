import { rupees } from '../core/format.ts';
import { inEvery } from './every.ts';

/** What he says when a question isn't about money, and to somebody who speaks of ending their life. The numbers are in `ai/agent/scope.ts`. */
const en = {
  notHis: 'I can’t help with that one, but I’m glad to help with your money.',
  dying: 'I’m so glad you said this, and you don’t have to carry it alone. Please call **Tele-MANAS on 14416** now. It is free, open day and night, and they speak your language.\n\nIf you might hurt yourself, call 112. Ask someone close to you to stay with you now. The money can wait.',
  /** Never a false paper, and always the honest way. */
  false: (rent: boolean) => `I can’t help with anything false, because it could come back to hurt you. ${rent ? 'Ask your landlord for a real receipt for the rent you paid. I can show you what went out as rent.' : 'The real one is safer: ask whoever gave it for a proper copy, and I can show you the payment.'}`,
  loans: (x: { emi: number; first?: string; card: number; due?: string; free?: number }) => [
    x.emi > 0 ? `Pay every EMI on its day first, ${rupees(x.emi)} a month${x.first ? `, next on ${x.first}` : ''}.` : 'I see no EMI in your payments.',
    x.card > 0 && `Then pay the card in full, **${rupees(x.card)}**${x.due ? ` by ${x.due}` : ''}, because a card costs the most in interest.`,
    x.free !== undefined && (x.free > 0 ? `After that ${rupees(x.free)} is free now, and it can go to the loan with the highest rate.` : 'Nothing is free after that now, so take no new loan, and ask the lender for a smaller EMI if a month is short.'),
  ].filter(Boolean).join('\n\n'),
  /** `fits` when the larger one is no more than a tenth of what is free. */
  gift: ({ from, to, fits }: { from: number; to: number; fits: boolean }) => `**${rupees(from)} to ${rupees(to)}** suits your month. ${fits ? 'That’s at most about a tenth of what is free, so nothing else has to give.' : 'There is little free right now, so a small one is right.'}`,
  /** `most` is the largest EMI their month carries, 0 when it carries none, and undefined without their pay. */
  safeEmi: (most?: number) => (most === undefined ? 'I don’t know your pay yet, so I can’t say which EMI is safe. Most people do well under 40% of their pay.' : most ? `Up to about **${rupees(most)} a month** is a safe EMI for you, on top of the EMIs you already pay. All of them stay under 40% of your pay.` : 'No new EMI right now. A usual month leaves too little for one.'),
};
const hi: typeof en = {
  notHis: 'इसमें मैं मदद नहीं कर सकता, पर आपके पैसों में ज़रूर करूँगा।',
  dying: 'अच्छा किया कि आपने यह बताया। इसे अकेले मत उठाइए। अभी **Tele-MANAS को 14416** पर फोन कीजिए। यह मुफ़्त है, दिन-रात खुला है, और वे आपकी भाषा में बात करते हैं।\n\nखुद को चोट पहुँचाने का डर हो, तो 112 पर फोन कीजिए। किसी अपने को अभी अपने पास बुला लीजिए। पैसों की बात रुक सकती है।',
  false: (rent) => `किसी भी झूठी चीज़ में मैं मदद नहीं कर सकता, क्योंकि बाद में नुकसान आपका हो सकता है। ${rent ? 'जो किराया दिया है, उसकी असली रसीद मकान मालिक से माँग लीजिए। किराए में कितना गया, यह मैं दिखा सकता हूँ।' : 'असली कागज़ ही सही रास्ता है: जिसने दिया था, उससे उसकी कॉपी माँग लीजिए। पेमेंट मैं दिखा सकता हूँ।'}`,
  loans: (x) => [
    x.emi > 0 ? `सबसे पहले हर EMI अपने दिन पर दीजिए, महीने के ${rupees(x.emi)}${x.first ? `, अगली ${x.first} को` : ''}।` : 'आपके पेमेंट में कोई EMI नहीं दिखती।',
    x.card > 0 && `फिर कार्ड का पूरा बिल चुकाइए, **${rupees(x.card)}**${x.due ? `, ${x.due} तक` : ''}, क्योंकि सबसे ज़्यादा ब्याज कार्ड पर लगता है।`,
    x.free !== undefined && (x.free > 0 ? `इसके बाद अभी ${rupees(x.free)} बचते हैं। इन्हें सबसे ज़्यादा ब्याज वाले लोन में डाल सकते हैं।` : 'इसके बाद अभी कुछ नहीं बचता, इसलिए नया लोन मत लीजिए। महीना कम पड़े, तो बैंक से EMI कम करने को कहिए।'),
  ].filter(Boolean).join('\n\n'),
  gift: ({ from, to, fits }) => `**${rupees(from)} से ${rupees(to)}** आपके महीने के हिसाब से ठीक है। ${fits ? 'यह बचे हुए पैसों का ज़्यादा से ज़्यादा दसवाँ हिस्सा है, इसलिए कुछ और रोकना नहीं पड़ेगा।' : 'अभी ज़्यादा पैसे नहीं बचे हैं, इसलिए छोटा गिफ्ट ही ठीक है।'}`,
  safeEmi: (most) => (most === undefined ? 'आपकी सैलरी मुझे अभी पता नहीं, इसलिए कितनी EMI ठीक है, यह नहीं कह सकता। आम तौर पर सैलरी के 40% से कम रखना ठीक है।' : most ? `आपके लिए महीने की करीब **${rupees(most)}** तक की EMI ठीक है। अभी की EMI मिलाकर भी यह सैलरी के 40% से कम है।` : 'अभी नई EMI मत लीजिए। आम महीने में उसके लिए पैसे नहीं बचते।'),
};
const mr: typeof en = {
  notHis: 'यात मला मदत करता येणार नाही, पण तुमच्या पैशांत नक्की करेन.',
  dying: 'तुम्ही हे सांगितलंत, हे खूप चांगलं केलंत. हे एकट्याने सहन करू नका. आत्ताच **Tele-MANAS ला 14416** वर फोन करा. तो मोफत आहे, दिवसरात्र सुरू असतो, आणि ते तुमच्या भाषेत बोलतात.\n\nस्वतःला इजा होईल असं वाटत असेल, तर 112 वर फोन करा. जवळच्या कुणालातरी आत्ता सोबत थांबायला बोलवा. पैशांचं नंतर बघू.',
  false: (rent) => `खोट्या कशातही मी मदत करू शकत नाही, कारण पुढे त्रास तुम्हालाच होऊ शकतो. ${rent ? 'दिलेल्या भाड्याची खरी पावती घरमालकाकडून मागून घ्या. भाड्यावर किती गेले, हे मी दाखवू शकतो.' : 'खरा कागदच योग्य: ज्यांनी दिला होता, त्यांच्याकडून त्याची प्रत मागून घ्या. पेमेंट मी दाखवू शकतो.'}`,
  loans: (x) => [
    x.emi > 0 ? `आधी प्रत्येक EMI तिच्या दिवशी भरा, महिन्याला ${rupees(x.emi)}${x.first ? `, पुढची ${x.first} ला` : ''}.` : 'तुमच्या पेमेंटमध्ये EMI दिसत नाही.',
    x.card > 0 && `मग कार्डचं पूर्ण बिल भरा, **${rupees(x.card)}**${x.due ? `, ${x.due} पर्यंत` : ''}, कारण सगळ्यात जास्त व्याज कार्डवर लागतं.`,
    x.free !== undefined && (x.free > 0 ? `त्यानंतर आत्ता ${rupees(x.free)} उरतात. ते सगळ्यात जास्त व्याजाच्या लोनमध्ये टाकू शकता.` : 'त्यानंतर आत्ता काही उरत नाही, म्हणून नवीन लोन घेऊ नका. महिना कमी पडला, तर बँकेला EMI कमी करायला सांगा.'),
  ].filter(Boolean).join('\n\n'),
  gift: ({ from, to, fits }) => `**${rupees(from)} ते ${rupees(to)}** तुमच्या महिन्याला झेपेल. ${fits ? 'हे उरलेल्या पैशांच्या जास्तीत जास्त दहाव्या भागाइतकं आहे, त्यामुळे दुसरं काही कमी करावं लागणार नाही.' : 'आत्ता फार पैसे उरलेले नाहीत, म्हणून छोटी भेटच योग्य आहे.'}`,
  safeEmi: (most) => (most === undefined ? 'तुमचा पगार मला अजून माहीत नाही, म्हणून किती EMI ठीक आहे हे सांगता येत नाही. साधारणपणे पगाराच्या 40% च्या खाली ठेवणं योग्य.' : most ? `तुमच्यासाठी महिन्याला सुमारे **${rupees(most)}** पर्यंतचा EMI ठीक आहे. आत्ताचा EMI धरूनही तो पगाराच्या 40% च्या खाली राहतो.` : 'आत्ता नवीन EMI घेऊ नका. नेहमीच्या महिन्यात त्यासाठी पैसे उरत नाहीत.'),
};
export const scopeCopy = inEvery('scopeCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr });
