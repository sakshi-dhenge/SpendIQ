import type { nudgeWords as Copy } from '../nudges.ts';
import { rupees } from '../../core/format.ts';

export const nudgeWords: (typeof Copy)['en-IN'] = {
  plan: (amount, what) => ({ title: `இன்று ${what} ${rupees(amount)} ஒதுக்கி வைத்திருந்தீர்கள்`, body: 'இது ஏற்கனவே பட்ஜெட்டில் கணக்காகிவிட்டது.' }),
  watch: (items, prices, sample) => ({ title: `இன்று வரை தள்ளி வைத்தது: ${items.join(', ')}`, body: prices.length ? `${sample ? 'மாதிரி விலை. ' : ''}கடைசியாகப் பார்த்த விலை: ${prices.join(', ')}.` : 'இப்போது பார்க்கலாமா?' }),
  wish: (item, amount) => ({ title: `${item} இன்னும் வேண்டுமா?`, body: `24 மணி நேரம் காத்திருந்தீர்கள். வேண்டாம் என்றால் ${rupees(amount)} செலவாகாது.` }),
  reached: (cat, amount) => ({ title: `${cat.name} ${rupees(amount)} ஆனது`, body: 'நினைவூட்டச் சொன்னீர்கள். எங்கே போனது என்று பார்க்கலாமா?' }),
  month: (month, goal) => ({ title: `${month} முடிந்தது`, body: `ஏதாவது மீதி இருந்தால், ஒருமுறை தட்டினால் ${goal} இலக்குக்கான விர்ச்சுவல் வாலட்டில் சேரும்.` }),
  debit: (merchant, amount) => ({ title: `${merchant}: நாளை ${rupees(amount)} போகும்`, body: 'இன்னும் பயன்படுத்துகிறீர்களா? UPI அல்லது கார்டு ஆப்பில் நிறுத்த நேரம் இருக்கிறது.' }),
  over: (cat, by, from) => ({ title: `${cat.name}: பட்ஜெட்டை விட ${rupees(by)} அதிகம்`, body: `கடைசியாகப் பார்த்தபோது ${from.budgetOf}டில் மீதி இருந்தது. சரி என்றால் அங்கிருந்து மாற்றுகிறேன்.` }),
  tight: (cat, left) => ({ title: `மாதம் முடியும் வரை ${cat.budget} டைட்`, body: `கடைசியாகப் பார்த்தபோது ${rupees(left)} மீதி இருந்தது. அடுத்து வாங்கும் முன் கேளுங்கள்.` }),
  used: (cat) => ({ title: `இந்த மாத ${cat.budget} முடிந்தது`, body: 'அடுத்து வாங்கும் முன் கேளுங்கள், வழி பார்க்கலாம்.' }),
  channel: 'நினைவூட்டல்',
  settings: {
    title: 'நினைவூட்டல்',
    on: 'நீங்கள் கேட்டவை, அதற்கு மேல் மிகக் குறைவு',
    off: 'ஆஃபில் உள்ளது. அமைதியாக இருப்பேன்.',
    blocked: 'உங்கள் போன் இதைத் தடுக்கிறது. அனுமதிக்க, தட்டுங்கள்.',
    show: 'ஒன்றைக் காட்ட',
    showNote: 'சுமார் 5 நொடியில் வரும்',
    coming: 'வந்துகொண்டிருக்கிறது',
    nothing: 'இன்று சொல்ல வேண்டியது எதுவும் இல்லை, அதனால் அமைதியாக இருப்பேன்',
    close: 'மூட',
  },
};
