import type { recapCopy as Copy } from '../recap.ts';

export const recapCopy: (typeof Copy)['en-IN'] = {
  of: (n, all) => `${n} / ${all}`,
  paused: 'നിർത്തിവെച്ചു', pause: 'നിർത്തിവെക്കുക', play: 'തുടരുക', listen: 'കേൾക്കാം', stop: 'നിർത്തുക', next: 'അടുത്തത്', back: 'മുമ്പത്തെ പേജ്', close: 'അടയ്ക്കുക', ways: 'സേവ് ചെയ്യാനുള്ള വഴികൾ കാണാം',
  row: (month, soFar) => (soFar ? `നിങ്ങളുടെ ${month}, ഇതുവരെ` : `നിങ്ങളുടെ ${month}`),
  rowNote: 'വേറിട്ടു നിന്നത്, ഓരോ പേജായി',
  nudge: (month) => ({ title: `നിങ്ങളുടെ ${month}`, body: 'നിങ്ങളുടെ പേയ്മെന്റുകളിൽ വേറിട്ടു നിന്നത്, ഓരോ പേജായി.' }),
};
