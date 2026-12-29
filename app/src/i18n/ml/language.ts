import type { languageCopy as Copy } from '../language.ts';

export const languageCopy: (typeof Copy)['en-IN'] = {
  title: 'ഭാഷ', all: 'എല്ലാ ഭാഷകളും',
  failed: (name) => `${name} വന്നില്ല. ഇന്റർനെറ്റ് നോക്കിയിട്ട് വീണ്ടും ടാപ്പ് ചെയ്യൂ.`,
  typed: 'AI ഓഫായിരിക്കുമ്പോൾ, ടൈപ്പ് ചെയ്ത ചോദ്യങ്ങൾ ഇംഗ്ലീഷ്, ഹിന്ദി, മറാത്തി എന്നിവയിൽ മാത്രമേ വായിക്കാൻ പറ്റൂ. ഇതിലൊന്നിൽ ടാപ്പ് ചെയ്യൂ.',
};
