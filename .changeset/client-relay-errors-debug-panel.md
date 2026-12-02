---
"@couch-kit/client": minor
---

- The relay transport no longer ends the session on every relay `ERROR`. Once a room is joined, errors about a single frame (`MESSAGE_TOO_LARGE`, `MALFORMED`, `NOT_IN_ROOM`, ...) leave the socket open and are reported through the new optional `onRelayError(code, message)` option. Before, one oversized action closed the session with 1008, which the client never retries. `ROOM_NOT_FOUND` and `RATE_LIMITED` still end it, as does any error before `ROOM_JOINED`.
- `useDebugPanel`'s `enabled` option is now optional and defaults to `true`, so `useDebugPanel(client)` — the documented usage — compiles and captures. The docs now say actions are recorded only through `logAction`.
