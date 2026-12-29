import { rupees } from '../../core/format.ts';
import type { didCopy as Copy } from '../did.ts';

export const didCopy: (typeof Copy)['en-IN'] = {
  undo: 'ଫେରାଇ ଆଣନ୍ତୁ',
  done: 'ହୋଇଗଲା',
  keeping: (name) => `${name} ଚାଲୁ ରହୁଛି`,
  cancelled: (name) => `${name} ବିଷୟରେ ଆଉ ମନେ ପକାଇବି ନାହିଁ`,
  later: 'ପରେ ପୁଣି ପଚାରିବି',
  budgets: 'ଆପଣଙ୍କ ବଜେଟ୍ ଏବେ ଆପଣଙ୍କ ଅସଲ ଖର୍ଚ୍ଚ ଅନୁସାରେ ଅଛି',
  bought: (n, budget) => `${budget}-ରେ ${rupees(n)} ଯୋଡ଼ାଗଲା`,
  stays: (n, budget) => `${rupees(n)} ${budget}-ରେ ହିଁ ରହିଲା`,
  again: 'ନମୁନା ମାସ ପୁଣି ଆରମ୍ଭ ହେଲା',
  wipes: 'ଏଥିରେ ଆପଣ ଯାହା ବଦଳାଇଛନ୍ତି ତାହା ହଟିଯିବ।',
  restart: 'ପୁଣି ଆରମ୍ଭ କରନ୍ତୁ',
};
