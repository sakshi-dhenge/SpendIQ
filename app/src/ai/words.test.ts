import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mayBeSaid } from './words.ts';

test('everyday sentences pass, though "one", "ek" and "do" are numbers too', () => {
  for (const say of [
    'Zyada farak {p1} se aaya, {p1.last} se {p1.now}.', 'One place explains most of it: {p2}, at {p2.now}.',
    'एक ही जगह सबसे ऊपर है, {top} पर {top.amount}।', 'जरा {p1} बघा, तिथे {p1.now} गेले.', 'Ek baar {p3} dekh lijiye, wahan {p3.now} gaye.',
  ]) assert.ok(mayBeSaid(say, 'picture'), say);
  for (const say of [
    'Hi, I’m Savvy. Shall we look at your month?', 'Shares aren’t something I can judge. I can show what is free for {goal}.',
    'Main aapke saath hoon. Pehle zaroori kharche dekh lete hain.', 'Hum yeh mere saath aur hamare saath bhi dekh sakte hain.',
    'Yaad rahega, flatmates ke saath rent split hota hai.',
    'SIP यानी हर महीने थोड़ा-थोड़ा निवेश। छोटी रकम से भी आदत बन जाती है।',
  ]) assert.ok(mayBeSaid(say, 'nothing'), say);
});

test('an amount, a count or a share in her own words is refused', () => {
  for (const say of ['{p1} took ₹400 more.', 'Aapne {p1} par paanch sau zyada diye.', '{p1} is half of it.', '{p1} doubled.', '{p1} पर चार बार गए।', '{p1} वर दुप्पट गेले.', '{p1} took 40 percent.', '{p1} par saath rupaye gaye.', 'That is three thousand more at {p1}.'])
    assert.ok(!mayBeSaid(say, 'picture'), say);
});

test('beside a picture it points at the picture and stays one sentence', () => {
  assert.ok(!mayBeSaid('You spent a lot this month.', 'picture'));
  assert.ok(!mayBeSaid('{p1} went up. Try cooking at home.', 'picture'));
  assert.ok(!mayBeSaid('That was careless, {p1} went up.', 'picture'));
  assert.ok(!mayBeSaid('First this. Then that. Then more.', 'nothing'));
});
