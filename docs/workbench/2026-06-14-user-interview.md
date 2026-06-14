# 2026-06-14 User Interview

Status: evidence. Promoted decisions live in `docs/decisions.md`, product scope
lives in `docs/vision.md`, and the roadmap lives in `docs/plan.md`.

## Background

The user previously used Photoshop for pixel-art work but cancelled the
subscription because the full product is too expensive for occasional use. The
goal is a lightweight personal tool that keeps only the useful Photoshop-like
parts and adds pixel-art-specific workflows over time.

The user does not want a simple Aseprite clone. The reason is primarily the
Photoshop layer, mask, and adjustment-layer workflow. The user also relies on
some image-processing operations that are not only direct pixel placement:
posterization, indexed color, dithering, and basic color adjustments.

## Work Profile

- Main starting points:
  - Draw directly on a blank pixel canvas.
  - Modify existing PNG pixel art.
  - Occasionally paint tonal form with brush/airbrush-like methods and then
    reduce colors.
  - Occasionally edit tile sheets or sprite sheets.
- Common assets:
  - 32x32 icons.
  - Sheets of 32x32 tiles.
  - Occasional 48x64 character work.
  - Variable-size background or illustration work.

## Frequently Used Photoshop Features

- Very frequent:
  - Pencil-like hard drawing.
  - Eraser with non-anti-aliased behavior.
  - Eyedropper, often through temporary Alt/Option sampling.
  - Paint bucket with exact or tolerance-based fill.
  - Selections, movement, copy, cut, paste, invert, expand, and contract.
  - Layers, opacity, blend modes, groups, clipping masks, layer masks.
  - Hue/saturation and brightness/contrast.
  - Posterize, indexed color, and dithering.
- Occasional:
  - Brush or airbrush for tonal preparation.
  - Blur or Gaussian blur before pixelization/color reduction.
  - Noise-like operations to produce evenly distributed pixel texture.
- Low priority or excluded early:
  - Sharpen.
  - Flow and pressure-sensitive painting.
  - Smart objects.
  - Animation tooling.

## Color And Palette Findings

The user does not normally start from a fixed palette. The usual workflow is to
draw with clearly different base colors, then create intermediate colors while
working. A common manual technique is to sample a nearby color, paint it at
partial opacity over the current color, and sample the result.

This suggests a core feature: the mixing eyedropper. It samples a visible color
and blends it into the current color instead of replacing the current color.
Important strengths are 50% for midpoint creation and 10% for subtle drift.

The used-color palette should be generated from the current image and displayed
in a useful visual order. A possible model is hue families by row and
value/chroma progression by column. The exact organization remains open.

Palette color replacement is useful: if the user edits a used-color entry, the
matching document pixels should be replaceable. External palette mapping is
interesting but deferred.

Alpha should not be a palette-management axis. Layers can contain RGBA pixels,
but the used-color palette should treat colors by RGB, excluding fully
transparent pixels.

## Layer And Adjustment Model

The user expects a Photoshop-like layer model:

- Add, delete, rename, reorder, show/hide layers.
- Layer opacity.
- Merge layers and flatten image.
- Groups.
- Blend modes: normal, multiply, screen, overlay.
- Clipping masks.
- Layer masks.

Adjustment layers should affect all visible layers beneath them by default.
They should also support clipping to the immediately below layer or group.

Layer masks should support grayscale opacity, direct painting, selection-to-mask
creation, show/disable/delete controls.

## MVP Split

True MVP:

- New document.
- PNG import and PNG/WebP export.
- Hard pencil, eraser, eyedropper, paint bucket.
- Rectangle and magic-wand selection.
- Selection movement, copy, cut, paste, invert, expand, and contract.
- Undo/redo and history panel.
- Basic layers, groups, blend modes, clipping masks, and layer masks, staged as
  needed.

First usable release:

- Project file save/load.
- Used-color palette.
- Palette color replacement.
- Mixing eyedropper.
- Hue/saturation, brightness/contrast, posterize.
- Indexed color / color-count limiting.
- Dithering.
- Preview-before-apply.
- Adjustment layers.

## UI Direction

Use a Photoshop-like base layout:

- Left toolbar.
- Top tool options.
- Central canvas.
- Right-side panels for layers, color, used-color palette, history, navigator,
  and info.

Early UI can be fixed. First usable versions should add tabs and collapsible
sections. Dockable panels and workspace modes can come later.

Tile tools should probably be a dedicated view or tool set rather than a
permanent default panel.

## Planned Implementation Order

1. Canvas, file import/export, and basic tools.
2. Undo/redo and history.
3. Selection tools.
4. Layer system.
5. Project files and palette tools.
6. Color adjustment.
7. Indexed color and dithering.

## Open Questions

- Initial app stack and rendering approach.
- Exact project-file extension and package contents.
- Exact used-color palette layout algorithm.
- How much of layer masks and clipping masks must ship in the first runnable
  MVP versus the first usable release.
- Whether WebP import is required together with WebP export or only export.
