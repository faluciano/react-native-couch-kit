---
"@couch-kit/host": patch
"@couch-kit/devtools": patch
---

Housekeeping: the host README imports the bundle manifest by its real name (`www-manifest.json`), says `wsPort` defaults to the HTTP port + 2, and drops a stale claim about frame lengths. Removed an unused internal module from the host and an unused tap counter (with its timer) from `DebugOverlay`.
