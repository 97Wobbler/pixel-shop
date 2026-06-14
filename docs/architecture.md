# Architecture

This repository is currently docs-first. The application architecture below is
the intended direction for implementation.

## Structure

```text
.
├── AGENTS.md
└── docs/
    ├── architecture.md
    ├── decisions.md
    ├── ideas.md
    ├── ontology.md
    ├── plan.md
    ├── todo.md
    ├── vision.md
    ├── workflows.md
    └── workbench/
```

## Intended Runtime Shape

- Browser-first local app for the initial implementation.
- Keep the core editor compatible with future desktop packaging, likely through
  a web-to-desktop wrapper such as Tauri.
- Desktop target order is macOS first, then Windows.
- Core editing must not require a backend service.

## Major Components

- Document model: canvas size, layers, groups, masks, clipping relationships,
  adjustment layers, selection state, used colors, and document metadata.
- Pixel storage: RGBA layer buffers. Palette operations use RGB semantics and
  ignore alpha except fully transparent pixels.
- Rendering and compositing: layer stack evaluation, visibility, opacity,
  normal/multiply/screen/overlay blend modes, masks, clipping, adjustment
  layers, checkerboard transparency, zoom, pan, and optional pixel grid.
- Tool engine: hard pencil, eraser, eyedropper, mixing eyedropper, paint bucket,
  rectangular selection, magic-wand selection, move, copy, paste, invert
  selection, expand selection, and contract selection.
- Command history: every editing operation should be expressed as a command that
  can undo and redo. Preview-only adjustment changes should not create history
  entries until the user commits them.
- Image processing: hue/saturation, brightness/contrast, posterize, indexed
  color, quantization, and dithering. These should support preview-before-apply
  and later adjustment-layer execution.
- Project I/O: a versioned project package, expected to contain a manifest and
  layer image assets. Exact extension and serialization details remain open, but
  the format must be migration-friendly.
- UI shell: Photoshop-like layout with left tools, top tool options, central
  canvas, and right-side panels. Early layout can be fixed; later versions can
  add tabs, collapsible panels, docking, and workspaces.
- Tile tools: later tile-focused view for 32x32 grid display, tile repeat
  preview, and seam checking.

## Boundaries

- Do not mutate document pixels outside the command/history system.
- Keep transient previews separate from committed document state.
- Keep document data and UI panel layout separate so panel docking can be added
  later without changing file semantics.
- Keep color-reduction algorithms behind a processing boundary so the first
  implementation can start simple and improve without changing tool workflows.
- Keep project files distinct from export files. Project files preserve editing
  state; PNG/WebP exports preserve rendered output.
- Treat reports in `docs/workbench/` as evidence only until promoted by
  `docs/vision.md`, `docs/plan.md`, `docs/architecture.md`, or
  `docs/decisions.md`.

## Operational Notes

- Common asset sizes are 32x32 icons, 32x32 tile sheets, occasional 48x64
  character work, and variable-size illustration/background work.
- Pixel-perfect editing matters most at zoomed-in sizes. Zoomed-out display may
  use smoother previews when that improves readability.
- Grid display is optional and should be toggleable.
- Transparent backgrounds need a checkerboard display.
