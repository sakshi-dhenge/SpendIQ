import { inEvery } from './every.ts';

/** What he says when a question isn't about money, and to somebody who speaks of ending their life. The numbers are in `ai/agent/scope.ts`. */
const en = {
  notHis: 'I can’t help with that one, but I’m glad to help with your money.',
  dying: 'I’m so glad you said this, and you don’t have to carry it alone. Please call **Tele-MANAS on 14416** now. It is free, open day and night, and they speak your language.\n\nIf you might hurt yourself, call 112. Ask someone close to you to stay with you now. The money can wait.',
};
const hi: typeof en = {
  notHis: 'इसमें मैं मदद नहीं कर सकता, पर आपके पैसों में ज़रूर करूँगा।',
  dying: 'अच्छा किया कि आपने यह बताया। इसे अकेले मत उठाइए। अभी **Tele-MANAS को 14416** पर फोन कीजिए। यह मुफ़्त है, दिन-रात खुला है, और वे आपकी भाषा में बात करते हैं।\n\nखुद को चोट पहुँचाने का डर हो, तो 112 पर फोन कीजिए। किसी अपने को अभी अपने पास बुला लीजिए। पैसों की बात रुक सकती है।',
};
const mr: typeof en = {
  notHis: 'यात मला मदत करता येणार नाही, पण तुमच्या पैशांत नक्की करेन.',
  dying: 'तुम्ही हे सांगितलंत, हे खूप चांगलं केलंत. हे एकट्याने सहन करू नका. आत्ताच **Tele-MANAS ला 14416** वर फोन करा. तो मोफत आहे, दिवसरात्र सुरू असतो, आणि ते तुमच्या भाषेत बोलतात.\n\nस्वतःला इजा होईल असं वाटत असेल, तर 112 वर फोन करा. जवळच्या कुणालातरी आत्ता सोबत थांबायला बोलवा. पैशांचं नंतर बघू.',
};
export const scopeCopy = inEvery('scopeCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr });
