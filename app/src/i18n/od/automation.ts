import type { automationCopy as Copy } from '../automation.ts';

export const automationCopy: (typeof Copy)['en-IN'] = {
  title: 'ସପିଂ ଆପ୍ ଖୋଲିଲେ ଦେଖାଉ',
  note: 'iPhone-ରେ ଏହା କେବଳ ଆପଣ ସେଟ୍ କରିପାରିବେ। ମାତ୍ର କିଛି ମିନିଟ୍, ଥରେ ହିଁ।',
  start: {
    ios27: 'Shortcuts-ରେ + ଟାପ୍ କରନ୍ତୁ, ତାପରେ “Automation” ଓ “App” ବାଛନ୍ତୁ। ସର୍ଟକଟ୍ ବିବରଣୀ ମାଗିଲେ ଆଗ “Edit”-ରେ ଟାପ୍ କରନ୍ତୁ।',
    earlier: 'Shortcuts-ରେ “Automation” ଖୋଲି + ଟାପ୍ କରନ୍ତୁ ଓ “App” ବାଛନ୍ତୁ।',
  },
  pick: {
    ios27: '“When App is Opened”-ରେ “App” ଟାପ୍ କରି ଗୋଟିଏ ଆପ୍ ବାଛନ୍ତୁ। ଆଉ ଯୋଡ଼ିବାକୁ ପାଖ + ଟାପ୍ କରନ୍ତୁ।',
    earlier: 'ଆପଣଙ୍କ ଆପ୍ ବାଛନ୍ତୁ, ତାପରେ “Is Opened” ଓ “Run Immediately”। ଏହା ପରେ “Next” ଓ “Create New Shortcut”-ରେ ଟାପ୍ କରନ୍ତୁ।',
  },
  show: '“Show my budget” ଯୋଡ଼ି ସେହି ଆପଗୁଡ଼ିକର ବଜେଟ୍ ବାଛନ୍ତୁ। ପ୍ରତି ଧାଡ଼ି ପାଇଁ ଗୋଟିଏ ବନାନ୍ତୁ:',
  hide: {
    ios27: 'ଶେଷରେ ସବୁ ଆପ୍ ପାଇଁ ଆଉ ଗୋଟିଏ: “Closed” ଓ “Hide my budget”, ଯେପରି ବାହାରିବା ମାତ୍ରେ ହଟିଯିବ।',
    earlier: 'ଶେଷରେ ସବୁ ଆପ୍ ପାଇଁ ଆଉ ଗୋଟିଏ: “Is Closed” ଓ “Hide my budget”, ଯେପରି ବାହାରିବା ମାତ୍ରେ ହଟିଯିବ।',
  },
  open: 'Shortcuts ଖୋଲନ୍ତୁ',
  tryIt: 'ତାପରେ ହୋମ୍ ସ୍କ୍ରିନକୁ ଯାଇ ଦେଖନ୍ତୁ। କିଛି ମିନିଟ୍ ପରେ ଟଙ୍କା ଆପେ ହଟିଯାଏ।',
};
