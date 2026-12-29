import type { automationCopy as Copy } from '../automation.ts';

export const automationCopy: (typeof Copy)['en-IN'] = {
  title: 'દુકાનની એપ ખૂલતા જ બતાવો',
  note: 'iPhone માં આ ફક્ત તમે જ સેટ કરી શકો છો. ફક્ત થોડી મિનિટ લાગશે, એક જ વાર.',
  start: {
    ios27: 'Shortcuts માં + પર ટેપ કરો, પછી “Automation” અને “App” પસંદ કરો. જો તે શોર્ટકટનું વર્ણન પૂછે, તો પહેલાં “Edit” પર ટેપ કરો.',
    earlier: 'Shortcuts માં “Automation” ખોલો, + પર ટેપ કરો અને “App” પસંદ કરો.',
  },
  pick: {
    ios27: '“When App is Opened” માં “App” પર ટેપ કરો અને એક પસંદ કરો. વધુ ઉમેરવા તેની બાજુના + પર ટેપ કરો.',
    earlier: 'તમારી એપ પસંદ કરો, પછી “Is Opened” અને “Run Immediately”. પછી “Next” અને “Create New Shortcut” પર ટેપ કરો.',
  },
  show: '“Show my budget” ઉમેરો અને તે એપ માટે બજેટ પસંદ કરો. દરેક લાઇન માટે એક બનાવો:',
  hide: {
    ios27: 'છેલ્લે, બધી એપ માટે “Closed” અને “Hide my budget” સાથે એક બનાવો, જેથી તમે બહાર નીકળો ત્યારે તે હટી જાય.',
    earlier: 'છેલ્લે, બધી એપ માટે “Is Closed” અને “Hide my budget” સાથે એક બનાવો, જેથી તમે બહાર નીકળો ત્યારે તે હટી જાય.',
  },
  open: 'Shortcuts ખોલો',
  tryIt: 'પછી તેને જોવા તમારી હોમ સ્ક્રીન પર જાઓ. થોડી મિનિટ પછી રકમ આપમેળે હટી જાય છે.',
};
