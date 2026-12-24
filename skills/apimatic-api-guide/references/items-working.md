# Item cards: how the agent works (stages 11 and 12)

Read `records.md` first. No definition or docs page states most of these facts. Where the provider answers, the record is `authored` and names its author. Where the guide recommends a practice of its own, the record is a `pattern` and says why (`sources.md`).

The guide does not tell an app where its files go or in which order to build them. The project's own conventions, and the plan the integrate skill has the agent write, decide that.

## 11.1 Stop and ask before writes and destructive actions

- **Applies when:** an agent or the app can change or remove something at the provider.
- **Variants:** actions that need the user's yes; actions the agent may take alone in the sandbox; actions only the account owner can take.
- **Must state:** the list of actions that wait for the user's yes for that action, in `fields.needs_a_yes`: any write with a live credential, taking money or giving it back, ending something at once, deleting or archiving; what the agent may do alone (reads; sandbox writes it cleans up; and the sandbox setup that has to stay, such as the catalog and the webhook destination, which it names to the user); which group the calls the running app makes in live belong to (they follow the user's action in the app, not a yes in the chat); what only the owner can do in the dashboard.
- **Sources:** docs or web, authored, pattern.
- **Done when:** every write operation a recipe or a script calls falls in one of the three groups, and no script takes a listed action without a confirmation.

## 11.2 Ask the user for business inputs

- **Applies when:** any recipe needs a decision only the user can make.
- **Variants:** inputs asked once, before anything is created; inputs asked per recipe.
- **Must state:** one record per input, or per group asked together: the question, why it is needed, whether the agent may suggest a default, and when it is asked (code with clearly marked placeholders may be written first; nothing is created at the provider before the answer); the choices a recipe turns on, such as a trial and its length; what the agent fetches itself and must never ask for; what to do when nobody can answer, which is labelled placeholders in the sandbox only.
- **Sources:** authored.
- **Done when:** every input a recipe marks `user` is covered by a record.

## 11.3 Tell the user the right thing

- **Applies when:** any step needs the user to act, or to learn a result.
- **Variants:** a message that asks the user to do something (create a key, approve a domain); a message that reports a result; a message that says a request cannot be served.
- **Must state:** one record per message: the moment it is sent, in the statement; the exact text with named slots, in `fields.message`; the link format. Among them: the message that asks for the yes of item 11.1, which names the action and what it changes, and the message for a request the API cannot serve, which names the nearest thing it can (item 7.9). Also the observable checks that mean a stage is done.
- **Sources:** authored.
- **Done when:** every point at which a recipe waits for the user has a message.

## 11.4 Avoid known mistakes

- **Applies when:** always.
- **Variants:** rules taken from the provider's docs; rules learned from test runs; rules that protect a template.
- **Must state:** one record per rule: do or do not, and the reason; for the most common mistakes, `fields.wrong_example` and `fields.right_example`. Keep the list short: it is repeated in every guide skill, where it wins over other text.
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
