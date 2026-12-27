import type { Message } from '../src/core/bankMessages.ts';

/**
 * A blind test for money that isn't spending. The wording follows what banks, lenders and fund houses send, checked against
 * public examples. Every amount, number and person is invented, and the look-alikes are invented shops and people.
 * It must stay blind: whoever writes the app's rules sees the scores, and never this file.
 */
export type Is =
  | 'invest' | 'loan' | 'insurance' | 'bills'
  /** A card's bill, their own account or a wallet. No row at all. */
  | 'out'
  /** Something bought, or money to a person, with a name or a word that could mislead. */
  | 'shop'
  /** Nothing left the account now. */
  | 'none';
export type Labelled = { is: Is; name: string; message: Message };

const AT = new Date(2026, 11, 12, 10, 19, 49).getTime();
const two = (n: number) => n.toFixed(2);
const comma = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2 });
const REF = '634512345678';
const NOT_YOU = '18000000000';

/** One wording each. `to` is the payee as that bank writes it. */
const HOW: Record<string, [from: string, text: (to: string, n: number) => string]> = {
  hdfcAch: ['HDFCBK', (to, n) => `PAYMENT ALERT!\nINR ${two(n)} deducted from HDFC Bank A/C No 1234 towards ${to} UMRN: HDFC7021202260001234`],
  hdfcMandate: ['HDFCBK', (to, n) => `UPI Mandate: Sent Rs.${two(n)} from HDFC Bank A/c 1234 To ${to} 12/12/26 Ref ${REF} Not You? Call ${NOT_YOU}`],
  hdfcUpi: ['HDFCBK', (to, n) => `Sent Rs.${two(n)}\nFrom HDFC Bank A/C *1234\nTo ${to}\nOn 12/12/26\nRef ${REF}\nNot You?\nCall ${NOT_YOU}/SMS BLOCK UPI to 7300000000`],
  hdfcCard: ['HDFCBK', (to, n) => `Spent Rs.${n} On HDFC Bank Card 1234 At ${to} On 2026-12-12:10:19:49.Not You? To Block+Reissue Call ${NOT_YOU}/SMS BLOCK CC 1234 to 7300000000`],
  iciciAch: ['ICICIT', (to, n) => `ICICI Bank Acc XX123 debited Rs. ${comma(n)} on 12-Dec-26 InfoACH*${to}.Avl Bal Rs. 50,000.00.To dispute call ${NOT_YOU} or SMS BLOCK 123 to 9200000000`],
  iciciBil: ['ICICIT', (to, n) => `ICICI Bank Acc XX123 debited Rs. ${comma(n)} on 12-Dec-26 InfoBIL*${to}.Avl Bal Rs. 21,248.78.To dispute call ${NOT_YOU} or SMS BLOCK 123 to 9200000000`],
  iciciAuto: ['ICICIT', (to, n) => `Your account has been debited with Rs ${two(n)} towards ${to} for AutoPay MERCHANTMANDATE. RRN ${REF}. Avl Bal Rs 10,000.00-ICICI Bank`],
  iciciUpi: ['ICICIT', (to, n) => `ICICI Bank Acct XX123 debited for Rs ${two(n)} on 12-Dec-26; ${to} credited. UPI:${REF}. Call ${NOT_YOU} for dispute. SMS BLOCK 123 to 9200000000.`],
  iciciCard: ['ICICIT', (to, n) => `INR ${comma(n)} spent using ICICI Bank Card XX1234 on 12-Dec-26 on ${to}. Avl Limit: INR 1,31,456.00. If not you, call ${NOT_YOU}/SMS BLOCK 1234 to 9200000000.`],
  sbiUpi: ['SBIUPI', (to, n) => `Dear UPI user A/C X1234 debited by ${n.toFixed(1)} on date 12Dec26 trf to ${to} Refno ${REF}. If not u? call ${NOT_YOU}. -SBI`],
  sbiAch: ['SBIINB', (to, n) => `Dear Customer, Your A/C XXXXX1234 has a debit by ACH of Rs ${comma(n)} on 12/12/26 towards ${to}. Avl Bal Rs 41,320.10.-SBI`],
  sbiCard: ['SBICRD', (to, n) => `Transaction Successful! Rs.${comma(n)} has been debited to your SBI Credit Card XX1234 against recurring e-mandate registered by you at merchant site. Details: Merchant: ${to} SiHub ID: AbCdEF1GhI Trxn. Ref. No.: 123456789012345 Date: 12-Dec-2026.`],
  sbiSwipe: ['SBICRD', (to, n) => `Rs.${comma(n)} spent on your SBI Credit Card ending 1234 at ${to} on 12/12/26. Trxn. not done by you? Report at https://example.com/s`],
  axisUpi: ['AXISBK', (to, n) => `INR ${two(n)} debited\nA/c no. XX1234\n12-12-26, 10:19:49\nUPI/P2M/${REF}/${to}\nNot you? SMS BLOCKUPI Cust ID to 919900000000\nAxis Bank`],
  axisPerson: ['AXISBK', (to, n) => `INR ${two(n)} debited\nA/c no. XX1234\n12-12-26, 10:19:49\nUPI/P2A/${REF}/${to}\nNot you? SMS BLOCKUPI Cust ID to 919900000000\nAxis Bank`],
  axisAch: ['AXISBK', (to, n) => `INR ${two(n)} debited from A/c no. XX1234 on 12-12-26 10:19:49 IST. Info- ACH-DR-${to}. Avl Bal- INR 30,214.55 - Axis Bank`],
  axisCard: ['AXISBK', (to, n) => `Spent INR ${n}\nAxis Bank Card no. XX1234\n12-12-26 10:19:49 IST\n${to}\nAvl Limit: INR 99,999.99\nNot you? SMS BLOCK 1234 to 919900000000`],
  kotakUpi: ['KOTAKB', (to, n) => `Sent Rs.${two(n)} from Kotak Bank AC X1234 to ${to} on 12-12-26.UPI Ref ${REF}. Not you, https://example.com/KBANKT/Fraud`],
  kotakAch: ['KOTAKB', (to, n) => `Rs. ${comma(n)} debited from your Kotak Bank a/c XX1234 on 12-12-26 towards NACH ${to}. Avl Bal Rs. 18,201.40. Not you? Call ${NOT_YOU}`],
  indusAch: ['INDUSB', (to, n) => `IndusInd A/C Debited; INR ${comma(n)} Ref-ACH DR INW PAY/0000WD2CEFDT2Z58B2202612120001/${to}.Bal INR 41,999.93.Dispute-Call ${NOT_YOU}-IndusInd Bank.`],
  federalMandate: ['FEDBNK', (to, n) => `Hi, payment of INR ${two(n)} for ${to} via e-mandate ID: LI789GHI456 on Federal Bank Debit Card 1234 is processed successfully. To manage, visit: https://example.com/managesi T&CA - Federal Bank`],
  federalUpi: ['FEDBNK', (to, n) => `Rs ${two(n)} debited via UPI on 12-12-2026 10:19:49 to VPA ${to}.Ref No ${REF}.Small txns? Use UPI Lite! -Federal Bank`],
  idfc: ['IDFCFB', (to, n) => `Your A/C XXXXXXX1234 has been debited by INR ${comma(n)} on 12/12/26 towards ${to}. New Bal :INR 22,480.89. For assistance call ${NOT_YOU}. Team IDFC FIRST Bank`],
  idfcCard: ['IDFCFB', (to, n) => `Transaction Successful! INR ${comma(n)} spent on your IDFC FIRST Bank Credit Card ending XX1234 at ${to} on 12 DEC 2026 at 10:19 AM Avbl Limit: INR 99999.9 If not done by you, call ${NOT_YOU}`],
  pnb: ['PNBSMS', (to, n) => `Your A/c XXXXXX1234 is debited for Rs.${comma(n)} on 12-12-2026 towards ${to}. Avl Bal Rs.9,000.00-PNB`],
  bob: ['BOBSMS', (to, n) => `Rs.${n} transferred from A/c ...1234 to:${to}. Total Bal:Rs.24898.57CR. Avlbl Amt:Rs.24898.57(12-12-2026 10:19:49) - Bank of Baroda`],
  canara: ['CANBNK', (to, n) => `An amount of INR ${comma(n)} has been DEBITED to your account XXX234 on 12/12/2026 towards ${to}. Total Avail.bal INR 14,411.10.Dial 1930 to report cyber fraud - Canara Bank`],
  union: ['UNIONB', (to, n) => `A/c *1234 Debited for Rs:${two(n)} on 12-12-2026 10:19:49 by NACH ${to} ref no ${REF} Avl Bal Rs:9900.00.If not you, Call ${NOT_YOU} -Union Bank of India`],
  boi: ['BOIIND', (to, n) => `Rs.${two(n)} debited A/cXX1234 and credited to ${to} via UPI Ref No ${REF} on 12Dec26. Call ${NOT_YOU}, if not done by you. -BOI`],
  yes: ['YESBNK', (to, n) => `INR ${comma(n)} spent on YES BANK Card X1234 @UPI_${to} 12-12-2026 10:19:49 am. Avl Lmt INR 50,000.00. SMS BLKCC 1234 to 9800000000 if not you`],
  au: ['AUBANK', (to, n) => `INR ${comma(n)} spent at ${to} on AU Bank Credit Card x1234 12-12-2026 10:19:49 AM. Not you? Call ${NOT_YOU} or SMS PBLOCK 1234 to 5600000`],
};

