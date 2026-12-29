import { inEvery } from './every.ts';

/** The live demo only: what happens to what a visitor changes in an invented month. */
const en = {
  /** Said after `stage.foot`, and also alone under `again`. */
  line: 'A refresh keeps your changes. Other visitors can’t see them.',
  again: 'Start this month again',
  /** Said once it has. */
  begun: 'This month starts again',
};
type KeepCopy = typeof en;

const hi: KeepCopy = {
  line: 'रिफ़्रेश करने पर भी आपके बदलाव रहते हैं। दूसरे विज़िटर उन्हें नहीं देख सकते।',
  again: 'यह महीना फिर से शुरू करें',
  begun: 'यह महीना फिर से शुरू हो गया',
};

const mr: KeepCopy = {
  line: 'रिफ्रेश केलं तरी तुमचे बदल राहतात. इतर व्हिजिटर ते पाहू शकत नाहीत.',
  again: 'हा महिना पुन्हा सुरू करा',
  begun: 'हा महिना पुन्हा सुरू झाला',
};

export const keepCopy = inEvery<KeepCopy>('keepCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr });
