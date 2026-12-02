---
"@couch-kit/core": patch
---

`applyMiddleware` no longer swallows errors thrown by the reducer (or further down the chain). They used to be caught by each middleware's error boundary, logged as "Middleware N threw", and the action reported as applied. They now propagate, so the runtime reports them through `onError` and `ACTION_FAILED`. A middleware that throws on its own is still logged and skipped as before, and a middleware can still catch a downstream error itself.
