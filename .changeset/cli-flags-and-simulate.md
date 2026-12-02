---
"@couch-kit/cli": patch
---

**CLI improvements:**

- `couch-kit bundle --force` works. The top-level command did not declare `--force`, so the flag the safety check tells you to pass failed with "unknown option".
- `couch-kit dev --no-host` works, and `--host` is no longer advertised. The top-level command declared the wrong flag, so both failed with "unknown option". A test now checks every option of every command is accepted by the top-level program.
- `dev` prints the port Vite actually bound when the requested one was busy, and skips the LAN URL under `--no-host`.
- `simulate` rejects a non-numeric `--count` or `--interval` (which used to spin bots at ~1ms or hang), and exits when every bot has disconnected instead of idling forever — with code 1 if none ever connected.
- README: the bundle manifest is `www-manifest.json`, and `replay` documents that Node needs explicit `.ts` extensions in the reducer's imports (or use `bunx --bun`).
