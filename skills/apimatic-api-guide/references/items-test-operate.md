# Item cards: test, go live and operate (stages 8 to 10)

Read `records.md` first. Stages 9 and 10 rely most on the provider's public site and on answers from the provider.

## 8.1 Use valid test data

- **Applies when:** the API has a sandbox or a test mode, or a workspace made for testing takes its place.
- **Variants:** fixed test values (card numbers, phone numbers, addresses) that give set outcomes; test accounts or users the provider supplies; a clock the test can move; simulator endpoints; no fixed values, so the author makes test objects.
- **Must state:** a table of each value and the outcome it gives, or which test objects to make and what each one shows; behaviour that exists only in the sandbox; whether test data can be cleared, and how.
- **Sources:** docs or web, live.
- **Done when:** every value has a source.

## 8.2 Trigger events on demand

- **Applies when:** item 7.2 applies.
- **Variants:** a simulation operation in the API; a provider command-line tool; a "send test" action in the dashboard; replay from an event log; causing the real action in the sandbox, by a call or by hand in the provider's own app.
- **Must state:** the operation, the command or the action, and how long the event then takes; how a simulated payload differs from a real one; how a delivery reaches a local server.
- **Sources:** spec, docs or web, live.
- **Done when:** one real event of the sandbox, not only a simulated one, reaches the handler template, passes verification and is recognised by the SDK.

## 8.3 Write automated tests

- **Applies when:** always.
- **Variants:** unit tests with a faked transport, as the testing skill of each language teaches; tests against the APIMatic mock server, for calls it can show; fixtures from examples the provider publishes; fixtures recorded from real sandbox responses and deliveries; sandbox tests that are skipped without credentials.
- **Must state:** each test file and what it proves; the command that runs them; where each fixture came from (a published example or a real delivery).
- **Sources:** sdk, live, authored.
- **Done when:** the tests pass with no credentials.

## 8.4 Try a real call

- **Applies when:** a sandbox, a trial account or a workspace made for testing exists.
- **Variants:** a read-only first call; a sandbox write followed by clean-up; a read-only call in production after the user agrees; not possible.
- **Must state:** the cheapest read that proves the credential and the environment; the name prefix that marks objects a trial creates, and how to remove them; in a test workspace, the one place under which the trial creates everything; that a write outside the sandbox waits for the user's yes.
- **Sources:** spec, live.
- **Done when:** the first call succeeds in the sandbox and the script prints the environment it reached, or the name of the workspace when there is only one environment.

## 9.1 Switch to live keys safely

- **Applies when:** the API has more than one environment, a test workspace takes the place of one, or there is an approval step.
- **Variants:** a key change only; a separate live account in which configuration is created again; approval needed first; a staged start; one environment only, so the change is from the test workspace to the real one.
- **Must state:** an ordered list; what differs between test and live (keys, hosts, webhook destinations, return addresses, configuration objects); the point in the user's progress at which each step is raised; what to do when the user is not ready; the first live check and how to undo it.
- **Sources:** docs or web, authored.
- **Done when:** every environment difference from 3.2 appears as a step.

## 9.2 Production variables and domains

- **Applies when:** always.
- **Variants:** one table of variables and one of addresses; each host adds how it sets variables for a deployment and what the deployed address is (`adapters.md`).
- **Must state:** every variable with its name, whether it is secret, and whether its value differs per environment; every address that must be registered at the provider (webhook destination, redirect address, allowed origin); the HTTPS requirement.
- **Sources:** sdk (variable names), authored; host records from the host's public docs.
- **Done when:** the variable table equals the set of variables the code files read. It is finished in Step 7, when the code exists.

## 9.3 Pass provider review

- **Applies when:** the provider reviews anything before production use.
- **Variants:** identity or business verification; website or domain approval; app review or listing; verification of requested scopes; a request to raise a quota.
- **Must state:** what is reviewed; that only the account owner can do it; the usual waiting time; what must be in place first; what the agent may prepare; how to check the status.
- **Sources:** web, authored.
- **Done when:** each review has a waiting time with a source, and item 9.1 raises the longest one first.

