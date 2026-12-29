import type { Word } from './read.ts';

// Invented statements. Same coordinates for the reader tests and for drawing device fixtures.
export function line(y: number, ...cells: [number, string][]): Word[] {
  return cells.flatMap(([start, s]) => {
    let x = start;
    return s.split(' ').map((text) => {
      const w = text.length * 4;
      const word = { text, x, y, w };
      x += w + 3;
      return word;
    });
  });
}
const holder = [...line(24, [20, 'Customer 732416 Phone 9876543210 UPI asha@okbank']), ...line(32, [20, 'Fatima Demowala 18 Orchard Lane asha@example.com A/c 123456789012 IFSC DEMO0123456 Card 4111111111111111 Branch Rainfield Folio 634789012'])];
const bank = (name: string) => [...line(15, [20, name]), ...holder, ...line(50, [20, 'Opening Balance'], [530, '10,000.25'])];
const sbi = line(70, [18, 'Txn Date'], [92, 'Value Date'], [156, 'Description'], [348, 'Ref No./Cheque No.'], [430, 'Debit'], [483, 'Credit'], [535, 'Balance']);
export const examples: Record<string, Word[][]> = {
  HDFC: [[
    ...bank('HDFC Bank'), ...line(70, [20, 'Date'], [82, 'Narration'], [275, 'Chq./Ref.No.'], [340, 'Value Dt'], [400, 'Withdrawal Amt.'], [471, 'Deposit Amt.'], [535, 'Closing Balance']),
    ...line(90, [20, '01/12/26'], [82, 'UPI-SWIGGY-shop@okbank'], [275, '634712340177'], [340, '01/12/26'], [420, '420.25'], [540, '9,580.00']),
    ...line(110, [20, '02/12/26'], [82, 'NEFT-SALARY'], [340, '02/12/26'], [480, '100.00'], [540, '9,680.00']),
    ...line(130, [20, '03/12/26'], [82, 'IMPS-SELF-TRANSFER'], [340, '03/12/26'], [420, '500.00'], [540, '9,180.00']),
  ]],
  ICICI: [[
    ...bank('ICICI Bank'), ...line(70, [10, 'S No.'], [50, 'Transaction Date'], [144, 'Transaction Remarks'], [396, 'Withdrawal (INR)'], [466, 'Deposit (INR)'], [536, 'Balance (INR)']),
    ...line(94, [10, '1'], [50, '02-12-2026'], [144, 'UPI/634712340178/BLINKIT/pay@okbank'], [416, '500.25'], [538, '9,500.00']),
  ]],
  SBI: [[
    ...bank('State Bank of India'), ...sbi,
    ...line(94, [18, '02 Dec 2026'], [92, '02 Dec 2026'], [156, 'TO TRANSFER-UPI/DR/634712340179/'], [430, '20.00'], [535, '9,980.25']),
  ], [
    ...sbi, ...line(83, [156, 'SWIGGY/shop@okbank']),
    ...line(102, [18, '03 Dec 2026'], [92, '03 Dec 2026'], [156, 'UPI/DR/634712340180/UBER/upi'], [430, '75.00'], [535, '9,905.25']),
  ]],
  Axis: [[
    ...bank('Axis Bank'), ...line(70, [20, 'Tran Date'], [80, 'Chq No'], [132, 'Particulars'], [395, 'DR'], [460, 'CR'], [530, 'Balance']),
    ...line(90, [20, '04-12-2026'], [132, 'UPI/P2M/634712340181/BigBasket/okbank'], [400, '600.00'], [530, '9,400.25']),
    ...line(110, [20, '05-12-2026'], [132, 'POS/AMAZON/4111111111111111'], [400, '400.00'], [530, '9,000.25']),
  ]],
  IDFC: [[
    ...bank('IDFC FIRST Bank'), ...line(70, [20, 'Transaction Date'], [120, 'Particulars'], [400, 'Amount (INR)'], [530, 'Balance']),
    ...line(90, [20, '06-Dec-2026'], [120, 'UPI/DR/634712340182/Fatima Demowala/9876543210@okbank'], [400, '160.00'], [530, '9,840.25']),
    ...line(110, [20, '07-Dec-2026'], [120, 'POS/SWIGGY/4111111111111111'], [400, '420.00'], [530, '9,420.25']),
    ...line(130, [20, '08-Dec-2026'], [120, 'UPI/DR/634712340183/Fatima Demowala/asha@example.com'], [400, '85.00'], [530, '9,335.25']),
    ...line(150, [20, '09-Dec-2026'], [120, 'NEFT/SALARY'], [400, '9,000.00 Cr'], [530, '18,335.25']),
  ]],
  Kotak: [[
    ...bank('Kotak Mahindra Bank'),
    ...line(70, [20, 'Date'], [100, 'Narration'], [295, 'Chq/Ref No'], [380, 'Withdrawal(Dr)/Deposit(Cr)'], [530, 'Balance']),
    ...line(90, [20, '01-Dec-26'], [100, 'UPI/Swiggy/asha@okbank'], [380, '420.25(Dr)'], [530, '9,580.00(Cr)']),
    ...line(110, [20, '01-Dec-26'], [100, 'NEFT/RETURN'], [380, '20.00(Cr)'], [530, '9,600.00(Cr)']),
  ]],
  PNB: [[
    ...bank('Punjab National Bank'),
    ...line(70, [20, 'Tran Date'], [110, 'Branch Code'], [190, 'Transaction Particulars'], [370, 'Debit Amt.'], [450, 'Credit Amt.'], [530, 'Balance']),
    ...line(90, [20, '02/12/2026'], [110, '732416'], [190, 'UPI/DR/634712340179/BLINKIT'], [370, '500.25'], [450, '0.00'], [530, '9,500.00 Cr']),
  ]],
  Baroda: [[
    ...bank('Bank of Baroda'),
    ...line(70, [20, 'Txn Date'], [105, 'Particulars'], [300, 'Cheque No.'], [380, 'Debit'], [450, 'Credit'], [530, 'Balance']),
    ...line(90, [20, '03-12-26'], [105, 'UPI/DR/634712340179/'], [380, '₹20.25'], [530, '9,980.00']),
    ...line(102, [105, 'SWIGGY/shop@okbank']),
    ...line(120, [20, 'Transaction Total'], [380, '20.25'], [450, '0.00']),
  ]],
  Canara: [[
    ...bank('Canara Bank'),
    ...line(70, [20, 'Date'], [105, 'Dr/Cr'], [155, 'Amount'], [240, 'Balance'], [330, 'Transaction Details']),
    ...line(90, [20, '04 Dec 2026'], [105, 'Dr'], [155, '600.25'], [240, '9,400.00'], [330, 'UPI/DR/634712340180/BigBasket']),
  ]],
  Union: [[
    ...bank('Union Bank of India'),
    ...line(70, [10, 'SI'], [52, 'Date'], [132, 'Particulars'], [300, 'Chq Num'], [370, 'Withdrawal (Dr.)'], [455, 'Deposit (Cr.)'], [530, 'Balance']),
    ...line(90, [10, '1'], [52, '05Dec2026'], [132, 'POS/AMAZON/4111111111111111'], [370, 'Rs. 400.25'], [530, '9,600.00']),
  ]],
  IndusInd: [[
    ...bank('IndusInd Bank'),
    ...line(70, [20, 'Date'], [90, 'Particulars'], [245, 'Ref No'], [315, 'Chq No'], [375, 'Withdrawal'], [455, 'Deposit'], [530, 'Balance']),
    ...line(90, [20, '2026-'], [90, 'UPI/UBER/shop@okbank'], [245, '634712340182'], [375, '75.00'], [530, '9,505.00']),
    ...line(102, [20, '12-07']),
    ...line(120, [20, '2026-']), ...line(132, [20, '12-06'], [90, 'UPI/SWIGGY'], [375, '420.25'], [530, '9,580.00']),
  ]],
  Yes: [[
    ...bank('YES Bank'),
    ...line(70, [10, 'Transaction Date'], [90, 'Value Date'], [155, 'Cheque No/Reference No'], [265, 'Description'], [385, 'Withdrawals'], [455, 'Deposits'], [530, 'Running Balance']),
    ...line(90, [10, '08-Dec-2026'], [90, '09-Dec-2026'], [155, '634712340183'], [265, 'UPI/BLINKIT'], [385, 'INR 500.25'], [530, '9,500.00']),
  ]],
  Federal: [[
    ...bank('Federal Bank'),
    ...line(70, [20, 'Date'], [110, 'Particulars'], [280, 'Cheque/Tran ID'], [380, 'Debit'], [455, 'Credit'], [530, 'Balance CR/DR']),
    ...line(90, [20, '09-DEC-2026'], [110, 'NEFT/SWIGGY'], [380, '420.25 Dr'], [530, '9,580.00 CR']),
  ]],
  AU: [[
    ...bank('AU Small Finance Bank'),
    ...line(70, [20, 'Trans Date'], [115, 'Value Date'], [180, 'Description/Narration'], [300, 'Chq./Ref.No.'], [375, 'Debit(Dr.) INR'], [455, 'Credit(Cr.) INR'], [530, 'Balance INR']),
    ...line(90, [20, '10-Dec-2026 09:34'], [180, 'UPI/634712340184/UBER'], [375, '75.25'], [530, '9,925.00']),
  ]],
  Cooperative: [[
    ...bank('Meadow Co-operative Bank'),
    ...line(70, [20, 'Post Date'], [105, 'Value Dt'], [180, 'Narration'], [305, 'Cheque Details'], [385, 'Money Out'], [455, 'Money In'], [530, 'Balance Cr/Dr']),
    ...line(90, [20, 'Dec 11, 2026'], [180, 'UPI/AMAZON/shop@okbank'], [385, '(400.25)'], [530, '9,600.00 Cr']),
  ]],
};
