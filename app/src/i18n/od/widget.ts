import type { widgetCopy as Copy } from '../widget.ts';

export const widgetCopy: (typeof Copy)['en-IN'] = {
  start: 'ଆରମ୍ଭ କରିବାକୁ ଟାପ୍ କରନ୍ତୁ',
  ask: 'SpendIQ-କୁ ପଚାରନ୍ତୁ',
  pin: { title: 'ହୋମ୍ ସ୍କ୍ରିନରେ ରଖନ୍ତୁ', note: 'SpendIQ ନ ଖୋଲି କେତେ ବାକି ଅଛି ଦେଖନ୍ତୁ।' },
  over: 'ଏହି ମାସରେ ଅଧିକ',
  plan: (item) => `ଆଜି ${item} ପାଇଁ`,
  counted: 'ବଜେଟରେ ଆଗରୁ ଧରା ଅଛି',
  kept: (n) => `${n} ଖର୍ଚ୍ଚ କଲେ ନାହିଁ`,
  saved: 'ଖର୍ଚ୍ଚ ହେଲା ନାହିଁ',
  stays: 'ଏବେ ବି ଆପଣଙ୍କ ବଜେଟରେ ଅଛି',
  sooner: (goal, days) => (days ? `ଯୋଡ଼ାଗଲା, ${goal} ${days} ଦିନ ଆଗେଇଲା` : `${goal} ପାଇଁ ୱାଲେଟରେ ଅଛି`),
};
