---
"@couch-kit/host": minor
---

`useGameHost()` now exposes `wsError`: the error that stopped the game (WebSocket) server from starting, such as its port being taken, or `null` once it is listening. Before, only the controller's static server had a status (`serverError`), so a TV could show a working join QR code while every phone failed to connect. `GameWebSocketServer.start()` resolves to that error (or `null`) instead of `void`. `onPlayerAssetsLoaded` from `@couch-kit/runtime` is accepted in the host config.
