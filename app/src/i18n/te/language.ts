import type { languageCopy as Copy } from '../language.ts';

export const languageCopy: (typeof Copy)['en-IN'] = {
  title: 'భాష', all: 'అన్ని భాషలు',
  failed: (name) => `${name} లోడ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్లీ ట్యాప్ చేయండి.`,
  typed: 'AI ఆఫ్‌లో ఉంటే, టైప్ చేసిన ప్రశ్నల్లో ఇంగ్లీష్, హిందీ, మరాఠీ మాత్రమే చదవగలను. బదులుగా వీటిలో ఒకటి ట్యాప్ చేయండి.',
};
