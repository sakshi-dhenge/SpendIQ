import type { detailsCopy as Copy } from '../details.ts';
import { rupees } from '../../core/format.ts';
import { at } from './forms.ts';
import { knowCopy } from './know.ts';

export const detailsCopy: (typeof Copy)['en-IN'] = {
  title: {
    upi: 'UPI പേയ്മെന്റ്', upi_lite: 'UPI Lite പേയ്മെന്റ്', debit: 'കാർഡ് പേയ്മെന്റ്', credit: 'കാർഡ് പേയ്മെന്റ്', netbanking: 'നെറ്റ് ബാങ്കിങ് പേയ്മെന്റ്', autopay: 'ഓട്ടോ പേയ്മെന്റ്',
    cash: 'ATM-ൽ നിന്ന് ക്യാഷ്', wallet: 'വാലറ്റ് പേയ്മെന്റ്', transfer: 'ബാങ്ക് ട്രാൻസ്ഫർ',
  },
  payment: 'ബാങ്ക് പേയ്മെന്റ്',
  way: { upi: 'UPI', upi_lite: 'UPI Lite', debit: 'ഡെബിറ്റ് കാർഡ്', credit: 'ക്രെഡിറ്റ് കാർഡ്', netbanking: 'നെറ്റ് ബാങ്കിങ്', autopay: 'ഓട്ടോപേ', cash: 'ATM', wallet: 'വാലറ്റ്', transfer: 'ബാങ്ക് ട്രാൻസ്ഫർ' },
  kind: { food_app: 'ഫുഡ് ആപ്പ്', eating_out: 'ഹോട്ടൽ', quick: 'ക്വിക്ക് ഡെലിവറി', grocery: 'ഗ്രോസറി', online: 'ഓൺലൈൻ കട', store: 'കട', cab: 'ക്യാബ്', travel: 'യാത്ര', fuel: 'പെട്രോൾ, ഡീസൽ', health: 'ഹെൽത്ത്', subscription: 'സബ്സ്ക്രിപ്ഷൻ', loan: 'ലോൺ', insurance: 'ഇൻഷുറൻസ്', invest: 'നിക്ഷേപം' },
  pharmacy: 'മെഡിക്കൽ ഷോപ്പ്',
  bill: { power: 'കറന്റ്', gas: 'ഗ്യാസ്', water: 'വെള്ളം', internet: 'ഇന്റർനെറ്റ്', tv: 'TV', phone: 'ഫോൺ, ഇന്റർനെറ്റ്' },
  card: (bank) => `${bank} കാർഡ്`, creditCard: (bank) => `${bank} ക്രെഡിറ്റ് കാർഡ്`, debitCard: (bank) => `${bank} ഡെബിറ്റ് കാർഡ്`, account: (bank) => `${bank} അക്കൗണ്ട്`,
  through: (x) => `${x} വഴി`, toId: (x) => `${x} ID-ലേക്ക്`, inApp: (x) => `${x} ആപ്പിൽ`,
  label: { with: 'കൊടുത്ത വഴി', from: 'എവിടെ നിന്ന്', how: 'എങ്ങനെ', bought: 'വാങ്ങിയത്', order: 'ഓർഡർ', where: 'എവിടെ', called: 'ബാങ്കിലെ പേര്', told: 'പറഞ്ഞത്', ref: 'റഫറൻസ്' },
  bank: (name, by) => (name ? `${name} ${by}` : `ബാങ്കിന്റെ ${by}`),
  by: { text: 'മെസേജ്', mail: 'ഇമെയിൽ', both: 'മെസേജ്, ഇമെയിൽ' },
  told: { statement: 'നിങ്ങളുടെ സ്റ്റേറ്റ്മെന്റ്', receipt: 'നിങ്ങളുടെ രസീത്', upi_lite: 'UPI Lite ഹിസ്റ്ററി', you: 'നിങ്ങൾ' },
  split: (paid, people) => knowCopy.part(paid, people),
  again: (n, of, month, total, person) => `${at(month)} ${person ? '' : 'ഇവിടെ '}${n === of ? `${n}-ാം തവണ` : `${of} തവണയിൽ ${n}-ാമത്തേത്`}, ആകെ ${rupees(total)}`,
};
