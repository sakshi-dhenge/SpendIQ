/**
 * Questions written after the picker was finished, in new words, new spellings and mixed languages, and about things no entry covers.
 * `@web` must become a search and `@own` must be left to the model. The first time each set was run it had never been seen, and that is the
 * score to believe: 38 of 66, 62 of 85, and 31 of 45. Words it had missed were added after each run, so today's score says only that nothing broke.
 * To know how good the picker is, write a new set and run it once.
 */
export const LATER = `
card wale bol rahe the ki 5% bhar do baaki baad mein, isme nuksan hai kya | card-minimum
if i only pay the lowest amount on my card statement do they still add intrest | card-minimum
plastic money se ATM pe cash uthaya to mehnga padega? | card-cash
mera credit card bill 2 din late ho gaya tension ho rahi hai | card-late
dukandar bola zero cost kist pe le lo TV, sach me muft hai? | card-emi
i have a bike loan a card balance and money i owe on an app where do i put my extra 3000 | loan-order | save-by-when
bonus aaya hai kya home loan ka kuch hissa chuka du | loan-prepay | loan-order save-first
mujhe ek ladke ka msg aaya loan pass ho gaya 1999 bhejo | loan-fee-first
vasooli wale office aake sabke saamne chilla rahe hain | loan-agents
my kredit skor dropped by 60 points no idea why | loan-report | card-limit-use
OLX pe sofa bech rahi thi, buyer bola PIN daalo paise aa jayenge | upi-pin
galti se kisi aur ke gpay pe 2000 chale gaye | upi-wrong
petrol pump pe payment atak gaya, account se cut gaya unko nahi mila | upi-failed
kisi ne mere khate se paise uda liye abhi | fraud-first-hour | fraud-small-loss
bank says it wont refund the money stolen from my account, is that right | fraud-who-pays | right-ombudsman fraud-first-hour
light bill wale ka message aaya, app download karo warna connection katega | fraud-screen | fraud-secrets
courier company says my package has illegal items and connected me to an inspector on video | fraud-arrest
insta pe ek ladki roz 3% profit dilane ka bol rahi hai | fraud-high-return
boss ka whatsapp aaya new number se, gift card mangwa rahe hain | fraud-friend-asks
bure time ke liye kitna paisa alag rakhu | save-emergency
har mahine sab udd jata hai, saving ho hi nahi pati | save-first | month-gap
fixed diposit beech me tod sakte hai kya | save-deposits
sip me paisa kam dikha raha hai kya karu nikal lu | save-sip
मेडिक्लेम घेताना काय बघायचं | cover-health-check
hospital wale bol rahe insurance ne paisa dene se mana kar diya | cover-claims
salaried hu, purani tax wali system rakhu ya nayi | tax-regimes
is mahine client ne payment nahi diya, freelancing me ghar kaise chalau | month-uneven-pay | month-no-pay month-gap
gym membership har mahine apne aap kat rahi hai, kaise roku | autopay-rules
amazon seller ne toota hua mixer bheja, paisa wapas nahi kar raha | right-refund | right-complain-shop
bijli bill 4000 aaya, AC kitne pe chalau | power-ac
sukanya samriddhi me abhi kitna byaj hai | @web
post office monthly income scheme ka rate | @web
diesel ka bhav Pune me | @web
UPI Circle kya hai aur limit kitni hai | @web
RBI ne naya digital rupee launch kiya, use kar sakte hain? | @web
gratuity ke liye kitne saal chahiye | @web
fastag annual pass ka price | @web
is GrowMint app legit | @web
Bharat Bachat Bond me paisa lagana chahiye kya | @web
Mukhyamantri Majhi Ladki Bahin yojana patrata | @web
professional tax kitna katta hai Maharashtra me | @web
stamp duty in Karnataka for a flat | @web
can i claim LTA this year | @web
US dollar rate today | @web
crypto pe kitna tax lagta hai | @web
bank locker charges sbi | @web
passport fee kitni hai | @web
naya labour code ke baad in hand salary kam hogi kya | @web
education loan ka interest rate kya chal raha hai | @web
kya PhonePe ab wallet pe charge leta hai 2027 se | @web
partner se paise ko lekar jhagda hota hai | @own
how do i say no to a friend who always splits unfairly | @own
my roommate never pays his share | @own
kya mujhe ghar kharidna chahiye ya rent pe rehna | @own
what is compound interest | @own
paise ko lekar bahut stress hai | @own
how do i negotiate my salary | @own
bachche ko pocket money kitni du | @own
kya second hand bike lena samajhdari hai | @own
online kapde bahut khareed leti hu aadat kaise chhodu | @own | save-first shop-offers
sasti jagah batao ghoomne ki | @own
how to host a birthday party on a small budget | @own
kya har cheez ka hisaab likhna zaroori hai | @own
what is a mutual consent divorce | @own
dahej ke paise wapas kaise le | @own
meri salary dost se kam hai bura lagta hai | @own
bank app shows two amounts for my card, total and a smaller one, can i just pay the smaller one | card-minimum
kreditcard ka poora paisa na du to byaj kab se lagega | card-minimum
kya card swipe karke cash lena theek rahega emergency me | card-cash | save-emergency
do din baad card ka paisa bhara, ab fine lagega kya | card-late
i use almost my entire card limit every month is that bad for loans later | card-limit-use | loan-report
12 mahine ki no cost emi pe fridge lu ya cash de du | card-emi
purana credit card use nahi karta, rakhu ya hata du | card-close
card statement me ek anjaan entry dikh rahi hai | card-wrong-charge | fraud-first-hour
teen jagah udhaar hai, pehle kiska chukana chahiye | loan-order
गाडीचं कर्ज लवकर फेडलं तर फायदा होतो का | loan-prepay
sasta loan kaunsa hai kaise pata chalega | loan-true-cost
is mahine kist nahi de paunga bank kya karega | loan-late
playstore pe turant loan dene wali app bharose layak hai? | loan-app
whatsapp pe loan offer aaya hai, file charge 2500 maang rahe | loan-fee-first
recovery wala meri mummy ko phone karke gaali deta hai | loan-agents
bank ne loan dene se mana kar diya kyunki cibil kharab hai | loan-report
naya iphone pay later se lena sahi rahega | loan-for-wants
customer bol raha QR scan karo payment aa jayega | upi-pin
मी चुकून दुसऱ्याला पैसे पाठवले | upi-wrong
bheja tha 500 kirana wale ko, uske paas nahi aaya, mere yahan se kat gaya | upi-failed
somebody drained my account last night | fraud-first-hour | fraud-small-loss
otp share ho gaya to bank paisa lautayega kya | fraud-who-pays | fraud-first-hour fraud-small-loss
sbi se sms aaya account block ho jayega link pe click karo | fraud-secrets
customer support told me to install an app so he can see my phone | fraud-screen
TRAI wale ka call number band kar denge, police se baat karwayi | fraud-arrest
amazon review karne ka job, pehle 500 jama karna hai | fraud-pay-first
100 din me paisa dugna wali company me lagau? | fraud-high-return
someone using my cousins photo is asking me for money on whatsapp | fraud-friend-asks
ek aadmi bola tumhare khate me paise aayenge, nikaal ke mujhe de dena, commission milega | fraud-mule
phone chori ho gaya, gpay ka kya hoga | fraud-sim | fraud-first-hour
job chali jaye to kitne mahine ka paisa hona chahiye haath me | save-emergency | month-no-pay
salary aate hi kharch ho jati hai, bachat kaise shuru karu | save-first | save-emergency
आरडी करू की एफडी | save-deposits
co-operative bank me 8 lakh rakhna safe hai | save-bank-safe
PPF ka paisa beech me nikal sakte hai kya | save-ppf
pf ka paisa nikalna hai, company chhod di | save-epf | month-no-pay
market gir raha hai sip rok du kya | save-sip
sona kharidu ya fund me daalu | save-spread | save-sip save-by-when
agent keh raha hai ki savings wali policy le lo, term se achhi hai | cover-life
loan ke saath bima lena zaroori bata rahe bank wale | cover-forced
mediclaim lene se pehle kin baaton ka khayal rakhu | cover-health-check
insurance company ne claim paas nahi kiya | cover-claims
do hafte pehle health policy li thi, pasand nahi aayi | cover-free-look | cover-health-check
HR ne poocha hai old ya new regime, 11 lakh salary | tax-regimes
rent receipt dene se tax bachta hai kya | tax-deductions
FD pe bank ne tax kaat liya | tax-tds
kabhi 20 hazaar aate hain kabhi 60, mahina kaise plan karu | month-uneven-pay
company ne aaj nikaal diya, sabse pehle kya karu | month-no-pay
25 tareekh ko hi paise khatam, agle 6 din kaise nikalu | month-gap
behen ki shaadi November me hai, paisa kaise jodu | month-dated-goal
hotstar har saal apne aap paise kaat leta hai, kaise hataye | autopay-rules
blinkit pe itne saare charges kyun lagte hain, kaise bachu | shop-last-screen
papa ko net nahi chahiye, sirf baat karne wala sasta plan | phone-pack
flipkart return nahi le raha phata hua shirt | right-refund
bank me complaint kiye 40 din ho gaye koi jawab nahi | right-ombudsman
aaj 1 dollar kitne ka hai | @web
NSC pe kitna milta hai abhi | @web
Atal Pension Yojana me kitna bharna padta hai | @web
UPI se credit line kaise milti hai naya feature | @web
cooperative housing society maintenance pe gst lagta hai? | @web
kya 2027 me income tax slab badle hain | @web
RuPay card pe UPI charges lagenge kya ab | @web
is Paisabazaar Gold membership worth paying for | @web
PM Kisan Samman scheme me naam kaise jode | @web
new scam where they call as your electricity board officer, heard of it? | @web | fraud-arrest fraud-secrets
how much is toll from pune to goa | @web
ELSS lock in kitne saal ka hai | @web
credit card forex markup kya hota hai | @web
leave encashment pe tax lagta hai kya | @web
LPG subsidy kis ko milti hai | @web
Sovereign Gold Bond ab bhi milta hai? | @web
biwi se kharche ko lekar bahas hoti hai kya karu | @own
is it rude to ask a friend for my money back | @own
kya mujhe car leni chahiye ya cab hi theek hai | @own
ghar me kaun kitna de, bhai ke saath kaise tay karu | @own
minimalist kaise banu | @own
paisa khushi deta hai kya | @own
raise maangne ka sahi tareeka | @own
canteen ya tiffin, kya sasta padega | @own
naye sheher me shift hone pe kitna kharcha aata hai | @own
ek acchi budget diary kaise likhu | @own
stock market kya hota hai | @own | save-by-when save-spread
zindagi me kab retire hona chahiye | @own | save-nps
mujhe gift dena hai 1000 ke andar kuch batao | @own
exam fees bharni hai papa ko kaise bolu | @own
credit card ka bill 40 hazaar aaya, 10 hazaar hi hai abhi mere paas | card-minimum | month-gap
bill kal bharna tha card ka, bhool gayi | card-late
क्रेडिट कार्ड से पैसे निकाले तो कितना नुकसान | card-cash
tv ke liye emi ya ek baar me payment, kya better | card-emi | loan-for-wants
paanch loan app se liya hua hai ab sambhal nahi raha | loan-order | loan-app loan-late
should i finish my bike loan ahead of schedule with diwali bonus | loan-prepay | save-first loan-order
कर्जाचा हप्ता चुकला आता काय होईल | loan-late
collection people came to my workplace and shouted | loan-agents
gpay pe request aayi hai 2000 ki, refund bol ke | upi-pin
paise galat bande ko chale gaye | upi-wrong
payment pending dikha raha kal se, dukandar ko nahi mila | upi-failed
i gave the code from sms to a caller and money is gone | fraud-first-hour | fraud-small-loss fraud-who-pays
gas connection kat jayega aisa message aaya hai, number pe call karne ko bola | fraud-secrets | fraud-helpline
CBI officer on video call says my aadhaar was misused | fraud-arrest
telegram par hotel rating dekar roz 3000 kamao, sach hai? | fraud-pay-first | fraud-high-return
forex trading app shows my money has tripled but wont let me withdraw | fraud-high-return | fraud-first-hour
mere network achanak chala gaya aur bank ke sms aa rahe | fraud-sim | fraud-first-hour
har mahine kuch na kuch bach hi nahi pata | save-first | month-gap
bank doob gaya to mere paise ka kya | save-bank-safe
म्युच्युअल फंड म्हणजे काय | save-sip
parents ke liye health insurance lena hai, kya dekhu | cover-health-check
bank manager says i must take insurance to get the loan | cover-forced
naukri gayi, 2 mahine ka kiraya kaise du | month-no-pay
gym membership apne aap renew ho gayi, paise wapas chahiye | autopay-rules | right-refund autopay-after-stop
online mangaya mixer kharab nikla, seller phone nahi utha raha | right-refund | right-complain-shop
Zentro Pay app pe paisa rakhna theek hai? | @web
Yuva Udaan yojana me kaun apply kar sakta hai | @web
RBI ne kal koi naya niyam nikala hai kya cards ke liye | @web
naya wala fraud jisme gas bill ka APK aata hai, ye kya hai | @web | fraud-screen fraud-secrets fraud-first-hour
home loan ka interest aaj kal kitna chal raha | @web
Kisan Vikas Patra me paisa kitne time me badhta hai | @web
AI trading bot called ProfitNest, is it legit | @web | fraud-high-return
aaj sone ka daam | @web
gst on restaurant bill kitna hota hai | @web
Is the new Bharat Connect wallet better than others | @web
senior citizens savings scheme interest | @web
mere dost ki birthday pe kitna kharch karna chahiye | @own
do sheher me do ghar, kaise sambhalu sab kuch | @own
i feel guilty every time i spend on myself | @own
bacche ko pocket money kitni deni chahiye | @own
kya mehnga phone lena status ke liye theek hai | @own | loan-for-wants
flatmates ke saath kharcha baantne ka tareeka | @own
rich log paise ke baare me kya sochte hai | @own
mala jast kharch karaychi savay aahe | @own | save-first
side income ke liye kuch idea do | @own
`;
