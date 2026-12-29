import type { Kind } from './merchants.ts';

/**
 * Card messages join a shop's name, cut it at about 20 letters, and add a payment company's code: "Marutitextilesdev",
 * "Kotak Securities Lim", "Zomatocybs". This puts the words back, so one set of rules can read every name.
 */

/** Words that say what a place is. The first kind with a word in the name wins, so a "medical store" is health. */
export const SHOP_WORDS: [Kind, string][] = [
  ['health', 'medical medicals medico medicos medicare medicine medicines chemist chemists druggist druggists pharmacy pharma pharmaceuticals hospital hospitals clinic clinics polyclinic nursing dental dentist diagnostic diagnostics pathology pathlab opticals optics optician opticians eyecare healthcare gym fitness ayurveda ayurvedic physiotherapy orthopaedic orthopedic maternity multispeciality speciality surgical dispensary homeopathy homeopathic homoeopathy homoeopathic drugstore drugs physio orthopaedics urology dermatology cardiac healthcenter healthcentre aushadhi janaushadhi netralaya'],
  ['fuel', 'petrol petroleum petrolpump petroleums diesel fuel fuels filling cng'],
  ['fun', 'cinema cinemas multiplex theatre theatres multiplexes gaming amusement snooker bowling arcade'],
  ['travel', 'resort resorts lodge lodging residency homestay homestays guesthouse hostel hostels suites metro railway railways travels tourism holidays parking airways airlines'],
  ['eating_out', 'meals meal bhavan bhawan darshini upahar upahara udupi baker restaurant restaurants restaurent restr restro resto bistro cafe cafes cafeteria coffee dhaba dhaaba canteen tiffin tiffins mess kitchen eatery diner dine dining bakery bakers bakes bakehouse cakes cake pastry sweets sweet mithai halwai farsan namkeen snacks snack juice juices juicecorner teastall chai chaha amruttulya thali biryani biriyani pizza burger burgers momo momos dosa idli misal pavbhaji vadapav bhel chaat shawarma icecream icecreams kulfi waffle waffles sizzlers breakfast lunch dinner fastfood foods food caterers chinese bhojanalay bhojnalaya rolls grill wines wine liquor beer bar pub brewery mastani lassi rasoi seafood cuisine multicuisine mughlai nonveg katta amrutulya amritulya tapri barbeque kebab kebabs kabab tandoor tandoori paratha parathas noodles sandwich sandwiches shakes gelato chocolate chocolates mishtan mishthan bhurji poha brewhouse dessert desserts donuts foodcourt upahar upahargruha bhojan panipuri wadapaw vadapaw wadewale wadevale vadewale vadevale khanawal sweetmart chips namkeens chaiwala chaiwale samosa jalebi kachori dabeli idly parotta kulcha paneer patisserie confectionery confectioners bhojnalay khanaval'],
  ['grocery', 'kirana kiraana grocery groceries grocers supermarket supermarkets superstore hypermarket supermart minimart minimarket mart provision provisions vegetable vegetables fruit fruits dryfruits dairy milk sabji sabzi bhaji departmental chicken mutton poultry meat egg eggs bazaar bazar bhandar kiryana karyana kirna maligai fishmart doodh sabjiwala'],
  ['store', 'garment garments clothing clothes cloth collection collections textile textiles fabrics saree sarees silks fashion fashions boutique menswear footwear shoes shoe electronic electronics electrical electricals hardware furniture furnishing furnishings mobile mobiles mobileshop laptop computer computers toys book books bookstore bookstall stationery stationers stationary jeweller jewellers jewellery jewels gift gifts watches optik sports cosmetics novelty appliances crockery tiles paints plywood sanitary ceramics motors automobile automobiles tyres cycles florist nursery handloom emporium decor interiors spares cards wear dresses bags luggage jeweler jewelers novelties photo cycle glass timber perfume perfumes outlet outlets showroom industries variety varieties digital honda sanitaryware automotive autolines steel vastralaya vastra saris readymade readymades kidswear bangles ornaments uniforms utensils'],
  ['bills', 'broadband electricity recharge telecom coaching tuition tuitions vidyalaya playschool preschool'],
  ['insurance', 'insurance'],
  ['invest', 'securities'],
  ['loan', 'loan loans'],
  ['local', 'salon saloon barber haircut parlour parlor unisex spa laundry drycleaners cleaners tailor tailors xerox store stores shop shops shopee shoppe trader traders trading enterprise enterprises agency agencies service services garage studio studios dyeing dyers drycleaner hairdresser hairdressers hairdressing consultants supershopee'],
];

