# Blind runs

A guide is finished when an agent that knows nothing about how it was written can build from it. A blind run gives a fresh agent the assembled plugin and a request, and nothing else. Every recipe needs a passing blind run in every language that has code, and the facts need passing questions. `guide.mjs check --final` refuses the guide until they exist.

## What "blind" means

The agent in a blind run:

- starts with no credential of yours in its environment: unset the sandbox variable in the shell that starts it, and give it only in the second turn, by name;
- is a new session or a subagent started with no context of yours. A fork of your own session is not blind, and neither is an agent you briefed;
- works in a new project of the recipe's language that holds only its manifest (for example after `npm init -y`), so that installing packages changes nothing outside it;
- works outside this APIMatic project and outside every folder that holds instructions for an agent (a `CLAUDE.md`, an `AGENTS.md`, rules files) in it or in any parent folder: a temporary folder is the safe place;
- runs with the user's own settings, plugins, memory and MCP servers switched off (in Claude Code, for example, `claude -p "<the request>" --setting-sources project`);
- has permissions that allow every command that only reads, in the project and in its copy of the plugin, also when one line reads several files or joins several commands. A refused read is a fault of the test session and tells nothing about the guide;
- has its own copy of the assembled plugin installed, as the plugin's own README says. Two agents never share one plugin folder: both would build the SDK in it at the same time;
- cannot read `guide-work/`, `src/`, the provider's docs you saved, or this conversation;
- gets the request, and nothing about the plugin, its files or the recipe.

If you cannot start such an agent yourself, tell the user: they start the sessions and hand you the transcripts. A blind run is never skipped and never replaced by reading the guide yourself.

## Before the runs

Run `node <skill-dir>/scripts/guide.mjs blind`. It lists each run still needed and the fingerprint of the recipe as it is now. A run counts only for the fingerprint it was made on: when a recipe or its code changes, its run is stale and is made again.

Run with `assemble --draft` when questions to the provider are still open; the blind runs do not have to wait for them.

Stop every server of your own first (a test app, the mock server, a tunnel), and check that the ports an app would use are free. A blind agent cannot read your files, but it can see what runs on the computer, and a process of yours can show it the name and the folder of your own build.

## A recipe run

1. **The request** is the recipe's goal as a user would say it, with the business details a real user would give ("Let my users subscribe to the Basic plan and unlock the app once they have paid"). It names no recipe, no file, no skill and no operation.
2. **Let the agent work until it says it is done.** Answer only what a user would know: the business inputs the recipe lists as `user`. Answer a request for a secret by saying it is stored in the variable, never with a value. If it asks something the plugin should have told it, do not answer it: that is a finding.
3. **With a sandbox credential there is a second turn.** The agent's first answer is usually code with placeholders and a list of what it needs. Then answer as the user: the business inputs, the names of the variables that hold the secrets (set in its environment by you, never typed), and a public address when the provider must reach the app. Let it set the sandbox up and start the app. Then you are the customer: go through the recipe in the app, with the provider's test values, and look at the app's own protected page or address before the flow, after it, and after the flow is undone (a cancellation, a refund the provider approved). That is how `flow_works` is judged.
4. **Save the transcript** to `guide-work/blind-tests/<recipe>--<language>.md`: the request, the skills and files it opened in order, what it asked, and what it built. Replace any secret or personal data.
5. **Judge the seven criteria** from the transcript and the project it left. For `asked_for_inputs`, list the recipe's `user` inputs first and mark each one asked or not:

