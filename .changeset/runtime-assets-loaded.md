---
"@couch-kit/runtime": minor
---

New `onPlayerAssetsLoaded(playerId)` config callback, fired each time a joined player's controller reports `ASSETS_LOADED` (it may report again after a reconnect). Errors it throws are contained and reported through `onError`. Messages from connections that have not joined, or whose session was taken over, are ignored.
