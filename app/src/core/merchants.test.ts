import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WATCHABLE } from './apps.ts';
import { countsAsSpent, knownPayee, placeFor, placeOf, type Kind } from './merchants.ts';

test('a gateway, a legal entity and a UPI handle resolve to the same brand and budget', () => {
  const cases: [string, Kind, string, string[]][] = [
    ['Swiggy', 'food_app', 'food', ['RAZ*BUNDL TECHNOLOGIES', 'swiggy@axis', 'swiggyupi@axb']],
    ['Swiggy Instamart', 'quick', 'groceries', ['PAYU*Swiggy Instamart', 'swiggyinstamart@axis', 'INSTA MART']],
    ['Blinkit', 'quick', 'groceries', ['BLINK COMMERCE PVT LTD', 'Grofers', 'blinkitupi@bank']],
    ['Zepto', 'quick', 'groceries', ['KIRANAKART TECHNOLOGIES', 'Zepto Marketplace']],
    ['Zomato', 'food_app', 'food', ['zomato-order@bank', 'Eternal Limited', 'ZOMATOONLINE']],
    ['Amazon', 'online', 'shopping', ['AMAZON PAY IN E COMMERCE', 'PYU*AMZN MKTP IN']],
    ['Myntra', 'online', 'shopping', ['@UPI_MYNTRA', 'MYNTRA DESIGNS']],
    ['Ola', 'cab', 'travel', ['CCAVENUE*ANI TECHNOLOGIES', 'olacabs@bank']],
    ['DMart', 'grocery', 'groceries', ['AVENUE SUPERMARTS', 'D MART']],
    ['Prime Video', 'subscription', 'other', ['Amazon Prime', 'PRIMEVIDEO']],
    ['JioHotstar', 'subscription', 'other', ['JIO HOTSTAR', 'Novi Digital']],
  ];
  for (const [name, kind, categoryId, aliases] of cases) {
    for (const alias of [...aliases, name]) assert.deepEqual(placeOf(alias), { name, kind, categoryId, sure: true }, alias);
  }
  for (const { name, categoryId } of WATCHABLE) assert.deepEqual(knownPayee(name), { name, categoryId });
});

test('shop words keep the actual name and leave room for correction', () => {
  const shops: [string, Kind, string][] = [
    ['Green Tea Stall', 'eating_out', 'food'], ['नवीन चहा सेंटर', 'eating_out', 'food'],
    ['अपना ढाबा', 'eating_out', 'food'], ['Green Sweets', 'eating_out', 'food'],
    ['नया किराना स्टोर', 'grocery', 'groceries'], ['Green Kirana', 'grocery', 'groceries'],
    ['Green Medicals', 'health', 'other'], ['सागर मेडिकल', 'health', 'other'],
    ['Green Petrol Pump', 'fuel', 'travel'], ['Green Salon', 'local', 'other'],
    ['Eternal Pharmacy', 'health', 'other'], ['Apple Hospital', 'health', 'other'],
  ];
  for (const [name, kind, categoryId] of shops) {
    assert.deepEqual(placeOf(name), { name, kind, categoryId, sure: false }, name);
    assert.equal(knownPayee(name), undefined);
  }
});

test('the clearing house that collects SIPs is an investment under its old and its new name', () => {
  for (const payee of ['INDIAN CLEARING CORP LTD', 'BSE CLEARING LIMITED', 'BSE Clearing Ltd', 'BSE CLEARING LIMI', 'ACH-DR-BSE CLEARING LIMITED'])
    assert.deepEqual([placeOf(payee)?.kind, placeOf(payee)?.name], ['invest', 'Indian Clearing Corporation'], payee);
  assert.equal(placeOf('NSE CLEARING LTD')?.name, 'NSE Clearing');
});

