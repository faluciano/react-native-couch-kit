---
"@couch-kit/core": patch
"@couch-kit/host": patch
"@couch-kit/runtime": patch
---

`createGameReducer` throws `Reducer returned undefined for action "X"` when the game's reducer returns `undefined`, which is what a `switch` with no `default: return state` does. The host keeps the previous state and reports the error through `onError`. Before, the state silently became `undefined` and the first symptom was a crash on `state.players` somewhere else.

Docs: the host README documents `project`, `authorizeAction`, `maxMessageBytes`, `getState`, `subscribeActions` and recording with `useActionRecorder({ source })`, shows `useGameHost<GameState, GameAction>()` (the untyped form did not compile), and gives the dev WebSocket URL with its `/ws` path. The runtime README lists the package's exports.
