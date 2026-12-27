import type { IconName } from './Icon.tsx';

/** A goal is named in their own words, in any of the three languages. The first line that knows a word in it gives the picture. */
const KNOWN: [RegExp, IconName][] = [
  [/wedding|marriage|shaadi|shadi|engagement|anniversary|शादी|विवाह|लग्न|सगाई|साखरपुडा/i, 'heart'],
  [/emergency|safety|rainy|fund|savings?|cushion|इमरजेंसी|आपात|आणीबाणी|बचत/i, 'shield'],
  [/bike|scooter|cycle|activa|bullet|royal enfield|बाइक|स्कूटर|साइकिल|सायकल|गाडी/i, 'bike'],
  [/\bcar\b|swift|creta|gaadi|कार|गाड़ी/i, 'car'],
  [/laptop|macbook|computer|\bpc\b|लैपटॉप|लॅपटॉप/i, 'laptop'],
  [/phone|iphone|mobile|pixel|oneplus|फ़ोन|फोन|मोबाइल|मोबाईल/i, 'phone'],
  [/watch|घड़ी|घड्याळ/i, 'watch'],
  [/home|house|flat|\brent\b|deposit|furniture|घर|फ्लैट|फ्लॅट/i, 'home'],
  [/course|college|fees?|study|studies|degree|masters|\bmba\b|exam|book|school|पढ़ाई|कोर्स|फीस|फी|शिक्षण|कॉलेज/i, 'book'],
  [/gift|birthday|diwali|rakhi|गिफ़्ट|गिफ्ट|तोहफ़ा|भेट|जन्मदिन|वाढदिवस|दिवाली|दिवाळी/i, 'gift'],
  [/camera|कैमरा|कॅमेरा/i, 'camera'],
  [/concert|festival|show|match|ticket|कॉन्सर्ट|टिकट|तिकीट/i, 'ticket'],
  [/loan|debt|credit|emi|कर्ज|लोन/i, 'bank'],
  [/trip|travel|holiday|vacation|tour|goa|ladakh|manali|bali|thailand|dubai|himachal|kerala|flight|यात्रा|ट्रिप|सफ़र|घूम|प्रवास|सहल|गोवा/i, 'plane'],
];
export const goalIcon = (name: string): IconName => KNOWN.find(([words]) => words.test(name))?.[1] ?? 'target';
