import { dayKey } from '../../core/money.ts';
import { dayIn, digits } from '../../core/when.ts';
import { theirs } from '../../services/asked.ts';

/** "Remind me to pay rent on 3 January": the day and the words are all there, so nobody else has to read it. */

const ASKS = /\bremind me\b|\byaad dil\w*|याद दिला|आठवण (?:कर|दे)/i;
/** A day that has to be worked out first, or one that comes again. */
const HARD = /[?？]|\b(?:before|after|every|each|when|if|week|pehle|baad|har|baje)\b|पहले|बाद|(?:^|\s)(?:हर|दर)\s|रोज|आधी|नंतर|बजे|वाजता/i;
const TIME = /\b(?:at )?(\d{1,2})(?::(\d{2}))? ?(am|pm)\b/i;
const EDGES = [
  /^(?:please|can you|could you|savvy|mujhe|mala|मुझे|मला)\s+/i, /\s*\bremind me\b\s*(?:to|about|that|of)?\s*(?:on|by)?\s*/i,
  /\s*(?:\b(?:ki|ke liye)\s+)?\byaad dil\w*(?:\s+(?:do|dena|dijiye|dijiyega))?\s*$/i, /\s*(?:की|के लिए)?\s*याद दिला\S*(?:\s+(?:दो|देना|दीजिए|दीजिएगा))?\s*$/, /\s*आठवण (?:कर|दे)\S*(?:\s+द्या)?\s*$/,
  /\s+(?:on|by|at|to|ko|la|को|ला)$/i, /^(?:on|by|ko|को)\s+/i, /^(?:to|about)\s+/i,
];
const LONGEST = 8;

export function remindIn(heard: string, now: Date): { on: string; text: string; time?: string } | undefined {
  if (!ASKS.test(heard) || HARD.test(heard)) return undefined;
  const at = TIME.exec(heard);
  const { on, rest } = dayIn(digits(at ? heard.replace(TIME, ' ') : heard), now);
  if (!on || dayKey(on) < dayKey(now)) return undefined;
  const bare = EDGES.reduce((x, r) => x.replace(r, ' ').trim(), rest);
  // "भरने की याद" is about "भरना".
  const text = theirs(bare, heard).replace(/ने$/, 'ना').replace(/ायच[ीे]$/, 'ायचं');
  if (!text || text.split(/\s+/).length > LONGEST) return undefined;
  const hour = at ? (Number(at[1]) % 12) + (/pm/i.test(at[3]) ? 12 : 0) : 0;
  return { on: dayKey(on), text, ...(at && { time: `${String(hour).padStart(2, '0')}:${at[2] ?? '00'}` }) };
}
