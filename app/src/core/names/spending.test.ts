import assert from 'node:assert/strict';
import { test } from 'node:test';
import { knownPayee, placeOf, type Kind } from '../merchants.ts';
import { plain } from '../subscriptions.ts';
import { billerNames } from './billers.ts';
import { shopNames } from './shops.ts';

// Company names are the registered ones. How they are joined, cut or prefixed here follows the shapes banks use.
const AS_BANKS_WRITE: [string, string, Kind][] = [
  // Whole legal names
  ['MUNCHMART TECHNOLOGIES PRIVATE LIMITED', 'Swish Food', 'food_app'], ['SUNSHINE TEAHOUSE PVT LTD', 'Chaayos', 'eating_out'],
  ['MOUNTAIN TRAIL FOODS PVT LTD', 'Chai Point', 'eating_out'], ['MUHAVRA ENTERPRISES PRIVATE LIMITED', 'Blue Tokai', 'eating_out'],
  ['KPN FARM FRESH PVT LTD', 'KPN Fresh', 'quick'], ['BEEJAPURI DAIRY PVT LTD', 'Country Delight', 'quick'],
  ['VELLVETTE LIFESTYLE PVT LTD', 'SUGAR Cosmetics', 'online'], ['PETFULLY YOURS PRIVATE LIMITED', 'Supertails', 'online'],
  ['PARVIOM TECHNOLOGIES PRIVATE LIMITED', 'Park Plus', 'travel'], ['SHARIFY SERVICES PRIVATE LIMITED', 'Statiq', 'fuel'],
  ['PHASORZ TECHNOLOGIES PVT LTD', 'MediBuddy', 'health'], ['SORTING HAT TECHNOLOGIES PVT LTD', 'Unacademy', 'bills'],
  ['VIVISH TECHNOLOGIES PVT LTD', 'MyGate', 'bills'], ['BHARAT SANCHAR NIGAM LTD', 'BSNL', 'bills'],
  // Cut at 22 letters
  ['HEISETASSE BEVERAGES P', 'Third Wave Coffee', 'eating_out'], ['UNITED FOODBRANDS LIMI', 'Barbeque Nation', 'eating_out'],
  ['DHAWALA ONLINE SOLUTIO', 'Winni Cakes', 'online'], ['COMFORT GRID TECHNOLOG', 'The Sleep Company', 'online'],
  ['PUREPLAY SKIN SCIENCES', 'Plum Goodness', 'online'], ['DIGITAL AGE RETAIL PRI', 'FirstCry', 'online'],
  ['EXPEDIENT HEALTHCARE M', 'Healthians', 'health'], ['INTELLIHEALTH SOLUTION', 'Truemeds', 'health'],
  ['STELLING TECHNOLOGIES', 'IntrCity', 'travel'], ['EASY TRIP PLANNERS LIM', 'EaseMyTrip', 'travel'],
  ['MAHARASHTRA STATE ROAD', 'MSRTC', 'travel'], ['MAHARASHTRA STATE ELEC', 'Mahavitaran', 'bills'],
  ['GUJARAT STATE ROAD TRA', 'GSRTC', 'travel'], ['DAKSHIN HARYANA BIJLI', 'DHBVN', 'bills'],
  ['WEST BENGAL STATE ELEC', 'WBSEDCL', 'bills'], ['MAHARASHTRA NATURAL GA', 'MNGL', 'bills'],
  // Joined, or joined and cut
  ['Vishalmegamartpune', 'Vishal Mega Mart', 'grocery'], ['Freshtohomefoodspriv', 'FreshToHome', 'quick'],
  ['Karachibakeryhyd', 'Karachi Bakery', 'eating_out'], ['Burgersinghgurgaon', 'Burger Singh', 'eating_out'],
  ['Cafeniloufer', 'Cafe Niloufer', 'eating_out'], ['Caratlanetradingpri', 'CaratLane', 'online'],
  ['Louisphilippekothrud', 'Louis Philippe', 'store'], ['Joyalukkasindialimi', 'Joyalukkas', 'store'],
  ['Medantahospital', 'Medanta', 'health'], ['Vfsglobalservicespriv', 'VFS Global', 'travel'],
  ['Physicswallahlimited', 'Physics Wallah', 'bills'], ['Githubinc', 'GitHub', 'subscription'],
  // Through a payment company
  ['RAZ*Swish Food', 'Swish Food', 'food_app'], ['RAZ*Eatgood Technologies', 'HungerBox EatGood', 'food_app'],
  ['RAZ*Snitch', 'Snitch', 'online'], ['PAYU*Supertails', 'Supertails', 'online'], ['PAYU*Livspace', 'Livspace', 'online'],
  ['PAYU*Akshayakalpa', 'Akshayakalpa', 'quick'], ['RAZ*Zingbus', 'zingbus', 'travel'], ['PAYU*Hudle', 'Hudle', 'fun'],
  ['RAZ*Statiq', 'Statiq', 'fuel'], ['CCAVENUE*Imagicaa', 'Imagicaa', 'fun'], ['PAYU*FIITJEE', 'FIITJEE', 'bills'],
  // As a UPI handle. The bank after the @ is made up.
  ['toing@bank', 'Toing', 'food_app'], ['VPA keventers.store@bank', 'Keventers', 'eating_out'], ['wakefit@bank', 'Wakefit', 'online'],
  ['ncrtc@bank', 'Namo Bharat', 'travel'], ['upsrtc@bank', 'UPSRTC', 'travel'], ['kmrl@bank', 'Kochi Metro', 'travel'],
  ['truemeds@bank', 'Truemeds', 'health'], ['tnpdcl@bank', 'TANGEDCO', 'bills'], ['mppkvvcl@bank', 'MP Paschim Kshetra Vidyut Vitaran', 'bills'],
  ['UPI/P2M/123456/OLX', 'OLX', 'online'], ['anthropic@bank', 'Claude AI', 'subscription'],
  // One name inside another
  ['ZEPTO CAFE', 'Zepto Cafe', 'food_app'], ['BISTRO BY BLINKIT', 'Bistro by Blinkit', 'food_app'], ['SWIGGY DINEOUT', 'Swiggy Dineout', 'eating_out'],
  ['AIR INDIA EXPRESS LTD', 'Air India Express', 'travel'], ['INDIAN OIL ADANI GAS PVT', 'Indian Oil-Adani Gas', 'bills'],
  ['CHENNAI METRO WATER', 'Chennai Metro Water', 'bills'], ['CHENNAI METRO RAIL LTD', 'Chennai Metro', 'travel'],
  ['TATA POWER EZ CHARGE', 'Tata Power EZ Charge', 'fuel'], ['TATA POWER MUMBAI', 'Tata Power', 'bills'], ['TATA PLAY FIBER', 'Tata Play Fiber', 'bills'],
  ['TRENT LIMITED ZUDIO', 'Zudio', 'store'], ['TRENT LTD', 'Trent Limited', 'store'], ['KFC SAPPHIRE FOODS', 'KFC', 'eating_out'],
  ['DEVYANI INTERNATIONAL', 'Devyani International', 'eating_out'], ['TITAN EYEPLUS BANER', 'Titan Eye+', 'store'],
];

