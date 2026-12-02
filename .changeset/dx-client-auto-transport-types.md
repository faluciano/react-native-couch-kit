---
"@couch-kit/client": minor
"@couch-kit/display": patch
---

- New `ConnectableAutoTransport` type: a `createAutoTransport()` result once `kind: "none"` is ruled out, for a prop that receives the transport.
- `createAutoTransport` options and `useGameClient`'s `createTransport` accept `undefined` under `exactOptionalPropertyTypes`, so `relayUrl: import.meta.env.VITE_RELAY_URL` and `createTransport: transport.createTransport` typecheck in a strict project (such as the one `couch-kit init` scaffolds).
- A missing or empty relay `url` now throws `relay url is required (is VITE_RELAY_URL … set at build time?)` from `createRelayTransport`, `relayRoomUrl` and `new RelayDisplayHost`, instead of `undefined is not an object (evaluating 'url.replace')`.
- The READMEs now lead with `createAutoTransport` and warn that a relay-only controller bundled into the TV app cannot join the TV.
