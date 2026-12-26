import type { Lang } from '../core/types.ts';

/** `apps` is a ready list such as "Swiggy, Zomato". Names in quotes are what the Shortcuts app shows, so they stay in English. */
type Copy = {
  title: string;
  note: string;
  start: string;
  pick: string;
  show: (apps: string, budget: string) => string;
  hide: string;
  open: string;
  tryIt: string;
};

export const automationCopy: Record<Lang, Copy> = {
  'en-IN': {
    title: 'Show it when a shop opens',
    note: 'iPhone lets only you set this up. It takes a minute, once.',
    start: 'In Shortcuts, open “Automation” and tap +.',
    pick: 'Choose “App”, pick the apps below, then “Is Opened” and “Run Immediately”.',
    show: (apps, budget) => `${apps}: add “Show my budget” and choose ${budget}.`,
    hide: 'To clear it when you leave, make one more with “Is Closed” and “Hide my budget”.',
    open: 'Open Shortcuts',
    tryIt: 'Then go to your Home Screen to see it. It leaves by itself after a few minutes.',
  },
  'hi-IN': {
    title: 'शॉपिंग ऐप खुलते ही दिखे',
    note: 'iPhone में यह सिर्फ़ आप चालू कर सकते हैं। बस एक मिनट, एक ही बार।',
    start: 'Shortcuts में “Automation” खोलिए और + पर टैप कीजिए।',
    pick: '“App” चुनिए, नीचे के ऐप चुनिए, फिर “Is Opened” और “Run Immediately”।',
    show: (apps, budget) => `${apps}: “Show my budget” जोड़िए और ${budget} चुनिए।`,
    hide: 'ऐप से निकलते ही हटाना हो तो एक और बनाइए: “Is Closed” और “Hide my budget”।',
    open: 'Shortcuts खोलें',
    tryIt: 'फिर होम स्क्रीन पर जाकर देखिए। कुछ मिनट में यह अपने आप हट जाता है।',
  },
  'mr-IN': {
    title: 'शॉपिंग अॅप उघडताच दिसेल',
    note: 'iPhone वर हे फक्त तुम्हीच सुरू करू शकता. एकच मिनिट, एकदाच.',
    start: 'Shortcuts मध्ये “Automation” उघडा आणि + वर टॅप करा.',
    pick: '“App” निवडा, खालची अॅप्स निवडा, मग “Is Opened” आणि “Run Immediately”.',
    show: (apps, budget) => `${apps}: “Show my budget” जोडा आणि ${budget} निवडा.`,
    hide: 'अॅपमधून बाहेर पडताच हटवायचं असेल तर आणखी एक बनवा: “Is Closed” आणि “Hide my budget”.',
    open: 'Shortcuts उघडा',
    tryIt: 'मग होम स्क्रीनवर जाऊन बघा. काही मिनिटांत ते आपोआप जातं.',
  },
};
