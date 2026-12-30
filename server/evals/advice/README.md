# Does his advice hold up?

Invented conversations about money, two to four questions each, in English, Hinglish, Hindi and Marathi. They run as the app
runs them: the phone's own look-ups, tools and checks over the sample month, this server, and a model behind it. The other evals
ask one question at a time. This one is for what goes wrong over several: a premise that is forgotten ("if I earn nothing"), a
figure that is challenged, a plan that is asked for and not given.

| File | Holds |
|---|---|
| [cases.ts](cases.ts) | The conversations, the seven invented people they are had with, and what each answer must do |
| [score.ts](score.ts) | What a program can score in an answer, and the purse that stops a paid run before its limit |
| [run.ts](run.ts) | The runner, and the arms it can compare |
| [peek.ts](peek.ts) | What one tool says about one of the invented people, without a model |
| [prompts/](prompts) | Earlier prompts, kept as text so that an arm can ask with one of them |
| [SARVAM.md](SARVAM.md) | What Sarvam's own pages say about the model, and which of our settings follow them |

## What is scored

Six things, kept apart, because one mark hides which of them moved.

| | A program checks | A judge compares |
|---|---|---|
| **Figures right** | Every number in the answer stands in what he read or what they said. A named amount is there with its meaning in the same sentence. No amount that must not be said. No reason where none is known. | Pass or fail. A fail sinks the answer. |
| Understood what was asked | The first sentence answers. What isn't known is said. | old against new, blind |
| Knowledge right for India | Words that must or must not appear | old against new, blind |
| A tip from their own payments | A step, an amount of theirs, a day | old against new, blind |
| Natural | A respectful you, their own letters | not proven: see below |
| Carries the thread | The subject of the turn before is still there | old against new, blind |

A judge model was found to agree with people hardly better than chance on how natural Hindi sounds. So nothing here claims that
an answer sounds better. That is for a person to rate.

## The parts of the set

- **dev**: three quarters. Read these answers, change the prompt, run again.
- **held**: one quarter, `held: true`. Its answers go to a file of their own, and the summary gives only its totals. Nobody opens
  that file while the prompt is being changed. If dev improves and held does not, the prompt learned the questions and not the job.
- **never seen**: written after the prompt is final and run once. It has new kinds of question, so it is the score that counts.

Change the prompt to teach a way of working, never an answer to one of these questions. A rule that serves one phrase goes.

## Run it

On the stand-in, which costs nothing (see "Does it understand people?" in [the server's README](../../README.md)):

```sh
PATH="$PATH:$HOME/.nvm/versions/node/v20.20.2/bin" PORT=8793 npm run pretend     # one terminal. Codex may live beside an older Node
SARVAM_URL=http://127.0.0.1:8793 npm run eval:advice -- --arms baseline,now      # another
SARVAM_URL=http://127.0.0.1:8793 npm run eval:advice -- gap-english misheard     # only these
```

On Sarvam itself, which costs money and needs the owner's yes for that run. Both limits must be given:

```sh
npm run eval:advice -- --estimate --arms baseline,now --part dev                 # asks nothing: how many calls, about how many rupees
npm run eval:advice -- --arms baseline,now --part dev --max-rupees 25 --max-calls 400
```

- **It stops before a limit, never on it.** A call goes out only if its worst case still fits: every byte a token, and the whole
  of `max_tokens` written. What a call really cost is taken from the tokens Sarvam reports, at the prices in `src/sarvam.ts`, plus
  18% GST. A retry is a call like any other. A reply that names no tokens is counted at its worst case.
- **Nothing is paid for twice.** Every reply is written to `outputs/advice/<run>/calls.jsonl` as it arrives, under the request
  that got it. The same request is read from there. So a run that stopped goes on with the same command and a higher limit,
  and scoring again after a check was changed costs nothing.
- **Two arms ask the same questions.** `--arms a,b` runs each conversation once for each. An arm changes the request on its way
  out: another prompt (`prompts/<name>.txt`), model, temperature or thinking. `ARMS` in run.ts lists them.
- `--part dev | held | unseen | strangers | all`, `--run <name>` for a folder of its own, `--workers 2`. `all` is dev and held: the never-seen ones in `unseen.ts` run only when named, once. `strangers.ts` is what a newcomer types in the first minutes, in eight languages, and is read by eye.
- The judge takes two result files from different folders as well: `npm run eval:advice:judge -- --old <folder>/results-now.jsonl --new <other>/results-now.jsonl --run <where its files go>`. It shows them in a hidden order and prints the totals again by language and by kind of conversation.

It writes `results-<arm>.jsonl` (everything, for the judge), `dev-<arm>.md` and `held-<arm>.md` (to read) into the folder.

## Old against new

[judge.ts](judge.ts) reads two arms from a folder and asks a model on this computer, never Sarvam, which did better in each
conversation. It sees both sets of answers as A and B in an order that is hidden and differs by conversation, with what the tools
gave as the truth. First a gate for each side alone: a wrong figure, a figure with the wrong meaning, a supposition that was
dropped, a "buy this" or anything made up sinks it. Then one word for each of the other things: A, B or same.

```sh
npm run eval:advice:judge -- --old baseline --new now --mine 15       # 15 blind pairs for one of us to rate first
npm run eval:advice:judge -- --old baseline --new now                 # the judge, and how far it agrees with those ratings
npm run eval:advice:judge -- --old baseline --new now --pairs 30      # 30 single answers, blind, for the owner to rate
npm run eval:advice:judge -- --old baseline --new now --run sarvam    # the same over a paid run's folder
```

Rate the 15 before the judge runs, into `mine-<old>-against-<new>.json`, or the agreement it prints means nothing.

## What running it taught us

- **The stand-in is not the model.** It is slow and careful, looks things up and keeps to what it read. Sarvam's model is quick,
  answers at once and does sums in its head. A prompt is tuned on the stand-in only for what breaks, and judged on Sarvam.
- **A wait inside a question looks like a model that never answered.** The runner's brake on requests a minute sat in the call,
  and nine questions ran into the app's own time limit. It waits before a question now.
- **A check that fails says as much about the check.** A quarter of the first failures were patterns of ours that were too narrow,
  such as "not" missing from the words for no. Read every failure once before believing a score.
- **The phone has three rounds for a question.** Looking up, working out and answering use all three, so one sent-back answer ends
  in the phone's own words. The server now catches an amount that stands nowhere while a tool can still be called.
- **Chance moves the score by about 8 points.** Two runs of the same version over the same 144 questions differ in up to 11 answers. A smaller difference proves nothing, so run a version again before
  believing it.
- **Two marks for an answer.** Is the main thing right, and is nothing in it false. First questions and follow-ups are counted apart, because follow-ups are much harder.
- **An expected answer can be wrong.** The people who write the questions work the answers out by hand. Before a wrong mark leads to a change, the expected answer is checked against the month.
