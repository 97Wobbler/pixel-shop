# Todo

Short-lived task queue. Promote durable roadmap changes to `docs/plan.md`.

## Completed Tranche

- [x] Pick the initial app stack and record the decision.
- [x] Decide the first canvas implementation strategy.
- [x] Define the initial document-model TypeScript types.
- [x] Define command-history interfaces before writing mutating tools.
- [x] Add document factory, active-layer rendering, layer compositing, grid, and
  selection preview plumbing.
- [x] Wire editor state, canvas pointer callbacks, and mutating tool commands.
- [x] Implement hard pencil, eraser, eyedropper, and paint bucket.
- [x] Implement PNG import and PNG/WebP export.
- [x] Add zoom selector, grid toggle, and a basic history command list.

## Next Short Queue

- [ ] Add pan and checkerboard transparency display.
- [ ] Implement rectangle and magic-wand selections.
- [ ] Add active-layer operations: add, delete, reorder, and rename.
- [ ] Expand history panel behavior beyond the basic command list.
- [ ] Draft `.pxshop` package structure before project-file save/load.
- [ ] Stage layer groups, blend modes, and masks after layer basics are stable.

## Validation Notes

- 2026-06-14: `npm run build` passes at implementation checkpoints.
- 2026-06-14: `npm run test -- --run` passes for the command-history boundary
  and existing editor tests.
- 2026-06-14: `npm run test -- --run` passes after adding active-layer pixel
  patch command utilities.
- 2026-06-14: `curl -I http://127.0.0.1:5174/` returns `200 OK` while
  the dev server is running.

## Known Validation Gaps

- 2026-06-14: Browser plugin visual verification was attempted, but this
  session had no available `iab` browser instance.
- Browser coverage is still needed for drawing tools, import/export, zoom/grid,
  and history panel behavior.
