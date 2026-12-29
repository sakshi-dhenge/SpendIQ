import type { languageCopy as Copy } from '../language.ts';

export const languageCopy: (typeof Copy)['en-IN'] = {
  title: 'ಭಾಷೆ', all: 'ಎಲ್ಲ ಭಾಷೆಗಳು',
  failed: (name) => `${name} ಲೋಡ್ ಆಗಲಿಲ್ಲ. ಇಂಟರ್ನೆಟ್ ನೋಡಿ ಮತ್ತೆ ಟ್ಯಾಪ್ ಮಾಡಿ.`,
  typed: 'AI ಆಫ್ ಇದ್ದಾಗ, ಟೈಪ್ ಮಾಡಿದ ಪ್ರಶ್ನೆಗಳಲ್ಲಿ ಇಂಗ್ಲಿಷ್, ಹಿಂದಿ, ಮರಾಠಿ ಮಾತ್ರ ಓದಬಲ್ಲೆ. ಬದಲಿಗೆ ಇದರಲ್ಲಿ ಒಂದನ್ನು ಟ್ಯಾಪ್ ಮಾಡಿ.',
};
