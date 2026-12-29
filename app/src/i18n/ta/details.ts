import type { detailsCopy as Copy } from '../details.ts';
import { rupees } from '../../core/format.ts';
import { knowCopy } from './know.ts';

export const detailsCopy: (typeof Copy)['en-IN'] = {
  title: {
    upi: 'UPI பேமெண்ட்', upi_lite: 'UPI Lite பேமெண்ட்', debit: 'கார்டு பேமெண்ட்', credit: 'கார்டு பேமெண்ட்', netbanking: 'நெட் பேங்கிங் பேமெண்ட்', autopay: 'ஆட்டோ பேமெண்ட்',
    cash: 'ATM-ல் எடுத்த கேஷ்', wallet: 'வாலட் பேமெண்ட்', transfer: 'பேங்க் டிரான்ஸ்ஃபர்',
  },
  payment: 'பேங்க் பேமெண்ட்',
  way: { upi: 'UPI', upi_lite: 'UPI Lite', debit: 'டெபிட் கார்டு', credit: 'கிரெடிட் கார்டு', netbanking: 'நெட் பேங்கிங்', autopay: 'ஆட்டோபே', cash: 'ATM', wallet: 'வாலட்', transfer: 'பேங்க் டிரான்ஸ்ஃபர்' },
  kind: { food_app: 'ஃபுட் ஆப்', eating_out: 'ஹோட்டல்', quick: 'குயிக் டெலிவரி', grocery: 'மளிகை', online: 'ஆன்லைன் கடை', store: 'கடை', cab: 'கேப்', travel: 'பயணம்', fuel: 'பெட்ரோல், டீசல்', health: 'ஹெல்த்', subscription: 'சப்ஸ்கிரிப்ஷன்', loan: 'லோன்', insurance: 'இன்சூரன்ஸ்', invest: 'முதலீடு' },
  pharmacy: 'மெடிக்கல்',
  bill: { power: 'கரண்ட்', gas: 'கேஸ்', water: 'தண்ணீர்', internet: 'இன்டர்நெட்', tv: 'TV', phone: 'போன், இன்டர்நெட்' },
  card: (bank) => `${bank} கார்டு`, creditCard: (bank) => `${bank} கிரெடிட் கார்டு`, debitCard: (bank) => `${bank} டெபிட் கார்டு`, account: (bank) => `${bank} அக்கவுண்ட்`,
  through: (x) => `${x} வழியாக`, toId: (x) => `${x} ID-க்கு`, inApp: (x) => `${x} ஆப்பில்`,
  label: { with: 'கட்டிய வழி', from: 'எங்கிருந்து', how: 'எப்படி', bought: 'வாங்கியது', order: 'ஆர்டர்', where: 'எங்கே', called: 'பேங்க்கில் பெயர்', told: 'சொன்னது', ref: 'ரெஃபரன்ஸ்' },
  bank: (name, by) => (name ? `${name} ${by}` : `பேங்க் ${by}`),
  by: { text: 'மெசேஜ்', mail: 'ஈமெயில்', both: 'மெசேஜ், ஈமெயில்' },
  told: { statement: 'உங்கள் ஸ்டேட்மெண்ட்', receipt: 'உங்கள் ரசீது', upi_lite: 'UPI Lite ஹிஸ்டரி', you: 'நீங்கள்' },
  split: (paid, people) => knowCopy.part(paid, people),
  again: (n, of, month, total, person) => `${month} மாதம் ${person ? '' : 'இங்கே '}${n === of ? `${n}-வது முறை` : `${of}-ல் ${n}-வது முறை`}, மொத்தம் ${rupees(total)}`,
};
