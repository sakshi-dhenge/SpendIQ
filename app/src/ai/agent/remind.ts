import { dayKey } from '../../core/money.ts';
import { dayIn, digits } from '../../core/when.ts';
import { theirs } from '../../services/asked.ts';

/** "Remind me to pay rent on 3 January": the day and the words are all there, so nobody else has to read it. */

export const ASKS = /\bremind me\b|\byaad dil\w*|याद दिला|आठवण (?:कर|दे)/i;
/** A day that has to be worked out first, or one that comes again. */
const HARD = /[?？]|\b(?:before|after|every|each|when|if|week|pehle|baad|har|baje)\b|पहले|बाद|(?:^|\s)(?:हर|दर)\s|रोज|आधी|नंतर|बजे|वाजता/i;
const TIME = /\b(?:at )?(\d{1,2})(?::(\d{2}))? ?(am|pm)\b/i;
/** A part of the day gets an hour. It is on the card, and their calendar opens with it, so they can change it there. */
const PARTS: [RegExp, string][] = [
  [/\b(?:in the )?morning\b|\bsubah\b|\bsakali\b|सुबह|सकाळी/i, '09:00'], [/\b(?:in the )?(?:afternoon|noon)\b|\bdopa?har\b|\bdupari\b|दोपहर|दुपारी/i, '14:00'],
  [/\b(?:in the )?evening\b|\bsha+m\b|\bsandhyakali\b|शाम|संध्याकाळी/i, '18:00'], [/\b(?:at )?night\b|\btonight\b|\bra+t\b|रात(?:्री)?/i, '21:00'],
];
const EDGES = [
  /^(?:(?:ok(?:ay)?|yes|yeah|haa?n|sure|then|so|acc?ha|(?:theek|thik) hai|ph?ir|and|also|aur|हाँ|हां|अच्छा|ठीक है|फिर|और|हो|बरं|आणि)(?![\p{L}\p{M}])[\s,.]*)+/iu,
  /^(?:please|can you|could you|chanakya|चाणक्य|mujhe|mala|मुझे|मला)\s+/i, /\s*\bremind me\b\s*(?:to|about|that|of)?\s*(?:on|by)?\s*/i,
  /\s*(?:\b(?:ki|ke liye)\s+)?\byaad dil\w*(?:\s+(?:do|dena|dijiye|dijiyega))?\s*$/i, /\s*(?:की|के लिए)?\s*याद दिला\S*(?:\s+(?:दो|देना|दीजिए|दीजिएगा))?\s*$/, /\s*आठवण (?:कर|दे)\S*(?:\s+द्या)?\s*$/,
  /\s+(?:on|by|at|to|ko|la|को|ला)$/i, /^(?:on|by|ko|को)\s+/i, /^(?:to|about)\s+/i,
];
const LONGEST = 8;

export function remindIn(heard: string, now: Date): { on: string; text: string; time?: string } | undefined {
  if (!ASKS.test(heard) || HARD.test(heard)) return undefined;
  const at = TIME.exec(heard);
  const part = at ? undefined : PARTS.find(([r]) => r.test(heard));
  // "Tonight" is a day as well.
  const said = at ? heard.replace(TIME, ' ') : part ? heard.replace(part[0], (w) => (/tonight/i.test(w) ? 'today' : ' ')) : heard;
  const { on, rest } = dayIn(digits(said).replace(/\s+(?:को|ko|ला|la)(?=\s)/, ' '), now);
  if (!on || dayKey(on) < dayKey(now)) return undefined;
  const bare = EDGES.reduce((x, r) => x.replace(r, ' ').trim(), rest);
  // "भरने की याद" is about "भरना".
  const text = theirs(bare, heard).replace(/ने$/, 'ना').replace(/ायच[ीे]$/, 'ायचं');
  if (!text || text.split(/\s+/).length > LONGEST) return undefined;
  const hour = at ? (Number(at[1]) % 12) + (/pm/i.test(at[3]) ? 12 : 0) : 0;
  return { on: dayKey(on), text, ...(at ? { time: `${String(hour).padStart(2, '0')}:${at[2] ?? '00'}` } : part && { time: part[1] }) };
}