/** Common words around them, which are only for finding where one word ends. */
const PLAIN = 'finance fincorp finserv fintech capital mutual assurance the and new old shree shri sri sai om jai maa ma baba royal star super best fresh city general centre center corner point hub zone world house home palace hotel garden green blue red golden silver apna lake view hill sea river sun moon shiv shiva krishna krushna ram laxmi lakshmi ganesh balaji durga maruti annapurna sagar anand national india indian bharat pure veg family express junction plaza tower towers mall market nagar road stall grand international regency one plus care day night king queen raj punjab bombay mumbai delhi pune hyderabad bangalore bengaluru chennai jaipur lucknow bros brothers sons co company cooperative office tea cream ice auto cab cabs taxi inn stay stays station factory masala chaitanya dry fruit eye heart skin body food centre kids men women bhuvan darbar mahal music art arts ashapura saraswati raviraj shrinath rajasthan rajasthani';

const FIRST_NAMES = 'aakash aarti aayush abdul abhijit abhinav abhishek aditya aishwarya ajay ajit akanksha akash akhil akhilesh akshay alka alok aman amar ambika amit amol amrita anand ananya aniket anil anish anita anjali anju ankit ankita ankur anup anupam anuradha anurag anusha aparna apurva aravind archana arjun arti arun aruna arvind asha ashish ashok asif atul avinash ayesha ayush babu bharat bhavana bhavesh bhavna bhupendra bipin brijesh chandan chandra chandrakant charan chetan chirag darshan darshana deepa deepak deepali deepika dev devendra dhananjay dharmendra dhiraj dhruv dilip dinesh dipak dipti divya faisal farhan gajendra ganesh gaurav gautam geeta girish gopal gopi govind gulshan guru hari hariom harish harsh harsha hema hemant himanshu hitesh imran irfan ishaan ishita jagdish janki jatin jaya jayant jayesh jignesh jitendra juhi jyoti kailash kajal kalpana kalyan kamal kamla karan karthik kartik kaushal kaushik kavita keshav ketan kiran kishan kishor kishore komal krishna kunal lakshmi lalit lata latha laxman lokesh madan madhav madhu madhuri mahendra mahesh mamta manav mandar mangesh manish manisha manjeet manju manjula manohar manoj mansi mayank mayur meena meenakshi megha mehul milind mithun mohammed mohan mohd mohini monika monu mrunal mukesh mukul murali murugan nagesh namrata nanda nandini narayan narendra naresh narsingh nasir naveen navin neelam neeraj neeta neetu neha nidhi nikhil nikita nilesh nirmala nisha nishant nitesh nitin nitya omkar padma pallavi pankaj parag paresh parth parul pavan pawan payal piyush pooja prabhakar prabhu prachi pradeep pradip pragati prajakta prakash pramod pranav pranay prasanna prashant prateek pratik praveen pravin preeti prem priti priya priyanka punit purushottam pushpa radha raghav raghu rahul raj rajan rajat rajeev rajendra rajesh rajiv rajkumar rajni raju rakesh ram ramakant raman ramchandra ramesh rani ranjan ranjit rashmi ratan ravi reena rekha renu renuka reshma ritesh ritu riya rohan rohit roshan ruchi rupali rupesh sachin sagar sahil sameer samir sana sandeep sandhya sandip sangeeta sangita sanjana sanjay sanjeev santhosh santosh sapna sarika sarita saroj satish saurabh savita seema shailesh shalini shankar shanti sharad sharda shashank shashi shilpa shital shivam shobha shreya shruti shubham shweta shyam siddharth simran sita sneha sohan somnath sonal sonali sonam sonu soumya srinivas subhash subodh sudha sudhakar sudhir sujata sujay suman sumit sunil sunita surabhi suraj surendra suresh surya sushil sushma swapnil swati tanmay tanvi tanya tejas trupti tulsi tushar uday ujjwal uma umesh urmila usha utkarsh vaibhav vaishali vandana varsha varun vasant vasudha veena venkat venkatesh vidya vijay vijaya vikas vikram vikrant vilas vimal vinay vineet vineeta vinod vipin vipul vishal vishnu vishwas vivek yash yogesh yogita yusuf zeenat';
const SURNAMES = 'achary acharya adhikari agarwal agrawal ahmed ahuja akhtar alam ansari arora asthana awasthi babu bagchi bahl bajpai balakrishnan banerjee banerji bansal barua basu batra bedi behera bhagat bhandari bharadwaj bhardwaj bhargava bhaskar bhat bhatt bhattacharya bhosale bhosle biswas bora bose chakraborty chakravarty chandra chaturvedi chaudhary chauhan chaurasia chavan chawla chhabra chopra choudhary chowdhury dalal das dave deo desai deshmukh deshpande desmukh devgan devi dey dhawan dhillon dixit dubey dutt dutta fernandes gaikwad gandhi ganguly garg ghosh gill goel gohil gokhale goswami gowda goyal grover guha gulati gupta handa hegde hussain iqbal iyer jadhav jain jaiswal jha johar johri joshi kadam kakkar kale kalra kamath kamble kannan kapoor kapur karnik kashyap katiyar kaur khan khandelwal khanna khatri khurana kohli krishnamurthy krishnan kulkarni kulshreshtha kumar kumari kundu lal lamba limaye luthra madan mahajan maharaj mahato maheshwari maity majumdar malhotra mandal mane mani mathur maurya mehta menon mishra mittal modi mohanty mondal more mukherjee munshi murthy murugan nagar naidu nair nambiar narang narayan narayanan natarajan nath nayak negi nigam oberoi ojha padhi panda pandey pandit parab parekh parikh parmar patel pathak pathan patil pawar pednekar phadke pillai pradhan prajapati prasad puri qureshi raghavan raina raj rajan rajput raju ram ramachandran ramakrishnan raman ramaswamy rana rao rastogi rathod rathore raval ravi rawal rawat reddy roy roychowdhury sah saha sahni sahu saini salunkhe samant sankar sankhla sarkar sathe savant sawant saxena sehgal seth sethi shah shaikh shanbhag shankar sharma shastri sheikh shenoy shetty shinde shirke shrivastav shrivastava shukla sidhu sikarwar singh singhal sinha sisodia solanki sonawane soni srinivasan srivastava subramaniam subramanian sundaram suri swamy talwar tandon taneja tendulkar thakkar thakre thakur thomas tiwari toor tripathi trivedi tyagi upadhyay upadhyaya vaidya varma vaswani venkataraman venkatesan verghese verma vohra vyas wagh walia yadav yadhav zaidi';

