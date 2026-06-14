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
│   │   ├── document.ts
│   │   ├── history.ts
│   │   ├── render.ts
│   │   ├── sampleDocument.ts
│   │   └── state.ts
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
- `src/components/PixelCanvas.tsx` converts rendered pixels into Canvas 2D
  `ImageData`, scales with image smoothing disabled, and overlays selection and
  grid previews.
- `src/editor/sampleDocument.ts` provides a deterministic 32x32 sample document
  until new/open document flows exist.
- `src/App.tsx` owns the current `EditorState`, applies direct UI-only updates
  for tool, zoom, grid, and selection-preview controls, and routes undo/redo
  through `src/editor/history.ts`.
- Tool buttons, layer buttons, and export are currently UI shell controls only.
  Document mutations must enter through command-history commands rather than
  direct `PixelDocument` writes from UI event handlers.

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
- Command history: implemented in `src/editor/history.ts` as a generic command
  stack. Commands carry apply, undo, and redo effects, and execution clears the
  redo stack while undo/redo move commands between stacks.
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

- Do not mutate document pixels outside the command/history system. UI-only
  editor state such as active tool, zoom, grid visibility, and selection-preview
  visibility may update directly in `EditorState`; committed `PixelDocument`
  changes must be routed through `src/editor/history.ts` commands.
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
