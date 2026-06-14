# Vision

## Purpose

- Pixel Shop is a lightweight, personal pixel-art editor for a
  Photoshop-shaped workflow.
- It is for a user who mostly edits pixel art directly or modifies existing
  PNG assets, but occasionally uses tonal painting, posterization, indexed
  color, and dithering to arrive at pixel-art results.
- The tool should stay small enough to evolve around the user's actual habits
  instead of becoming a general Photoshop clone.

## Primary Workflows

- Draw or edit 32x32 icons and 32x32 tile-sheet assets with crisp pixel tools.
- Modify existing PNG artwork with pencil, eraser, eyedropper, fill, selection,
  layer, and history operations.
- Use Photoshop-like layers, groups, masks, clipping, blend modes, and
  adjustment layers where they directly support pixel-art production.
- Experiment with color reduction: hue/saturation, brightness/contrast,
  posterization, indexed color, and dithering.
- Inspect tile assets with tile grids, repeat previews, and seam checks in a
  later tile-focused view.

## Product Shape

- Start as a browser-based local app.
- Keep the architecture compatible with a later desktop wrapper.
- Target desktop packaging in this order: macOS first, Windows later.
- Favor local files and project files over cloud storage or accounts.

## Non-Goals

- Do not replace all of Photoshop.
- Do not prioritize PSD compatibility unless a future decision explicitly adds
  it.
- Do not make animation an early product pillar. Sprite-sheet animation can be a
  later expansion.
- Do not build flow, pressure sensitivity, anti-aliased brushes, or airbrushes
  into the first MVP.
- Do not build smart-object-style source preservation.
- Do not require a backend service for core editing.

## Success Signals

- The true MVP can create/open PNG artwork, edit pixels, use selections, manage
  basic layers, undo/redo changes, and export PNG/WebP.
- The first usable release can preserve project state, show and edit used
  colors, support a mixing eyedropper, and preview/apply the core color
  reduction operations.
- Pixel rendering stays crisp while still allowing readable zoomed-out previews.
- The tool feels familiar to a Photoshop user for core shortcuts, layers,
  selections, history, and panels.
- New specialized features can be added without rewriting the document model,
  history model, or rendering pipeline.