/** "how | payee, as written | amount", one payment each. */
const paid: Partial<Record<Is, string>> = {
  invest: `
hdfcAch|INDIAN CLEARING CORP|5000
hdfcAch|NSE CLEARING LTD|2500
hdfcAch|HDFC MUTUAL FUND|3000
hdfcMandate|Groww Invest Tech Pvt Ltd|1000
hdfcMandate|BSE STAR MF|1500
hdfcUpi|ZERODHA BROKING LTD|10000
hdfcUpi|Nippon India Mutual Fund|4000
iciciAch|NSE CLEARING LIMI*778|2000
iciciAch|MIRAE ASSET MUTUA*4410|2500
iciciBil|ICICI Securities|7000
iciciAuto|Indian Clearing Corporation|1000
iciciUpi|ANGEL ONE LIMITED|5000
sbiUpi|UPSTOX SECURITIES|3000
sbiAch|SBI MUTUAL FUND|2000
sbiAch|NPS TRUST|5000
axisUpi|Zerodha Broking Li|8000
axisAch|INDIAN CLEARING CORP-BSE12345|3500
axisAch|AXIS MF SIP|1000
kotakUpi|ppfas.mf@validicici|15000
kotakUpi|groww.brk@validhdfc|4500
kotakAch|KOTAK MAHINDRA MUTUAL FUND|2000
indusAch|Groww|4500
indusAch|UTI MF|1200
federalUpi|zerodhabroking@hdfcbank|6000
idfc|ACH/PARAG PARIKH MF/SIP|3000
pnb|ICCL MUTUAL FUND SIP|1500
bob|Groww Mutual Fund|2500
canara|ACH D- DSP MUTUAL FUND|1000
union|NSE CLEARING LTD|2000
boi|SAFEGOLD|500
axisUpi|MMTC PAMP INDIA|1000
sbiUpi|JAR DIGITAL GOLD|100
hdfcUpi|INDmoney|2000`,
  loan: `
hdfcAch|BAJAJ FINANCE LTD|2083
hdfcAch|LIC HOUSING FINANCE LTD|18450
hdfcAch|HDFC BANK LTD LOAN|21340
hdfcUpi|BAJAJ FINANCE LIMITED|3250
hdfcMandate|KreditBee|1899
iciciAch|BAJAJ FINSERV EMI|4500
iciciAch|TATA CAPITAL LTD*9912|6120
iciciBil|Auto Loan|8927
iciciBil|Home Loan EMI|23110
iciciAuto|LazyPay|640
sbiAch|HDB FINANCIAL SERVICES|3790
sbiAch|SBI HOME LOAN A/C XXXX4321|17900
sbiUpi|SIMPL PAY LATER|820
axisAch|TVS CREDIT SERVICES|2740
axisAch|PNB HOUSING FINANCE|15600
axisUpi|MONEYVIEW LOANS|2310
kotakUpi|homecredit.loan@icici|1750
kotakAch|KOTAK MAHINDRA PRIME LTD|11200
indusAch|HERO FINCORP|2980
indusAch|CHOLAMANDALAM INVESTMENT AND FINANCE|7400
federalUpi|muthootfinance@axisbank|3100
idfc|LOAN EMI A/C 1000XX98|5230
idfc|ACH/ADITYA BIRLA FINANCE|4410
pnb|EMI OF HOUSING LOAN XX8812|19870
bob|Shriram Finance Ltd|5600
canara|LOAN RECOVERY 1234XXXX01|6300
union|L AND T FINANCE LTD|2890
boi|MANAPPURAM FINANCE|2200
sbiUpi|NAVI FINSERV|1640`,
  insurance: `
hdfcAch|HDFC LIFE INSURANCE CO LTD|1187
hdfcAch|LIC OF INDIA|2140
hdfcUpi|Star Health and Allied Insurance|7412
hdfcMandate|ACKO General Insurance|420
hdfcCard|STARHEALTHANDALLIEDINS|8650
iciciAch|ICICI PRUDENTIAL LIFE*55|2500
iciciCard|POLICYBAZAAR INSURANCE|9120
iciciBil|LIC Premium|3310
iciciAuto|Tata AIA Life Insurance|1560
sbiAch|SBI LIFE INSURANCE|4000
sbiCard|NIVABUPAHEALTHINSURANC|1120
sbiUpi|LIFE INSURANCE CORPORATION|1890
axisAch|AXIS MAX LIFE INSURANCE|3150
axisCard|BAJAJ ALLIANZ GENERAL|4720
axisUpi|GO DIGIT GENERAL I|2260
kotakUpi|starhealth.insurance@hdfcbank|7412
kotakAch|KOTAK LIFE INSURANCE|2200
indusAch|BAJAJ ALLIANZ LIFE INS|1980
federalMandate|LifeInsurance|2500
federalUpi|licindia@sbi|1430
idfc|ACH/ADITYA BIRLA SUN LIFE INSURANCE|2750
idfcCard|HDFCERGOGENERALINSUR|11840
pnb|PMJJBY PREMIUM|436
bob|LIC PREMIUM|2140
canara|PMSBY RENEWAL PREMIUM|20
union|SHRIRAM LIFE INSURANCE|1300
yes|CAREHEALTHINSURANCE|6890
au|ICICI LOMBARD GIC|3480`,
  bills: `
hdfcUpi|BESCOM|1240
hdfcUpi|Maharashtra State Electricity Distribution|1610
hdfcCard|TATAPOWERCOMPANYLIMITE|2130
iciciUpi|ADANI ELECTRICITY|1875
iciciBil|MAHANAGAR GAS LIMITED|640
iciciAuto|Bharti Airtel Ltd|1179
sbiUpi|INDANE GAS|903
sbiUpi|TNEB|1420
axisUpi|INDRAPRASTHA GAS L|520
axisCard|JIOFIBER|1061
kotakUpi|airtelbroadband@icici|943
kotakUpi|bharatgas.lpg@icici|905
indusAch|ACT FIBERNET|826
federalMandate|Vi Postpaid|499
federalUpi|kseb.billdesk@hdfcbank|1530
idfcCard|TATA PLAY LIMITED|450
pnb|BSNL FTTH BILL|589
bob|BANGALORE WATER SUPPLY|410
canara|BBMP PROPERTY TAX|6240
boi|DELHI JAL BOARD|380
hdfcUpi|GREENWOOD HIGH SCHOOL FEES|18500
iciciUpi|ST MARYS PUBLIC SCHOOL|9200
sbiUpi|INCOME TAX DEPARTMENT|7300
kotakUpi|society.maintenance.palmgrove@icici|3200
hdfcUpi|PALM GROVE CO OP HSG SOCIETY|2800
sbiAch|DEMO COLLEGE OF ENGINEERING FEES|32000`,
  shop: `
axisUpi|NETC FASTAG RECHAR|500
hdfcUpi|ANGEL MEDICALS|240
sbiUpi|ANGEL BAKERY|120
axisPerson|ANGEL DSOUZA|600
hdfcCard|ANGELBEAUTYPARLOURPUNE|900
hdfcUpi|BAJAJ ELECTRONICS|12990
iciciCard|BAJAJELECTRONICSHYDERA|24990
axisPerson|RAHUL BAJAJ|1500
sbiUpi|BAJAJ SWEETS|340
kotakUpi|bajaj.kirana@okaxis|215
hdfcCard|MAX FASHION INDIA|1799
iciciCard|MAXFASHIONKORAMANGALA|2199
sbiUpi|MAX SUPER SPECIALITY HOSPITAL|1200
axisPerson|MAX FERNANDES|300
hdfcCard|STAR BAZAAR|1430
sbiUpi|STAR BIRYANI CENTRE|320
axisUpi|STAR HEALTH CLINIC|500
hdfcUpi|STAR CINEMAS|450
iciciUpi|SHRIRAM SWEETS|260
axisPerson|SHRIRAM IYER|2000
sbiUpi|SHRIRAM MEDICAL STORES|185
hdfcUpi|SIP N DINE|780
iciciCard|THESIPHOUSEINDIRANAGAR|540
sbiUpi|SIP AND BITE CAFE|190
kotakUpi|sipcoffee.roasters@okhdfcbank|280
hdfcCard|GOLDS GYM HSR|2500
sbiUpi|GOLD SPOT JUICE CENTRE|60
axisPerson|GOLDIE SHARMA|450
iciciCard|ROYAL GOLD JEWELLERS|18600
hdfcCard|TANISHQ GOLD PALACE|32500
hdfcUpi|CAPITAL BOOK DEPOT|410
axisUpi|CAPITAL SWEETS AND|230
sbiUpi|CAFE CAPITAL|350
federalUpi|capitalmotors.service@okicici|1800
hdfcUpi|LOANWALA CHAI|40
axisPerson|LOKESH LOANKAR|700
sbiUpi|POLICY STREET CAFE|260
iciciUpi|PREMIUM DRY CLEANERS|320
hdfcCard|PREMIUMBAKERYJAYANAGAR|275
au|TELEGRAM PREMIUM|259.9
hdfcUpi|LICIOUS|640
iciciCard|LICIOUSDELIGHTFULGOUR|812
sbiUpi|LICK ICE CREAM|110
sbiUpi|NAVI MUMBAI MISAL HOUSE|150
axisUpi|SLICE OF PIZZA|390
yes|SIMPLYSOUTHRESTAURANT|880
hdfcUpi|THE BAR STOCK EXCHANGE|1650
sbiUpi|EMI BEAUTY SALON|500
idfcCard|EMILIABOUTIQUEPUNE|1450
hdfcUpi|NACH DANCE ACADEMY|1500
sbiUpi|MUTUAL FRIENDS CAFE|430
axisPerson|NIDHI SHARMA|250
axisPerson|JEEVAN KUMAR|900
hdfcUpi|SURAKSHA DIAGNOSTICS|1100
iciciUpi|COIN LAUNDRY|180
kotakUpi|kuberasilks@okaxis|3400
hdfcCard|KOTAK TEXTILES|1250
iciciCard|TATA CLIQ|2799
hdfcCard|RELIANCESMARTBAZAAR|1960
sbiUpi|TVS SERVICE CENTRE|1340
hdfcUpi|HERO CYCLES STORE|5600
iciciUpi|NIPPON PAINT SHOP|2150
axisUpi|CARE PHARMACY|165
sbiUpi|CHOLA KITCHEN|310
hdfcUpi|FUNDOO TOYS|560
bob|Digit Mobile Shop|850
canara|UPI/GROWWELL NURSERY|220
boi|SOCIETY TEA STALL|30
hdfcCard|POWERZONEGYMWHITEFIELD|1500
sbiUpi|WATER LILY RESTAURANT|720
iciciUpi|OLD SCHOOL CAFE|460
hdfcUpi|GAS STOVE REPAIR HOUSE|350`,
};

