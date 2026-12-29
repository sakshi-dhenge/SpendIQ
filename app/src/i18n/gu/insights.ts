import { rupees } from '../../core/format.ts';
import { date, feeFor, words, type feeWords as Fees, type insightCopy as Copy } from '../insights.ts';

export const feeWords: (typeof Fees)['en-IN'] = {
  bounced: 'બાઉન્સ થયેલા પેમેન્ટનો',
  late: 'મોડું ભરવાનો',
  balance: 'ઓછા બેલેન્સનો',
  sms: 'SMS એલર્ટનો',
  limit: 'લિમિટ પાર કરવાનો',
  foreign: 'વિદેશી કરન્સીમાં પેમેન્ટનો',
  interest: 'વ્યાજનો',
  cash: 'રોકડ ઉપાડવાનો',
  card: 'કાર્ડ રાખવાનો',
};

export const insightCopy: (typeof Copy)['en-IN'] = {
  double: (f) => ({
    title: `${f.place} પર બે વાર પેમેન્ટ થયું?`,
    note: `${date(f.on, 'gu-IN')} ના રોજ ${f.minutes} મિનિટના અંતરે બે વાર ${rupees(f.amount)}. જો એક ભૂલથી થયું હોય તો પાછું માંગી શકો છો.`,
    action: 'પેમેન્ટ જુઓ',
  }),
  short: (f) => ({
    title: `${date(f.by, 'gu-IN')} સુધીમાં વધુ ${rupees(f.need)} જોઈશે`,
    note: `ત્યાં સુધીમાં ${f.bank || 'તમારી બેંક'} માંથી ${rupees(f.leaves)} કપાશે, અને અત્યારે તેમાં ${rupees(f.has)} છે.`,
    action: 'શું કપાશે તે જુઓ',
  }),
  part_paid: (f) => ({
    title: `કાર્ડ બિલના ${rupees(f.left)} બાકી છે`,
    note: `${f.card}, છેલ્લી તારીખ ${date(f.due, 'gu-IN')}${f.late ? ' હતી' : ''}. આગલા બિલ સુધી રહેશે તો આશરે ${rupees(f.interest)} વ્યાજ લાગશે.`,
    action: 'કાર્ડ જુઓ',
  }),
  fees: (f) => ({
    title: `બેંક ચાર્જમાં ${rupees(f.all)} ગયા`,
    note: `${f.count === 1 ? `${feeFor(f.name, 'gu-IN')}, ${date(f.on, 'gu-IN')}.` : `તાજેતરમાં ${f.count} ચાર્જ. સૌથી મોટો ${rupees(f.most)}, ${feeFor(f.name, 'gu-IN')}.`} તમે બેંકને તે પાછા આપવા કહી શકો છો.`,
    action: 'પેમેન્ટ જુઓ',
  }),
  twice: (f) => ({
    title: `એકસાથે ${f.count} ${{ music: 'મ્યુઝિક', video: 'સ્ટ્રીમિંગ', storage: 'સ્ટોરેજ', ai: 'AI' }[f.job]} પ્લાન`,
    note: `${f.names}: મહિને ${rupees(f.all)}. ${f.least} વિના આમાંથી ${rupees(f.saves)} તમારી પાસે રહેશે.`,
    action: 'નિયમિત ચાર્જ જુઓ',
  }),
  price_up: (f) => ({
    title: `${f.name} ${rupees(f.more)} મોંઘું થયું`,
    note: `પહેલાં ${rupees(f.was)} હતું, હવે ${rupees(f.now)} છે. વર્ષમાં ${rupees(f.year)} વધુ થશે.`,
    action: 'નિયમિત ચાર્જ જુઓ',
  }),
  orders: (f) => ({
    title: `આ મહિને ${f.count} ફૂડ ઓર્ડર`,
    note: `કુલ ${rupees(f.all)}, દર વખતે આશરે ${rupees(f.each)}. આવતા મહિને બે ઓછા કરો તો આશરે ${rupees(f.saves)} રહેશે.`,
    action: 'ખાવાનું જુઓ',
  }),
  visits: (f) => ({
    title: `${f.app} ${f.opened} વાર ખોલ્યું, ${f.paid ? `${f.paid} વાર પેમેન્ટ` : 'એકપણ પેમેન્ટ નહીં'}`,
    note: 'છેલ્લા 7 દિવસમાં, મને દેખાયેલા પેમેન્ટ મુજબ.',
    action: 'પેમેન્ટ જુઓ',
  }),
  baskets: (f) => ({
    title: `કરિયાણાની ${f.count} નાની ડિલિવરી`,
    note: `આ મહિને દર વખતે આશરે ${rupees(f.each)}. દરેક ઓર્ડર પર અલગ ચાર્જ લાગી શકે, જ્યારે એક મોટા ઓર્ડરમાં એક જ વાર.`,
    action: 'કરિયાણું જુઓ',
  }),
  cabs: (f) => ({
    title: `${f.count} કેબ રાઈડ, ${rupees(f.all)}`,
    note: `એક રાઈડ આશરે ${rupees(f.each)}, અને તમારી મેટ્રો આશરે ${rupees(f.fare)}. બે વાર મેટ્રો લો તો ${rupees(f.keeps)} રહેશે.`,
    action: 'મુસાફરી જુઓ',
  }),
  big_one: (f) => ({
    title: `એક પેમેન્ટથી ${words('gu-IN', f).budget} પાર`,
    note: `${f.place}, ${rupees(f.amount)}. ${f.without ? `તે ન હોત તો ${rupees(f.without)} બાકી હોત.` : 'તે ન હોત તો બજેટ બરાબર હોત.'}`,
    action: 'બજેટ જુઓ',
  }),
  month: (f) => ({
    title: `${words('gu-IN', f).on} સામાન્ય કરતાં ${rupees(f.by)} ${f.way === 'less' ? 'ઓછો' : 'વધુ'} ખર્ચ`,
    note: `${f.spent ? `અત્યાર સુધી ${rupees(f.spent)}` : 'અત્યાર સુધી કંઈ નહીં'}. છેલ્લા બે મહિનામાં આ દિવસ સુધી આશરે ${rupees(f.usual)} થયા હતા.`,
    action: 'બજેટ જુઓ',
  }),
  free: (f) => ({
    title: `હવે ${f.goal} માટે ${rupees(f.amount)} મૂકી શકાય`,
    note: `${f.all ? 'હવે ફક્ત આટલા જ જોઈએ છે.' : `તે ${f.days} દિવસ વહેલા પૂરો થશે.`}${f.of > f.amount ? ` કુલ ${rupees(f.of)} બચાવી શકાય તેમાંથી.` : ''} કાર્ડ, નિયમિત પેમેન્ટ અને બજેટ માટે પૈસા પહેલેથી અલગ રાખ્યા છે.`,
    action: 'કેવી રીતે તે જુઓ',
  }),
  ahead: (f) => ({
    title: `${f.goal} ${f.days} દિવસ આગળ છે`,
    note: `ખરીદી છોડીને કે અલગથી પૈસા ઉમેરીને તમે પ્લાન કરતાં ${rupees(f.extra)} વધુ જમા કર્યા. હવે તે ${date(f.by, 'gu-IN')} સુધીમાં પૂરો થઈ શકે.`,
    action: 'ગોલ જુઓ',
  }),
  refund: (f) => ({
    title: `${f.place} તરફથી ${rupees(f.amount)} પાછા આવ્યા`,
    note: f.budget ? `તે તમારા ${words('gu-IN', f).budgetOf}માં પાછા આવી ગયા છે.` : 'તે હવે ખર્ચમાં ગણાતા નથી.',
    action: 'પેમેન્ટ જુઓ',
  }),
};
