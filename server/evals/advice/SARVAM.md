# What Sarvam says about the model behind Chanakya

Read on 30 December 2026, from public pages only. Chanakya runs on `sarvam-105b-conversations`. Everything below is what a page
says. Nothing here was measured on Sarvam's model by us, except where a line says so. The stand-in on the laptop is another model,
and what it shows goes in the report of a run, never here.

## The sources

| Page | Its own date | What it says that matters to us |
|---|---|---|
| [Sarvam-105B model page](https://docs.sarvam.ai/api/token-factory/models/sarvam-105b.md) | weights "Sarvam-105B-1711" | Both model IDs run on the same weights. `sarvam-105b-conversations` is "post-trained for real-time conversational workloads … where natural, colloquial Indic responses matter more than deep reasoning traces". Context 32K against 128K. Reasoning "always off; a `reasoning_effort` level is accepted but ignored". Default temperature 0.6. The flagship is "best for" multi-step reasoning and agentic tool use. One known limitation is listed, and it is the flagship's: thinking is on by default and can use up `max_tokens`. |
| [Chat completions guide](https://docs.sarvam.ai/api/token-factory/chat-completions.md) | none | Use `/v2/chat/completions`. On v2, leaving `max_tokens` out lets the model write until the context ends, "so set it explicitly". Starter plan allows at most 4,096. Tool calling, streaming and structured output work on both IDs. `tool_choice` takes `auto`, `none`, `required` or one named function. `function.arguments` is a string: "always parse it (and validate against your schema)". A single forced tool is a documented way to get structured output. `parallel_tool_calls: false` limits a turn to one call. `n` must be 1. |
| [Chat completions reference](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2.md) | none | `usage.prompt_tokens_details.cached_tokens` is there on a cache hit, "billed at the cached-input rate", and the object is `null` on a miss. `x-session-affinity` keeps the turns of a conversation together so they "can reuse cached prompt context". |
| the guide again, on session affinity | none | It works on `gemma4` only. `sarvam-105b` and `sarvam-105b-conversations` "accept the header but ignore it". |
| [Temperature](https://docs.sarvam.ai/api/token-factory/how-to/control-response-randomness.md) | none | Range 0 to 2. "For most use cases, values between 0.2 and 0.8 give good results." Non-thinking mode: 0.6 recommended, "straightforward, factual responses". "Output is not bit-reproducible, even with `temperature=0`." |
| [Reasoning effort](https://docs.sarvam.ai/api/token-factory/how-to/adjust-the-models-thinking-level.md) | none | `low`, `medium`, `high`, or `None` to switch it off. `high` is "for tasks like explanations, problem solving, reasoning". On the conversations model a level is ignored. This page calls `medium` the default and the model page calls `low` the default: the two disagree. |
| [Messages](https://docs.sarvam.ai/api/token-factory/how-to/list-your-chat-messages.md) | none | "The order of the messages matters, the model reads them top to bottom." A system message is optional but recommended. |
| [Seed](https://docs.sarvam.ai/api/token-factory/how-to/get-repeatable-results.md) | beta | "In recent testing, setting `seed` did not measurably reduce output variation." |
| [Pricing](https://docs.sarvam.ai/api/getting-started/pricing.md) | "introductory pricing through the end of 2026" | Both IDs: ₹10 in, ₹0.25 cached in, ₹25 out, for a million tokens. Thinking is billed as output. Read it again in January. |
| [Voice agent models](https://docs.sarvam.ai/voice-agents/build/models.md) | none | The conversations model is what Sarvam's own voice agents talk with. "A smaller, faster model backed by a tight harness often beats a bigger, slower one for real-time voice." They "call tools reliably" and answer in "code-mixed, colloquial Indic, the way people actually speak". |
| [Writing a voice agent prompt](https://docs.sarvam.ai/voice-agents/build/system-prompt.md) and [prompt practices](https://docs.sarvam.ai/voice-agents/build/single-state-agents.md) | none | The only prompt-writing advice Sarvam publishes for this model, and it is for their agent builder, not for the chat API. Sections: persona, objective, context, guardrails, steps. "Front-load the important rules": the goal, the guardrails and when it is done come early. "Keep turns short and speakable." "Handle the unhappy path": say what to do on refusal, silence or missing data. "Reference tools by purpose": when to use one, not only that it exists. "Prefer describing the outcome and the rules over writing a rigid, line-by-line script … declarative doesn't mean vague." "Say how to handle numbers, dates, and code-mixing." |
| [Model card on Hugging Face](https://huggingface.co/sarvamai/sarvam-105b) | none | Open weights of the flagship. Its agent benchmarks (BrowseComp, SWE-Bench, Tau2) were run at temperature 0.5 and top_p 1.0, and its reasoning benchmarks at 1.0. Nothing about the conversations variant. |
| [Blog: Open-sourcing Sarvam 30B and 105B](https://www.sarvam.ai/blogs/sarvam-30b-105b) | 6 March 2026 | The benchmark tables behind the model page. It names "accurate handling of numerical information" in Indian languages and "reliable execution of tool calls during multilingual interactions" as strengths, of the 30B model. Nothing about the conversations variant. |
| [Cookbook: loan advisory voice agent](https://docs.sarvam.ai/api/cookbook/example-voice-agents/loan-advisory-agent.md) | none | Sarvam's own example of an adviser about money uses `sarvam-105b`, the flagship, with a system prompt of a few sentences. |

Not read: the notebooks in [the GitHub cookbook](https://github.com/sarvamai/sarvam-ai-cookbook), beyond the guides the docs
publish from it. `GET /v2/models` lists every model with its limits and needs no key, but it is on api.sarvam.ai, which this work
does not call.

## Our choices against them

| Choice | Where | What we do | Sarvam's pages |
|---|---|---|---|
| Model | `settings.ts`, `agent.ts` | `sarvam-105b-conversations` for Chanakya | **Follows** for a live chat. But he also plans and reasons about money, which the pages give to the flagship. Not settled by the pages: compare. |
| Thinking | `agent.ts` | `reasoning_effort: null` | **No effect.** This model never thinks, whatever is sent. More thinking is only to be had from `sarvam-105b`. |
| Temperature | `agent.ts` | 0 | **Goes against the default** of 0.6 and the advised 0.2 to 0.8. We chose 0 so that a figure is not reworded differently each time. The pages say 0 is not repeatable anyway. Compare. |
| Tools | `app/src/ai/agent/tools.ts` | OpenAI-style functions, `tool_choice: 'required'`, and `answer` forced by name in the last round | **Follows.** A forced tool as the shape of the answer is one of the documented ways. |
| Reading arguments | `agent.ts` | Parsed, mended, checked against the schema, sent back with the rule it broke | **Follows** "always parse it and validate". |
| Several calls at once | `agent.ts` | `parallel_tool_calls: true`, at most four | The pages only describe `false`. **Says nothing** against it. |
| Order of messages | `agent.ts` | The prompt, then one user message with the month, the turns before and the question, then calls and results | **Follows.** The pages ask only for the system message first. |
| What stays the same | `agent.ts`, `prompts.ts` | The prompt and the tools are the same for every person and question, and stand first | **Says nothing** about what a cache hit needs: no word on prefixes, a least length or how long it lasts. Ours, measured on 29 December 2026: 34 questions in 48 calls cost ₹0.33, which only fits if most of the prompt was billed as cached. |
| Session header | not sent | | **Follows**: this model ignores it. |
| `max_tokens` | `agent.ts` | 1,400 | **Follows** "set it explicitly", and is under the Starter plan's 4,096. |
| Context | | About 9,000 tokens a call, by the stand-in's count | Fits in 32K with room. A much longer prompt, or a long list of knowledge in it, would not leave much. |
| Shape of the prompt | `prompts.ts` | Sections with headings, rules as outcomes, five examples | **Follows** the sections and the declarative style. **Goes against** "front-load the important rules": what he must never get wrong, the figures, stood near the end, after 40 lines on how to phrase things. |
| Unhappy paths | `prompts.ts` | Missing data and what isn't his are covered. A figure that is challenged, and a premise they suppose, were not | **Went against** "handle the unhappy path" there. |

## What the pages do not say about `sarvam-105b-conversations`

- How well it does anything. Every benchmark is the flagship's, and no page compares the two.
- How it takes a long system prompt, or examples against rules. The prompt advice is for the voice agent builder.
- Whether `strict` on a tool's schema is enforced. It is described for `response_format` only.
- How the cache is keyed, and whether a tool list is part of what is cached.
- Any limit of its own. The one known limitation on the model page is about thinking, which it does not have.

So these are open, and only a paid run on Sarvam answers them. The few to compare, as arms of [run.ts](run.ts):

| Arm | Changes | Why |
|---|---|---|
| `baseline` against `now` | The prompt | Did the new prompt help on the real model, or only on the stand-in? |
| `t03`, `t06` | Temperature 0.3 and 0.6 | 0 is our choice, 0.6 is theirs. Does he get figures as right, and sound less alike each time? |
| `flagship` | `sarvam-105b`, thinking off | The same weights without the post-training for dialogue. Better at plans, or only stiffer? |
| `think` | `sarvam-105b`, thinking `low`, `max_tokens` 4,096 | The only way to more thinking. For plans and challenged figures only, if it earns its seconds and its output tokens. |

## Measured on Sarvam, 30 December 2026

The first paid run: the 35 dev conversations, 95 questions, with the prompt as it was on main. These are ours, not Sarvam's pages.

- **It is fast.** Half of the answers came in under a second, 1.4 calls a question, 2 paise a question with GST. So a second call
  for a sum costs about a second and a paisa.
- **It does sums in its head.** In 14 of 95 answers it wrote an amount that stood in no result, mostly its own arithmetic on
  amounts that did. It answered at once where a tool had the figure.
- **It copies amounts out of examples.** ₹12,400 and ₹1,560 stood in the prompt's examples and came back as the person's own
  money. An example in a prompt for this model has no amount in it.
- **It answered Hindi typed in English letters in Devanagari** twice, and the phone sent that back.
- **No setting beat the one we have.** On the 19 conversations all four arms answered, leaving out the questions our own runner
  spoiled: figures right in 39 of 44 answers as we run it, 38 of 41 at temperature 0.6, 24 of 31 on `sarvam-105b` without
  thinking, 37 of 38 with thinking. Thinking looks better on figures and worse on the other checks, a second slower, on too few
  answers to act on. The runner's brake has been put right since, so this is worth one clean run on plans only.
