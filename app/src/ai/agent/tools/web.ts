import { agentCopy } from '../../../i18n/agent.ts';
import { coach } from '../../../services/coach.ts';
import { searchOut } from '../../outbound.ts';
import { failed, type Tool } from '../context.ts';

/** Reads a public fact, such as today's FD rate. The question goes, and nothing about the person. */

export type WebArgs = { query: string };
const MOST = 4;

export const web: Tool = {
  working: (_: WebArgs, lang) => agentCopy[lang].working.web,
  async run({ query }: WebArgs, ctx) {
    const { l, talk, lang, heard, earlier } = ctx;
    const request = searchOut(query, lang, `${heard} ${earlier}`, l.spends);
    if (!request) return failed('A search must not hold a name, a place they paid or an amount. Ask it the way anybody would.');
    const { found } = await coach.search(request, ctx.signal);
    const pages = (Array.isArray(found) ? found : []).filter((x) => /^https:\/\//.test(x.url)).slice(0, MOST);
    if (!pages.length) return { text: 'No page they could trust was found. Say you could not check it. Give no figure for it.', say: agentCopy[lang].noWeb };
    talk.sources.push(...pages);
    return {
      text: pages.map((x) => `${x.site}${x.date ? `, ${x.date}` : ''}: ${x.title}. ${x.text}`).join('\n'),
      card: { id: ctx.id, is: 'web', found: pages.map(({ title, url, site, date }) => ({ title, url, site, ...(date && { date }) })) }, say: '',
    };
  },
};