const list = (s: string) => s.split(' ');
const shopWords = SHOP_WORDS.flatMap(([, words]) => list(words));
const shopWordSet = new Set(shopWords);
const isPlace = (word = '') => /^hotels?$/.test(word) || shopWordSet.has(word);
const names = new Set([...list(FIRST_NAMES), ...list(SURNAMES)]);
const surnames = new Set(list(SURNAMES));
/** Endings that names have and shops rarely do. */
const NAME_ENDING = /\p{L}{3}(?:kar|bhai|ben|swamy|swami|murthy|appa|amma|jeet|preet|inder|endra)$/u;
const isName = (w: string) => names.has(w) || NAME_ENDING.test(w);
/** Fast O(1) check matching `readName('Mr ' + w).person` for a single lowercase word. */
export const isPersonWord = (w: string) => names.has(w) && !isPlace(w);
const plainWords = new Set(list(PLAIN));
const known = new Set([...shopWords, ...plainWords, ...names, ...[...names].map((n) => n + 's')]);

const LONGEST = 16;
/** Names this long were probably cut, so the last word may be only its start. */
const CUT_AT = 17;

/** A payment company's code, or the legal ending of a company, whole or cut. */
const CODES = /(?:cybs|cyb|fss|rzp|ccav|payu)$/;
const COMPANY = /(?:indiapvtltd|indiaprivate|privatelimited|pvtltd|private|limited|pvt|ltd|llp)$/;
const CUT_COMPANY = /(?:indiapriv\w{0,3}|privateli\w{0,4}|pvtl\w?|privat|priva|priv|limite|limit|limi|lim)$/;

