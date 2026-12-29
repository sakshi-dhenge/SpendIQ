/**
 * What Chanakya knows about money before he looks anything up. Each entry was written from a page that was opened and read on `read`.
 * They are a head start and never the limit: he answers beyond them, and `ask.ts` says when the web has to be asked.
 *
 * What he may say follows SEBI (Investment Advisers) Regulations, 2013, as amended up to August 2026
 * (sebi.gov.in/sebi_data/attachdocs/aug-2026/1785912187595.pdf, read 2026-12-30). Regulation 2(1)(l): investment advice is advice on buying,
 * selling or dealing in securities, or on a portfolio of them, for a client's benefit, and it includes financial planning. Regulation 2(1)(m):
 * whoever gives it as a business for consideration has to register. Regulation 4(a): general comments in good faith that name no
 * security or product don't need that. SEBI's circular of 8 May 2026 (in force since 1 July 2026) adds that somebody who only educates
 * doesn't use the last thirty days' prices to name a security, or say what its price will be. So he explains the kinds, says which kind suits which
 * need, and never tells anybody to buy a named fund, share, policy or coin, or what one will earn. This is our reading, not a lawyer's.
 *
 * How to add or renew one: docs/KNOWN.md.
 */

export type Topic = 'cards' | 'loans' | 'upi' | 'fraud' | 'saving' | 'insurance' | 'tax' | 'month' | 'autopay' | 'everyday' | 'rights';
export type Ref = {
  id: string;
  topic: Topic;
  /** One to three short sentences, true on the page in `source`. */
  fact: string;
  when: string;
  step: string;
  careful: string;
  source: { name: string; url: string };
  read: string;
  /** The last day it may be told without looking again. A principle is never out of date. */
  until: string | 'never';
  /** What to ask the web when it is out of date, or when the question goes beyond it. */
  search: string;
  /** Which ideas in a question it answers, from `ideas.ts`: every idea of one line has to be there. A line with "?" is broad, and counts only when no other entry fits. */
  asks: string[];
};

const page = (name: string, url: string) => ({ name, url });
const rbi = (path: string) => page('RBI', `https://www.rbi.org.in/${path}`);
const CARDS = rbi('scripts/BS_ViewMasDirections.aspx?id=13155');
const KFS = rbi('Scripts/NotificationUser.aspx?Id=12663&Mode=0');
const APPS = rbi('Scripts/NotificationUser.aspx?Id=12848&Mode=0');
const AGENTS = rbi('Scripts/NotificationUser.aspx?Id=13665&Mode=0');
const FAILED = rbi('scripts/NotificationUser.aspx?Id=13807&Mode=0');
const LIABLE = rbi('scripts/notificationuser.aspx?Id=13543');
const MANDATE = rbi('Scripts/BS_ViewMasDirections.aspx?id=13374');
const BEWARE = rbi('commonman/Upload/english/Content/PDFs/English%20BEAWARE.pdf');
const FAME = rbi('commonman/images/FAME202426022024.pdf');
const PLAN = page('RBI, I Can Do Financial Planning', 'https://ncfe.org.in/wp-content/uploads/2023/12/I-Can-Do-Financial-Planning.pdf');
const SEBI = page('SEBI', 'https://investor.sebi.gov.in/pdf/downloadable-documents/Financial%20Education%20Booklet%20-%20English.pdf');
const HEALTH = page('IRDAI', 'https://irdai.gov.in/documents/37343/365525/%e0%a4%b8%e0%a5%8d%e0%a4%b5%e0%a4%be%e0%a4%b8%e0%a5%8d%e0%a4%a5%e0%a5%8d%e0%a4%af+%e0%a4%ac%e0%a5%80%e0%a4%ae%e0%a4%be+%e0%a4%b5%e0%a5%8d%e0%a4%af%e0%a4%b5%e0%a4%b8%e0%a4%be%e0%a4%af+%e0%a4%aa%e0%a4%b0+%e0%a4%ae%e0%a4%be%e0%a4%b8%e0%a5%8d%e0%a4%9f%e0%a4%b0+%e0%a4%aa%e0%a4%b0%e0%a4%bf%e0%a4%aa%e0%a4%a4%e0%a5%8d%e0%a4%b0+_+Master+Circular++on+Health++Insurance+Business++29052024.pdf/5e707a91-b5de-1ec1-cf18-b66273a6839d?t=1716962621002&version=1.0');
const TAX = page('Income Tax Department', 'https://www.incometax.gov.in/iec/foportal/help/individual/return-applicable-1');
const SHOPS = page('Consumer Protection (E-Commerce) Rules, 2020', 'https://consumeraffairs.gov.in/public/upload/files/E%20commerce%20rules_1732703966.pdf');

const READ = '2026-12-30';
/** A rule of RBI, IRDAI or the law stays for years, and is looked at once a year. */
const YEAR = '2027-12-31';
/** The Budget is on 1 February, and changes tax. */
const BUDGET = '2027-01-31';

