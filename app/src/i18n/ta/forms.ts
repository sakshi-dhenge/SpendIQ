const JOINED: [end: RegExp, to: string][] = [
  [/ம்$/, 'த்துக்கு'], [/ஞ்ச்$/, 'ஞ்சுக்கு'], [/ட்$/, 'ட்டுக்கு'], [/ப்$/, 'ப்புக்கு'], [/ச்$/, 'ச்சுக்கு'], [/க்$/, 'க்குக்கு'], [/([ரலனளழணஸஷய])்$/, '$1ுக்கு'],
  [/ாடு$/, 'ாட்டுக்கு'], [/[ிீை]$/, '$&க்கு'], [/ு$/, 'ுக்கு'], [/[ாோொூ]$/, '$&வுக்கு'],
];
/** "for" or "to" a word: "டின்னருக்கு", "ஜனவரிக்கு". A word in English letters keeps the ending apart: "Goa-க்கு". */
export const to = (word: string) => { const found = JOINED.find(([end]) => end.test(word)); return found ? word.replace(...found) : `${word}-க்கு`; };
/** "by 28 December": "28 டிசம்பருக்குள்". */
export const within = (date: string) => `${to(date)}ள்`;
