import type { widgetCopy as Copy } from '../widget.ts';

export const widgetCopy: (typeof Copy)['en-IN'] = {
  start: 'શરૂ કરવા ટેપ કરો',
  ask: 'SpendIQ ને પૂછો',
  pin: { title: 'હોમ સ્ક્રીન પર ઉમેરો', note: 'SpendIQ ખોલ્યા વિના જુઓ કેટલું બાકી છે.' },
  over: 'આ મહિને વધુ',
  plan: (item) => `આજે ${item} માટે`,
  counted: 'બજેટમાં પહેલેથી ગણેલું છે',
  kept: (n) => `${n} ખર્ચ થયા નથી`,
  saved: 'ખર્ચ થયા નથી',
  stays: 'હજુ પણ તમારા બજેટમાં છે',
  sooner: (goal, days) => (days ? `ઉમેરાયા, ${goal} હવે ${days} દિવસ વહેલા` : `${goal} માટે વૉલેટમાં છે`),
};
