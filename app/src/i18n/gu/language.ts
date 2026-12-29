import type { languageCopy as Copy } from '../language.ts';

export const languageCopy: (typeof Copy)['en-IN'] = {
  title: 'ભાષા',
  all: 'બધી ભાષાઓ',
  failed: (name) => `${name} લોડ થઈ નહીં. તમારું કનેક્શન તપાસો અને ફરી ટેપ કરો.`,
  typed: 'AI બંધ હોય ત્યારે હું ફક્ત અંગ્રેજી, હિન્દી અને મરાઠીમાં લખેલા સવાલ જ વાંચી શકું છું. તેને બદલે આમાંથી એક પર ટેપ કરો.',
};
