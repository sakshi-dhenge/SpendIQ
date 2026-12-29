import type { askCopy as Asks, foundCopy as Copy, foundKinds as Kinds, foundLines as Lines, foundTimes as Times } from '../found.ts';

export const foundCopy: (typeof Copy)['en-IN'] = {
  noticed: 'ચાણક્યએ નોંધ્યું',
  options: 'વિકલ્પો',
  dismiss: 'કામનું નથી',
  quiet: 'હવે આ વિષય નહીં કાઢું',
  payments: 'આ પેમેન્ટ',
};

export const askCopy: (typeof Asks)['en-IN'] = {
  where: (c) => `આ મહિને ${c.on} પૈસા ક્યાં ગયા?`, less: (c) => `${c.on} ખર્ચ કેવી રીતે ઓછો કરું?`, versus: (c) => `ગયા મહિનાની સરખામણીમાં ${c.on} કેટલો ખર્ચ થયો?`,
  shop: (name) => `આ મહિને ${name} પર કેટલો ખર્ચ થયો?`, bill: 'મારું કાર્ડ બિલ ક્યારે ભરવાનું છે?', plans: 'મારા કયા કયા સબસ્ક્રિપ્શન ચાલુ છે?',
};

export const foundKinds: (typeof Kinds)['en-IN'] = {
  food_app: 'ફૂડ ડિલિવરી',
  eating_out: 'બહાર જમવાનું',
  quick: 'ઘરે મંગાવેલું કરિયાણું',
  grocery: 'કરિયાણાની દુકાનો',
  cab: 'કેબ',
  travel: 'મુસાફરી',
  fuel: 'પેટ્રોલ અને ડીઝલ',
  online: 'ઓનલાઇન શોપિંગ',
  store: 'દુકાનમાં શોપિંગ',
  fun: 'મનોરંજન',
};

export const foundTimes: (typeof Times)['en-IN'] = {
  morning: 'સવારે',
  afternoon: 'બપોરે',
  evening: 'સાંજે',
  night: 'રાત્રે',
  weekends: 'શનિવાર અને રવિવારે',
  weekdays: 'સોમવારથી શુક્રવાર વચ્ચે',
};

const by = (f: { today: boolean; through: number }) => (f.today ? 'આ મહિને અત્યાર સુધી' : `${f.through} તારીખ સુધી`);

export const foundLines: (typeof Lines)['en-IN'] = {
  on: (x) => x,
  shift: (f) => (f.toDoor && f.perPayment
    ? {
      title: 'કરિયાણું હવે વધુ વાર ઘરે મંગાવાય છે',
      note: `${by(f)} ${f.count} વાર, ગયા મહિને ત્યાં સુધી ${f.lastCount} વાર. દુકાનનું સરેરાશ બિલ ${f.was} થી ઘટીને ${f.other} થયું.`,
    }
    : f.perPayment
      ? {
        title: `${f.a} પર વધુ વાર, ${f.b} પર નાની રકમ`,
        note: `${by(f)} ${f.count} પેમેન્ટ થયા, ગયા મહિને આ તારીખ સુધી ${f.lastCount} હતા. ${f.b} પર સરેરાશ પેમેન્ટ ${f.was} થી ઘટીને ${f.other} થયું.`,
      }
      : {
        title: `${f.a} પર વધુ, ${f.b} પર ઓછું`,
        note: `${f.through} તારીખ સુધીનો ખર્ચ ગયા મહિનાની સરખામણીમાં ${f.a} પર ${f.last} થી વધીને ${f.total} થયો, અને ${f.b} પર ${f.was} થી ઘટીને ${f.other} થયો.`,
      }),
  creep: (f) => ({
    title: `${f.a} પર દર વખતે સરેરાશ ${f.more} વધુ ખર્ચ`,
    note: `${by(f)} ${f.count} પેમેન્ટની સરેરાશ ${f.average} રહી, જે ગયા મહિને આ તારીખ સુધી ${f.before} હતી.`,
  }),
  more_for_less: (f) => ({
    title: `${f.a} પર વધુ પેમેન્ટ, છતાં ઓછો ખર્ચ`,
    note: `${by(f)} ${f.count} પેમેન્ટમાં ${f.total} થયા. ગયા મહિને આ તારીખ સુધી ${f.lastCount} પેમેન્ટમાં ${f.last} થયા હતા.`,
  }),
  win: (f) => ({
    title: `${f.a} પરનો ખર્ચ તમે ઓછો રાખ્યો છે`,
    note: `દરેક મહિનાના પહેલા ${f.through} દિવસમાં ${f.old} માં ${f.earlier}, ${f.prev} માં ${f.last} અને ${f.m} માં ${f.total} ખર્ચ થયા.`,
  }),
  cluster: (f) => ({
    title: `${f.a} પર સૌથી વધુ ખર્ચ ${f.time}`,
    note: `${by(f)} ${f.all ? `પૂરા ${f.total}` : `${f.total} માંથી ${f.part}`} ${f.time} ખર્ચ થયા.`,
  }),
};
