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
- [x] Add continuous pencil and eraser drag strokes with one history command per
  completed stroke.
- [x] Add wheel zoom over the canvas stage.
- [x] Add basic layer add, select, delete, and show/hide controls.
- [x] Add visible current color control and used-color swatch selection.
- [x] Move transparency checkerboard inside the canvas and adjust grid/stage
  styling so bucket fills do not appear to leave an unfilled border.
- [x] Add Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z undo/redo shortcuts.
- [x] Add Shift-drag straight-line strokes for pixel stroke tools.

## Next Short Queue

- [ ] Add pan.
- [ ] Implement rectangle and magic-wand selections.
- [ ] Add remaining active-layer operations: reorder, rename, opacity editing,
  merge, and flatten.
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
- 2026-06-15: `npm run test -- --run` passes after the usability-feedback
  tranche.
- 2026-06-15: `npm run build` passes after the usability-feedback tranche.
- 2026-06-15: `curl -I http://127.0.0.1:5174/` returned `200 OK` in a local
  server check during the usability-feedback tranche.
- 2026-06-15: `http://127.0.0.1:5175/` is served by this repository's Vite
  process and returned `200 OK` after the usability-feedback tranche.
- 2026-06-15: `npm run test -- --run` passes after adding undo/redo keyboard
  shortcuts and Shift-drag straight-line stroke support.
- 2026-06-15: `npm run build` passes after adding undo/redo keyboard shortcuts
  and Shift-drag straight-line stroke support.
- 2026-06-15: `npm run test -- --run` passes after moving undo/redo shortcuts
  to captured keydown plus browser history `beforeinput` handling.
- 2026-06-15: `npm run build` passes after moving undo/redo shortcuts to
  captured keydown plus browser history `beforeinput` handling.
- 2026-06-15: `npm run test -- --run` passes after stabilizing stroke commit
  against the base document and finalizing lost pointer capture as stroke end.
- 2026-06-15: `npm run build` passes after stabilizing stroke commit against
  the base document and finalizing lost pointer capture as stroke end.

## Known Validation Gaps

- 2026-06-14: Browser plugin visual verification was attempted, but this
  session had no available `iab` browser instance.
- 2026-06-15: In-app Browser visual verification was still unavailable in this
  session, so drag drawing, layer controls, wheel zoom, current color, swatches,
  and grid boundary changes still need browser/manual verification.
- Browser coverage is still needed for drawing tools, import/export, zoom/grid,
  and history panel behavior.
