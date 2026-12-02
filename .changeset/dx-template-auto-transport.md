---
"@couch-kit/cli": minor
---

**CLI improvements:**

- `couch-kit init` scaffolds a controller that picks its transport with `createAutoTransport`, so the one build joins the TV over the LAN when the TV serves it and joins through the relay when opened with a room code. It includes a join screen, a message for a build with no relay URL, and the reason a room refused the phone. The old template was LAN-only. The scaffold also gets `src/vite-env.d.ts`, so `import.meta.env.VITE_RELAY_URL` typechecks.
- `replay` accepts a reducer exported as `gameReducer` (what `init` scaffolds), and when it finds none it lists what the module does export.
- `bundle` says when the controller source directory is missing and to pass `--source`, instead of "skipping build" followed by "Build output not found".
- `simulate` explains a failed connection (is the host running; port is HTTP + 2; path `/ws`) instead of printing the raw error event.