## 10.1 Notice changes and deprecations

- **Applies when:** always. When the provider announces changes nowhere, one record says so.
- **Variants:** a dated changelog page; a feed or mailing list; deprecation or sunset headers on responses; operations and fields marked deprecated in the definition; an early-access or beta programme; announcements in the dashboard only; none.
- **Must state:** where changes are announced and how to follow them; how a deprecation is signalled; each operation or field the definition marks deprecated, with what replaces it; the date on which a version or operation stops working, when one is given; how much notice the provider commits to; what the provider counts as a breaking change; how a feature in beta is labelled, and what may change in it. For each list of choices an app offers that the provider can change (models, voices, categories): the operation that returns the current list, that the app reads it there and holds no list of its own in the code, and what a removed choice answers.
- **Sources:** spec (the deprecated marks), web, docs.
- **Done when:** every operation the definition marks deprecated is in a record with its replacement or "none stated", and the changelog has a `web` source with its date. An agent is told to read the changelog since the date of the newest record before it writes code.

## 10.2 Migrate versions

- **Applies when:** the API has more than one version in service, or the provider has published a migration between its versions, generations or products.
- **Variants:** between dated versions; between major versions or generations; from an older product of the same provider; none (a "no").
- **Must state, per migration:** from which version to which; the deadline; a table of what changed (the old operation, field or behaviour, the new one, and what the app changes); whether old and new can run side by side, and the order of work; data that must be moved; how to test the result. A migration with ordered calls is also a recipe, built on request.
- **Sources:** web, docs, spec.
- **Done when:** every row of the table has a source, and every operation of the current API it names exists in the definition. Moving code to a new SDK version stays in the upgrade skill of each language, and moving from another provider's API stays with the business context of the `apimatic-business-rules` skill.

## 10.3 Know if the provider is down

- **Applies when:** always. When the provider has no status page, one record says so.
- **Variants:** a status page for people; a status page with a machine-readable feed; a status or health operation in the API; none.
- **Must state:** the address; the component names that matter to this integration; the uptime commitment, when the provider publishes one; how to tell an outage from a fault in the app (status pattern, request ids); what the app does meanwhile (refuse, queue, show a message), which is never to grant access by default.
- **Sources:** web, live.
- **Done when:** a `status` script gives a clear answer, or the record says that no machine-readable source exists.

## 10.4 Debug production problems

- **Applies when:** always.
- **Variants:** request ids in responses; logs in the provider's dashboard; an events or log operation in the API; a webhook delivery log; the SDK's logging switch.
- **Must state:** what to log (ids and codes, never secrets or personal data); where the owner looks; a table of symptom, likely cause and what to check (a script command, a dashboard path, the status page or the browser console); the lookups the inspect script offers.
- **Sources:** docs or web, sdk, authored.
- **Done when:** every symptom in the table names where to look.

## 10.6 Rotate, revoke or remove an integration

- **Applies when:** always.
- **Variants:** rotate a key; rotate a webhook secret; revoke a user's grant; switch off a webhook destination; archive or delete objects at the provider; duties to delete data.
- **Must state:** steps per credential, in an order that causes no downtime, and what to do for a secret that cannot be rotated in place; the removal list (code, variables, provider side); how the app behaves when the provider side is removed from outside.
- **Sources:** docs or web, authored.
- **Done when:** every credential of 3.1 has rotation steps, and every object a script creates has a removal step.

## 10.7 Track usage and cost

- **Applies when:** item 1.4 applies.
- **Variants:** no usage data; a usage operation in the API; the dashboard only; a known cost per call; a fee per sale; no cost per call, and only limits to watch.
- **Must state:** what is billed, or that calls are not billed and which limit or plan matters instead; how to read usage; patterns that raise cost (those that use up a limit go in 6.2 and 6.4, which an agent opens while it builds); limits or alerts the owner can set.
- **Sources:** web, spec, live.
- **Done when:** the billable unit matches 1.4, and a usage script, when there is one, only reads.
