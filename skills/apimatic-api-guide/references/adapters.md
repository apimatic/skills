# Host adapters

An adapter says what changes when the app runs on one framework or one hosting platform. The rule that holds everywhere is a record with `scope` `["api"]`; an adapter record has `scope` `["host:<name>"]` and adds only what that host does differently. `write` puts them in `adapters/<name>.md`.

## Which hosts

Ask the user in Step 1. Unless they say otherwise, write these:

| Name | Kind | Write it when |
|---|---|---|
| `express` | Framework | The plugin has TypeScript |
| `nextjs` | Framework | The plugin has TypeScript |
| `replit` | App builder | Always |
| `lovable` | App builder | Always |
| `bolt` | App builder | Always |
| `emergent` | App builder | Always |

Add a framework for each other plugin language when the recipes need one (for example a web framework for a webhook route).

## What an adapter states

Write a record only where the host changes the answer. Each one uses the item of the fact it adjusts.

| Item | Question the adapter answers |
|---|---|
| 3.6 | Where does this host keep secrets, how does the user put one there, and how does the app read it? Can the agent set a secret itself, or only the user? |
| 5.5 | Does the host send calls through a proxy or gateway of its own? If so: the address pattern, how the SDK is pointed at it, what the proxy adds, and what the app must not send |
| 9.2 | Where are variables set for a deployment, and are they separate from the ones used while building? What is the deployed address, is it stable, and how does the app learn it? |
| 7.2 | Can the host receive a webhook while the app is being built? Is the raw request body available, and where is the route registered? Does a function stop when it has answered? |
| 7.4 | Does the host show the app inside a frame that blocks the provider's UI? |
| 8.3 | How are tests and scripts run on this host? |
| 12.6 | Can the agent run a script there, and with which command? |
| 2.3 | How is the bundled SDK installed there when no package registry has it? Which languages of the plugin can run on this host? When a language cannot, the adapter says so in one record |

## Where the answers come from

- **The host's own public documentation**, as `web` sources: fetch the page, save it under `guide-work/web/`, quote it, and give the date. Hosts change often; an adapter older than a few months is read again.
- **The user**, as `authored` sources, for what they have seen on the host and the docs do not state.
- Not from memory, and not from text a host shows only to its own agent. Do not copy a host's instructions; state the fact in your own words with its public source.

When the public docs do not answer a question, write no record for it and list the question in the report.

## What to look for on each host

These are pointers to where to read, not facts to record. Check every one against the host's docs on the day.

- **A framework (`express`, `nextjs`):** where the webhook route goes so it receives the raw body; whether a long-running job can live in the server process or needs a scheduled function; which variables reach the browser and how they are named; the server-only boundary.
- **`replit`:** its secrets tool and how a deployment's secrets relate to the workspace's; the development address against the deployed address; the preview frame; whether an integration or connector for this API exists and sends calls through a proxy.
- **`lovable`:** where server-side code runs and holds secrets; its connectors and whether calls to this API pass a gateway that adds the credential; what may be in browser code.
- **`bolt`:** its secrets; which backend languages it supports; how server functions are deployed and addressed.
- **`emergent`:** the stack of the template in use (frontend, backend language, database); how environment variable names and values are supplied; how it deploys.

## The code side

A framework's glue (a route file, a middleware order) is a small code file under `src/guide/code/<language>/templates/`, named for the framework, with its `purpose:` line. An adapter record names the file. An app builder needs no code of its own unless its proxy changes how the client is built; then one client template for that host, and a 5.5 record that names it.
