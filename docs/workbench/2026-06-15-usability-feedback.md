# 2026-06-15 Usability Feedback

Status: evidence note. This file records observed feedback and this tranche's
response; it is not live roadmap policy unless promoted to the routed docs.

## Reported Issues

- Pencil and eraser only affected the initial clicked pixel; dragging did not
  draw or erase a stroke.
- Layer add did not work from the layer panel.
- Mouse wheel zoom did not change the canvas zoom level.
- Paint bucket fill appeared to leave a border, suggesting a mismatch between
  the visible canvas boundary and document pixels.
- Eyedropper sampling did not appear to work, because current color state was
  not visible enough.

## Fixed In This Tranche

- Added continuous hard-pixel stroke interpolation for pencil and eraser,
  including pointer move, end, cancel, and lost-capture handling.
- Added wheel zoom over the stage, reusing the supported zoom levels and keeping
  the zoom selector synchronized.
- Wired basic layer operations: add, select, delete active layer, and toggle
  layer visibility through command history where they mutate the document.
- Added a visible current color control and used-color swatch selection so
  eyedropper and swatches visibly update the active color.
- Disabled unavailable selection and move tools in the left rail instead of
  letting them behave like broken active tools.
- Moved checkerboard transparency into the canvas, removed the checkerboard
  from stage padding, and changed grid drawing to internal pixel boundaries so
  the outer grid edge no longer reads as unfilled document pixels.

## Deferred

- Rectangle selection, magic-wand selection, move, copy, paste, invert,
  expand, and contract remain pending.
- Advanced layer operations such as rename, reorder, opacity editing, merge,
  flatten, groups, masks, and blend-mode editing remain pending.
- Pan remains pending.
- Browser visual verification still needs a working in-app Browser instance.

## Validation Evidence

- `npm run test -- --run` passed throughout the tranche.
- `npm run build` passed throughout the tranche.
- A local server header check returned `200 OK` for a running dev server, but
  in-app Browser visual verification was unavailable in this session.
