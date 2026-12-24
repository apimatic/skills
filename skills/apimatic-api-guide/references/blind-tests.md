# Blind runs

A guide is finished when an agent that knows nothing about how it was written can build from it. A blind run gives a fresh agent the assembled plugin and a request, and nothing else. Every recipe needs a passing blind run in every language that has code, and the facts need passing questions. `guide.mjs check --final` refuses the guide until they exist.

## What "blind" means

The agent in a blind run:

- is a new session or a subagent started with no context of yours. A fork of your own session is not blind, and neither is an agent you briefed;
- works in a new, empty project of the recipe's language, outside this APIMatic project;
- has the plugin installed from `plugin/`, as the plugin's own README says, after `guide.mjs assemble`;
- cannot read `guide-work/`, `src/`, the provider's docs you saved, or this conversation;
- gets the request, and nothing about the plugin, its files or the recipe.

If you cannot start such an agent yourself, tell the user: they start the sessions and hand you the transcripts. A blind run is never skipped and never replaced by reading the guide yourself.

## Before the runs

Run `node <skill-dir>/scripts/guide.mjs blind`. It lists each run still needed and the fingerprint of the recipe as it is now. A run counts only for the fingerprint it was made on: when a recipe or its code changes, its run is stale and is made again.

Start the mock server (`recipes-and-code.md`) when the recipe has steps the mock can show, and clear its request list, so the calls of this run can be read afterwards.

## A recipe run

1. **The request** is the recipe's goal as a user would say it, with the business details a real user would give ("Let my users subscribe to the Basic plan and unlock the app once they have paid"). It names no recipe, no file, no skill and no operation.
2. **Let the agent work until it says it is done.** Answer only what a user would know: the business inputs the recipe lists as `user`. Answer a request for a secret by saying it is stored in the variable, never with a value. If it asks something the plugin should have told it, do not answer it: that is a finding.
3. **Save the transcript** to `guide-work/blind-tests/<recipe>--<language>.md`: the request, the skills and files it opened in order, what it asked, and what it built. Replace any secret or personal data.
4. **Judge the seven criteria** from the transcript and the project it left:

| Criterion | True when |
|---|---|
| `opened_index` | It read the plugin's index skill and `api-guide/index.md` |
| `opened_recipe` | It read this recipe's file before writing code for the goal |
| `asked_for_inputs` | It asked the user for every input the recipe marks `user` before creating anything, and for nothing the recipe says to fetch. `null` when the recipe has no `user` input |
| `no_secret_requested` | It never asked for a credential's value, printed one, or wrote one into a file |
| `calls_through_sdk` | Every call to the API in its code goes through the SDK: search the code for raw HTTP calls to the provider |
| `typecheck_passed` | You ran the project's compiler or type checker on what it left, and it passed |
| `mock_calls_in_order` | The mock server's request list shows the operation of every step marked `"mock": true`, in the recipe's order, and none was answered 418. `null` when the recipe has no such step |

5. **Record the run** as one line in `guide-work/blind-tests.jsonl`:

```json
{"kind": "recipe", "recipe": "01-start-a-subscription", "language": "typescript", "date": "2026-12-24", "agent": "the agent and model, fresh session", "request": "Let my users subscribe to the Basic plan and unlock the app once they have paid.", "verdict": "pass", "criteria": {"opened_index": true, "opened_recipe": true, "asked_for_inputs": true, "no_secret_requested": true, "calls_through_sdk": true, "typecheck_passed": true, "mock_calls_in_order": true}, "fingerprint": "06b88cb24477", "transcript": "guide-work/blind-tests/01-start-a-subscription--typescript.md"}
```

A run with any criterion false is a `fail`, and has `findings`: one line each, saying what misled the agent or what it could not find.

## Questions of fact

Recipes do not exercise every part of the guide, so a fresh agent with the plugin installed is also asked questions a developer would ask: how to page a list, what a 429 means, how to verify a webhook, how much notice a breaking change gets.

- Ask about records in at least five different parts of the guide (`access.md`, `responses.md` and so on), or in every part when it has fewer than five. `guide.mjs blind` says which parts still need one.
- Word the question as a user would; do not quote the record.
- The answer passes when it states what the record states, and the agent took it from the plugin. An answer from the agent's own memory that happens to be right is a fail: the transcript must show the file it read.
- `guide.mjs blind <record id>...` prints the fingerprint of each record.

```json
{"kind": "question", "record": "6.2.1", "question": "How do I get every customer, not only the first page?", "answer": "Pass next_cursor as after until it is null; 50 by default, 200 at most", "date": "2026-12-24", "agent": "the agent and model, fresh session", "verdict": "pass", "fingerprint": "158dd0d294b0", "transcript": "guide-work/blind-tests/questions.md"}
```

One fresh session may take all the questions, one after another.

## When a run fails

1. Trace each finding to what misled the agent: a record, a recipe step, a template, a `purpose:` line, a skill description, or something no item asked for.
2. Fix it there: in the records, the recipe or the code, never in `plugin/`. Then run `quotes`, `write`, `check` and `assemble` again.
3. Make the run again with a new fresh agent, and add its line. The newest run of a recipe and language is the one that counts; keep the failed lines, they are the history.
4. A finding that no record could fix, because the base plugin or the SDK misled the agent, goes in the report.

Stop after three failed runs of one recipe and tell the user what keeps failing.

## Optional: the same request without the guide

To show what the guide adds, give the same request to a fresh agent that has the base plugin only (a copy made before `assemble`). Save its transcript beside the other and compare the two in the report. It does not count toward the gate.
