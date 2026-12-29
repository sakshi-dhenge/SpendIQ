import { inEvery } from './every.ts';

/**
 * Money words people ask about most, explained without the AI. No rate is given, because rates change, and nothing here is a
 * tip to buy something.
 */
export type Word = 'sip_or_fd' | 'sip' | 'fd' | 'fund' | 'cushion' | 'score' | 'emi' | 'inflation' | 'minimum' | 'term' | 'card_or_upi';
const en: Record<Word, string> = {
  sip_or_fd: '**By when you need it.** Money for the next three years is safer in a fixed deposit, because its value can’t fall. A SIP in a mutual fund is for later than that: it can grow more, and it can also be down on the day you need it. A trip is a deposit. A home in ten years can be a SIP.',
  sip: '**A SIP is a fixed amount that goes into a mutual fund every month.** It leaves your bank by itself, so saving comes before spending. You buy more when prices are low and less when they are high. It can fall, so it is for money you won’t need for some years. You can stop it whenever you like.',
  fd: '**A fixed deposit is money you leave with a bank for a set time, at a rate fixed on the first day.** You know what you will get back. Taking it out early usually costs a little of the interest. Deposits are insured up to ₹5 lakh for each bank. It suits money you will need soon.',
  fund: '**A mutual fund pools money from many people and buys many shares or bonds with it.** An index fund simply buys the whole list, such as the Nifty 50, and costs less to run. It can fall in a bad year, so it is for money you won’t need for some years.',
  cushion: '**An emergency fund is three to six months of your usual spending, kept where you can reach it the same day.** It is for a hospital bill or a month without pay, so nothing has to go on a loan. A savings account or a deposit you can break is right for it.',
  score: '**A credit score says how reliably you pay back, from 300 to 900.** Banks look at it before a loan or a card. Paying every bill in full and on time raises it. Late payments, and using most of your card limit, pull it down. Checking your own score doesn’t hurt it.',
  emi: '**An EMI splits a price into equal monthly parts, with interest in each.** A “no-cost” EMI often means a discount you give up or a fee you pay, so compare it with the price if you paid today. Every EMI also takes a piece of the months to come.',
  inflation: '**Inflation is prices going up, so the same ₹100 buys a little less each year.** That is why money for far-off things has to grow, and why cash at home slowly shrinks.',
  minimum: '**The minimum due only keeps your card from being late.** Interest runs on all the rest, and on everything new you buy, from the day you buy it. Paying the full bill by its date costs no interest at all.',
  term: '**Term insurance pays your family a fixed amount if you die within the term.** There is nothing back if you don’t, which is why it costs little for a large cover. It matters when someone depends on your pay.',
  card_or_upi: '**UPI for everyday things, a card for what earns something back.** UPI takes the money at once, so you never owe anything. A card gives points or cashback and pays later, and that is only worth it when you pay the full bill on time: the interest is far more than any reward.',
};
const hi: Record<Word, string> = {
  sip_or_fd: '**यह इस पर है कि पैसे कब चाहिए।** अगले तीन साल में लगने वाले पैसे फिक्स्ड डिपॉज़िट में सुरक्षित रहते हैं, क्योंकि उनकी रकम घटती नहीं। म्यूचुअल फंड की SIP उससे आगे के लिए है: वह ज़्यादा बढ़ सकती है, और ज़रूरत के दिन नीचे भी हो सकती है। घूमने के पैसे FD में, दस साल बाद के घर के पैसे SIP में।',
  sip: '**SIP यानी हर महीने एक तय रकम म्यूचुअल फंड में जाना।** यह बैंक से अपने आप कटती है, इसलिए बचत खर्च से पहले हो जाती है। दाम कम हों तो ज़्यादा यूनिट मिलती हैं, ज़्यादा हों तो कम। इसकी कीमत घट भी सकती है, इसलिए यह उन पैसों के लिए है जो कुछ साल नहीं चाहिए। इसे जब चाहें रोक सकते हैं।',
  fd: '**फिक्स्ड डिपॉज़िट में पैसे तय समय के लिए बैंक में रहते हैं, और दर पहले दिन ही तय हो जाती है।** कितना वापस मिलेगा, यह पता रहता है। बीच में निकालने पर आम तौर पर थोड़ा ब्याज कटता है। हर बैंक में ₹5 लाख तक की जमा का बीमा होता है। जल्दी लगने वाले पैसों के लिए यह ठीक है।',
  fund: '**म्यूचुअल फंड बहुत लोगों के पैसे मिलाकर कई शेयर या बॉन्ड खरीदता है।** इंडेक्स फंड बस पूरी सूची खरीदता है, जैसे निफ्टी 50, और उसका खर्च कम होता है। किसी खराब साल में यह घट सकता है, इसलिए यह उन पैसों के लिए है जो कुछ साल नहीं चाहिए।',
  cushion: '**इमरजेंसी फंड यानी तीन से छह महीने का आम खर्च, जो उसी दिन निकाला जा सके।** यह अस्पताल के बिल या बिना सैलरी वाले महीने के लिए है, ताकि कर्ज़ न लेना पड़े। बचत खाता या तोड़ी जा सकने वाली FD इसके लिए ठीक है।',
  score: '**क्रेडिट स्कोर बताता है कि आप उधार कितनी नियमितता से चुकाते हैं, 300 से 900 तक।** बैंक लोन या कार्ड देने से पहले इसे देखते हैं। हर बिल पूरा और समय पर भरने से यह बढ़ता है। देर से भरने और कार्ड की ज़्यादातर लिमिट इस्तेमाल करने से घटता है। अपना स्कोर खुद देखने से यह नहीं घटता।',
  emi: '**EMI किसी कीमत को बराबर महीनों में बाँट देती है, और हर किस्त में ब्याज होता है।** “नो-कॉस्ट” EMI में अक्सर छूट छोड़नी पड़ती है या फीस लगती है, इसलिए आज पूरा देने की कीमत से मिलाकर देखिए। हर EMI आने वाले महीनों का एक हिस्सा भी ले लेती है।',
  inflation: '**महंगाई यानी दाम बढ़ना, इसलिए वही ₹100 हर साल थोड़ा कम खरीदते हैं।** इसीलिए दूर की चीज़ों के पैसे बढ़ने चाहिए, और घर में रखा कैश धीरे-धीरे छोटा होता जाता है।',
  minimum: '**मिनिमम ड्यू भरने से बस कार्ड लेट नहीं होता।** बाकी रकम पर, और नई खरीद पर भी, पहले दिन से ब्याज लगता है। पूरा बिल तारीख तक भर दें तो कोई ब्याज नहीं लगता।',
  term: '**टर्म इंश्योरेंस तय समय के अंदर मृत्यु होने पर परिवार को एक तय रकम देता है।** कुछ न हो तो पैसे वापस नहीं मिलते, इसीलिए बड़ा कवर भी कम में मिल जाता है। जब कोई आपकी कमाई पर निर्भर हो, तब यह ज़रूरी है।',
  card_or_upi: '**रोज़ की चीज़ों के लिए UPI, और जहाँ कुछ वापस मिले वहाँ कार्ड।** UPI में पैसे उसी समय कटते हैं, इसलिए कभी उधार नहीं रहता। कार्ड पॉइंट या कैशबैक देता है और पैसे बाद में लेता है। यह तभी फ़ायदे का है जब पूरा बिल समय पर भरें: ब्याज किसी भी इनाम से बहुत ज़्यादा होता है।',
};
const mr: Record<Word, string> = {
  sip_or_fd: '**पैसे कधी लागणार आहेत, त्यावर ते ठरतं.** पुढच्या तीन वर्षांत लागणारे पैसे फिक्स्ड डिपॉझिटमध्ये सुरक्षित राहतात, कारण त्यांची रक्कम कमी होत नाही. म्युच्युअल फंडातली SIP त्यापुढच्या काळासाठी आहे: ती जास्त वाढू शकते, आणि गरजेच्या दिवशी खालीही असू शकते. ट्रिपचे पैसे FD मध्ये, दहा वर्षांनंतरच्या घराचे पैसे SIP मध्ये.',
  sip: '**SIP म्हणजे दर महिन्याला ठरलेली रक्कम म्युच्युअल फंडात जाणं.** ती बँकेतून आपोआप जाते, त्यामुळे खर्चाआधी बचत होते. भाव कमी असताना जास्त युनिट्स मिळतात, आणि जास्त असताना कमी. तिची किंमत कमीही होऊ शकते, म्हणून काही वर्षं न लागणाऱ्या पैशांसाठी ती आहे. हवं तेव्हा ती थांबवता येते.',
  fd: '**फिक्स्ड डिपॉझिटमध्ये पैसे ठरलेल्या काळासाठी बँकेत राहतात, आणि दर पहिल्याच दिवशी ठरतो.** किती परत मिळेल ते माहीत असतं. मध्येच काढल्यास सहसा थोडं व्याज कमी मिळतं. प्रत्येक बँकेत ₹5 लाखांपर्यंतच्या ठेवींना विमा असतो. लवकर लागणाऱ्या पैशांसाठी हे योग्य आहे.',
  fund: '**म्युच्युअल फंड अनेकांचे पैसे एकत्र करून बरेच शेअर्स किंवा बाँड्स घेतो.** इंडेक्स फंड फक्त संपूर्ण यादी घेतो, जसं निफ्टी 50, आणि त्याचा खर्च कमी असतो. वाईट वर्षात तो कमी होऊ शकतो, म्हणून काही वर्षं न लागणाऱ्या पैशांसाठी तो आहे.',
  cushion: '**इमर्जन्सी फंड म्हणजे तीन ते सहा महिन्यांचा नेहमीचा खर्च, जो त्याच दिवशी काढता येईल.** तो हॉस्पिटलच्या बिलासाठी किंवा पगार नसलेल्या महिन्यासाठी असतो, म्हणजे कर्ज घ्यावं लागत नाही. बचत खातं किंवा मोडता येणारी FD त्यासाठी योग्य आहे.',
  score: '**क्रेडिट स्कोअर सांगतो की तुम्ही उधारी किती नियमित फेडता, 300 ते 900 मध्ये.** बँका कर्ज किंवा कार्ड देण्याआधी तो पाहतात. प्रत्येक बिल पूर्ण आणि वेळेवर भरल्याने तो वाढतो. उशीर झाल्याने किंवा कार्डची बरीच लिमिट वापरल्याने तो कमी होतो. स्वतःचा स्कोअर पाहिल्याने तो कमी होत नाही.',
  emi: '**EMI किंमत समान महिन्यांमध्ये वाटते, आणि प्रत्येक हप्त्यात व्याज असतं.** “नो-कॉस्ट” EMI मध्ये अनेकदा सवलत सोडावी लागते किंवा फी असते, म्हणून आज पूर्ण दिल्यास किती पडेल याच्याशी तुलना करा. प्रत्येक EMI पुढच्या महिन्यांचा एक भागही घेते.',
  inflation: '**महागाई म्हणजे भाव वाढणं, त्यामुळे तेच ₹100 दरवर्षी थोडं कमी विकत घेतात.** म्हणूनच दूरच्या गोष्टींसाठीचे पैसे वाढायला हवेत, आणि घरात ठेवलेली रोकड हळूहळू लहान होते.',
  minimum: '**मिनिमम ड्यू भरल्याने फक्त कार्ड उशिरा ठरत नाही.** उरलेल्या रकमेवर, आणि नवीन खरेदीवरही, पहिल्या दिवसापासून व्याज लागतं. पूर्ण बिल तारखेपर्यंत भरलं तर व्याज लागत नाही.',
  term: '**टर्म इन्शुरन्स ठरलेल्या काळात मृत्यू झाल्यास कुटुंबाला ठरलेली रक्कम देतो.** काही झालं नाही तर पैसे परत मिळत नाहीत, म्हणूनच मोठं कव्हर कमी पैशांत मिळतं. तुमच्या पगारावर कोणी अवलंबून असेल तेव्हा ते महत्त्वाचं आहे.',
  card_or_upi: '**रोजच्या गोष्टींसाठी UPI, आणि जिथे काही परत मिळतं तिथे कार्ड.** UPI मध्ये पैसे लगेच जातात, त्यामुळे उधारी राहत नाही. कार्ड पॉइंट्स किंवा कॅशबॅक देतं आणि पैसे नंतर घेतं. पूर्ण बिल वेळेवर भरलं तरच ते फायद्याचं: व्याज कोणत्याही बक्षिसापेक्षा खूप जास्त असतं.',
};
export const meaningCopy = inEvery<Record<Word, string>>('meaningCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr });
