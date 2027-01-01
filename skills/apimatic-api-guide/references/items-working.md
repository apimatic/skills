# Item cards: how the agent works (stages 11 and 12)

Read `records.md` first. No definition or docs page states most of these facts. Where the provider answers, the record is `authored` and names its author. Where the guide recommends a practice of its own, the record is a `pattern` and says why (`sources.md`).

The guide does not tell an app where its files go or in which order to build them. The project's own conventions, and the plan the integrate skill has the agent write, decide that.

## 11.2 Ask the user for business inputs

- **Applies when:** any recipe needs a decision only the user can make.
- **Variants:** inputs asked once, before anything is created; inputs asked per recipe.
- **Must state:** one record per input, or per group asked together: the question, why it is needed, whether the agent may suggest a default, and when it is asked (code with clearly marked placeholders may be written first; nothing is created at the provider before the answer); the choices a recipe turns on, such as a trial and its length, or whether a new message opens something closed again; what the agent fetches itself and must never ask for; what to do when nobody can answer, which is labelled placeholders in the sandbox only. When the app shows or changes private data, one question is who may open it. It is a `user` input of each such recipe; without an answer the app is reachable by its builder only. Access is checked on every request and on every open connection, so somebody who is removed loses it at once. Signing out ends the session on the server too, so a copied login stops working.
- **Sources:** authored.
- **Done when:** every input a recipe marks `user` is covered by a record.

## 11.3 Tell the user the right thing

- **Applies when:** any step needs the user to act, or to learn a result.
- **Variants:** a message that asks the user to do something (create a key, approve a domain); a message that reports a result; a message that says a request cannot be served.
- **Must state:** one record per message: the moment it is sent, in the statement; the exact text with named slots, in `fields.message`; the link format. Among them: the message for a request the API cannot serve, which names the nearest thing it can (item 7.9). Also the observable checks that mean a stage is done.
- **Sources:** authored.
- **Done when:** every point at which a recipe waits for the user has a message.

## 11.4 Avoid known mistakes

- **Applies when:** always.
- **Variants:** rules taken from the provider's docs; rules learned from test runs; rules that protect a template.
- **Must state:** one record per rule: do or do not, and the reason; for the most common mistakes, `fields.wrong_example` and `fields.right_example`. Two rules are always among them: copy the templates instead of writing that code again, and the hard cases to try in the finished app, each with the result it must have (in `fields.cases_table`): the rows of the table in `hard-cases.md` that can happen there, also those that no template covers. The agent tries them on objects made for the test, never on the user's own data, and ends its work with this list, each case with what it saw or "not tried". Among these, where they can happen: a cancel button that works and stops every later charge, also with an open bill, a planned change or an end date far ahead; a failed renewal paid with a new card, which then also pays the next one; a lost dispute, which comes off every total; a price archived at the provider; the full list of 6.6. Keep the list short: it is repeated in every guide skill, where it wins over other text.
- **Sources:** docs, live, authored.
- **Done when:** no rule contradicts a business rule, and each rule from a test run has a `live` source.

## 11.7 Follow SDK conventions

- **Applies when:** always. Carried by the SDK skills of each language, so it needs no record.
- **Must state:** nothing new. An optional record names an SDK skill to load for a topic this API leans on.
- **Done when:** no record restates what an SDK skill says.

## 12.6 Chain operations at run time

- **Applies when:** an agent has to act on the API itself, during setup or later.
- **Variants:** fixed scripts for set jobs (inspect, setup, seed, status, usage, scheduled jobs); a small new script the agent writes from a recipe.
- **Must state:** one record per script: its purpose, its arguments, whether it reads or writes, and what it changes; that it takes credentials from the environment; that on failure it exits with an error and prints the provider's code and request id; that it never prints a secret. One record for later changes: look ids up again and write a new small script; never reuse a seed file.
- **Sources:** sdk, authored.
- **Done when:** every script prints its usage without credentials, and a failing call gives a non-zero exit.

## 13.1 Rules of single operations that only the provider's site states

This is not an item of the taxonomy. It is the place for rules the business rules cannot hold (`sources.md`, *Rules only the provider's site states*).

- **Applies when:** the provider's own site states a rule of one operation that neither the definition nor the project's docs state.
- **Variants:** a refusal; a side effect; a limit; an error code for a condition the business rules already have.
- **Must state:** the rule, with the operations in `scope`; the error code, when the page names one; for a code alone, the id of the business rule in `fields.rule` and the code in `fields.code`.
- **Sources:** web, live.
- **Done when:** every record names at least one operation, none repeats a business rule or a bound of the definition's schema, and every recipe that calls one of the operations names the record in `records`. The operations the recipes and scripts call are covered; the rest of the provider's error reference is linked, not copied.
