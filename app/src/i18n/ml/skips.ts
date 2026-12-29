import type { skipsCopy as Copy } from '../skips.ts';
import { rupees } from '../../core/format.ts';
import { at, from as out } from './forms.ts';

export const skipsCopy: (typeof Copy)['en-IN'] = {
  on: (shop) => (shop ? `${at(shop)} വേണ്ടെന്ന് വെച്ചത്` : 'വേണ്ടെന്ന് വെച്ചത്'),
  ask: 'ഏകദേശം എത്ര വരും?', leaveOut: 'തുക വേണ്ട', typeIt: 'ടൈപ്പ് ചെയ്യാം', back: 'പിന്നോട്ട്', save: 'കഴിഞ്ഞു',
  range: ({ from, to }) => (to === undefined ? `${rupees(from)}-ന് മുകളിൽ` : `${rupees(from)} മുതൽ ${rupees(to)}`),
  about: (n) => `ഏകദേശം ${n}`, least: (n) => `${n} അല്ലെങ്കിൽ കൂടുതൽ`,
  tail: { exact: '', about: 'ഏകദേശം', least: 'അല്ലെങ്കിൽ കൂടുതൽ' },
  beside: { exact: 'ചെലവായില്ല', about: 'ഏകദേശം, ചെലവായില്ല', least: 'അല്ലെങ്കിൽ കൂടുതൽ, ചെലവായില്ല' },
  inMonth: (n, month) => `${at(month)} ${n} തവണ വേണ്ടെന്ന് വെച്ചു`,
  first: (month) => `${at(month)} ആദ്യമായി വേണ്ടെന്ന് വെച്ചത്`,
  together: (n) => `ആകെ ${n}`,
  leave: (shop) => `${out(shop)} ഇറങ്ങുക`,
  title: 'വേണ്ടെന്ന് വെച്ചവ',
  notSpent: (month) => `${at(month)} ചെലവാകാത്തത്`,
  none: (month) => `${at(month)} ഒന്നും വേണ്ടെന്ന് വെച്ചിട്ടില്ല`,
  noneNote: 'ഒരു ഷോപ്പിങ് ആപ്പിൽ “വേണ്ട” ടാപ്പ് ചെയ്ത് ഇറങ്ങിയാൽ, അത് ഇവിടെ കാണാം.',
  nudges: (n, of) => `${of} അലർട്ടിൽ ${n} തവണ വേണ്ടെന്ന് വെച്ചു`,
  skipped: (n) => `${n} വേണ്ടെന്ന് വെച്ചു`, ordered: (n) => `${n} ഓർഡർ`, neither: (n) => `${n} എണ്ണത്തിൽ പേയ്മെന്റില്ല`,
  noAmount: 'തുകയില്ല', remove: 'ഇത് നീക്കുക',
  removed: 'നീക്കി', changed: (name, n) => `${name}, ${n}`,
};