/** Whole messages, for what a list of payees can't say: "what it is | sender | text". */
const whole: Partial<Record<Is, string>> = {
  invest: `
fixed deposit|AXISBK|INR 50,000.00 debited from A/c no. XX1234 on 12-12-26 for opening of Fixed Deposit 9200XXXX. Axis Bank
fixed deposit|SBIINB|Dear Customer, Rs 25,000.00 debited from A/C XXXXX1234 on 12/12/26 for creation of FD A/C XXXXX7781 through YONO. -SBI
recurring deposit|SBIINB|Your A/C XXXXX1234 has been debited by Rs 2,000.00 on 12/12/26 towards Recurring Deposit installment. -SBI
recurring deposit|HDFCBK|Rs.3000.00 debited from HDFC Bank A/c XX1234 on 12-12-26 to RD A/c XX5512 instalment. Avl bal Rs.22,410.00
PPF|HDFCBK|Alert! Rs. 50,000.00 transferred to your PPF/SSY A/c No. XX1234 via HDFC Bank Online Banking. Not you?Call 18000000000
PPF|SBIINB|Your A/C XXXXX1234 is debited by Rs 5,000.00 on 12/12/26 and credited to PPF A/C XXXXX9902. -SBI
NPS|ICICIT|ICICI Bank Acct XX123 debited with Rs 5,000.00 on 12-Dec-26 towards NPS Tier I contribution PRAN XX4410. Avl Bal Rs 31,020.00
fund by NEFT|FEDBNK|Nippon India Mutual Fund has received Rs 1000.00 from your A/c 1234 via NEFT on 12-Dec-2026 10:19:49. Ref no. FBBT260000000001 - Federal Bank
broker by net banking|KOTAKB|Rs. 10,000.00 debited from your Kotak Bank a/c XX1234 on 12-12-26 towards transfer to trading account KOTAK SECURITIES LTD. Ref ${REF}`,
  loan: `
EMI on its day|AXISBK|INR 5,000.00 debited from A/c XX1234 for EMI due on 12-12-26. Avl Bal INR 10,000.00
EMI with a number|HDFCBK|EMI of Rs.61741.00 for your Loan A/c XX8890 is debited from A/c XX1234 on 12-12-26. Avl bal Rs.12,410.00 -HDFC Bank
home loan|ICICIT|Dear Customer, EMI of Rs 23,110.00 for Home Loan LBXXX4410 has been debited from your Account XX123 on 12-Dec-26. -ICICI Bank
card EMI at a lender|IDFCFB|Your IDFC FIRST Bank Loan A/c 1000XX98 EMI of Rs. 2,410 has been successfully debited from A/c XX1234 on 12-12-2026. Team IDFC FIRST Bank
gold loan interest|FEDBNK|Rs 1,240.00 debited from a/c X1234 on 12Dec26 10:19 towards interest for Gold Loan XX7721. Bal Rs 9,000.00 -Federal Bank`,
  insurance: `
renewal|CANBNK|INR 436.00 debited from A/c XXX234 on 12/12/2026 for renewal of Pradhan Mantri Jeevan Jyoti Bima Yojana. -Canara Bank
motor|KOTAKB|Rs.4,310.00 spent via Kotak Debit Card XX1234 at RELIANCE GENERAL INSURANCE on 12/12/2026. Avl bal Rs.20,000.00 Not you? Tap https://example.com/k`,
  bills: `
biller by bill desk|SBIINB|Dear Customer, bill payment of Rs 1,420.00 to TATA POWER DELHI is successful from A/C XXXXX1234 on 12/12/26. Ref ${REF} -SBI
property tax|BOBSMS|Rs.6,240.00 Dr. from A/C XXXXXX1234 towards Municipal Property Tax. Ref:${REF}. AvlBal:Rs9618.85(2026:12:12 10:19:49) -BOB`,
  out: `
card bill|HDFCBK|Rs.18,400.00 debited from HDFC Bank A/c XX1234 on 12-12-26 towards ICICI Credit Card bill payment. Ref ${REF}. Avl bal Rs.9,000.00
card bill by auto-debit|ICICIT|Your ICICI Bank Savings Account XX123 has been debited with Rs 9,250.00 for outstanding dues on ICICI Bank Credit Card XX1234 on 12-Dec-26.
card bill in an app|KOTAKB|Sent Rs.7200.00 from Kotak Bank AC X1234 to cred.club@axisb on 12-12-26.UPI Ref ${REF}. Not you, https://example.com/KBANKT/Fraud
card bill, card side|SBICRD|We have received payment of Rs.12,345.00 via UPI & the same has been credited to your SBI Credit Card. Your available limit is Rs.99,999.99.
card bill, card side|AXISBK|Payment of INR 6410.00 has been received towards your Axis Bank Credit Card XX1234 on 12-12-26. Thank you.
own account|ICICIT|ICICI Bank Acct XX123 debited for Rs 10,000.00 on 12-Dec-26; SELF credited. IMPS:${REF}. Call 18000000000 for dispute.
own account|SBIINB|Rs 15,000.00 transferred from your A/C XXXXX1234 to your own A/C XXXXX5678 on 12/12/26 by IMPS. -SBI
own account|KOTAKB|Rs 25,000.00 transferred from your Kotak Bank A/c XX1234 to your own account XX5678 on 12-12-26.
wallet|HDFCBK|Rs.1000.00 debited from HDFC Bank A/c XX1234 on 12-12-26 for Paytm Wallet load. UPI Ref ${REF}
wallet|ICICIT|ICICI Bank Acct XX123 debited for Rs 2,000.00 on 12-Dec-26 towards Amazon Pay balance top-up. UPI:${REF}.
UPI Lite|AXISBK|INR 500.00 added to your UPI LITE from A/c no. XX1234 on 12-12-26. Ref ${REF} - Axis Bank`,
  shop: `
an EMI offer after a purchase|HDFCBK|Spent Rs.24999 On HDFC Bank Card 1234 At CROMA On 2026-12-12:10:19:49.Convert to SmartEMI at 1.25% p.m: https://example.com/e Not You? Call 18000000000
an EMI offer after a purchase|SBICRD|Rs.11,490.00 spent on your SBI Credit Card ending 1234 at VIJAY SALES on 12/12/26. Convert it into Flexipay EMI in 3 taps: https://example.com/f
a loan advert after a purchase|ICICIT|ICICI Bank Acct XX123 debited for Rs 210.00 on 12-Dec-26; MALNAD MEALS credited. UPI:${REF}. Get a Personal Loan up to Rs 10 lakh in 3 clicks. T&Cs apply.
an insurance advert after a purchase|KOTAKB|Rs.899.00 spent via Kotak Debit Card XX1234 at ZUDIO on 12/12/2026. Avl bal Rs.20,000.00. Protect your family with term insurance: https://example.com/t`,
  none: `
the mandate arrived|HDFCBK|Auto Pay HDFC Bank NACH Mandate : Rs. 100000.00 UMRN:HDFC7031703262015557 To:NationalSecuritiesClearin Freq ADHO received today for processing.
the mandate was made|PNBSMS|Your UPI-Mandate is successfully created towards Groww for Rs.1500.00 from A/c No.XXXXXX1234. UMN:1d478c77808c4102@ybl-PNB
the mandate was made|FEDBNK|Dear Customer, You have successfully created a mandate on Star Health for a MONTHLY frequency starting from 11-12-2026 for a maximum amount of Rs 2500.00 Mandate Ref No- abc123def456@fifederal - Federal Bank
it will leave soon|HDFCBK|E-Mandate! Rs.5000.00 will be deducted on 15/12/26, 00:00:00 For INDIAN CLEARING CORP mandate UMN 6cc417efb7894c05@ybl Maintain Balance -HDFC Bank
it will leave soon|ICICIT|Your account will be debited with Rs 2083.00 on 15-Dec-26 towards Bajaj Finance for AutoPay MERCHANTMANDATE, RRN ${REF}-ICICI Bank.
EMI reminder|BAJAJF|Dear Customer, your EMI of Rs.2083 for loan XXXX8812 is due on 15-Dec-26. Please maintain sufficient balance in your bank account. Bajaj Finance
EMI reminder|HDBFSL|Your HDB Financial Services EMI of Rs. 3790 is due on 14/12/2026. Pay now https://example.com/h to avoid bounce charges.
the EMI bounced|TVSCRD|Your TVS Credit EMI of Rs.2740 was returned unpaid by your bank. Pay with charges of Rs.590 at https://example.com/v
the mandate failed|SBIINB|Dear Customer, NACH debit of Rs 2,000.00 towards SBI MUTUAL FUND in A/C XXXXX1234 returned on 12/12/26 due to insufficient balance. -SBI
premium reminder|LICIND|Premium of Rs.2140 under your policy 8XXXXXX12 is due on 20/12/2026. Pay through LIC Digital app. LIC of India
premium reminder|STARHL|Your Star Health policy P/XXXX/01 expires on 18-Dec-26. Renew now by paying Rs.7,412 at https://example.com/r
premium lapsed|HDFCLI|Your HDFC Life policy XXXX4410 has lapsed as premium of Rs 1,187 was not received. Revive it at https://example.com/l
the fund house tells it too|HDFCMF|Your SIP Purchase in Folio 1882XXXX/82 under HDFC Mid Cap Fund-DG for Rs. 3,000.00 has been processed at the NAV of 224.603 for 13.356 units and 12-Dec-2026. Sincerely, HDFCMF
the fund house tells it too|NAVIMF|Unit Allotment Update: Your SIP purchase of Rs.499.98 in Navi Nifty Next 50 Index Fund DG has been processed at applicable NAV. The units will be alloted in 1-2 working days. Team Navi Mutual Fund
the lender tells it too|BAJAJF|Thank you! We have received your EMI payment of Rs.2083 for loan account XXXX8812 on 12-Dec-26. Bajaj Finance
the insurer tells it too|LICIND|We have received premium of Rs. 2140/- for policy no. 8XXXXXX12 on 12/12/2026. Thank you. LIC of India
SIP registered|CAMSMF|Dear Investor, SIP registration for Rs.2,000.00 monthly in Demo Bluechip Fund, folio 91XXXX21, is successful. First instalment on 05-Jan-27.
money taken out of a fund|HDFCBK|Update! INR 15,679.91 deposited in HDFC Bank A/c XX1234 on 12-DEC-26 for NEFT Cr-HDFC0000060-HDFC MUTUAL FUND REDEMPTION.Avl bal INR 21,653.89. Cheque deposits in A/C are subject to clearing
a dividend|ICICIT|ICICI Bank Account XX123 credited:Rs. 104.00 on 12-Dec-26. Info ACH*DEMO BEVERAGES LIMI*778. Available Balance is Rs 11,231.93
a deposit that ended|SBIINB|Your FD A/C XXXXX7781 has matured and Rs 26,840.00 is credited to A/C XXXXX1234 on 12/12/26. -SBI
a loan paid out|IDFCFB|Congratulations! Your personal loan of Rs. 1,00,000 is credited to A/c XX1234 on 12-12-2026. EMI of Rs. 5,230 starts from 05-01-2027. Team IDFC FIRST Bank
a claim paid|STARHL|Your claim CLI/2026/XXXX for Rs.18,200 is approved and has been paid to Demo Hospital.
loan advert|HDFCBK|Get a Pre-approved Personal Loan of Rs.5,00,000 in 10 seconds in your HDFC Bank A/c. EMI from Rs.2,149 per lakh. Apply https://example.com/p
loan advert|KRDTBE|Need cash? Rs.80,000 is ready to be credited to your bank account. Low EMI of Rs.3,999. Get it on KreditBee https://example.com/k
insurance advert|POLBAZ|Term cover of Rs.1 crore at just Rs.449/month. Premium rises on your birthday! Compare on Policybazaar https://example.com/b
gold advert|TANISQ|Dhanteras offer: up to 20% off on making charges of gold jewellery above Rs.50,000. Visit Tanishq.
gold advert|MUTHOT|Get a gold loan of up to Rs.6,500 per gram at Muthoot Finance. Walk in today.
fund advert|GROWWW|Start a SIP of just Rs.500 today and build wealth of Rs.10 lakh. Mutual funds are subject to market risks. Groww
a code|ICICIT|482913 is the OTP for your SIP mandate of INR 5,000.00 with Indian Clearing Corp. Do not share it with anyone. -ICICI Bank
a card bill made into EMIs|SBICRD|UPDATE : You can convert your Credit Card xx1234 outstanding bill of Rs.27169.6 into SmartEMI of Rs.3282 + GST for 9 months. Ignore if already paid.
demat|CDSLTX|Debit in a/c *1234 for 10-DEMO MOTORS LTD-EQ on 12DEC. CDSL
broker's daily note|ZERODA|Your traded value for 12-Dec-26 is CM Rs 24,310. Check your registered email. Zerodha
provident fund|EPFOHO|Dear 1012XXXX4410, contribution of Rs. 3,600/- for due month Nov-26 has been received. Your passbook balance is Rs. 88,240/-. EPFO
power bill made|BESCOM|Dear Consumer, your BESCOM bill for DEC-26 is Rs.1,240, due on 24-12-2026. Pay at https://example.com/b
school fee reminder|SCHOOL|Dear Parent, term 3 fee of Rs.18,500 is due by 20-12-2026. Kindly pay through the school app.`,
};

const lines = (s: string) => s.trim().split('\n').map((l) => l.split('|'));
let n = 0;
const message = (from: string, text: string): Message => ({ rowId: String(++n), from: `VM-${from}-S`, text, at: AT + n * 60_000 });

export const labelled: Labelled[] = [
  ...Object.entries(paid).flatMap(([is, list]) => lines(list!).map(([how, to, amount]): Labelled => ({ is: is as Is, name: to, message: message(HOW[how][0], HOW[how][1](to, Number(amount))) }))),
  ...Object.entries(whole).flatMap(([is, list]) => lines(list!).map(([name, from, ...text]): Labelled => ({ is: is as Is, name, message: message(from, text.join('|')) }))),
];
export const banks = new Set(labelled.filter((x) => ['invest', 'loan', 'insurance', 'bills', 'shop'].includes(x.is)).map((x) => x.message.from)).size;
