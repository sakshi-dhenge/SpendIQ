import type { Lang } from '../core/types.ts';

/** Names in quotes are what the Shortcuts app shows, so they stay in English. */
type Copy = {
  title: string;
  note: string;
  /** iOS 27 makes an automation inside a normal shortcut. Earlier versions keep a separate Automation tab. */
  start: { ios27: string; earlier: string };
  pick: { ios27: string; earlier: string };
  /** Followed by a list of which apps use which budget. */
  show: string;
  hide: { ios27: string; earlier: string };
  open: string;
  tryIt: string;
};

export const automationCopy: Record<Lang, Copy> = {
  'en-IN': {
    title: 'Show it when a shop opens',
    note: 'iPhone lets only you set this up. It takes a few minutes, once.',
    start: {
      ios27: 'In Shortcuts, tap +, then “Automation” and “App”. If it asks you to describe a shortcut, tap “Edit” first.',
      earlier: 'In Shortcuts, open “Automation”, tap + and choose “App”.',
    },
    pick: {
      ios27: 'In “When App is Opened”, tap “App” and pick one. Tap the + beside it to add more.',
      earlier: 'Pick your apps, then “Is Opened” and “Run Immediately”. Tap “Next” and “Create New Shortcut”.',
    },
    show: 'Add “Show my budget” and pick the budget for those apps. Make one for each line:',
    hide: {
      ios27: 'Last, make one for all the apps with “Closed” and “Hide my budget”, so it clears when you leave.',
      earlier: 'Last, make one for all the apps with “Is Closed” and “Hide my budget”, so it clears when you leave.',
    },
    open: 'Open Shortcuts',
    tryIt: 'Then go to your Home Screen to see it. The amount goes away by itself after a few minutes.',
  },
  'hi-IN': {
    title: 'शॉपिंग ऐप खुलते ही दिखे',
    note: 'iPhone में यह सिर्फ़ आप चालू कर सकते हैं। बस कुछ मिनट, एक ही बार।',
    start: {
      ios27: 'Shortcuts में + पर टैप कीजिए, फिर “Automation” और “App” चुनिए। अगर शॉर्टकट का ब्योरा माँगे, तो पहले “Edit” पर टैप कीजिए।',
      earlier: 'Shortcuts में “Automation” खोलिए, + पर टैप कीजिए और “App” चुनिए।',
    },
    pick: {
      ios27: '“When App is Opened” में “App” पर टैप करके एक ऐप चुनिए। और जोड़ने के लिए उसके पास वाले + पर टैप कीजिए।',
      earlier: 'अपने ऐप चुनिए, फिर “Is Opened” और “Run Immediately”। इसके बाद “Next” और “Create New Shortcut” पर टैप कीजिए।',
    },
    show: '“Show my budget” जोड़िए और उन ऐप का बजट चुनिए। हर लाइन के लिए एक बनाइए:',
    hide: {
      ios27: 'आख़िर में सब ऐप के लिए एक और: “Closed” और “Hide my budget”, ताकि निकलते ही हट जाए।',
      earlier: 'आख़िर में सब ऐप के लिए एक और: “Is Closed” और “Hide my budget”, ताकि निकलते ही हट जाए।',
    },
    open: 'Shortcuts खोलें',
    tryIt: 'फिर होम स्क्रीन पर जाकर देखिए। कुछ मिनट में रकम अपने आप हट जाती है।',
  },
  'mr-IN': {
    title: 'शॉपिंग अॅप उघडताच दिसेल',
    note: 'iPhone वर हे फक्त तुम्हीच सुरू करू शकता. थोडी मिनिटं लागतात, एकदाच.',
    start: {
      ios27: 'Shortcuts मध्ये + वर टॅप करा, मग “Automation” आणि “App” निवडा. शॉर्टकटचं वर्णन विचारलं, तर आधी “Edit” वर टॅप करा.',
      earlier: 'Shortcuts मध्ये “Automation” उघडा, + वर टॅप करा आणि “App” निवडा.',
    },
    pick: {
      ios27: '“When App is Opened” मध्ये “App” वर टॅप करून एक अॅप निवडा. आणखी जोडायला त्याच्या बाजूच्या + वर टॅप करा.',
      earlier: 'तुमची अॅप्स निवडा, मग “Is Opened” आणि “Run Immediately”. नंतर “Next” आणि “Create New Shortcut” वर टॅप करा.',
    },
    show: '“Show my budget” जोडा आणि त्या अॅप्सचं बजेट निवडा. प्रत्येक ओळीसाठी एक बनवा:',
    hide: {
      ios27: 'शेवटी सगळ्या अॅप्ससाठी आणखी एक: “Closed” आणि “Hide my budget”, म्हणजे बाहेर पडताच ते जाईल.',
      earlier: 'शेवटी सगळ्या अॅप्ससाठी आणखी एक: “Is Closed” आणि “Hide my budget”, म्हणजे बाहेर पडताच ते जाईल.',
    },
    open: 'Shortcuts उघडा',
    tryIt: 'मग होम स्क्रीनवर जाऊन बघा. काही मिनिटांत रक्कम आपोआप जाते.',
  },
};
