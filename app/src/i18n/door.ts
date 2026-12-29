import { inEvery } from './every.ts';

/** The live demo's first page on a phone, and the page of its pretend shop where the money leaves. */
const en = {
  /** Under the tagline: what the app does, for somebody who has never heard of it. */
  what: 'SpendIQ reads your bank’s messages, sorts every payment, and tells you what’s left as you open Swiggy or Amazon.',
  /** The one filled button. */
  tryIt: 'Try it with a demo order',
  upi: { title: 'Pay with UPI', to: (shop: string) => `Paying ${shop}`, from: 'From', bank: (name: string) => `${name} account`, account: 'Your bank account' },
};
type DoorCopy = typeof en;

const hi: DoorCopy = {
  what: 'SpendIQ आपके बैंक के मैसेज पढ़ता है, हर पेमेंट को उसकी जगह रखता है, और Swiggy या Amazon खोलते ही बताता है कि कितना बाकी है।',
  tryIt: 'डेमो ऑर्डर करके देखें',
  upi: { title: 'UPI से पेमेंट', to: (shop) => `${shop} को पेमेंट`, from: 'किस खाते से', bank: (name) => `${name} खाता`, account: 'आपका बैंक खाता' },
};

const mr: DoorCopy = {
  what: 'SpendIQ तुमच्या बँकेचे मेसेज वाचतं, प्रत्येक पेमेंट त्याच्या जागी ठेवतं आणि Swiggy किंवा Amazon उघडताच किती बाकी आहे ते सांगतं.',
  tryIt: 'डेमो ऑर्डर करून बघा',
  upi: { title: 'UPI ने पेमेंट', to: (shop) => `${shop} ला पेमेंट`, from: 'कोणत्या खात्यातून', bank: (name) => `${name} खातं`, account: 'तुमचं बँक खातं' },
};

export const doorCopy = inEvery<DoorCopy>('doorCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr });
