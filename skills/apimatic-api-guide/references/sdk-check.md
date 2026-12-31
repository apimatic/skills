# Check the SDK, and fix the definition when it is wrong

The SDK in the plugin is generated from the definition. It can build and type-check and still fail on what the API really sends: it may be unable to read a response, or to tell one webhook event from another. Every fact and every line of code in the guide rests on the SDK, so find these faults before you collect facts (Step 3), and again whenever a later step shows one.

Write the checks as small scripts under `guide-work/`, in the SDK's language. They are your tools and are not part of the plugin.

## Without a credential: the definition's own examples

1. **Build the SDK** the plugin bundles, as its getting-started skill says.
2. **Webhooks.** Pass the example of every webhook in the definition through the SDK's event parser. Each example must be recognised as its own event and as no other. `guide.mjs facts` warns when the field that names the event allows other events' names: the SDK then compares only the shape of the payload, and one event passes as another. When the definition has no webhook examples, build one payload per event from its schema.
3. **Environments.** The SDK must have a setting that selects each environment of item 3.2. `facts` warns when the definition lists several servers and gives no environments.
4. **Examples.** Decode the example of every response and every request body of the definition with the SDK's model for it. The SDK map (`sdk-map.md` in the plugin's SDK folder) names the model of each operation. No server is needed: read the examples from the definition, or from the stub files `apimatic mock generate` writes, one per operation (a stub wraps each date as `{"$dateTime": ...}`; unwrap it first). An example the SDK cannot decode means a schema and its own example disagree.
5. **Updates and actions.** `facts` names every PATCH or PUT operation, and every POST operation on an existing object, whose request body declares a default for a field, with the path of each field. An SDK may send a declared default for a field the caller leaves out. On an update that resets a field nobody sent; on an action such as a pause it can make the provider refuse the call. A default belongs on the operation that creates the object; on an update or an action it is a candidate for a fault. The sandbox decides: a default that changes nothing and causes no refusal stays. Without a credential, list each one as not tested.
6. **Error bodies.** For every error status an operation declares, build a body from its schema, with that status's own constants, and pass it through the SDK behind a faked transport. The error the app catches must hold the code and the message of that status. This shows only that the SDK reads what the definition declares; whether the provider sends that is the check of real refusals below.
7. **Ids in addresses.** Behind a faked transport, pass the SDK an id with `%2F`, `/`, `?` and `\` for one operation that has an id in its path and one that has it in the query, and note the address it builds. The provider's docs say whether its ids come encoded already. When they do and the SDK encodes them again, or a character changes the path, a call with such an id decides it: list it as not tested without a credential. Skip this when every id is a number or a UUID.

## With a sandbox credential: real responses

1. **Read sweep.** Ask for a key that holds every read permission; a narrower key leaves operations unchecked. Call every read operation once through the SDK, and every operation that only calculates and changes nothing (a preview, an estimate), whatever its method: the list operations first, then each operation that takes an id, with ids the lists returned, for a few objects each. Guard the transport so that it refuses any method but GET and any host but the sandbox. For each call keep the operation, the path as the definition writes it, the status and, when the SDK cannot decode the answer, the path of each field and the type it got. Never keep values, and never keep an error's message or a called address: both hold ids. For each list filter that takes several values (several ids, several statuses), ask for two values the unfiltered list returned, in both orders: both must come back both times. A list that answers 200 and uses only the first value hides every object behind it. Save the result to `guide-work/live/read-sweep.json`. An answer that decodes is not yet an answer that was read: see the next point. Record the same for every write you make later, in the update check and when a recipe or a script runs: whether the SDK decoded the answer.
2. **Read whole, not only decoded.** An SDK can accept an answer and lose most of it: a union takes the first alternative that fits, so a loose one hides the full one, with status 200 and no error. For each answer of the sweep, compare the names of the fields in the raw body (read in the client's `fetch`) with what the typed result gives. Count, per operation, the objects that came back as a partial or unknown model although the raw answer held the full one, and the fields that a model declares and the typed result lacks: each is a fault. List the fields no model declares separately. Leave out maps with free keys (metadata, custom fields); any other is a fault only when a recipe or a script needs it. Choose objects that vary: an optional field empty and filled, a date with and without a time, each kind of a union the account holds.
3. **Real refusals.** The sweep sees successes only, and the declared shape of an error can be wrong. For each group of operations that declares its own error body (the token endpoint is often one), cause one refusal that cannot change anything: a made-up credential, code or id, on a read or on a call that the made-up value makes impossible. The script for this is separate from the sweep, calls the same host only, and sends each such call once, because repeated bad logins can lock an account. The SDK must read the code the app acts on, such as the one that says a user has to connect again. Save the status, the names of the fields and the error code, and no other value.
4. **Past events.** When the API can list past events, notifications or deliveries, pass every one through the SDK's event parser and count, per event type, how many are recognised. Simulated events are not enough: they can pass where real ones fail.
5. **Updates and actions.** For each kind of object a recipe or a script changes, and for each operation `facts` named, call the operation once through the SDK with only its required fields and one field changed, read the object before and after, and compare every other field. A field that changed without being sent, or a call the provider refuses for a field you did not send, is a fault of the definition. Call an action once in every state its description says it works in. To tell who changed a field, send the same call again with the defaulted field removed from the request (in the client's `fetch`): when it still changes, the provider does it, and that is a rule of the operation and not a fault. Keep the names of the fields, not their values.
6. **Values that come back changed.** For each kind of text or value a recipe writes (so again once the recipes exist), write one test object with awkward content and compare what a read returns, character by character: a line break of each kind (`\n`, `\r\n`, and the characters U+2028 and U+000B that a paste from a word processor can hold), a tab, spaces at both ends, an emoji, quotes, `<` and `&`, an empty value, and the longest text allowed. Leave out what the operation cannot take, and use only objects the check may change. A difference is a record, of item 6.1 when it holds for the whole API and otherwise of item 13.1 with the operation in `scope`: what the provider drops or changes, and what the app does before it writes. A field the docs do not mention is the one to look at. Read one object of each kind with an unusual id too, when the account has one.
7. **Every option on every variant.** Where the app lets somebody choose a variant that can change what a call accepts (a model, a plan, a type of object), send each optional field the recipes use to every variant the app will offer, once. Send one variant that the provider has removed, or a made-up one, too. A variant that refuses a field is a record of item 13.1: the code, how to tell it from another refusal with the same code, and what the app sends instead. When these calls cost money, use the smallest input and ask whoever pays first.
8. Note which operations could not be checked, and why, in three lists: the key lacks the permission (401 or 403), the sandbox does not offer the operation, the account holds no object of that kind. The report names them, and the first list is a request to the user for a wider key.

A response, an error or an event the SDK cannot read, or reads only in part, is a fault of the definition. The exception is a definition that already agrees with what the provider sends: leave it as it is, leave out the recipe step or the code the fault breaks, and name the fault in the report, for APIMatic.

## When the definition is wrong

The fault is fixed in the definition. Do not record it as a fact, and do not write code around it: an agent that uses the plugin should never meet it.

**What counts as evidence:** a sandbox call, the definition's own example, or a page of the provider's docs. One of them must show the right value.

1. Save the evidence under `guide-work/live/`, and add the fault to `guide-work/spec-fixes.md`: the place in the definition, what it says, what shows the right value, and the smallest change that makes them agree.
2. Show the user the list once, at the end of the step you are in, and ask whether to make the changes in `src/spec/`. Change only what the evidence shows; never tidy the definition otherwise.
3. With a yes:
   - Try the change in a copy of the project first (`apimatic plugin generate --input <the copy>`), and never change `src/spec/` or `plugin/` while a subagent is reading them.
   - Run `apimatic api validate` before and after. The definition need not validate cleanly; the change must add no new kind of error.
   - Make the change in `src/spec/`, run `apimatic plugin generate --force` so the plugin's SDK follows, then `guide.mjs facts`.
   - Run the check that showed the fault again, and keep its result beside the first as the proof.
   - Run `guide.mjs quotes` (a `spec` quote may have moved), type-check and test the code again, and run `assemble` again. `guide.mjs codecheck` and `guide.mjs blind` say what became stale.
   - The SDK is generated on APIMatic's servers, and two generations from one definition can differ. After the last generation, compare the SDK in the plugin with the one you tested (`diff -r`); when a file differs, run the event check, the type-check and the tests again on the SDK the plugin now holds.
   - If the SDK is also published as a package, tell the user it must be published again. Do not publish it yourself.
4. With a no: leave out the recipe step or the code the fault breaks, keep the entry in `spec-fixes.md` marked as declined, and name it in the report.

Faults seen often, and the change that fits:

| What the check shows | Change in the definition |
|---|---|
| A field declared required is absent from real responses or events | Not required |
| A field declared as never null comes back null | Allow null |
| An update of one field changes others, and the update's body declares defaults | Remove the defaults from the update's schema |
| A list filter declared to take several values uses only the first | Declare one value |
| Every webhook lists all event names in the field that names the event | Each webhook keeps only its own name |
| Several servers, and the SDK has no setting for the environment | Declare the environments with APIMatic's server configuration extension (`x-server-configuration` under `info`) |
| A filter is written as `name[operator]=value`, and the definition has one plain parameter | One parameter per operator the docs name |
| A header or parameter is named differently from what the API accepts | Rename it |
| An upload is refused, and the file's part is declared as an object | A string with `format: binary` |
| A field takes a date with or without a time, and is declared as a date only | A form that accepts both |
| Real error bodies have other fields than the declared ones | Declare the fields the provider sends, for those operations and statuses only |

Keep `guide-work/spec-fixes.md`: the same changes have to reach the provider's own copy of the definition.
