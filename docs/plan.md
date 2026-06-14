# Plan

This is the live roadmap and active work queue.

## Current Direction

- Build a browser-first pixel-art editor shaped around the user's Photoshop
  subset: direct pixel editing, selections, layers, history, project files,
  used-color palette workflows, and color reduction.
- Keep the app local-first and compatible with a later desktop wrapper.
- Preserve future room for tile tools, sprite animation, panel docking, and
  workspace modes without making them early requirements.

## Release Targets

### True MVP

- New document.
- PNG import and PNG/WebP export.
- Hard pencil, eraser, eyedropper, paint bucket.
- Rectangle selection, magic-wand selection, move, copy, paste, invert,
  expand, and contract.
- Undo/redo and history panel.
- Basic layers: add, delete, rename, reorder, show/hide, opacity, merge, and
  flatten.
- Layer groups.
- Blend modes: normal, multiply, screen, overlay.
- Clipping masks and layer masks, with implementation staged as needed.

### First Usable Release

- Project file save/load.
- Used-color palette generated from the document.
- Palette color replacement.
- Mixing eyedropper with 50% and 10% blend strengths.
- Hue/saturation and brightness/contrast.
- Posterize.
- Indexed color / color-count limiting.
- Dithering.
- Preview-before-apply for color processing.
- Adjustment layers with below-stack and clipped-target behavior.

### Later Expansion

- Panel tabs, collapse/expand, docking, and workspace modes.
- Tile view: 32x32 grid, repeat preview, seam check, and optional isolated tile
  editing.
- Sprite-sheet view: frame grid, animation preview, onion skin toggle, frame
  duration, and frame-to-sheet import.
- Brush presets and symmetry drawing.
- macOS desktop packaging, then Windows packaging.

## Near Term

| Work item | Status |
|---|---|
| Choose the initial web stack and rendering approach. | Done: Vite + React + TypeScript, Canvas 2D + `ImageData`. |
| Scaffold the browser app. | Done: root Vite app with fixed editor shell. |
| Implement the document model and canvas renderer. | Started: initial TypeScript model, sample document, layer compositing, grid, and selection preview exist. |
| Implement PNG import and PNG/WebP export. | Pending |
| Implement hard pencil, eraser, eyedropper, paint bucket, zoom, pan, grid toggle, and checkerboard. | Pending |
| Implement command history for tool operations. | Pending |
| Implement rectangle and magic-wand selections. | Pending |
| Implement layer stack basics. | Pending |
| Draft the project-file manifest format before implementing save/load. | Pending |
