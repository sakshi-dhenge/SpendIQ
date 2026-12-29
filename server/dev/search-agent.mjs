/**
 * Makes the one agent at Sarvam that our web search goes through, and prints its id for `SARVAM_SEARCH_AGENT`.
 *   SARVAM_API_KEY=… node dev/search-agent.mjs
 * An agent belongs to the account of the key, so each account needs its own. The id opens nothing without the key.
 */
const base = 'https://chat.sarvamclaw.sarvam.ai/v2/agents';
const send = async (path, body) => {
  const headers = { authorization: `Bearer ${process.env.SARVAM_API_KEY}`, 'x-panja-origin': 'managed_agents', 'content-type': 'application/json' };
  const response = await fetch(base + path, { method: 'POST', headers, body: JSON.stringify(body) });
  if (!response.ok) throw new Error(`Sarvam said ${response.status}`);
  return response.json();
};
const { id } = await send('', {
  name: 'spendiq-web-search',
  instructions: 'Call web_search once. Its query is the message, word for word, about India unless the message names another country. Then stop.',
  settings: {
    version: 1, model: 'sarvam-105b', reasoning: 'none', max_output_tokens: 300,
    // Their own instructions to the model are about 11,000 tokens a call, so a lower limit ends the turn before it searches.
    limits: { max_turns: 2, max_tool_calls_per_turn: 1, max_tokens_per_turn: 60_000 },
    builtin_tools: { web_search: true, sandbox: false, code_mode: false, todo: false, schedules: false, clarify: false, subagents: false },
  },
});
await send(`/${id}/versions`, { note: 'One search, no answer' });
await send(`/${id}/deploy`, {});
console.log(id);
