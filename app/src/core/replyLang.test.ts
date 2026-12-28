import assert from 'node:assert/strict';
import { test } from 'node:test';
import { replyLang } from './replyLang.ts';

test('an answer comes in the language of the question, and otherwise in the app’s own', () => {
  assert.equal(replyLang('खाने के लिए कितना बचा है?', 'en-IN'), 'hi-IN');
  assert.equal(replyLang('खाण्यासाठी किती उरले आहेत?', 'en-IN'), 'mr-IN');
  assert.equal(replyLang('खाण्यासाठी किती उरले आहेत?', 'hi-IN'), 'mr-IN');
  assert.equal(replyLang('31 को डिनर, 1200', 'mr-IN'), 'mr-IN');
  assert.equal(replyLang('31 को डिनर, 1200', 'en-IN'), 'hi-IN');
  assert.equal(replyLang('मला रविवारी सगळ्यात जास्त खर्च का होतो?', 'en-IN'), 'mr-IN');
  assert.equal(replyLang('चाय twenty, auto eighty, and lunch one hundred fifty.', 'en-IN'), 'en-IN');
  assert.equal(replyLang('जेवण ऑर्डर करू का?', 'mr-IN'), 'mr-IN');
  assert.equal(replyLang('Khane ka kitna bacha hai?', 'en-IN'), 'en-IN');
  assert.equal(replyLang('How far is Goa?', 'hi-IN'), 'hi-IN');
});
