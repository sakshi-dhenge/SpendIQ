import type { featureCopy as Copy } from '../../recap/features.ts';
import { days, pays } from '../ends.ts';

export const featureCopy: (typeof Copy)['en-IN'] = {
  label: 'అంకెల్లో',
  clock: { a: 'మధ్యాహ్నానికి ముందు', b: 'రాత్రి 9 తర్వాత', more: { a: (by) => `రాత్రి 9 తర్వాత ఖర్చు కంటే ${by} ఎక్కువ.`, b: (by) => `మధ్యాహ్నానికి ముందు ఖర్చు కంటే ${by} ఎక్కువ.` } },
  baskets: { a: 'క్విక్ డెలివరీ', b: 'కిరాణా షాపులు', more: { a: (by) => `కిరాణా షాపుల కంటే ${by} ఎక్కువ.`, b: (by) => `క్విక్ డెలివరీ యాప్‌ల కంటే ${by} ఎక్కువ.` } },
  orders: { a: 'ఫుడ్ యాప్‌లు', b: 'రెస్టారెంట్లు', more: { a: (by) => `రెస్టారెంట్ల కంటే ${by} ఎక్కువ.`, b: (by) => `ఫుడ్ యాప్‌ల కంటే ${by} ఎక్కువ.` } },
  weekend: { a: 'శని, ఆదివారాలు', b: 'మిగతా రోజులు', more: { a: (by) => `మిగతా రోజులన్నిటి కంటే ${by} ఎక్కువ.`, b: (by) => `శని, ఆదివారాలన్నిటి కంటే ${by} ఎక్కువ.` } },
  busy: { title: 'ఎక్కువ పేమెంట్లు చేసిన రోజు', line: (count, places) => `ఒకే రోజు ${places} చోట్ల ${pays(count)}.` },
  gap: { title: 'అన్నిటికంటే పెద్ద గ్యాప్', days, line: (from, to) => `${from} నుంచి ${to} దాకా ఫుడ్ యాప్‌లకి ఏమీ కట్టలేదు.` },
  journeys: { title: 'క్యాబ్‌లు, అన్నీ కలిపి', line: (count, each) => `${pays(count)}, ఒక్కోసారి సుమారు ${each}.` },
  repeat: { title: 'అదే చోటు, అదే ధర', line: (amount, times) => `ఒకే చోట ${amount}, ${times} సార్లు.`, named: (place, amount, times) => `${place}: ${amount}, ${times} సార్లు.` },
  three: { title: 'అతి పెద్ద మూడు పేమెంట్లు', line: 'షాపుల్లో మీరు ఖర్చు చేసిన డబ్బులో ఇంత భాగం ఈ మూడు పేమెంట్లదే.' },
  halfway: { title: 'సగం ఖర్చు ఈ తేదీకే', line: (n, rest) => `షాపుల్లో మొదటి సగం ఖర్చు ${n} రోజుల్లో అయింది. మిగతా సగం ${rest} రోజుల్లో.` },
};
