# Workflows

Use this file for repeatable procedures. Use `AGENTS.md` for routing and
always-loaded rules.

## Start Work

1. Read `AGENTS.md`.
2. Use its routing table to load the smallest useful docs.
3. Check repository status before editing.
4. Preserve unrelated edits.

## Close Work

1. Run relevant validation.
2. Update docs whose authority changed.
3. Record durable decisions in `docs/decisions.md`.
4. Move exploratory notes into `docs/ideas.md` or leave them in
   `docs/workbench/` with clear status.

## Requirement Promotion

Use this workflow when user interviews or exploratory notes become durable
project direction.

1. Capture the interview or background report in `docs/workbench/`.
2. Promote durable product direction to `docs/vision.md`.
3. Promote shared terminology to `docs/ontology.md`.
4. Promote system shape and boundaries to `docs/architecture.md`.
5. Promote committed implementation order to `docs/plan.md` and short-lived
   next steps to `docs/todo.md`.
6. Record irreversible or important decisions in `docs/decisions.md`.
7. Leave uncommitted possibilities in `docs/ideas.md`.

## Product Implementation Order

The current planned build order is:

1. Canvas, files, and basic tools: new document, PNG import, PNG/WebP export,
   hard pencil, eraser, eyedropper, mixing eyedropper shell, and paint bucket.
2. History: undo/redo, operation-level command grouping, and history panel.
3. Selection tools: rectangle selection, magic wand, move, copy, paste, invert,
   expand, and contract.
4. Layers: add/delete/rename/reorder/show/hide, opacity, merge, flatten, groups,
   blend modes, clipping masks, and layer masks.
5. Project files and palette tools: save/load full editing state, show used
   colors, replace colors, and support 50%/10% mixing eyedropper workflows.
6. Color adjustment: hue/saturation, brightness/contrast, and posterize with
   preview-before-apply.
7. Indexed color and dithering: color-count limits, indexed output, and
   dithering previews.

## App Validation

- Run `npm run build` before closing implementation work.
- Use the local dev server with `npm run dev -- --host 127.0.0.1` for manual
  UI checks.

## Feature Design Checks

Before adding an editor feature, check:

- Does it support the direct pixel-editing, PNG modification, color-reduction,
  or tile-inspection workflows in `docs/vision.md`?
- Does it need command-history integration?
- Does it affect project-file serialization?
- Does it need to work on the active layer, a selection, a group, the layer
  stack below an adjustment layer, or a clipped target?
- Does it need preview state distinct from committed state?
