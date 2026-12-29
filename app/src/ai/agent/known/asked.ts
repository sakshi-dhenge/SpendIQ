/**
 * Questions as people ask them, for `known.test.ts`. After the first bar come the entries that must be picked, and after the second
 * those that may come too. With neither, nothing may be picked. Every third one is held out: the picker was not tuned on it.
 */
export const ASKED = `
credit card ka minimum due bhar du to kya hoga | card-minimum
Is it okay to pay only the minimum on my credit card? | card-minimum
सिर्फ मिनिमम ड्यू भरने से क्या नुकसान है? | card-minimum
क्रेडिट कार्डचं फक्त मिनिमम भरलं तर चालेल का? | card-minimum
card ka pura bill nahi bhar paunga is baar, kya karu | card-minimum
credit card se cash nikalna sahi hai kya | card-cash
can I withdraw cash from my credit card in an emergency | card-cash | save-emergency
credit card due date nikal gayi ek din, late fee lagegi? | card-late
I missed my credit card payment by two days, what happens | card-late
how many interest free days do I get on a credit card | card-free-days
bill date badalwa sakte hain kya card ki | card-free-days
kitna limit use karna chahiye credit card ka score ke liye | card-limit-use | loan-report
does using my full credit card limit hurt my cibil | card-limit-use | loan-report
no cost EMI sach mein free hota hai kya | card-emi
नो कॉस्ट ईएमआई में कोई छुपा खर्चा होता है? | card-emi | loan-true-cost
should I convert this purchase to EMI or pay in full | card-emi
credit card band karna hai kaise karu | card-close
how do I close a credit card I don't use | card-close
mere card pe ek charge hai jo maine nahi kiya | card-wrong-charge | fraud-first-hour
charged twice on my credit card for the same order | card-wrong-charge
kaunsa loan pehle chukau | loan-order
I have three loans, which one should I clear first? | loan-order
कौन सा लोन पहले चुकाना चाहिए | loan-order
आधी कोणतं कर्ज फेडू? | loan-order
personal loan jaldi band karne pe charge lagta hai? | loan-prepay
foreclosure charges on home loan allowed? | loan-prepay
लोन वेळेआधी फेडलं तर दंड लागतो का | loan-prepay
is it better to compare loans by EMI or interest | loan-true-cost
loan lene se pehle kya charges dekhne chahiye | loan-true-cost
EMI bounce ho gayi ab kya hoga | loan-late
is mahine EMI nahi bhar paunga | loan-late
yeh loan app safe hai kya, 5 minute mein paisa deta hai | loan-app
how to check if an instant loan app is real | loan-app
loan app contacts maang raha hai, allow karu? | loan-app
kal app se loan liya tha, ab wapas karna hai | loan-give-back | loan-app
loan approved bola hai but pehle processing fee maang rahe hain | loan-fee-first
they want GST money before giving the loan | loan-fee-first
recovery agent ghar walon ko call kar rahe hain | loan-agents
रिकवरी एजंट धमकी देत आहेत | loan-agents
loan wale raat ko phone karke dhamki dete hain | loan-agents
mera cibil score kaise badhega | loan-report
my civil score is low, how can I improve it | loan-report
phone ke liye loan lena theek hai kya | loan-for-wants | loan-true-cost
is buy now pay later a bad idea | loan-for-wants
shaadi ke liye personal loan lu ya nahi | loan-for-wants | loan-true-cost month-dated-goal
OLX buyer QR code bhej raha hai paise lene ke liye | upi-pin
someone sent a collect request, should I approve it | upi-pin
पैसे मिळवण्यासाठी पिन टाकावा लागतो का? | upi-pin
galat number pe UPI ho gaya, paise wapas kaise milenge | upi-wrong
I sent money to the wrong person | upi-wrong
चुकीच्या नंबरवर पैसे गेले | upi-wrong
UPI fail ho gaya par paise kat gaye | upi-failed
payment failed but money was debited, when will it come back | upi-failed
ATM se paise nahi nikle par account se kat gaye | upi-failed
पेमेंट फेल झालं पण पैसे कापले गेले | upi-failed
mere saath fraud ho gaya, 20 hazaar chale gaye | fraud-first-hour | fraud-small-loss
I got scammed just now what should I do | fraud-first-hour
OTP bata diya galti se, ab kya karu | fraud-first-hour
मैंने किसी को ओटीपी दे दिया | fraud-first-hour
will the bank refund money lost in a fraud | fraud-who-pays | fraud-first-hour fraud-small-loss
fraud hone ke kitne din mein bank ko batana hota hai | fraud-who-pays | fraud-first-hour
bank se call aaya KYC update karne ko | fraud-secrets
is this KYC message from the bank real | fraud-secrets
anydesk install karne bol raha hai customer care wala | fraud-screen
someone wants me to share my screen to fix a refund | fraud-screen
CBI officer video call pe hai, bol raha hai digital arrest | fraud-arrest
पुलिस का फोन आया कि मेरे पार्सल में ड्रग्स हैं | fraud-arrest
work from home job wale registration fee maang rahe hain | fraud-pay-first
I won a lottery, they are asking for tax first | fraud-pay-first
telegram pe task karke paise milte hain, sach hai? | fraud-pay-first | fraud-high-return
paisa double karne wali scheme theek hai kya | fraud-high-return
a trading tips group promises guaranteed returns | fraud-high-return
dost ne naye number se paise maange hain | fraud-friend-asks
koi mera bank account kiraye pe maang raha hai | fraud-mule
mere phone ka network subah se gayab hai, sim band ho gaya | fraud-sim
emergency fund kitna hona chahiye | save-emergency
इमरजेंसी फंड क्या होता है | save-emergency
paise bachte hi nahi, kaise bachau | save-first
I can never save anything from my salary | save-first
FD ya savings account, kya better hai | save-deposits
FD todne pe kya penalty lagti hai | save-deposits
एफडी म्हणजे काय | save-deposits
agar bank doob gaya to mere paise ka kya | save-bank-safe
are my deposits safe in a small finance bank | save-bank-safe
PPF se paise kab nikal sakte hain | save-ppf
PPF kya hai | save-ppf
NPS lena chahiye kya | save-nps
naukri chali gayi, PF nikal sakta hu? | save-epf | month-no-pay
SIP kya hota hai | save-sip
SIP loss mein hai, band kar du? | save-sip
एसआयपी सुरक्षित आहे का? | save-sip
gold mein invest karna chahiye ya FD | save-spread | save-by-when save-deposits
paise kahan invest karu | save-by-when
youtube wale ke stock tips follow karu? | fraud-high-return | save-advice
nominee kya hota hai aur kyun zaroori hai | save-nominee
term insurance kya hota hai | cover-life
LIC policy investment ke liye achhi hai? | cover-life
bank FD ke saath insurance lene ko force kar raha hai | cover-forced
health insurance lete time kya dekhna chahiye | cover-health-check
company ka health insurance hai, alag se lena zaroori hai? | cover-health-check
health claim reject ho gaya, kya karu | cover-claims
insurance policy galti se le li, cancel karni hai | cover-free-look
old regime ya new regime, kaunsa sahi hai | tax-regimes
कौन सी टैक्स रिजीम लूँ? | tax-regimes
80C mein kya kya aata hai | tax-deductions
new regime me HRA milta hai kya | tax-deductions, tax-regimes
FD ke interest pe TDS kata hai | tax-tds | save-deposits
freelancer hu, income fix nahi, budget kaise banau | month-uneven-pay
my job is gone, how do I manage | month-no-pay
is mahine salary nahi aayi | month-no-pay
mahine ke end mein paise khatam ho jate hain | month-gap | save-first
diwali ke liye kaise bachau | month-dated-goal
autopay kaise band karu | autopay-rules
netflix ka free trial khatam hoga to paise katenge? | autopay-rules
ऑटोपे बंद कसं करायचं | autopay-rules
subscription cancel kar diya tha phir bhi paise kat gaye | autopay-after-stop | autopay-rules
platform fee aur delivery fee kaise bachaye | shop-last-screen
app ne basket mein apne aap donation add kar diya | shop-tricks
is the big sale really worth it | shop-offers
mummy ke phone ke liye sirf calling wala recharge | phone-pack
bijli ka bill bahut zyada aa raha hai kaise kam karu | power-ac
AC se bijli kaise bachaye | power-ac
seller refund nahi de raha, saman kharab nikla | right-refund
online order kharab aaya, return nahi le rahe | right-refund
bank meri complaint nahi sun raha | right-ombudsman
बँक तक्रार ऐकत नाही, कुठे जाऊ | right-ombudsman
company not replying to my refund complaint | right-complain-shop | right-refund
how much did I spend on food this month
is mahine kitna kharch hua
mera credit card ka bill kitna hai
when is my card bill due
EMI kab katega mera
show my subscriptions
Swiggy pe kitna gaya
इस महीने खाने पर कितना खर्च हुआ?
या महिन्यात किती खर्च झाला
can I buy shoes for 3000
kya main 15000 ka phone le sakta hu
how far is my Goa goal
Goa ke liye kitne paise jama hue
add 200 for chai
500 petrol mein dala
split the dinner with three friends
remind me to pay rent on the 5th
hello kaise ho
thank you
ok
what can you do
kal kitna kharch kiya tha
top 5 places this month
compare this month with last month
mera budget kitna bacha hai
set food budget to 5000
who did I pay yesterday
Netflix kitne ka hai mera
which days did I spend the most
how much is left till payday
write a poem about my spending
aaj ka mausam kaisa hai
who won the match
mera bank balance kitna hai
uber pe kam kaise kharch karu
metro is cheaper than cab for me?
show food month on month as a chart
undo that
move this payment to shopping
delete the last one
rent bhar diya 12000
salary 45000 aati hai 1 tareekh ko
मेरा गोवा का लक्ष्य कितना दूर है
कितना बचा है खाने में
माझा कार्डचा बिल किती आहे
`;
export type Asked = { said: string; must: string[]; may: string[] };
export const read = (lines: string): Asked[] => lines.trim().split('\n').map((x) => {
  const [said, must = '', may = ''] = x.split('|').map((p) => p.trim());
  return { said, must: must.split(/[ ,]+/).filter(Boolean), may: may.split(/[ ,]+/).filter(Boolean) };
});
