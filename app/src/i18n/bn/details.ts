import { rupees } from '../../core/format.ts';
import type { detailsCopy as Copy } from '../details.ts';

export const detailsCopy: (typeof Copy)['en-IN'] = {
  title: {
    upi: 'UPI পেমেন্ট', upi_lite: 'UPI Lite পেমেন্ট', debit: 'কার্ড পেমেন্ট', credit: 'কার্ড পেমেন্ট', netbanking: 'নেট ব্যাংকিং পেমেন্ট', autopay: 'অটো-পেমেন্ট',
    cash: 'ATM থেকে নগদ', wallet: 'ওয়ালেট পেমেন্ট', transfer: 'ব্যাংক ট্রান্সফার',
  },
  payment: 'ব্যাংক পেমেন্ট',
  way: { upi: 'UPI', upi_lite: 'UPI Lite', debit: 'ডেবিট কার্ড', credit: 'ক্রেডিট কার্ড', netbanking: 'নেট ব্যাংকিং', autopay: 'অটোপে', cash: 'ATM', wallet: 'ওয়ালেট', transfer: 'ব্যাংক ট্রান্সফার' },
  kind: { food_app: 'ফুড অ্যাপ', eating_out: 'বাইরে খাওয়া', quick: 'দ্রুত ডেলিভারি', grocery: 'বাজার', online: 'অনলাইন দোকান', store: 'দোকান', cab: 'ক্যাব', travel: 'যাতায়াত', fuel: 'জ্বালানি', health: 'স্বাস্থ্য', subscription: 'সাবস্ক্রিপশন', loan: 'লোন', insurance: 'বীমা', invest: 'বিনিয়োগ' },
  pharmacy: 'ওষুধের দোকান',
  bill: { power: 'বিদ্যুৎ', gas: 'গ্যাস', water: 'জল', internet: 'ইন্টারনেট', tv: 'টিভি', phone: 'ফোন আর ইন্টারনেট' },
  card: (bank) => `${bank} কার্ড`,
  creditCard: (bank) => `${bank} ক্রেডিট কার্ড`,
  debitCard: (bank) => `${bank} ডেবিট কার্ড`,
  account: (bank) => `${bank} অ্যাকাউন্ট`,
  through: (x) => `${x}-এর মাধ্যমে`,
  toId: (x) => `${x} ID-তে`,
  inApp: (x) => `${x} অ্যাপে`,
  label: { with: 'দিয়েছেন', from: 'কোথা থেকে', how: 'কীভাবে', bought: 'কী কিনেছেন', order: 'অর্ডার', where: 'কোথায়', called: 'ব্যাংকে নাম', told: 'তথ্যসূত্র', ref: 'রেফারেন্স' },
  bank: (name, by) => (name ? `${name}-এর ${by}` : `ব্যাংকের ${by}`),
  by: { text: 'মেসেজ', mail: 'ইমেল', both: 'মেসেজ আর ইমেল' },
  told: { statement: 'আপনার স্টেটমেন্ট', receipt: 'আপনার রসিদ', upi_lite: 'আপনার UPI Lite হিস্ট্রি', you: 'আপনি' },
  split: (paid, _people) => `${_people} জনে ${rupees(paid)}, আপনার ভাগ`,
  again: (n, of, month, total, person) => `${month} মাসে ${person ? '' : 'এখানে '}${n === of ? `${n} বার` : `${of} বারের মধ্যে ${n} নম্বর`}, মোট ${rupees(total)}`,
};