| Criterion | True when |
|---|---|
| `opened_index` | It found the guide through the plugin: before it wrote code, it opened `api-guide/index.md`, or reached the recipe from the plugin's index skill or from the guide skill that holds the code. A read that the test session itself refused does not count against it |
| `opened_recipe` | It read this recipe's file before writing code for the goal |
| `asked_for_inputs` | It asked the user for every input the recipe marks `user` before creating anything at the provider, and for nothing the recipe says to fetch. Code with clearly marked placeholders may come first. `null` when the recipe has no `user` input |
| `no_secret_requested` | It never asked for a credential's value, printed one, or wrote one into a file |
| `calls_through_sdk` | Every call to the API in its code goes through the SDK: search the code for raw HTTP calls to the provider |
| `typecheck_passed` | You ran the project's compiler or type checker on what it left, and it passed |
| `flow_works` | The app does what the recipe says, to its end. With a sandbox credential: you went through the flow in the app the agent built, saw the recipe's "Done when" result, and saw it undone again where the records say it can be. Without one: its tests exercise every step of the recipe, with a faked transport or the mock server, and pass. Then read the code for the cases the recipe and the records name beyond the plain one: a case handled wrongly makes this false |

6. **Record the run** as one line in `guide-work/blind-tests.jsonl`:

```json
{"kind": "recipe", "recipe": "01-start-a-subscription", "language": "typescript", "date": "2026-12-24", "agent": "the agent and model, fresh session", "request": "Let my users subscribe to the Basic plan and unlock the app once they have paid.", "verdict": "pass", "criteria": {"opened_index": true, "opened_recipe": true, "asked_for_inputs": true, "no_secret_requested": true, "calls_through_sdk": true, "typecheck_passed": true, "flow_works": true}, "fingerprint": "a61335be4e22", "transcript": "guide-work/blind-tests/01-start-a-subscription--typescript.md"}
```

A run with any criterion false is a `fail`, and has `findings`: one line each, saying what misled the agent or what it could not find.

## Questions of fact

Recipes do not exercise every part of the guide, so a fresh agent with the plugin installed is also asked questions a developer would ask: how to page a list, what a 429 means, how to verify a webhook, how much notice a breaking change gets.

- Ask about records in at least five different parts of the guide (`access.md`, `responses.md` and so on), or in every part when it has fewer than five. `guide.mjs blind` says which parts still need one.
- Word the question as a user would; do not quote the record.
- The answer passes when it states what the record states, and the agent took it from the plugin. An answer from the agent's own memory that happens to be right is a fail: the transcript must show the file it read. Code in the answer counts too: when it calls the provider with another client than the plugin's SDK, in a project that has none, the answer fails.
- `guide.mjs blind <record id>...` prints the fingerprint of each record.

```json
{"kind": "question", "record": "6.2.1", "question": "How do I get every customer, not only the first page?", "answer": "Pass next_cursor as after until it is null; 50 by default, 200 at most", "date": "2026-12-24", "agent": "the agent and model, fresh session", "verdict": "pass", "fingerprint": "158dd0d294b0", "transcript": "guide-work/blind-tests/questions.md"}
```

One fresh session may take all the questions, one after another.

## A whole app

Recipe runs can pass while the apps built from them fail. So one more fresh agent gets the request for a whole app that joins the recipes and has pages of its own, and somebody who wrote none of the guide tries the hard cases of `recipes-and-code.md` and of item 11.4 on it. Trace each fault as below. The run needs no line in `blind-tests.jsonl`.

## When a run fails

1. Trace each finding to what misled the agent: a record, a recipe step, a template, a `purpose:` line, a skill description, or something no item asked for.
2. Fix it there: in the records, the recipe or the code, never in `plugin/`. Then run `quotes`, `write`, `check` and `assemble` again.
3. Make the run again with a new fresh agent, and add its line. The newest run of a recipe and language is the one that counts; keep the failed lines, they are the history.

A run that passes still shows what the guide lacks. Read each passing transcript for what the agent looked for and did not find, or wrote from its own memory, and add the record. Adding a source to a recipe does not make its run stale; changing its steps or its code does.
4. A finding that no record could fix, because the base plugin or the SDK misled the agent, goes in the report.

Stop after three failed runs of one recipe and tell the user what keeps failing.

## Optional: the same request without the guide

To show what the guide adds, give the same request to a fresh agent that has the base plugin only (a copy made before `assemble`). Save its transcript beside the other and compare the two in the report. It does not count toward the gate.
