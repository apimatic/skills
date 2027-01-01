# Item cards: choose the API, understand it, get access (stages 1 to 3)

Read `records.md` first. Each card says when the item applies, the forms it takes across APIs, what a record of the chosen form must state (the keys of its `fields`), where the facts may come from, and how to tell the item is done. Source kinds are in `sources.md`. "The sandbox" on a card is any safe place to call, also a workspace made for testing (*live* in `sources.md`).

## 1.4 Pricing, terms and region

- **Applies when:** the API is a commercial product. It does not apply to an internal API.
- **Variants:** *Pricing:* free; flat subscription; per call or per unit; a share of each transaction plus a fixed fee; tiered by volume; by the plan or the number of members of the end user's own account; quote only; other charges beside the main price. *Availability:* everywhere; listed countries; different per feature. *Terms:* open use; listed prohibited uses; data-residency limits.
- **Must state:** the billable unit and what counts as one; other charges the provider names (currency conversion, disputes, payouts, storage, seats); which features, limits or endpoints depend on the plan, and whose plan counts, the app owner's or the end user's; free tier or trial limits; minimum and maximum amounts, when stated; currencies; countries for the account holder and for end users; prohibited uses that would block an app. A suggestion, such as a starting price, is labelled as a suggestion.
- **Sources:** web, authored.
- **Done when:** every figure has a `web` source with its date, and no sentence presents advice as a provider fact.

## 2.1 Domain model

- **Applies when:** always.
- **Variants:** resources with ids and relations; resources that move through states; actions with no stored resource; events as the main output.
- **Must state:** each core entity in one sentence and its SDK model; its id format; its parent and child links; for an entity with states, every state (or, when the definition does not list them, how to read the ones an account has), the operation or event that moves it, and which states are final; which entity the app's main decision reads; provider terms that differ from everyday words; a standard the model follows, when it follows one; ids that also appear in the provider's other APIs.
- **Sources:** spec (schemas, tags, enums), docs or web (meaning), live (id formats).
- **Done when:** every entity names its SDK model, every state is a value of an enum in the definition or has a source of its own, and no entity is described that no operation returns. Field lists stay in the SDK's models. One record may hold a table of several entities.

## 2.2 Shape of the user's own data

- **Applies when:** what the API returns depends on how the account is set up.
- **Variants:** nothing account-specific; configuration objects (catalog items, plans, templates); custom fields or custom objects; containers whose id every call needs (workspace, site, project); features that depend on the account's plan.
- **Must state:** the read operations that reveal the setup; what to record from each (ids, names, custom field keys); which reads can return a secret (anything that gives access: a key, a token, a signed or sign-in link), which the script must mask; that these calls only read and keep no personal data.
- **Sources:** spec, live.
- **Done when:** an `inspect` script exists for each language with code, uses only SDK operations, makes no write, exits with an error on failure and prints no secret.

## 2.3 Surface map

- **Applies when:** the provider has more than one API, client library or generation, or the definition merges several APIs.
- **Variants:** one surface; several APIs by product; a server API plus a browser or mobile library; a request API plus events; a transport other than HTTP requests (WebSocket, gRPC, MQTT); a current and an older generation; operations the provider documents that the definition lacks.
- **Must state, per surface:** what it is for; its base URL or server group; the credential it takes; whether this SDK covers it, and which package does when it does not; whether it is in beta or generally available; which goal uses which surface, and which to use when two reach the same goal. An operation that is documented and missing from the definition cannot be called through the SDK: name it, and tell the user so it can be added to the definition.
- **Sources:** spec (servers, tags, merged definitions), web.
- **Done when:** every server group of the SDK is in the table, and every surface outside the SDK is marked as outside it.

## 3.1 Which credential, and where to get it

- **Applies when:** any operation requires authentication.
- **Variants,** read from the definition's security schemes: API key in a header, query or cookie; HTTP Basic; static bearer token; OAuth 2 client credentials; OAuth 2 authorization code; OAuth 2 password; a signature computed over the request; client certificate; several schemes joined with AND or OR. Add the credentials the definition's schemes do not show: a webhook secret, a client-side token, a short-lived token made for one end user.
- **Must state, per credential:** who creates it (the account owner in the provider's dashboard, or the agent with an API call); the dashboard path; how to sign up when the user has no account; its format or prefix; its lifetime and whether it can be shown again; the environment variable the SDK reads by default; the environment it belongs to.
- **Sources:** spec (schemes), sdk (variable names), docs or web (dashboard path, lifetime), live (format).
- **Done when:** every scheme in the definition has a record, every credential has one named actor, and no step asks for a value in chat. Passing the credential to the client stays in the authentication skill of each language.

## 3.2 Environments

- **Applies when:** always.
- **Variants:** production only; sandbox and production on different hosts; one host where the key selects test or live; a base URL per tenant or region; a self-hosted base URL; no sandbox, and a workspace or account made for testing takes its place; no sandbox, so the mock server is the only safe target.
- **Must state, per environment:** the host; the SDK setting that selects it, and which one the SDK uses by default (an SDK with no such setting is a fault of the definition: `sdk-check.md`); the credential that belongs to it and how to tell; whether its data is separate; behaviour that differs from production (limits, automatic approvals), and the features and operations the sandbox does not offer; what happens when a credential of another environment is sent.
- **Sources:** spec (servers), sdk, web, live.
- **Done when:** every server environment of the SDK has a row, and each stated difference has a `web`, `docs` or `live` source.

## 3.3 Least-privilege scopes

- **Applies when:** the API has scopes, roles, restricted keys or permissions per key.
- **Variants:** none (a key grants everything, which is a "no" with that reason); OAuth scopes; permissions chosen per key; the role of the user who made the key; grants per resource such as a project or site.
- **Must state:** where the scope of each operation is found (the definition, when it carries them); the smallest set for each recipe, written in the recipe's `permissions` once the recipes exist (Step 6), which includes what the recipe's scripts and background jobs read; a read-only set; the status and error code of a missing permission; how to add one later, and whether the user must consent again.
- **Sources:** spec, docs or web, live.
- **Done when:** each recipe's `permissions` equal the scopes of the operations its steps, its scripts and its jobs call.

## 3.4 Public and secret credentials

- **Applies when:** any operation requires authentication. With no credential meant for a browser or mobile app, one record says that every credential is server-only.
- **Variants:** server-only; a publishable key or client token beside a secret key; a short-lived client token the server creates; the end user's own OAuth token held by the client.
- **Must state, per credential:** where it may appear (server, browser bundle, mobile app); where it must never appear (logs, chat, committed files); the naming rule for public environment variables; who creates the public one and how.
- **Sources:** docs or web, authored.
- **Done when:** every credential of 3.1 is marked public or secret, and no web template imports a secret.

## 3.6 Collect secrets from the user safely

- **Applies when:** the API has at least one secret.
- **Variants:** the user stores the secret in the host's secret store or a local environment file; a secret the agent creates through an API call, such as a webhook secret. Each host adds how it stores secrets (`adapters.md`).
- **Must state:** that code and chat carry names only, never values; the name of each variable; what to say when a user pastes a secret into chat (revoke it and create a new one); how a secret the agent creates is written to a file without being printed. The exact message that asks for the secret is an item 11.3 record.
- **Sources:** authored; host records come from the host's public docs.
- **Done when:** no script prints a secret, and every adapter names its secret store.
