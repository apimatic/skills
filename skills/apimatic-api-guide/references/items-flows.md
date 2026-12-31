# Item cards: build flows (stage 7)

Read `records.md` first. This stage holds most of the code: recipes, webhook handling, storage and web templates. `recipes-and-code.md` says how to write the recipes and the code.

## 7.1 Sequence several calls

- **Applies when:** any goal takes more than one call.
- **Variants:** a straight chain; a branch on the state a response returns; polling until a final state; a call completed later by a webhook; a chain with an undo step for when a later call fails; one call repeated over many items.
- **Must state:** nothing as records. Each goal is one recipe file under `guide-work/recipes/`, in the format of `records.md`.
- **Sources:** docs, recipes the project already holds, live (the recipe was run), authored.
- **Done when:** every step's operation exists in the definition, every input comes from the user, a fetched value, configuration or an earlier step, and the recipe's test passes.

## 7.2 Receive and verify webhooks

- **Applies when:** the API sends webhooks.
- **Variants:** *Verification:* an HMAC over the raw body with a shared secret; a signature checked with a public key; a token on the delivery; a client certificate; an address allowlist only; none, so the handler fetches the object by id before trusting it. *Registration:* in the dashboard; by API; both.
- **Must state:** the header name, the algorithm, the exact string that is signed and the time tolerance; whether a repeated delivery is signed again with a new time (if it is not, a short tolerance refuses every retry); whether the SDK ships a verifier or a template supplies one; that the handler needs the raw body, and where that puts the route in the middleware order; the response the provider expects and its time limit; who registers the destination and how; where the secret is stored; when the provider delivers the signing key in a setup request, that the app accepts one only after the owner opened setup, and then only the first, and that the key in use stays valid until an event signed with the new one has arrived, since anybody who knows the address can send such a request; what the handler answers when verification fails; how a delivery reaches a local server while the app is built (a tunnel), and what to do when its address changes (whether a destination can be edited or must be made again); and that a verified event of a type the app handles, which the SDK cannot read, is stored and reported, never answered 2xx and dropped, with the status the handler answers once it is stored.
- **Sources:** spec (the webhooks block), sdk, docs or web, live (a simulated delivery).
- **Done when:** a test accepts a captured real delivery and rejects an altered one, and a test shows that an event the SDK cannot read is kept. With a sandbox credential: one real delivery was answered with an error, and its retry was accepted.

## 7.3 Event types, ordering and retries

- **Applies when:** the API sends webhooks or event streams.
- **Variants:** delivered at least once, or at most once; ordered or unordered; the full object in the payload, an id to fetch, or only a signal, with the changes read from a list by cursor (which may also work without a public address); one destination receives every event of the account, or events are filtered per destination.
- **Must state:** a table of event, when it is sent, its SDK payload model and what the app does; which events a destination should subscribe to for each recipe; the key to drop duplicates on; the field that orders events; the retry schedule per environment, and what happens after the last try; how to replay an event; whether the operation that lists past events returns every delivered event (with a sandbox credential, compare the events a destination received with that list; a list that leaves events out cannot be the way to find missed ones); how to tell the events of another app on the same account; how long after the change an event arrives, and whether several changes are joined into one; the events to cause once by hand when none can be simulated: one created, one changed and, where the API has them, one deleted and one restored, for each kind of object a recipe follows.
- **Sources:** spec, sdk, docs or web, live.
- **Done when:** every event a recipe relies on is in the table, and the handler test delivers one event twice and two events out of order. What the API does on its own after an operation is a business rule.

## 7.4 Wire provider UI