export function withoutEndings(joined: string): string {
  const cut = joined.length >= CUT_AT;
  const bare = joined.replace(CODES, '').replace(COMPANY, '').replace(cut ? CUT_COMPANY : COMPANY, '');
  return bare.length >= 3 ? bare : joined;
}

/** The word a cut ending was going to be. Four letters are enough only for the few words that are cut most. */
const wholeWord = (start: string) =>
  start.length < (/^(?:hosp|rest|medi|phar|stor|text|jewe)$/.test(start) ? 4 : 5) ? undefined
    : [...plainWords, ...shopWords, ...surnames].find((w) => w.startsWith(start));

type Part = { word: string; known: boolean };
const LETTER = 0.6;

/** Splits a joined name at the words we know, for the fewest leftover letters. */
function split(joined: string, cut: boolean): Part[] {
  const best: ({ cost: number; parts: Part[] } | undefined)[] = [{ cost: 0, parts: [] }];
  const offer = (to: number, from: number, cost: number, part?: Part) => {
    const had = best[from]!;
    if (!best[to] || had.cost + cost < best[to]!.cost) best[to] = { cost: had.cost + cost, parts: part ? [...had.parts, part] : had.parts };
  };
  for (let i = 0; i < joined.length; i++) {
    if (!best[i]) continue;
    for (let n = 1; i + n <= joined.length; n++) {
      const word = joined.slice(i, i + n);
      if (n <= LONGEST && known.has(word)) offer(i + n, i, n <= 3 ? 2.6 : 1 - n / 100, { word, known: true });
      else offer(i + n, i, (n < 3 ? 4 : 2) + LETTER * n, { word, known: false });
    }
    const tail = joined.slice(i);
    const whole = cut && !known.has(tail) ? wholeWord(tail) : undefined;
    if (whole) offer(joined.length, i, 1.5, { word: whole, known: true });
    // "Marutitextilesdev": the start of a word nobody can guess.
    else if (cut && tail.length <= 4 && isPlace(best[i]!.parts.at(-1)?.word)) offer(joined.length, i, 1.4 + tail.length / 10);
    else if (cut && /^and.{0,7}$/.test(tail) && isPlace(best[i]!.parts.at(-1)?.word)) offer(joined.length, i, 1.4);
  }
  return best[joined.length]!.parts;
}

/** Banks and companies people know by their letters, whichever way a bank writes them. */
const LETTERS = new Map('HDFC ICICI IDFC SBI IDBI RBL HSBC LIC IRCTC BESCOM PVR INOX KFC'.split(' ').map((w) => [w.toLowerCase(), w]));
const NOT_LETTERS = new Set(['mr', 'mrs', 'dr', 'st', 'ltd', 'pvt', 'smt', 'jr', 'sr', 'nd', 'rd', 'th']);
/** Names that can be nothing else once they are cut inside their last word. */
const BANK_NAMES = ['IDFC First Bank', 'HDFC Bank', 'ICICI Bank', 'Kotak Mahindra Bank', 'IndusInd Bank'];
const UNSURE = /^(?:restaurent|restaurents|restaurants|kiraana)$/;

/** The rest of a last word that was cut, when it can only be one word. "Stor" is "Store". "Kum" may be Kumar or Kumari. */
function finished(cut: string): string | undefined {
  if (cut.length < 4 || known.has(cut)) return undefined;
  const all = [...known].filter((w) => w.startsWith(cut) && !UNSURE.test(w)).sort((a, b) => a.length - b.length);
  return all.length && all.every((w) => w.startsWith(all[0])) ? all[0] : undefined;
}

