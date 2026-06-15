# Architecture

This repository is currently docs-first. The application architecture below is
the intended direction for implementation.

## Structure

```text
.
├── AGENTS.md
├── index.html
├── package.json
├── package-lock.json
├── src/
│   ├── App.tsx
│   ├── components/
│   │   └── PixelCanvas.tsx
│   ├── editor/
│   │   ├── colorSampling.ts
│   │   ├── coordinates.ts
│   │   ├── document.ts
│   │   ├── exportImage.ts
│   │   ├── floodFill.ts
│   │   ├── history.ts
│   │   ├── importImage.ts
│   │   ├── layerCommands.ts
│   │   ├── pixelCommands.ts
│   │   ├── render.ts
│   │   ├── sampleDocument.ts
│   │   ├── state.ts
│   │   ├── stroke.ts
│   │   └── zoom.ts
│   ├── main.tsx
│   ├── styles.css
│   └── vite-env.d.ts
├── tsconfig.json
├── vite.config.ts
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
- Current scaffold is a root Vite + React + TypeScript app.
- Keep the core editor compatible with future desktop packaging, likely through
  a web-to-desktop wrapper such as Tauri.
- Desktop target order is macOS first, then Windows.
- Core editing must not require a backend service.

## Current Implementation

- React owns the fixed editor shell: left tool rail, top options, central
  canvas stage, and right panels.
- `src/editor/document.ts` defines the initial TypeScript document model:
  document metadata, RGBA pixel layers, groups, blend modes, rectangular
  selection state, tool IDs, and used-color extraction.
- `src/editor/state.ts` defines the implemented React editor state shape:
  active `PixelDocument`, active tool, current RGB color, zoom, grid and
  selection preview toggles, and an `EditorHistory` instance.
- `src/editor/history.ts` defines the implemented generic command-history
  module: labeled commands with apply/undo/redo effects, undo and redo stacks,
  execute/undo/redo transitions, and stack availability checks.
- `src/editor/render.ts` composites visible pixel layers into a flat
  `Uint8ClampedArray` using normal, multiply, screen, and overlay blend modes.
- `src/editor/coordinates.ts` defines the coordinate helper
  `clientToDocumentPixel`, which converts canvas client coordinates into
  bounded integer document pixels.
- `src/editor/pixelCommands.ts` defines the pixel command helper: active-layer
  `PixelPatch` creation, history command creation, immutable patch application,
  and before/after values for undo and redo.
- `src/editor/colorSampling.ts` defines color sampling helpers:
  `sampleDocumentColor` and `sampleRenderedPixelColor` sample RGB from rendered
  pixels and ignore out-of-bounds or fully transparent pixels.
- `src/editor/floodFill.ts` defines the flood fill helper
  `createActiveLayerFloodFillPatch`, which creates a four-way contiguous
  active-layer `PixelPatch` for paint-bucket fills.
- `src/editor/importImage.ts` defines the implemented local image import helper
  `importImageData`, which converts decoded browser `ImageData` into a new
  single-layer `PixelDocument` with copied RGBA pixel data.
- `src/editor/layerCommands.ts` defines history-compatible layer helpers for
  creating blank pixel layers, deleting the active pixel layer when allowed,
  and toggling pixel layer visibility.
- `src/editor/stroke.ts` defines hard-pixel stroke interpolation for continuous
  pencil and eraser drags, deduplicating document pixels while preserving path
  order. It also provides the coordinate update helper that switches pixel
  strokes between freehand paths and Shift-constrained straight-line drags.
- `src/editor/zoom.ts` defines the supported zoom levels and wheel-step helper
  used by both the selector and stage wheel input.
- `src/editor/exportImage.ts` defines the implemented local image export helper
  `exportDocumentImage`, which renders a `PixelDocument` through
  `renderDocumentPixels` and serializes a temporary Canvas 2D surface to
  PNG/WebP. Because export reads committed document pixels rather than the
  interactive `PixelCanvas`, exported images exclude UI overlays such as the
  grid and selection preview.
- `src/components/PixelCanvas.tsx` converts rendered pixels into Canvas 2D
  `ImageData`, draws a UI-only checkerboard behind transparent document pixels,
  scales with image smoothing disabled, and overlays selection and internal
  grid previews. It routes pointer down, move, end, cancel, and lost-capture
  events through `clientToDocumentPixel`; lost capture finalizes a stroke with
  the last known document pixel instead of rolling back a visible preview.
- `src/editor/sampleDocument.ts` provides a deterministic 32x32 sample document
  until new/open document flows exist.
- `src/App.tsx` owns the current `EditorState`, applies direct UI-only updates
  for available tool, zoom, grid, selection-preview, active-layer selection, and
  current-color controls, routes toolbar and captured Ctrl/Cmd+Z or
  Ctrl/Cmd+Shift+Z undo/redo through `src/editor/history.ts`, uses
  `sampleDocumentColor` for the eyedropper, and routes pencil, eraser, bucket,
  add-layer, delete-layer, and visibility mutations through history-backed
  commands. It also catches browser `beforeinput` history undo/redo events for
  the editor surface. It owns local PNG file actions: selected PNG files are
  decoded to `ImageData` and passed to `importImageData`, while PNG downloads
  are created through `exportDocumentImage`.
- Selection and move tools remain pending and are disabled in the left tool rail
  instead of acting like active no-op tools. Implemented layer basics are add,
  active-layer selection, delete active layer, and show/hide. Layer rename,
  reorder, opacity editing, merge, flatten, groups, masks, and blend-mode editing
  remain pending. Document mutations must enter through command-history commands
  rather than direct `PixelDocument` writes from UI event handlers; whole-document
  image import creates a replacement document and resets editor history.

## Major Components

- Document model: canvas size, layers, groups, masks, clipping relationships,
  adjustment layers, selection state, used colors, and document metadata.
- Pixel storage: RGBA layer buffers. Palette operations use RGB semantics and
  ignore alpha except fully transparent pixels.
- Rendering and compositing: layer stack evaluation, visibility, opacity,
  normal/multiply/screen/overlay blend modes, masks, clipping, adjustment
  layers, checkerboard transparency, zoom, pan, and optional pixel grid.
- Tool engine: implemented helper path covers canvas coordinate conversion,
  continuous hard-pixel pencil and eraser strokes, rendered-color eyedropper
  sampling, active-layer paint-bucket flood fill, Shift-constrained straight-line
  pixel strokes, and current-color updates from the color input or used-color
  swatches. Mixing eyedropper, rectangular
  selection, magic-wand selection, move, copy, paste, invert selection, expand
  selection, and contract selection remain pending.
- Command history: implemented in `src/editor/history.ts` as a generic command
  stack. Commands carry apply, undo, and redo effects, and execution clears the
  redo stack while undo/redo move commands between stacks.
- Image processing: hue/saturation, brightness/contrast, posterize, indexed
  color, quantization, and dithering. These should support preview-before-apply
  and later adjustment-layer execution.
- Local image I/O: implemented import opens a PNG as a new single-layer document
  from decoded `ImageData`; implemented export writes flattened rendered output
  through `exportDocumentImage`. Exported PNG/WebP images preserve rendered
  document output only and exclude editor UI overlays.
- Project I/O: project file save/load remains pending. A future versioned
  project package is expected to contain a manifest and layer image assets.
  Exact extension and serialization details remain open, but the format must be
  migration-friendly.
- UI shell: Photoshop-like layout with left tools, top tool options, central
  canvas, and right-side panels. Early layout can be fixed; later versions can
  add tabs, collapsible panels, docking, and workspaces.
- Tile tools: later tile-focused view for 32x32 grid display, tile repeat
  preview, and seam checking.

## Boundaries

- Do not mutate document pixels outside the command/history system. UI-only
  editor state such as active tool, zoom, grid visibility, and selection-preview
  visibility may update directly in `EditorState`; committed `PixelDocument`
  changes must be routed through `src/editor/history.ts` commands.
- Keep transient previews separate from committed document state.
- Keep document data and UI panel layout separate so panel docking can be added
  later without changing file semantics.
- Keep color-reduction algorithms behind a processing boundary so the first
  implementation can start simple and improve without changing tool workflows.
- Keep project files distinct from export files. Future project files preserve
  editing state; current PNG/WebP exports preserve flattened rendered output
  without UI overlays.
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