- **Applies when:** the provider ships something the end user sees: a hosted page, a redirect, an embedded component or a consent screen.
- **Variants:** none; a full-page redirect with a return URL; an overlay or popup; an inline component; a mobile SDK; a link to a hosted portal; a consent page that connects the user's account (OAuth).
- **Must state, for a consent page:** its address and parameters; how `state` ties the answer to the signed-in user and is used once; the exact return address, and whether a local one is allowed; what the user chooses there (an account, which objects to share) and how the app learns it; the exchange of the code, on the server only unless the provider supports public clients; where tokens are stored, when they expire, and what a refresh does to the old one; what the return address receives when the user declines; how to disconnect, and what stays at the provider afterwards. What item 3.1 or 3.3 already states is not repeated.
- **Must state, for anything else:** the library, its exact package name and how it must be loaded; that it is initialised once, and with which credential; the client-side events it emits, and which of them are not proof of the result; return URLs and any domain the provider must approve; how a purchase or session stays tied to the signed-in user; what the app must draw itself; the options of the page that change the price, or leave a payment waiting for a step the user has yet to do (bank details typed by hand and not confirmed), and the setting that turns each off; limits inside preview frames and in-app browsers.
- **Sources:** docs or web, live, authored.
- **Done when:** the web template works in a browser tab against the sandbox, and no client-side event unlocks anything by itself. For a consent page: a user connected, declined and disconnected once, and an answer with a wrong `state` was refused.

## 7.5 Create configuration objects

- **Applies when:** objects must exist at the provider before the main flow works.
- **Variants:** none; created in the dashboard only; created by API with a seed script; either; must be created again in each environment.
- **Must state:** which objects and in what order; the key that makes the seed safe to run again; where the resulting ids are stored; that seeding waits for the business inputs of 11.2 and never runs when the app starts; what must be recreated for production, or in each end user's own account when the app works there.
- **Sources:** spec, docs, authored.
- **Done when:** running the seed script twice creates nothing the second time.

## 7.6 Store locally or read from the provider

- **Applies when:** the app keeps anything about the provider's entities.
- **Variants:** store nothing; store ids and links to the app's users only; a copy built from events, used for decisions; a full copy kept in sync; the provider's metadata fields for the app's own attributes.
- **Must state:** the source of truth per entity; the fields the app may keep; one wrong and one right example; how a local copy stays current, and the job that reconciles it with the provider when one is needed (what it compares and how often); how a customer at the provider is linked to the app's user, and what must not decide that link; how people who were customers before the app existed get to see what they have once they proved their address, without work by the owner (how the provider compares an address, one person with several customers); data the app must not keep at all (card data, secrets, personal data it has no use for); what happens to the copy when the user disconnects, loses access to the object or deletes it at the provider; the quantity of each thing bought or granted, where the API sells or grants things and more than one can be had at once; where attributes the provider has no field for are kept.
- **Sources:** authored, docs.
- **Done when:** no template table repeats a value the provider owns, beyond the fields the records list.

## 7.7 Gate features by plan or role

- **Applies when:** data from this API decides what a user may do.
- **Variants:** by a status; by an entitlement object; by a map from product or price to features; by a role or permission; by a seat or licence count; by a one-time purchase.
- **Must state:** the server-side check; which states grant access and which do not, grace and trial states, and a first payment that is on its way or failed, included; for each thing that goes on after a failed payment or a cancellation (an open bill, the renewal after one that was paid with another card, a planned change, charges until an end date far ahead), what the app's own pages say and do about it, the cancel button included, and how the user starts again with another choice; what takes a grant back (a refund, a partial refund, a dispute, a cancellation) and the state to store for it; what happens when several kinds of item are bought together; the level it protects (product, tier, account); that nothing the browser sends is proof; how long a result may be cached.
- **Sources:** docs, authored.
- **Done when:** a test shows that a user without the grant is refused, one that a grant taken back is refused, and one that every item of a mixed purchase is granted.

## 7.8 Reuse working code

- **Applies when:** always. Carried by the code folder of each language, so it needs no record.
- **Variants:** a snippet inside a recipe; a module template; test fixtures.
- **Done when:** every code file has a `purpose:` line, calls the API only through the SDK, uses the SDK's models, and all files of a language type-check together in a clean project that holds only the SDK and the packages the records name.

## 7.9 Go beyond the first use case

- **Applies when:** always.
- **Must state:** one record per user goal, in business terms, with `fields.recipe` naming its recipe file and whether it is built by default or on request; one record with `fields.not_served`, the list of goals the API cannot serve, each with the nearest supported pattern (when you found none, no record: `records.md` says where to note it).
- **Sources:** docs or web, authored.
- **Done when:** every goal has a recipe, every recipe is named by a goal, and the goals the API cannot serve are recorded or noted as none (`guide.mjs check` enforces all three).
