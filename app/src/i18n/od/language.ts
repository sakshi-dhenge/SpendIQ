import type { languageCopy as Copy } from '../language.ts';

export const languageCopy: (typeof Copy)['en-IN'] = {
  title: 'ଭାଷା',
  all: 'ସବୁ ଭାଷା',
  failed: (name) => `${name} ଲୋଡ୍ ହେଲା ନାହିଁ। ଇଣ୍ଟରନେଟ୍ ଦେଖି ପୁଣି ଟାପ୍ କରନ୍ତୁ।`,
  typed: 'AI ବନ୍ଦ ଥିଲେ ମୁଁ କେବଳ ଇଂରାଜୀ, ହିନ୍ଦୀ ଓ ମରାଠୀରେ ଲେଖା ପ୍ରଶ୍ନ ପଢ଼ିପାରେ। ତା’ ବଦଳରେ ତଳୁ ଯେକୌଣସିଟିରେ ଟାପ୍ କରନ୍ତୁ।',
};