test('a company is known by its registered name, joined, cut, behind a gateway or as a UPI handle', () => {
  for (const [said, name, kind] of AS_BANKS_WRITE) assert.deepEqual([placeOf(said)?.name, placeOf(said)?.kind, placeOf(said)?.sure], [name, kind, true], said);
});

const NOT_THESE = [
  // People
  'Ola Fernandes', 'Vedant Upadhyay', 'Vedantupadhyay', 'Aavinash Kumar', 'Giri Ashok', 'Poorvika Rao', 'Nandini Rao', 'Amul Patel', 'Sudha Murthy',
  'Sathya Narayan', 'Vishal Sharma', 'Aakash Gupta', 'Allen Dsouza', 'Claude Pinto', 'Devyani Joshi', 'Trent Dsouza', 'K C Das', 'Raymond Pereira',
  'Meghana Rao', 'John Jacob', 'Thangamayil R', 'Archies Dsouza', 'Bhagya Nagar', 'A Mahajan', 'Amahajan',
  // Shops with a brand's word in their name
  'Tree Book House', 'Treebookhouse', 'Cake Zone', 'The Hunger Box', 'Upgrade Computers', 'Upgradecomputers', 'New Looks Salon', 'Net Plus Cyber Cafe',
  'Super Kirana Stores', 'Superkiranastores', 'Easy Buy Garments', 'Star Air Conditioner', 'Zoom Computers', 'Zoomcomputers', 'Timezone Watches',
  'Jeevan Sathi Collection', 'Test Book Depot', 'Sri Murugan Idli Stall', 'Tikona Chaat Bhandar', 'Social Tailors', 'Metro Traders', 'Royal Oak Bar',
  'Blue Stone Cafe', 'Crossword Cafe', 'Campus Canteen', 'Plum Cake Shop', 'Sugar Traders', 'Minimalist Interiors', 'Nomad Tours', 'Hoi Choi Kitchen',
  'Park View Hotel', 'Parkplaza', 'Best Bus Service', 'Safari Garments', 'Vip Shoes', 'Great Eastern Trading', 'Home Centre', 'Modern Bazaar',
  'Gokul Dairy', 'Star Dental Centre', 'Rainbow Children Academy', 'Narayana Health', 'Chamundeshwari Stores', 'Vasanth Computers', 'Vasanthcomputers',
  'Reliance Tailors', 'Uttar Pradesh', 'Andhra Pradesh', 'National Capital', 'Metropolitan',
];

test('a person, a place or a small shop is never taken for a company with a similar name', () => {
  for (const said of NOT_THESE) assert.equal(knownPayee(said), undefined, `${said} is not ${placeOf(said)?.name}`);
});

test('a small shop is sorted by the words north and south use for it', () => {
  for (const [said, kind] of [['Gupta Kiryana Store', 'grocery'], ['Anbu Maligai', 'grocery'], ['Jan Aushadhi Kendra', 'health'], ['Sharma Jalebi Bhandar', 'eating_out'],
    ['Lakshmi Vastralaya', 'store'], ['Demo Coaching Centre', 'bills'], ['Rack Snooker Club', 'fun']] as const) {
    assert.deepEqual([placeOf(said)?.kind, placeOf(said)?.sure], [kind, false], said);
  }
});

test('every name is read as its own kind, and no two companies share one', () => {
  const owners = new Map<string, string>();
  for (const [kind, name, ...aliases] of [...shopNames, ...billerNames]) {
    for (const said of [name, ...aliases]) {
      const key = plain(said).replaceAll(' ', '');
      assert.ok((owners.get(key) ?? name) === name, `${said}: ${owners.get(key)} and ${name}`);
      owners.set(key, name);
    }
    assert.ok(placeOf(name)?.kind === kind, `${name} is read as ${placeOf(name)?.name}`);
  }
});
