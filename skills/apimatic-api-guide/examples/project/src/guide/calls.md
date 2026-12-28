# Example Billing: Calls

The API version, the base URL and the headers every call needs. Written from records by `guide.mjs write`; each line ends with its evidence, its sources and its id.

## 5.5 Base URL, gateway and auth header

Variant: `direct to the provider`.

- The SDK's server environment selects the host, and no header is needed besides Authorization. *(stated; spec `spec/openapi.yaml`; sdk `sdk/typescript/src/servers.ts`; `5.5.1`)*