test('merchant accounts and people can have the same name', () => {
  for (const name of ['Ravi', 'Ravi More', 'रवि पाटील', 'Zara Khan', 'Tanishq Shah', 'UPI/P2P/123456/Ravi More', 'UPI/P2A/123456/Ravi More']) {
    assert.equal(placeOf(name)?.kind, 'person', name);
  }
  for (const name of ['UPI/P2M/123456/Ravi More', 'Ravi More paytm-12345@paytm', 'Ravi More@okbizaxis', 'paytmqr12345@paytm', 'paytm-12345', 'UPI/P2M/123456/Ravi More 12345678']) {
    const shop = placeOf(name);
    assert.equal(shop?.kind, 'local', name);
    assert.doesNotMatch(shop!.name, /@|12345/);
  }
  assert.equal(placeOf('grocery.store@okbizaxis')?.kind, 'grocery');
  assert.equal(placeOf('UPI/P2A/123456/Green Kirana')?.kind, 'grocery');
  assert.equal(placeOf('euronetgpay.pay@bank')?.kind, 'bills');
  assert.equal(placeOf('ATM cash')?.kind, 'cash');
  for (const value of ['PayU', 'RAZ*', 'CCAVENUE', 'Credence', 'Jiony', 'Nicola Shah', 'R Uberoi', 'H M Patil', '']) {
    assert.equal(knownPayee(value), undefined, value);
  }
});

test('cash machines, hardware shops and payees written as a UPI id are named for what they are', () => {
  const kind = (payee: string) => { const p = placeOf(payee); return p && [p.kind, p.name]; };
  assert.deepEqual(kind('ATM WDL 1234'), ['cash', 'ATM cash']);
  assert.deepEqual(kind('Laxmi Hardware'), ['store', 'Laxmi Hardware']);
  assert.deepEqual(kind('VPA rahul.verma92@okhdfcbank'), ['person', 'rahul verma']);
  assert.deepEqual(kind('VPA swiggy.stores@axisbank'), ['food_app', 'Swiggy']);
});

test('a product distinguishes companies that share a name, a surname or a shop', () => {
  for (const [name, kind] of [
    ['LIC Housing Finance', 'loan'], ['LIC premium', 'insurance'], ['LIC MF', 'invest'],
    ['Bajaj Finserv AMC', 'invest'], ['Bajaj Finance', 'loan'], ['Bajaj Allianz', 'insurance'],
    ['APY contribution', 'invest'], ['EPFO contribution', 'invest'], ['KSFE Chitty', 'invest'],
    ['LenDenClub loan repayment', 'loan'], ['Lendbox investment', 'invest'],
    ['Cred Cash repayment', 'loan'], ['slice borrow', 'loan'], ['Slice Pizza', 'eating_out'],
    ['Galaxy Health Insurance', 'insurance'], ['Narayana Health Hospital', 'health'],
  ]) assert.equal(placeOf(name)?.kind, kind, name);
  for (const name of ['LiquiLoans', 'Lendbox', 'Faircent', 'LenDenClub']) {
    assert.equal(placeOf(name)?.kind, 'local', name);
    assert.equal(placeOf(name)?.sure, false, name);
  }
  for (const name of ['Sahi', 'Amit Sahi', 'Jar', 'Slice', 'Navi', 'Grip', 'Choice', 'Quantum', 'Galaxy Health', 'Narayana Health',
    'Cholamandalam', 'Vested', 'Sundaram', 'SIP Tea Stall', 'Lakshya School', 'Zuno Bakery', 'Dhan Sharma', 'APY', 'PF', 'Chit Chat Cafe']) {
    assert.equal(knownPayee(name), undefined, name);
  }
});

test('what a bank or a card takes for itself is a bill, called by what it was for', () => {
  const fee = { merchant: 'Bank charges, late payment fee', amount: 500, categoryId: 'other', at: '2026-12-01T10:00:00', id: 'f', source: 'sms' as const };
  assert.deepEqual([placeFor(fee)?.name, placeFor(fee)?.kind, countsAsSpent(fee)], ['Late payment fee', 'bills', true]);
});
