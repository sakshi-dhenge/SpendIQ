import { rupees, weekdayName } from '../../core/format.ts';
import type { placesCopy as Copy } from '../places.ts';

export const placesCopy: (typeof Copy)['en-IN'] = {
  shop: {
    remove: (dish) => `ଗୋଟିଏ ${dish} ହଟାନ୍ତୁ`,
    cart: (n, total) => `${n}ଟି ଆଇଟମ୍ · ${rupees(total)}`,
    viewCart: 'କାର୍ଟ ଦେଖନ୍ତୁ',
    order: 'ଆପଣଙ୍କ ଅର୍ଡର୍',
    bill: 'ବିଲ୍ ହିସାବ',
    items: 'ଖାଇବାର ଦାମ୍',
    delivery: 'ଡେଲିଭରି ଫି',
    platform: 'ପ୍ଲାଟଫର୍ମ ଫି',
    gst: 'ଜିଏସଟି',
    toPay: 'ମୋଟ ଦେୟ',
    pay: (n) => `${rupees(n)} ଦିଅନ୍ତୁ`,
    pretend: 'ଏହା ଡେମୋ। Swiggy ସହ ଯୋଡ଼ା ନୁହେଁ, କୌଣସି ଅର୍ଡର୍ ହେବ ନାହିଁ।',
    placed: 'ଡେମୋ ଅର୍ଡର୍ ହେଲା',
    after: (left) => `ଏହା ପରେ ${rupees(Math.abs(left))} ${left < 0 ? 'ଅଧିକ' : 'ବାକି'}`,
    inCart: (left, total) => `ଖାଇବା ପାଇଁ ଏବେ ${rupees(Math.abs(left))} ${left < 0 ? 'ଅଧିକ' : 'ବାକି'} · କାର୍ଟରେ ${rupees(total)}`,
    done: 'ହୋଇଗଲା',
    bank: {
      from: 'ବ୍ୟାଙ୍କ୍ ମେସେଜ୍, ନମୁନା',
      body: (n) => `UPI-ରେ Swiggy-କୁ ${rupees(n)} ଦିଆଗଲା।`,
      added: 'SpendIQ ଏହାକୁ ଏ ମାସର ଖର୍ଚ୍ଚରେ ଯୋଡ଼ିଲା।',
      notAdded: 'ଏହା ନମୁନା ପେମେଣ୍ଟ୍, ତେଣୁ ଆପଣଙ୍କ ନିଜ ହିସାବରେ କିଛି ବଦଳିନାହିଁ।',
    },
  },
  more: {
    month: 'ମାସର ହିସାବ',
    how: 'ମୁଁ କିପରି କାମ କରେ',
    tryOut: { title: 'ଚଲାଇ ଦେଖନ୍ତୁ', note: 'Swiggy ଡେମୋ ଓ ନମୁନା ଆଲର୍ଟ' },
    sample: { title: 'ନମୁନା ମାସ ଦେଖନ୍ତୁ', note: 'ବୁଲି ଦେଖିବା ପାଇଁ କାଳ୍ପନିକ ଜଣଙ୍କ ମାସ' },
    putAside: 'ଆପଣଙ୍କ ହିସାବ ଅଲଗା ରଖାଯିବ, ଲିଭିବ ନାହିଁ',
    putAsideNote: 'ଏହା ଏହି ଫୋନରେ ଯେମିତି ଅଛି ସେମିତି ରହିବ। ନମୁନା ମାସରେ ଯାହା କଲେ ବି ଏଥିରେ କିଛି ବଦଳିବ ନାହିଁ, ଆଉ ଏହି ସ୍କ୍ରିନରୁ ଫେରିପାରିବେ।',
    go: 'ନମୁନା ମାସ ଦେଖନ୍ତୁ',
    stay: 'ଏବେ ନୁହେଁ',
    failed: 'ଆପଣଙ୍କ ହିସାବ ଅଲଗା ରଖିପାରିଲି ନାହିଁ, ତେଣୁ କିଛି ବଦଳିନାହିଁ।',
    visiting: 'ଏହା ନମୁନା ମାସ। ଆପଣଙ୍କ ନିଜ ହିସାବ ଏହି ଫୋନରେ ଅଛି, ଯେମିତି ଛାଡ଼ିଥିଲେ ସେମିତି।',
    back: 'ନିଜ ହିସାବକୁ ଫେରନ୍ତୁ',
  },
  helper: {
    promise: 'ମୁଁ କେବଳ ଦାମ୍ ଦେଖେ। ଅର୍ଡର୍ ଓ ପେମେଣ୍ଟ୍ ଆପଣଙ୍କ ହାତରେ।',
  },
  add: {
    tell: 'ମୁଁ କିଛି କିଣିବାକୁ ଯାଉଛି',
  },
  calendar: {
    costly: (day) => `ସାଧାରଣତଃ ${weekdayName(day, 'od-IN')} ଆପଣଙ୍କ ସବୁଠୁ ଅଧିକ ଖର୍ଚ୍ଚ ହୁଏ।`,
    whyCostly: (day) => `${weekdayName(day, 'od-IN')} ମୋର ସବୁଠୁ ଅଧିକ ଖର୍ଚ୍ଚ କାହିଁକି ହୁଏ?`,
    costlier: 'ଅଧିକ ଖର୍ଚ୍ଚ',
    aside: 'ଅଲଗା ରଖା',
    charge: 'ଟଙ୍କା କଟିବ',
    asideDay: (n) => `${rupees(n)} ଅଲଗା ରଖାଯାଇଛି`,
    chargeDay: (n) => `ପ୍ରାୟ ${rupees(n)} କଟିବ`,
  },
};
