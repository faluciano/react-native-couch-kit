---
"@couch-kit/client": minor
---

Connection health, joins, clock sync and asset reporting:

- When the page resumes and the connection still looks open, the client sends a PING and drops the connection if nothing comes back within `livenessTimeoutMs` (default 5000, `0` disables). Phones that slept on a dead socket no longer show "connected" forever.
- A connection that has not been welcomed within `handshakeTimeoutMs` (default 10000, `0` disables) is dropped and retried. This covers a socket stuck connecting and a relay that never confirms the join.
- A `JOIN_FAILED` from the host is retried with the usual backoff. The retry budget now resets once a join succeeds, not when the socket opens.
- `playerId` is cleared on a terminal close and when the target (`url`, `wsPort`, `connectionKey`) changes. It is kept across transient drops.
- Clock sync takes the offset from the fastest round trip among the last 8 samples, not the latest one, and is seeded from `WELCOME.serverTime` until the first PONG, so `getServerTime()` is roughly right even with `timeSync: false`. `useServerTime` also returns `seedServerTime`.
- New `reportAssetsLoaded()` from `useGameClient`. It sends `ASSETS_LOADED` once joined and again after every reconnect; the host receives it through the runtime's `onPlayerAssetsLoaded`. `usePreload(assets, client.reportAssetsLoaded)` wires it up. `usePreload`'s second parameter is now called `onLoaded`; existing callers still type-check.
