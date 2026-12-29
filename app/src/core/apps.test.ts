import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appOn, appsToShow, budgetOn, choicesFrom, everyApp, names, shopsAmong, switchApp, switchBudget, WATCHABLE, type AppChoices } from './apps.ts';
import { knownPayee } from './merchants.ts';

const app = (name: string) => WATCHABLE.find((a) => a.name === name)!;
const on = (choices: AppChoices | undefined, here = everyApp()) => here.filter((a) => appOn(choices, a)).map((a) => a.name);

test('every package is listed once, under the name and budget its payments get', () => {
  assert.equal(new Set(WATCHABLE.map((a) => a.pkg)).size, WATCHABLE.length);
  for (const { name, categoryId } of WATCHABLE) assert.deepEqual(knownPayee(name), { name, categoryId });
});

test('without a word from them, every shop is on and rides are off', () => {
  for (const a of WATCHABLE) assert.equal(appOn(undefined, a), a.categoryId !== 'travel', a.name);
});

test('a food app installed later is on at once, listed or known only by its label', () => {
  const choices = switchApp(undefined, app('Zomato').pkg, false);
  const later = shopsAmong([{ pkg: app('KFC').pkg, label: 'KFC India' }, { pkg: 'com.example.chai', label: 'Chaayos' }, { pkg: app('Zomato').pkg, label: 'Zomato' }]);
  assert.deepEqual(on(choices, later), ['KFC', 'Chaayos']);
});

test('a budget that is off has none of its apps on, and switching it on brings every one back', () => {
  const here = [{ pkg: 'com.example.chai', name: 'Chaayos', categoryId: 'food' }];
  const some = switchApp(switchApp(undefined, app('Zomato').pkg, false), 'com.example.chai', false);
  const off = switchBudget(some, 'food', false, here);
  assert.equal(everyApp(here).some((a) => a.categoryId === 'food' && appOn(off, a)), false);
  assert.ok(appOn(off, app('Blinkit')));
  const back = switchBudget(switchApp(some, app('Blinkit').pkg, false), 'food', true, here);
  assert.ok(everyApp(here).filter((a) => a.categoryId === 'food').every((a) => appOn(back, a)));
  assert.equal(appOn(back, app('Blinkit')), false, 'another budget keeps what was said about it');
});

test('one app that is off stays off when another changes', () => {
  const one = switchApp(undefined, app('Swiggy').pkg, false);
  const both = switchApp(switchApp(one, app('Zomato').pkg, false), app('Zomato').pkg, true);
  assert.deepEqual(both, one);
});

test('an old list of watched apps keeps its rides, and every shop starts on', () => {
  assert.deepEqual(choicesFrom([app('Swiggy').pkg]), {});
  const moved = choicesFrom([app('Swiggy').pkg, app('Uber').pkg]);
  assert.deepEqual(on(moved).filter((n) => ['Swiggy', 'Zomato', 'Uber', 'Ola', 'Rapido'].includes(n)), ['Swiggy', 'Zomato', 'Uber']);
});

test('an app belongs to a shop only when its whole label is that shop', () => {
  const labels = ['Subway Surfers', 'Uber Driver', 'Amazon Music', 'Flipkart Seller Hub', 'WhatsApp', 'Google Pay', 'Prime Video', 'H&M', 'Domino\'s'];
  assert.deepEqual(shopsAmong(labels.map((label, i) => ({ pkg: `a.b${i}`, label }))).map((a) => [a.name, a.categoryId]), [['H&M', 'shopping'], ['Domino’s', 'food']]);
});

test('the page lists what is on the phone, and the usual ones where nothing is known', () => {
  const here = [app('KFC')];
  assert.deepEqual(appsToShow(here, false)('food'), here);
  assert.deepEqual(appsToShow(here, false)('travel'), []);
  for (const id of ['food', 'groceries', 'shopping', 'travel']) for (const show of [appsToShow(undefined, false), appsToShow([], true)]) assert.ok(show(id).length > 2);
  assert.equal(budgetOn({ travel: true }, 'travel'), true);
});

test('a shop is found in a payee by whole words, also when its name ends in a sign', () => {
  assert.ok(names('Domino’s')('Domino’s Pizza') && names('H&M')('H&M') && names('Swiggy')('SWIGGY Instamart'));
  assert.equal(names('Ola')('Olaf Stores'), false);
});