const all: Omit<Ref, 'read'>[] = [
  // Cards
  {
    id: 'card-minimum', topic: 'cards', until: YEAR, source: CARDS, search: 'credit card minimum amount due interest rules RBI',
    fact: 'Paying only the minimum due keeps a card from being late, but interest then runs on the unpaid part from the day of each purchase. New purchases lose their interest-free days too.',
    when: 'The full card bill is hard to pay', step: 'Pay the whole bill, or as far above the minimum as the month allows.',
    careful: 'The yearly rate is on their own statement, so ask for it and don\'t guess one.',
    asks: ['card small pay', 'card full interest', 'card full cant', 'card minimum', 'minimum pay', 'minimum interest', 'card bill part', 'card bill cant', 'card rollover', 'card interest why', 'card bill ~short manage', 'card missed interest', 'card cant pay', 'card bill part pay'],
  },
  {
    id: 'card-free-days', topic: 'cards', until: YEAR, source: CARDS, search: 'credit card interest free period billing date rules RBI',
    fact: 'A card purchase is free of interest up to the due date only if the whole bill is paid by then. What is bought just after the bill is made gets the most days.',
    when: 'Choosing when to pay by card', step: 'Ask the bank to move the bill date to just after payday. It has to allow that at least once.',
    careful: 'One unpaid rupee of the last bill ends the free days.',
    asks: ['card freedays', 'card billdate', 'card due change', 'card when buy'],
  },
  {
    id: 'card-late', topic: 'cards', until: YEAR, source: CARDS, search: 'credit card late payment charges three days past due rule RBI',
    fact: 'A card bill is reported late, and a late fee charged, only when it stays unpaid for more than three days after the due date. The fee is on the unpaid part only.',
    when: 'A card bill was missed by a day or two', step: 'Pay today, then ask the bank to take the fee back if it was within three days.',
    careful: 'Interest is separate, and is not stopped by those three days.',
    asks: ['card late', 'card missed', 'card bill forgot', 'card due after pay', 'card days after due'],
  },
  {
    id: 'card-cash', topic: 'cards', until: YEAR, source: page('SBI Card', 'https://www.sbicard.com/en/most-important-terms-and-conditions.page'), search: 'credit card cash withdrawal charges interest',
    fact: 'Cash taken on a credit card has no interest-free days. Interest runs from the day it is withdrawn, and a cash fee comes on top.',
    when: 'They need cash and have a card', step: 'Use savings first, or compare the cost of a small bank loan.', careful: 'Rent or wallet payments by card can carry a fee too, so check the last screen.',
    asks: ['card cashout', 'card atm', 'card rent', 'card cashout why'],
  },
  {
    id: 'card-limit-use', topic: 'cards', until: 'never', source: page('CRIF High Mark', 'https://www.crifhighmark.com/blog/how-to-calculate-credit-utilisation-ratio'), search: 'credit utilisation ratio credit score',
    fact: 'How much of the card limit is used weighs on the credit score. Under about 30% across all cards is the usual advice.',
    when: 'A high card bill, or a score that fell', step: 'Pay part of the bill before it is made, so a smaller one is reported.', careful: 'Regular high use can hurt the score even when every bill is paid on time.',
    asks: ['card limit use', 'card limit full', 'card limituse', 'score limituse', 'score card use', 'limituse percent'],
  },
  {
    id: 'card-emi', topic: 'cards', until: YEAR, source: CARDS, search: 'credit card EMI conversion no cost EMI rules RBI',
    fact: 'Turning a card purchase into EMIs is a loan. The bank has to show the principal, the interest and any discount before they agree, and may not call it no-cost when there is interest in it.',
    when: 'An offer of EMI or no-cost EMI', step: 'Add up all EMIs and fees, and compare that with the price paid at once.', careful: 'A discount lost by choosing EMI is a cost as well.',
    asks: ['nocost', 'card emi', 'emi convert', 'emi shopping', 'emi or full', 'card bill convert'],
  },
  {
    id: 'card-close', topic: 'cards', until: YEAR, source: CARDS, search: 'credit card closure rules seven working days RBI',
    fact: 'The bank has to close a credit card within seven working days of being asked, once every due is paid, and tell them when it is done.',
    when: 'A card they no longer want', step: 'Move autopays off it, pay the last bill, then ask by app or email and keep the reply.',
    careful: 'Closing a card lowers the total limit, so the others look fuller to a credit bureau.',
    asks: ['card use keep', 'card use close', 'card close', 'card annualfee stop', 'card many keep'],
  },
  {
    id: 'card-wrong-charge', topic: 'cards', until: YEAR, source: CARDS, search: 'credit card disputed transaction chargeback rules RBI',
    fact: 'If a card bill has a charge that isn\'t theirs, the bank has to explain it with proof within 30 days. It can\'t add charges on a payment reported as fraud until that is settled.',
    when: 'A wrong or double charge on a card', step: 'Dispute it in the bank\'s app the day it is seen, and keep the number.', careful: 'Ask the shop as well, because its refund can be quicker.',
    asks: ['chargeback', 'card wrongcharge', 'card twice', 'card bill unknown'],
  },
  // Loans
  {
    id: 'loan-order', topic: 'loans', until: 'never', source: PLAN, search: 'which loan to pay off first highest interest',
    fact: 'Every EMI and card minimum comes first. Whatever is extra goes to the debt with the highest yearly interest, because that one grows fastest.',
    when: 'More than one loan or card to pay', step: 'List each debt with its yearly rate, and pay extra on the top one only.', careful: 'Keep a little for emergencies, or the next surprise becomes a new loan.',
    asks: ['loan which first', 'loan many', 'loan clear fast', 'loan rid', 'card loan first', 'loan or invest', 'loan or save', 'loan card where', 'loan card put', 'loan extra where', 'loan many put', 'emi many first', 'loan or emergency'],
  },
  {
    id: 'loan-prepay', topic: 'loans', until: YEAR, source: rbi('Scripts/NotificationUser.aspx?Id=12878'), search: 'loan prepayment foreclosure charges rules RBI',
    fact: 'A lender can\'t charge a person for paying a floating-rate loan early, in part or in full, when it isn\'t for business. That holds for loans given or renewed from 1 January 2026.',
    when: 'Extra money, and a loan running', step: 'Ask the lender for the closing amount and any fee in writing, and compare it with the interest left.',
    careful: 'A fixed-rate loan may have a fee, but only the one stated in its papers.',
    asks: ['loan early', 'loan foreclose', 'emi early', 'loan close charge', 'loan part pay', 'loan extra', 'loan early extra', 'emi extra', 'loan clear extra'],
  },
  {
    id: 'loan-true-cost', topic: 'loans', until: YEAR, source: KFS, search: 'loan key facts statement APR rules RBI',
    fact: 'Before a loan, the lender has to give a key facts statement with its yearly cost, the APR, which counts the fees too. A charge that isn\'t on it can\'t be taken without their consent.',
    when: 'Choosing or comparing loans', step: 'Compare loans by the APR and the total to pay back, not by the EMI.', careful: 'A longer loan has a smaller EMI and costs more in all.',
    asks: ['loan compare', '?loan take', 'loan hidden', '?loan charge', 'loan cheap', 'loan check', '?emi compare', 'loan interest compare', 'apr', 'emi small long', 'loan flat'],
  },
  {
    id: 'loan-late', topic: 'loans', until: YEAR, source: rbi('Scripts/NotificationUser.aspx?Id=12527&Mode=0'), search: 'loan EMI bounce penal charges rules RBI',
    fact: 'A missed EMI brings a penalty that has to be in the loan papers. It can\'t be added to the interest rate, and no interest may be charged on it.',
    when: 'An EMI was missed or will be', step: 'Tell the lender before the due day, and ask what it can move.', careful: 'A missed EMI also goes on the credit report.',
    asks: ['emi missed', 'emi late', 'emi bounce', 'loan missed', 'emi cant', 'loan cant', 'loan late', 'emi late charge'],
  },
  {
    id: 'loan-app', topic: 'loans', until: YEAR, source: APPS, search: 'digital lending app rules RBI registered lender check',
    fact: 'A loan app has to work for a bank or finance company under RBI, which names the app on its own website. The money comes from that lender straight to their account, and is paid back straight to it.',
    when: 'Before borrowing in an app', step: 'Find the lender\'s name in the app, then the app\'s name on that lender\'s website.', careful: 'It may not read contacts, call logs or photos.',
    asks: ['loan app', 'loan instant', 'loan online', 'app contacts'],
  },
  {
    id: 'loan-give-back', topic: 'loans', until: YEAR, source: APPS, search: 'digital loan cooling off period RBI rule',
    fact: 'A loan taken in an app can be given back in its first days: only the amount and the interest for those days, no penalty. The papers say how long, and it is at least one day.',
    when: 'They regret an app loan just taken', step: 'Ask the lender today to close it in the cooling-off period.', careful: 'A processing fee stated beforehand may be kept.',
    asks: ['loan regret', 'loan cancel', 'loan giveback', 'loan back happened'],
  },
  {
    id: 'loan-fee-first', topic: 'loans', until: 'never', source: BEWARE, search: 'loan fraud advance processing fee',
    fact: 'A real lender takes its processing fee out of the loan. Whoever wants a fee, GST or a first EMI before paying out is a fraud.',
    when: 'Somebody asks for money to release a loan', step: 'Pay nothing and block them. If they paid, call the bank and 1930 now.', careful: 'Logos, ID cards and approval letters are easy to fake.',
    asks: ['loan feefirst', 'loan approved call', 'loan approved pay', 'loan approved message', 'loan message pay'],
  },
  {
    id: 'loan-agents', topic: 'loans', until: YEAR, source: AGENTS, search: 'loan recovery agent rules RBI calling hours harassment',
    fact: 'From 1 January 2027 a bank\'s loan agents may call or visit only between 8 am and 7 pm. They may not threaten or shame a borrower, their family, friends or colleagues.',
    when: 'Agents call, visit or threaten', step: 'Save the calls and messages, and complain to the lender in writing, then to the RBI Ombudsman.', careful: 'The loan still has to be paid, so ask the lender for new dates too.',
    asks: ['agent harass', 'loan harass', 'emi harass', 'agent call', 'agent home', 'loan family call', 'agent office', 'agent family', 'emi call home'],
  },
  {
    id: 'loan-report', topic: 'loans', until: YEAR, source: FAME, search: 'free credit report once a year credit score correction RBI',
    fact: 'Everybody gets one full credit report with its score free in each calendar year, on the credit bureau\'s own website. Paying on time and borrowing within one\'s means raise the score.',
    when: 'A low score, or before a loan', step: 'Look for a loan or a late mark that isn\'t theirs, and ask the bureau to correct it.', careful: 'After 30 days without an answer, the RBI Ombudsman takes the complaint.',
    asks: ['loan refuse', 'loan refuse score', 'loan refuse bank', 'score', 'report free', 'loan rejected'],
  },
  {
    id: 'loan-for-wants', topic: 'loans', until: 'never', source: PLAN, search: 'pay later BNPL charges credit score',
    fact: 'Pay later, EMI and a loan for a phone, party or wedding are all borrowing. None of them grows money, so all of it has to come out of later pay.',
    when: 'Borrowing for something they want', step: 'Know which month\'s money pays it back before saying yes.', careful: 'Several small ones are easy to miss, and each has its own due date and fee.',
    asks: ['paylater', 'loan wedding', '?loan phone', 'loan phone take', 'loan trip', 'loan festival', 'wedding borrow'],
  },
  // UPI and bank
  {
    id: 'upi-pin', topic: 'upi', until: 'never', source: BEWARE, search: 'UPI collect request QR code fraud receive money PIN',
    fact: 'A UPI PIN only ever sends money. Receiving it never needs a PIN, a QR scan or a request to approve.',
    when: 'Somebody says "scan" or "enter PIN" to get paid', step: 'Decline the request, and let them pay to the number or UPI ID.', careful: 'Buyers on resale apps and "refund" callers use this most.',
    asks: ['qr scan receive', 'pin receive', 'qr receive', 'collect', 'qr scan fraud', 'resale pay', 'pin refund', 'qr refund', 'qr safe', 'resale pin', 'resale money receive', 'resale link'],
  },
  {
    id: 'upi-wrong', topic: 'upi', until: YEAR, source: page('Kotak Mahindra Bank', 'https://kotak.com/en/stories-in-focus/accounts-deposits/savings-account/how-to-get-back-money-transferred-to-a-wrong-account.html'), search: 'money sent to wrong UPI ID or account how to get it back',
    fact: 'A payment that reached a wrong person can\'t simply be pulled back. The bank can ask for it, and needs that person\'s consent.',
    when: 'Money went to the wrong number or account', step: 'Ask the receiver, and write to the bank the same day with the payment\'s reference.', careful: 'Nobody needs a PIN or an OTP to return money.',
    asks: ['pay wrongperson', 'wrongperson back'],
  },
  {
    id: 'upi-failed', topic: 'upi', until: YEAR, source: FAILED, search: 'failed UPI transaction refund time limit compensation RBI',
    fact: 'Money taken for a payment that failed has to come back by itself: by the next day for UPI to a person, within five days for a shop, a card or an ATM. After that the bank owes ₹100 a day.',
    when: 'Debited, and the other side got nothing', step: 'Check the status in the app. After the limit, raise it there and then with the bank.', careful: 'Don\'t pay twice before looking, and don\'t call a number found in a search.',
    asks: ['pay failed', 'debited notgot', 'atm notgot', 'pay stuck', 'debited failed', 'refund failed'],
  },
  // Fraud
  {
    id: 'fraud-first-hour', topic: 'fraud', until: YEAR, source: LIABLE, search: 'report cyber fraud 1930 bank first steps',
    fact: 'Whatever is taken after they have told the bank is the bank\'s loss, so minutes count. The bank has to take the report day and night.',
    when: 'Money is gone, or a PIN or OTP was shared', step: 'Now: call the bank to block it, then 1930 or cybercrime.gov.in, and keep both numbers.', careful: 'Whoever offers to recover the money for a fee is the next fraud.',
    asks: ['fraud happened', 'fraud now', 'otp shared', 'account hacked', 'debited unknown', 'fraud report', 'fraud money back', 'link clicked', 'account emptied', 'money stolen', 'account stolen', 'account debited unknown', 'fraud pay happened', 'link shared'],
  },
  {
    id: 'fraud-who-pays', topic: 'fraud', until: YEAR, source: LIABLE, search: 'RBI customer liability fraudulent electronic transactions rules zero liability days',
    fact: 'For payments from 1 January 2027 they lose nothing if the bank was at fault, or if neither was and they reported it within five days. If they gave the PIN or OTP, the loss is theirs until they report it.',
    when: 'Whether the bank has to give stolen money back', step: 'Report to the bank and to 1930 the same day, and note the complaint number.', careful: 'The bank has to prove that it was their fault.',
    asks: ['otp back bank', 'shared back bank', 'fraud liable', 'fraud days', 'fraud bank refund', 'liable days', 'fraud rule', 'bank refund stolen', 'bank refund fraud', 'bank refuse stolen', 'bank refuse fraud', 'bank back stolen'],
  },
  {
    id: 'fraud-small-loss', topic: 'fraud', until: YEAR, source: LIABLE, search: 'RBI compensation small value digital fraud 25000 rules',
    fact: 'Somebody tricked out of up to ₹50,000 from 1 January 2027 can get back 85% of the loss, at most ₹25,000, once in a lifetime. The bank and 1930 must both be told within five days.',
    when: 'They were tricked into paying or sharing', step: 'Report to both, then ask the bank for the compensation form.', careful: 'It runs for one year, and the bank first checks that the loss is real.',
    asks: ['fraud compensation', 'otp shared compensation', 'shared compensation', 'fraud happened back', 'otp shared back'],
  },
  {
    id: 'fraud-secrets', topic: 'fraud', until: 'never', source: BEWARE, search: 'fake KYC call OTP fraud bank',
    fact: 'No bank, RBI or real company ever asks for an OTP, PIN, CVV or password. "KYC will expire" and "account will be blocked" are how they hurry people.',
    when: 'A call, message or link about KYC, a block or a reward', step: 'Hang up, and open the bank\'s own app or call the number on the card.', careful: 'Knowing their name or birthday proves nothing.',
    asks: ['fraud pin', 'fraud otp', 'kyc', 'otp ask', 'cvv ask', 'link real', 'account blocked call', 'link bank', 'call bank real', 'message real', 'message blocked', 'message otp', 'call otp', 'message kyc', 'power message', 'call cvv'],
  },
  {
    id: 'fraud-screen', topic: 'fraud', until: 'never', source: BEWARE, search: 'screen sharing app fraud bank',
    fact: 'Whoever sees the screen sees the OTP and the PIN. A caller who asks to install an app or share the screen can empty the account.',
    when: 'Support asks for a screen-sharing app or an app file', step: 'Remove the app, switch off the internet, and change PIN and passwords from another phone.', careful: 'Install only from the app store, never from a link in a chat.',
    asks: ['screenshare', 'screenshare install', 'app file', 'app remote', 'install ask', 'message install', 'call install', 'link install', 'helpline install'],
  },
  {
    id: 'fraud-arrest', topic: 'fraud', until: 'never', source: page('Press Information Bureau', 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2355644&reg=48&lang=2'), search: 'digital arrest fraud government advisory',
    fact: 'There is no "digital arrest" in law. Police, CBI, customs, ED and judges don\'t arrest anybody on a video call, and none of them takes money to close a case.',
    when: 'A caller speaks of a parcel, a case or an arrest', step: 'Hang up, tell somebody close, and call 1930.', careful: 'Uniforms, warrants and court papers on a screen are props.',
    asks: ['arrest', 'police call', 'parcel call', 'police money', 'parcel police', 'police fraud', 'call police'],
  },
  {
    id: 'fraud-pay-first', topic: 'fraud', until: 'never', source: BEWARE, search: 'job offer lottery prize fee fraud',
    fact: 'A real job, prize, parcel or government benefit never asks for money first. Small early payouts are there to win trust before the big ask.',
    when: 'A job, task, lottery, gift or subsidy that wants a fee', step: 'Pay nothing, and look the company up on its own website.', careful: 'A "refundable" deposit is the same trick.',
    asks: ['job feefirst', 'job task', 'task money', 'task real', 'lottery', 'prize', 'job fraud', 'job online real', 'scheme feefirst', 'parcel feefirst', 'job pay first', 'prize pay', 'scheme fraud', 'job feefirst real'],
  },
  {
    id: 'fraud-high-return', topic: 'fraud', until: 'never', source: BEWARE, search: 'guaranteed high return investment scheme fraud check registered',
    fact: 'Return and risk go together, so a high return that is steady or guaranteed is the first sign of a fraud. The first payouts often come from the next people\'s money.',
    when: 'A scheme, group or app that promises to grow money fast', step: 'Check that SEBI or RBI lists the company, and report it on sachet.rbi.org.in.', careful: 'Profit shown in an app isn\'t money until it is in the bank.',
    asks: ['doublemoney', 'return sure', 'return high', 'invest group', 'invest sure', 'tradingtips', 'chain', 'invest app real', 'invest daily', 'return daily', 'daily percent', 'invest high', 'invest real app', 'invest daily percent', 'return percent group', 'doublemoney invest'],
  },
  {
    id: 'fraud-friend-asks', topic: 'fraud', until: 'never', source: BEWARE, search: 'impersonation fraud friend relative asks money',
    fact: 'A message, picture or voice can be copied. An urgent request for money from a friend, relative or boss may come from somebody else.',
    when: 'Somebody known asks for money from a new number', step: 'Call them on the old number before paying.', careful: '"Don\'t tell anybody" and "right now" are the warning.',
    asks: ['friend newnumber', 'boss ask money', 'friend urgent', 'friend hacked', 'voice clone', 'boss newnumber', 'giftcard ask', 'boss giftcard', 'newnumber ask money', 'newnumber money urgent'],
  },
  {
    id: 'fraud-helpline', topic: 'fraud', until: 'never', source: BEWARE, search: 'fake customer care number fraud',
    fact: 'Customer care numbers in search results are often a fraud\'s own. A real one is on the company\'s website, in its app or on the back of the card.',
    when: 'Looking for a helpline', step: 'Take the number from the app or the official website.', careful: 'A care number is never an ordinary mobile number.',
    asks: ['helpline real', 'helpline search'],
  },
  {
    id: 'fraud-mule', topic: 'fraud', until: 'never', source: BEWARE, search: 'money mule bank account rent fraud',
    fact: 'Letting somebody pass money through one\'s account, for a fee or a favour, can make the police treat the account\'s owner as part of a fraud.',
    when: 'An offer to rent or lend a bank account or UPI', step: 'Say no. If strange money came in, tell the bank and don\'t send it on.', careful: 'A student or friend asking "just once" is how it starts.',
    asks: ['account rentout', 'unknown credited', 'account lend'],
  },
  {
    id: 'fraud-sim', topic: 'fraud', until: 'never', source: BEWARE, search: 'SIM swap fraud what to do',
    fact: 'A phone that loses its network for long, where it usually works, can mean that somebody took out a copy of the SIM and gets the OTPs.',
    when: 'No signal for hours, or a lost phone', step: 'Call the operator from another phone to block the SIM, then the bank.', careful: 'Nobody from the operator needs an OTP for an upgrade.',
    asks: ['sim gone', 'sim swap', 'phone lost upi', 'phone lost bank', 'phone stolen'],
  },
  // Saving
  {
    id: 'save-emergency', topic: 'saving', until: 'never', source: PLAN, search: 'emergency fund how much India',
    fact: 'Money for emergencies comes before investing and before a new loan. It has to be easy to take out, so its return matters less.',
    when: 'No reserve yet, or asking where to start', step: 'Start with one month of bills in a separate account, then add to it each payday.', careful: 'Use it for a job, health or a repair, and fill it again.',
    asks: ['jobloss reserve', 'jobloss much need', 'emergency', 'save start', 'reserve much'],
  },
  {
    id: 'save-first', topic: 'saving', until: 'never', source: FAME, search: 'how to save money every month from salary',
    fact: 'Money set aside before spending gets saved, and what is left at the end rarely does.',
    when: 'Nothing is left at the end of the month', step: 'Move a small fixed amount on payday by standing order, and live on the rest.', careful: 'Begin with an amount that survives a bad month.',
    asks: ['save cant', 'save habit', 'save payday', 'save auto', 'payrise', 'budgetrule', 'save cant payday'],
  },
  {
    id: 'save-deposits', topic: 'saving', until: YEAR, source: FAME, search: 'fixed deposit recurring deposit interest rate today',
    fact: 'A fixed or recurring deposit pays more than a savings account. Taking a fixed deposit out early costs a penalty.',
    when: 'Money that isn\'t needed for some months', step: 'Split it into two or three deposits, so one can be broken alone.', careful: 'The rate differs by bank and changes, and the interest is taxable.',
    asks: ['rd fd', 'fd meaning', 'rd meaning', 'fd break', 'fd or', 'rd or', 'savingsaccount or', 'fd early', 'park money', 'save idle'],
  },
  {
    id: 'save-bank-safe', topic: 'saving', until: YEAR, source: FAME, search: 'DICGC deposit insurance limit',
    fact: 'If a bank fails, deposit insurance pays each person up to ₹5 lakh, principal and interest together, for everything they hold in that bank in the same name.',
    when: 'A small bank with a high rate, or fear for a bank', step: 'Keep less than that in any one bank.', careful: 'Funds, shares and company deposits aren\'t covered.',
    asks: ['bank fail', 'fd safe', 'bank safe', 'smallbank'],
  },
  {
    id: 'save-ppf', topic: 'saving', until: '2027-03-31', source: page('National Savings Institute', 'https://www.nsiindia.gov.in/InternalPage.aspx?Id_Pk=55'), search: 'PPF rules interest rate current quarter',
    fact: 'PPF takes ₹500 to ₹1.5 lakh in a financial year and stays for fifteen full ones. Part of it can be taken out every year from the seventh.',
    when: 'Safe saving for many years', step: 'Use it only for money that can stay that long.', careful: 'The government sets the rate, and it can change, so look it up.',
    asks: ['ppf meaning', 'ppf withdraw', 'ppf or', 'ppf rule', 'ppf good', 'save long safe'],
  },
  {
    id: 'save-nps', topic: 'saving', until: YEAR, source: page('PFRDA', 'https://pfrda.org.in/documents/33652/676426/Exits+and+Withdrawals+under+NPS+for+All+Citizen+Model.pdf'), search: 'NPS withdrawal exit rules PFRDA',
    fact: 'NPS is for retirement. After three years, up to a quarter of their own contributions can be taken out, for set reasons such as treatment, a first home or a child\'s studies.',
    when: 'Thinking about NPS, or needing money from it', step: 'Put in only what can wait until about sixty.', careful: 'Part of it has to become a pension at the end, unless the sum is small.',
    asks: ['nps meaning', 'nps withdraw', 'nps or', 'nps good', 'nps rule', 'retire save'],
  },
  {
    id: 'save-epf', topic: 'saving', until: '2027-02-28', source: page('Press Information Bureau', 'https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2338531&reg=48&lang=2'), search: 'EPF withdrawal rules unemployment EPFO latest',
    fact: 'PF can be taken out in part. In November 2026 EPFO\'s board decided that 10% has to stay instead of 25%, and that the last part can be had two months after leaving work instead of twelve.',
    when: 'Between jobs, or thinking of taking PF out', step: 'Check on EPFO\'s website that the new terms are in force, then claim there.', careful: 'It is retirement money, and what is taken out stops growing.',
    asks: ['epf withdraw', 'epf jobloss', 'epf rule'],
  },
  {
    id: 'save-sip', topic: 'saving', until: 'never', source: SEBI, search: 'SIP mutual fund meaning risk',
    fact: 'A SIP puts a fixed amount into a mutual fund at regular times, so it buys more units when prices are low. Its value can still fall, and nobody can promise a return.',
    when: 'Money for goals many years away', step: 'Start small, and only with money not needed for at least five years.', careful: 'Stopping when the market falls turns a dip into a loss.',
    asks: ['sip meaning', 'sip fall', 'sip stop', 'mf meaning', 'mf safe', 'sip or', 'sip safe', 'mf fall', 'sip start', 'mf or', 'invest start', 'sip withdraw', 'mf withdraw', 'sip fall withdraw', 'mf fall stop'],
  },
  {
    id: 'save-by-when', topic: 'saving', until: 'never', source: FAME, search: 'where to keep money short term long term safe liquid',
    fact: 'Saving has three sides: how safe it is, how fast it can be taken out, and what it earns. Nothing has the best of all three.',
    when: 'Choosing where money should go', step: 'Say when it is needed: soon goes in a deposit, many years away can bear ups and downs.', careful: 'A higher return always means a higher chance of loss.',
    asks: ['invest where', 'save where', 'risk return', 'money put where', 'invest or'],
  },
  {
    id: 'save-spread', topic: 'saving', until: 'never', source: FAME, search: 'gold investment options India diversification',
    fact: 'Gold, shares and deposits don\'t all fall together, so a mix of them hurts less than any one alone.',
    when: 'All money in one thing, or asking about gold', step: 'Keep gold as a part, beside deposits and long-term savings.', careful: 'Gold pays no interest and its price can fall.',
    asks: ['gold invest', 'gold or', 'gold good', 'spread', 'gold save', 'shares or', 'gold meaning buy'],
  },
  {
    id: 'save-inflation', topic: 'saving', until: 'never', source: FAME, search: 'inflation rate India current',
    fact: 'When prices rise 6% and money earns 4%, it buys less every year although the balance grows.',
    when: 'A lot of money lies in cash or a savings account', step: 'Keep the reserve easy to reach, and let the rest earn at least as much as prices rise.', careful: 'Chasing a high return to beat prices brings its own risk.',
    asks: ['inflation', 'money idle', 'savingsaccount idle'],
  },
  {
    id: 'save-advice', topic: 'saving', until: YEAR, source: page('SEBI', 'https://investor.sebi.gov.in/investment_advisor.html'), search: 'SEBI registered investment adviser check fee commission',
    fact: 'An investment adviser has to be registered with SEBI, is paid by the client, and can\'t guarantee a return. A distributor earns a commission from what is sold.',
    when: 'Following a tip, an agent or a paid course', step: 'Ask "who pays you for this?" and look the name up on SEBI\'s website.', careful: 'Live trading tips on social media are warned against by SEBI.',
    asks: ['adviser', 'invest agent', 'invest influencer', 'mf agent', 'invest call'],
  },
  {
    id: 'save-nominee', topic: 'saving', until: 'never', source: FAME, search: 'bank account nominee rules',
    fact: 'A nominee receives the money in an account when its owner dies. Without one, the family has a slow claim to make.',
    when: 'Any account, deposit, fund or policy', step: 'Open each app and check that a nominee is named.', careful: 'A nominee holds it for the legal heirs, so a will is still needed.',
    asks: ['nominee', 'account death'],
  },
  // Insurance
  {
    id: 'cover-life', topic: 'insurance', until: 'never', source: FAME, search: 'term insurance meaning how much cover',
    fact: 'Term insurance pays the family if the person dies in those years, and nothing otherwise. RBI\'s advice is not to combine savings with insurance.',
    when: 'Somebody lives on their income, or an agent offers a savings policy', step: 'Look at the need for cover and the wish to save as two separate choices.', careful: 'With nobody depending on their pay, it can wait.',
    asks: ['lifeinsurance good', 'lifeinsurance take', 'lifeinsurance agent', 'terminsurance', 'lifeinsurance meaning', 'lifeinsurance need', 'lifeinsurance invest', 'insurance invest', 'insurance return', 'insurance or'],
  },
  {
    id: 'cover-forced', topic: 'insurance', until: 'never', source: FAME, search: 'bank forcing insurance with loan or FD complaint',
    fact: 'A bank can\'t force insurance or an investment on anybody along with a deposit or a loan.',
    when: 'The bank says a policy is needed to get something else', step: 'Ask for that rule in writing, and complain to the bank if it was sold without asking.', careful: 'Read before signing, and leave no form blank.',
    asks: ['insurance forced', 'bank forced', 'insurance unasked', 'insurance loan with'],
  },
  {
    id: 'cover-health-check', topic: 'insurance', until: YEAR, source: HEALTH, search: 'health insurance what to check waiting period sub limits IRDAI',
    fact: 'Every health policy comes with a Customer Information Sheet: what isn\'t covered, the waiting periods, the limits inside the cover, and what they pay themselves.',
    when: 'Choosing a health policy, or relying on the office one', step: 'Read that sheet for room limits, waiting periods and their own share before the price.', careful: 'Cover from an employer usually ends with the job.',
    asks: ['healthinsurance take', 'healthinsurance before', 'healthinsurance choose', 'healthinsurance need', 'healthinsurance meaning', 'healthinsurance office', 'waitingperiod', 'healthinsurance check', 'healthinsurance or'],
  },
  {
    id: 'cover-free-look', topic: 'insurance', until: YEAR, source: HEALTH, search: 'insurance free look period cancel policy IRDAI',
    fact: 'A new health policy can be cancelled within 30 days of getting its papers, if the terms aren\'t what they expected.',
    when: 'Regret after buying a policy', step: 'Write to the insurer inside the 30 days and keep the acknowledgement.', careful: 'After that, cancelling follows the policy\'s own terms.',
    asks: ['insurance cancel', 'insurance regret', 'healthinsurance cancel', 'insurance giveback'],
  },
  {
    id: 'cover-claims', topic: 'insurance', until: YEAR, source: HEALTH, search: 'health insurance cashless claim time limit rejected complaint IRDAI',
    fact: 'A health insurer has to decide on a cashless request within one hour, and on the discharge within three. After 60 months of cover it can refuse a claim over something not told only if it proves fraud.',
    when: 'A hospital stay, or a claim that is late or refused', step: 'Ask for the refusal in writing with its clause, then go to the insurer\'s grievance officer and the Insurance Ombudsman.', careful: 'Tell every past illness when buying, because hiding one is the commonest trouble later.',
    asks: ['insurance claimrefused', 'healthinsurance claim', 'cashless', 'claim claimrefused', 'insurance illness tell', 'insurance refuse', 'insurance hospital refuse', 'claim hospital', 'insurance claim'],
  },
  // Tax
  {
    id: 'tax-regimes', topic: 'tax', until: BUDGET, source: TAX, search: 'new tax regime vs old tax regime slabs current year salaried',
    fact: 'The new tax regime applies by itself: lower rates, few deductions. The old one has higher rates, and allows deductions for PF, life and health cover, and rent. A salaried person can choose each year in a return filed on time.',
    when: 'Choosing a regime', step: 'Put pay and deductions into the calculator on incometax.gov.in for both.', careful: 'Slabs change with a Budget, so look up this year\'s.',
    asks: ['regime', 'tax or which', 'tax save salary', 'tax less', 'regime or', 'tax salary save'],
  },
  {
    id: 'tax-deductions', topic: 'tax', until: BUDGET, source: page('Income Tax Department', 'https://www.incometax.gov.in/iec/foportal/help/new-tax-vs-old-tax-regime-faqs'), search: 'old tax regime deductions 80C 80D HRA limits current year new Income Tax Act section numbers',
    fact: '80C, section 123 since April 2026, for PF, PPF, ELSS funds, life cover and tuition fees, ₹1,50,000 a year in all, 80D for health cover, and HRA for rent lower the tax only in the old regime. In the new one they change nothing.',
    when: 'Buying something "to save tax"', step: 'Settle the regime first, then count what is already paid, such as PF and rent.', careful: 'The Income-tax Act of 2025 gave these sections new numbers for pay from April 2026.',
    asks: ['deduction', 'hra', 'tax rent', 'tax insurance', 'tax invest save', 'tax ppf', 'tax proof'],
  },
  {
    id: 'tax-tds', topic: 'tax', until: BUDGET, source: SEBI, search: 'TDS on FD interest limit form to avoid TDS current year',
    fact: 'Banks take tax, TDS, from the interest on fixed and recurring deposits once it passes a set amount in a year. Savings account interest has no TDS and is still taxable.',
    when: 'Interest came in smaller than expected', step: 'See the year\'s tax statement on incometax.gov.in, and count the TDS in the return.', careful: 'The limit and the form for low incomes change, so look them up.',
    asks: ['tds', 'fd tax', 'interest tax', 'rd tax'],
  },
  // The month
  {
    id: 'month-uneven-pay', topic: 'month', until: 'never', source: PLAN, search: 'how to budget irregular income freelancer',
    fact: 'When pay isn\'t regular, the steady number is what a usual month costs. Good months then fill a reserve that pays for the thin ones.',
    when: 'Freelance, gig, commission or business income', step: 'Keep all pay in one account, and pay themselves the same amount every month.', careful: 'Fix rent and EMIs by a thin month, not by the best one.',
    asks: ['unevenpay', 'unevenpay manage', 'unevenpay nopay', 'unevenpay gap'],
  },
  {
    id: 'month-no-pay', topic: 'month', until: 'never', source: PLAN, search: 'lost job what to do money EMI PF insurance India',
    fact: 'When pay stops, needs come first: home, food, medicine, power and the EMIs. Everything wanted waits.',
    when: 'A job ended, or a month without income', step: 'Pause autopays today, and speak to lenders and the landlord before a date is missed.', careful: 'Office health cover may end with the job, so ask for its last day.',
    asks: ['jobloss', 'job gone', 'nopay manage', 'nopay', 'nopay home'],
  },
  {
    id: 'month-gap', topic: 'month', until: 'never', source: PLAN, search: 'short of money before salary cheapest way to borrow',
    fact: 'To cover a gap: first drop or move something they want, then use the reserve, and only then borrow, at the lowest total cost.',
    when: 'Money ends before the month does', step: 'Ask which bill can be paid a week later. Many can, when asked before the due day.', careful: 'A new loan to pay an old one only helps when it costs less in all.',
    asks: ['gap', 'loan salary before', 'gap borrow', 'manage ~short', 'borrow or'],
  },
  {
    id: 'month-dated-goal', topic: 'month', until: 'never', source: SEBI, search: 'how to save for a wedding or trip by a date',
    fact: 'A festival, wedding or trip with a date is easiest as an amount each month: what it costs, over the months that are left.',
    when: 'A big day is coming', step: 'Settle one total before the first booking, then set the monthly amount aside.', careful: 'Gifts, clothes and travel are the parts people forget.',
    asks: ['wedding save', 'festival save', 'trip save', 'wedding budget', 'festival budget', 'festival overspend', 'wedding manage', 'festival manage'],
  },
  // Autopay
  {
    id: 'autopay-rules', topic: 'autopay', until: YEAR, source: MANDATE, search: 'autopay e-mandate rules RBI cancel notification',
    fact: 'They have to be told at least 24 hours before an autopay takes money, and can skip that one payment or end the whole autopay at any time. Setting one up costs nothing.',
    when: 'A subscription renews, or a free trial ends', step: 'Open autopay or mandates in the UPI app or the bank\'s card page, and end it there.', careful: 'Deleting an app doesn\'t end its autopay.',
    asks: ['autopay stop', 'autopay rule', 'subscription stop', 'trial', 'autopay meaning', 'autopay debited', 'subscription debited', 'autopay safe', 'autopay find', 'autopay subscription', 'autopay subscription stop'],
  },
  {
    id: 'autopay-after-stop', topic: 'autopay', until: YEAR, source: FAILED, search: 'debit after mandate cancelled bank responsible RBI',
    fact: 'If a bank debit goes through after they cancelled its mandate with the bank, the bank is responsible, and has to settle it by the next day.',
    when: 'Money was still taken after cancelling', step: 'Send the bank the cancellation and the debit together.', careful: 'Cancelling with the shop alone doesn\'t count, so keep proof of the bank\'s.',
    asks: ['autopay stopped debited', 'subscription stopped debited'],
  },
  // Everyday
  {
    id: 'shop-last-screen', topic: 'everyday', until: YEAR, source: SHOPS, search: 'online shopping hidden charges platform fee rules India',
    fact: 'The price that counts is the total on the last screen. A shop has to show it with each part: delivery, handling and tax, and which parts are optional.',
    when: 'Fees on food, groceries or tickets', step: 'Compare two apps by that total, for the same basket.', careful: 'Adding an item to reach free delivery saves only if it was needed anyway.',
    asks: ['fee delivery', 'platformfee', 'freedelivery', 'fee avoid', 'delivery save', 'apps compare', 'delivery costly'],
  },
  {
    id: 'shop-tricks', topic: 'everyday', until: YEAR, source: page('Press Information Bureau', 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2150286&reg=48&lang=2'), search: 'dark patterns guidelines consumer complaint India',
    fact: 'False hurry, things slipped into the basket, fees that appear late and subscriptions that are hard to leave are named as unfair in the government\'s dark pattern rules.',
    when: 'An app pushed them into paying', step: 'Take a screenshot, untick what was added, and complain on the 1915 helpline.', careful: '"Only 2 left" is no reason to buy.',
    asks: ['trick', 'basket added', 'offer hurry'],
  },
  {
    id: 'shop-offers', topic: 'everyday', until: 'never', source: PLAN, search: 'card cashback UPI offers terms',
    fact: 'An offer saves money only on something they would have bought anyway. Interest on an unpaid card bill is quickly more than any cashback.',
    when: 'Sales, cashback, coupons and points', step: 'Write the list and the most they\'ll pay before the sale opens.', careful: 'Look for the smallest order, the highest cashback and the last date.',
    asks: ['offer worth', 'sale save', 'sale worth', 'cashback worth', 'offer real', 'sale overspend', 'points worth', 'card which offer'],
  },
  {
    id: 'phone-pack', topic: 'everyday', until: YEAR, source: page('TRAI', 'https://trai.gov.in/sites/default/files/2026-09/Amendment_22092026.pdf'), search: 'voice and SMS only recharge plans price',
    fact: 'Every phone operator has to offer packs with calls and SMS only, at a lower price than the same pack with data. One of them has to renew on the same date every month.',
    when: 'A second SIM, a parent\'s phone, or Wi-Fi at home', step: 'Look for "voice and SMS only" in the operator\'s own app.', careful: 'Compare the price for each day, since many "monthly" packs last 28 days.',
    asks: ['recharge save', 'recharge cheap', 'recharge nodata', 'recharge parents', 'recharge which'],
  },
  {
    id: 'power-ac', topic: 'everyday', until: 'never', source: page('Bureau of Energy Efficiency', 'https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=1537124&reg=48&lang=2'), search: 'electricity bill saving AC temperature BEE',
    fact: 'Each degree higher on an AC saves about 6% of the power it uses, and 24 to 25 °C is comfortable for most. A lower setting doesn\'t cool the room any faster.',
    when: 'A high electricity bill', step: 'Set 24 °C with a fan on, and compare the units on the next bill.', careful: 'Compare units and not rupees, because the rate for a unit changes.',
    asks: ['power save', 'power high', 'ac save', 'ac power', 'power ac', 'ac much'],
  },
  // Rights
  {
    id: 'right-refund', topic: 'rights', until: YEAR, source: SHOPS, search: 'online shopping refund rules defective late delivery consumer',
    fact: 'An online seller can\'t refuse to take back, or refund, something that is faulty, fake, not as described, or that came later than promised.',
    when: 'A shop refuses a return or refund', step: 'Send photos and the order number in the app, and ask for the refund in writing.', careful: 'Changing one\'s mind isn\'t covered, and follows the shop\'s own policy.',
    asks: ['shop faulty back', 'shop refund', 'goods faulty', 'goods return', 'order refund', 'goods fraud', 'goods refuse', 'shop refuse goods', 'goods faulty shop', 'shop faulty', 'faulty back', 'faulty refund', 'shop goods back'],
  },
  {
    id: 'right-complain-shop', topic: 'rights', until: YEAR, source: page('National Consumer Helpline', 'https://consumerhelpline.gov.in/public/'), search: 'national consumer helpline complaint online shopping',
    fact: 'The National Consumer Helpline takes complaints about shops, apps and services on 1915, in 17 languages, and passes them to the company.',
    when: 'A shop or service doesn\'t answer', step: 'Complain to the company first, keep the number, then call 1915 or use consumerhelpline.gov.in.', careful: 'Screenshots of the order, promise and chat decide most of these.',
    asks: ['shop complain', 'consumer complain', 'shop noanswer', 'refund noanswer', 'order complain', 'goods complain'],
  },
  {
    id: 'right-ombudsman', topic: 'rights', until: YEAR, source: rbi('commonman/Upload/English/FAQs/PDFs/RBIOS01072026.pdf'), search: 'RBI Ombudsman complaint how to file time limit',
    fact: 'If a bank, wallet or finance company doesn\'t answer in 30 days, or answers badly, the RBI Ombudsman takes the complaint for free on cms.rbi.org.in.',
    when: 'A bank complaint goes nowhere', step: 'Write to the bank first and keep the number. Without that, the Ombudsman turns it down.', careful: 'Go within 90 days after those 30, or after the bank\'s last answer.',
    asks: ['ombudsman', 'bank complain', 'bank noanswer', 'bank wrongcharge', 'loan complain', 'bank refuse'],
  },
];

export const REFS: readonly Ref[] = all.map((r) => ({ ...r, read: READ }));

/** The entries that have to be looked at again by a day, the earliest first. */
export const dueBy = (day: string, refs: readonly Ref[] = REFS) => refs.filter((r) => r.until !== 'never' && r.until <= day).sort((a, b) => a.until.localeCompare(b.until) || a.id.localeCompare(b.id));
export const isOld = (r: Ref, today: string) => r.until !== 'never' && r.until < today;
