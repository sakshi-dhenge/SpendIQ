import type { featureCopy as Copy } from '../../recap/features.ts';

export const featureCopy: (typeof Copy)['en-IN'] = {
  label: 'આંકડામાં',
  clock: { a: 'બપોર પહેલાં', b: 'રાત્રે 9 પછી', more: { a: (by) => `રાત્રે 9 પછીના ખર્ચ કરતાં ${by} વધુ.`, b: (by) => `બપોર પહેલાંના ખર્ચ કરતાં ${by} વધુ.` } },
  baskets: { a: 'ઝડપી ડિલિવરી', b: 'કરિયાણાની દુકાનો', more: { a: (by) => `કરિયાણાની દુકાનો કરતાં ${by} વધુ.`, b: (by) => `ઝડપી ડિલિવરી એપ કરતાં ${by} વધુ.` } },
  orders: { a: 'ફૂડ એપ', b: 'રેસ્ટોરન્ટ', more: { a: (by) => `રેસ્ટોરન્ટ કરતાં ${by} વધુ.`, b: (by) => `ફૂડ એપ કરતાં ${by} વધુ.` } },
  weekend: { a: 'શનિ-રવિ', b: 'બાકીના દિવસો', more: { a: (by) => `બાકીના બધા દિવસોના કુલ ખર્ચ કરતાં ${by} વધુ.`, b: (by) => `બધા શનિ-રવિના કુલ ખર્ચ કરતાં ${by} વધુ.` } },
  busy: { title: 'સૌથી વ્યસ્ત દિવસ', line: (count, places) => `એક જ દિવસમાં ${places} જગ્યાએ ${count} પેમેન્ટ.` },
  gap: { title: 'સૌથી લાંબો બ્રેક', days: (n) => `${n} દિવસ`, line: (from, to) => `${from} થી ${to} સુધી ફૂડ એપ પર કોઈ પેમેન્ટ થયું નથી.` },
  journeys: { title: 'કેબનો કુલ ખર્ચ', line: (count, each) => `${count} પેમેન્ટ, દરેક વખતે લગભગ ${each}.` },
  repeat: { title: 'એ જ જગ્યા, એ જ રકમ', line: (amount, times) => `એક જ જગ્યાએ ${amount}, ${times} વાર.`, named: (place, amount, times) => `${place} પર ${amount}, ${times} વાર.` },
  three: { title: 'સૌથી મોટા ત્રણ પેમેન્ટ', line: 'દુકાનોમાં થયેલા ખર્ચનો આટલો ભાગ ફક્ત આ પેમેન્ટનો હતો.' },
  halfway: { title: 'આ દિવસ સુધીમાં અડધો ખર્ચ', line: (days, rest) => `દુકાનોનો અડધો ખર્ચ ${days} દિવસમાં થયો, બાકીનો અડધો ${rest} દિવસમાં.` },
};
