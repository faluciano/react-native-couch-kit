---
"@couch-kit/runtime": minor
---

Runtime fixes from an improvements pass:

- A JOIN whose reply fails (for example, a `project` that throws for the new player) is now rolled back like a disconnect, so the client's retry reconnects instead of getting `ALREADY_JOINED`.
- When a second connection joins with the same secret, the old connection stops receiving state updates and can JOIN again to take its session back. Before, it kept receiving state but could neither act nor rejoin.
- The host now stamps `timestamp: Date.now()` on every player action, alongside `playerId`. A client-supplied `timestamp` is overwritten, so a game can trust it to order actions.
- `updateConfig` applies a new `reducer` instead of silently keeping the original, so Fast Refresh edits and reducers that close over props take effect.
- `stop()` calls `onPlayerLeft` for each player it marks disconnected, and drops queued actions.
- Removed the write-only `assetsLoaded` bookkeeping.
