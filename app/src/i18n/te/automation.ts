import type { automationCopy as Copy } from '../automation.ts';

export const automationCopy: (typeof Copy)['en-IN'] = {
  title: 'షాపింగ్ యాప్ తెరిచినప్పుడు చూపించండి',
  note: 'iPhoneలో ఇది మీరే సెట్ చేయాలి. ఒక్కసారే, కొన్ని నిమిషాలు చాలు.',
  start: {
    ios27: 'Shortcutsలో + ట్యాప్ చేసి, “Automation”, తర్వాత “App” ఎంచుకోండి. షార్ట్‌కట్ గురించి రాయమంటే, ముందు “Edit” ట్యాప్ చేయండి.',
    earlier: 'Shortcutsలో “Automation” తెరిచి, + ట్యాప్ చేసి “App” ఎంచుకోండి.',
  },
  pick: {
    ios27: '“When App is Opened”లో “App” ట్యాప్ చేసి ఒకటి ఎంచుకోండి. ఇంకా కావాలంటే పక్కనున్న + ట్యాప్ చేయండి.',
    earlier: 'మీ యాప్‌లు ఎంచుకుని, “Is Opened”, “Run Immediately” పెట్టండి. తర్వాత “Next”, “Create New Shortcut” ట్యాప్ చేయండి.',
  },
  show: '“Show my budget” యాడ్ చేసి, ఆ యాప్‌ల బడ్జెట్ ఎంచుకోండి. కింద ఉన్న ఒక్కో లైన్‌కి ఒకటి చేయండి:',
  hide: {
    ios27: 'చివరగా, అన్ని యాప్‌లకి కలిపి “Closed”, “Hide my budget”తో ఒకటి చేయండి. మీరు బయటికి రాగానే అది పోతుంది.',
    earlier: 'చివరగా, అన్ని యాప్‌లకి కలిపి “Is Closed”, “Hide my budget”తో ఒకటి చేయండి. మీరు బయటికి రాగానే అది పోతుంది.',
  },
  open: 'Shortcuts తెరవండి',
  tryIt: 'తర్వాత మీ హోమ్ స్క్రీన్‌కి వెళ్లి చూడండి. కొన్ని నిమిషాల తర్వాత అది దానంతటదే కనిపించకుండా పోతుంది.',
};
