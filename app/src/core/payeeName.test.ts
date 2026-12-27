import assert from 'node:assert/strict';
import { test } from 'node:test';
import { knownPayee, placeOf, type Kind } from './merchants.ts';

// The shops and people are made up, in the shapes card messages have: joined, cut at about 20 letters, with a code behind.
test('a brand is found in a joined or cut name', () => {
  const brands: [string, string, Kind][] = [
    ['Zomatocybs', 'Zomato', 'food_app'], ['Districtdiningcybs', 'District Dining', 'eating_out'], ['Districtmovies', 'District by Zomato', 'fun'],
    ['Districtevents', 'District by Zomato', 'fun'], ['Ixigohotelsfss', 'ixigo', 'travel'], ['Blinkmercepvtltd', 'Blinkit', 'quick'],
    ['Uberindiasystemspriv', 'Uber', 'cab'], ['Bundltechnologiespri', 'Swiggy', 'food_app'], ['Zeptomarketplacepriv', 'Zepto', 'quick'],
    ['Olacabs', 'Ola', 'cab'], ['Kfcrestaurant', 'KFC', 'eating_out'], ['Amazonpayindiapriva', 'Amazon', 'online'],
    ['Zudiokothrudpune', 'Zudio', 'store'], ['Irctcrailconnect', 'IRCTC', 'travel'], ['Zeptonowkiranakart', 'Zepto', 'quick'], ['Uberraidesbv', 'Uber', 'cab'],
  ];
  for (const [said, name, kind] of brands) assert.deepEqual([placeOf(said)?.name, placeOf(said)?.kind, placeOf(said)?.sure], [name, kind, true], said);
  for (const said of ['Olavakkodstores', 'Uberoitextiles', 'Jiomalagarments', 'Batalagunducafe', 'Kfccementagency', 'Indigopaintshop', 'Subwaytilesindia', 'Handmadegifts', 'Tanishqsharma']) assert.equal(knownPayee(said), undefined, said);
});

test('a local shop is read from its words, and shown with them apart only when the split is sure', () => {
  const shops: [string, string, Kind][] = [
    ['Marutitextilesdev', 'Maruti Textiles', 'store'], ['Lakeviewresortandre', 'Lake View Resort', 'travel'], ['Newguptastore', 'New Gupta Store', 'local'],
    ['Annapurnadalbatirestr', 'Annapurna Dalbati Restaurant', 'eating_out'], ['Hotelshivpalace', 'Hotel Shiv Palace', 'eating_out'],
    ['Greenfuelstation', 'Green Fuel Station', 'fuel'], ['Modernbakeryandsweet', 'Modern Bakery', 'eating_out'], ['Royalbakeryandswee', 'Royal Bakery', 'eating_out'], ['Demofactoryoutlet', 'Demo Factory Outlet', 'store'],
    ['Hotel Sai Residency', 'Hotel Sai Residency', 'travel'], ['Shreemedicalstores', 'Shree Medical Stores', 'health'], ['Wafflehouse7', 'Waffle House', 'eating_out'],
    ['Kotak Securities Lim', 'Kotak Securities Lim', 'finance'], ['Quillonvartheshwarmedi', 'Quillonvartheshwarmedi', 'health'], ['Krishna Super Marke', 'Krishna Super Marke', 'grocery'],
  ];
  for (const [said, name, kind] of shops) assert.deepEqual([placeOf(said)?.name, placeOf(said)?.kind, placeOf(said)?.sure], [name, kind, false], said);
  // Short words inside longer ones say nothing.
  for (const said of ['Steakhaus', 'Cabinetwala', 'Mithaliraj', 'Barnaliworld']) assert.equal(placeOf(said), undefined, said);
});

test('joined and titled names of people are people, and a shop named after someone is a shop', () => {
  for (const said of ['MrRakeshKumarGupta', 'Vijay Kumar Sah', 'Mssmtsaritadevigupt', 'Vijaykumarsah', 'Mrs Lata Demo Joshi', 'Ganesh Wagholikar']) assert.equal(placeOf(said)?.kind, 'person', said);
  for (const said of ['Joshi Sweets', 'Guptabookstore', 'Rakesh Wadewale', 'Mr Biryani']) assert.notEqual(placeOf(said)?.kind, 'person', said);
});