/** A payee's name as people write it. Only what is certain is put right: letters, a company's legal ending, and a word cut short. The stored name stays. */
export function shownName(name: string): string {
  if (!/^[\x20-\x7e’]+$/.test(name)) return name;
  let words = name.trim().split(/\s+/);
  const isCut = name.length >= CUT_AT;
  const plainName = () => words.join(' ').toLowerCase();
  for (const bank of BANK_NAMES) for (let i = 0; i < words.length - 1; i++) {
    const tail = words.slice(i).join(' ').toLowerCase();
    if (words.at(-1)!.length > 1 && bank.toLowerCase().startsWith(tail) && /[a-z]/i.test(bank[tail.length] ?? '')) words = [...words.slice(0, i), ...bank.split(' ').slice(0, words.length - i)];
  }
  const legal = plainName().match(/ (?:(?:pvt|private)\.?(?: (?:l|lt|ltd|li\w*)\.?)?|ltd\.?|limited|llp)$/)?.[0];
  if (legal && words.length > legal.trim().split(' ').length) words = words.slice(0, -legal.trim().split(' ').length);
  else if (isCut && words.length > 1) { const whole = finished(words.at(-1)!.toLowerCase()); if (whole) words[words.length - 1] = /^[A-Z]/.test(words.at(-1)!) ? capital(whole) : whole; }
  const shouts = words.length > 1 && !/[a-z]/.test(words.join(''));
  return words.map((w) => {
    const low = w.toLowerCase();
    if (LETTERS.has(low)) return LETTERS.get(low)!;
    // No word is without a vowel, so "Bmrcl" is five letters.
    if (/^[A-Z][a-z]{1,5}$/.test(w) && !/[aeiouy]/.test(low) && !NOT_LETTERS.has(low)) return w.toUpperCase();
    return shouts && w.length > 3 ? capital(low) : w;
  }).join(' ');
}

const TITLE = /^(?:ms)?(?:mrs|mr|smt)(?=\p{L}{4})/u;
const capital = (w: string) => w[0].toUpperCase() + w.slice(1);

export type ReadName = {
  /** The name in lower case, with its words apart. */
  words: string;
  /** How to show it: with the words apart when the split is sure, or else as it came. */
  name: string;
  person: boolean;
};

/** Reads one name. `name` is without references, handles and gateway prefixes. */
export function readName(name: string): ReadName {
  const spaced = name.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim().split(' ');
  const cut = name.length >= CUT_AT;
  if (spaced.length > 1) {
    if (cut && /^(?:pvt|priv\w*|ltd|lim\w{0,4}|llp)$/i.test(spaced.at(-1)!)) spaced.pop();
    const words = spaced.map((w) => w.toLowerCase());
    const whole = cut && !known.has(words.at(-1)!) ? wholeWord(words.at(-1)!) : undefined;
    if (whole) words[words.length - 1] = whole;
    const bare = words.filter((w) => !/^(?:mr|mrs|ms|smt|m|s)$/.test(w));
    const [first, last] = [bare[0], bare.at(-1)!];
    const titled = /^(?:mr|mrs|smt|ms)$/.test(words[0]) && (bare.length > 1 || names.has(first));
    // "Vijay Kumar Sah" is a person. "Joshi Corner" and "Ganesh Wadewale" are shops.
    const person = /^[\p{L}\p{M} .'-]+$/u.test(name) && bare.length <= 4 && !bare.some(isPlace) && !bare.some((w) => /wal[ae]$/.test(w) && !names.has(w)) &&
      (titled || (bare.length > 1 && !(plainWords.has(last) && !names.has(last)) && (isName(last) || names.has(first))));
    return { words: words.join(' '), name: /\s/.test(name.trim()) ? name : spaced.join(' '), person };
  }
  const lower = spaced[0].toLowerCase();
  if (!/^[a-z]{7,}\d{0,3}$/.test(lower)) return { words: lower, name, person: false };
  const letters = withoutEndings(lower.replace(/\d+$/, ''));
  const title = letters.match(TITLE)?.[0] ?? '';
  const parts = split(letters.slice(title.length), cut);
  const words = parts.map((p) => p.word);
  const isShop = words.some(isPlace);
  const named = parts.filter((p) => isName(p.word)).length;
  const person = !isShop && !/^dr/.test(letters) && (title ? named > 0 : parts.length > 1 && isName(words[0]) && isName(words.at(-1)!) && (surnames.has(words.at(-1)!) || NAME_ENDING.test(words.at(-1)!)));
  const sure = parts.length > 1 && parts.every((p) => p.known || (p.word.length >= 3 && p.word.length <= 9)) && (isShop || person || parts.every((p) => p.known));
  return { words: words.join(' '), name: sure ? words.map((w) => (/^restr/.test(w) ? 'Restaurant' : capital(w))).join(' ') : name, person };
}
