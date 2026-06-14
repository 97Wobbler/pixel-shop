# Todo

Short-lived task queue. Promote durable roadmap changes to `docs/plan.md`.

- [x] Pick the initial app stack and record the decision.
- [x] Decide the first canvas implementation strategy.
- [x] Define the initial document-model TypeScript types.
- [ ] Define command-history interfaces before writing mutating tools.
- [ ] Write a minimal spike for PNG import and PNG/WebP export.
- [ ] Draft `.pxshop` package structure after the layer model is concrete.
- [x] Add validation notes once the first implementation exists.

## Validation Notes

- 2026-06-14: `npm run build` passes.
- 2026-06-14: `curl -I http://127.0.0.1:5174/` returns `200 OK` while
  the dev server is running.
- 2026-06-14: Browser plugin visual verification was attempted, but this
  session had no available `iab` browser instance.
