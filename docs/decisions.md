# Decisions

Durable decisions future sessions must not rediscover or silently reverse.

| Date | Decision | Rationale | Source |
|---|---|---|---|
| 2026-06-14 | Build Pixel Shop as a lightweight personal pixel-art editor, not a full Photoshop clone. | The user uses only a subset of Photoshop, but that subset includes Photoshop-like layers, selections, history, and color processing rather than only Aseprite-style pixel drawing. | User interview |
| 2026-06-14 | Start browser-first, then package as a desktop app for macOS, then Windows. | Browser development keeps the first implementation lightweight while preserving a path to installable desktop apps. | User interview |
| 2026-06-14 | Define the true MVP as basic pixel editing, selections, history, and basic layers. | The user said the true MVP corresponds to option C: basic tools plus selections and layers. | User interview |
| 2026-06-14 | Define the first usable release as true MVP plus project files, used-color palette, mixing eyedropper, color adjustment, posterize, indexed color, and dithering. | The user said first real use corresponds to option G and prioritized color-reduction workflows. | User interview |
| 2026-06-14 | Use Photoshop-like adjustment layer semantics: an adjustment layer affects all layers beneath it by default and can optionally clip to the immediately below layer or group. | This matches the user's expected Photoshop mental model. | User interview |
| 2026-06-14 | Support layer masks as grayscale opacity masks with direct painting, selection-to-mask creation, show/disable/delete controls. | The user explicitly selected grayscale masks, direct editing, selection conversion, and mask controls. | User interview |
| 2026-06-14 | Initial blend modes are normal, multiply, screen, and overlay. | These are enough for early Photoshop-like layer compositing without implementing a large blend-mode surface. | User interview |
| 2026-06-14 | Palette and used-color features should ignore alpha except fully transparent pixels. | The user expects layers to contain RGBA pixels, but does not want alpha variants treated as separate palette colors. | User interview |
| 2026-06-14 | Treat external palette mapping as deferred; prioritize used-color extraction and color replacement. | The user does not usually work from fixed palettes and expects current-image colors to be more useful early. | User interview |
| 2026-06-14 | Exclude smart objects, flow, pressure sensitivity, airbrush, anti-aliased brush edges, autosave, and snapshots from the true MVP. | These were either explicitly unnecessary or deferred during the interview. | User interview |
| 2026-06-14 | Use Vite, React, and TypeScript for the initial browser app. | This keeps the first implementation small, fast to iterate, and compatible with a later desktop wrapper while preserving type boundaries for the editor model. | Implementation bootstrap |
| 2026-06-14 | Use Canvas 2D with `ImageData` and `Uint8ClampedArray` pixel buffers for the first renderer. | The MVP needs crisp pixel rendering and direct RGBA layer buffers more than scene-graph complexity. The renderer can stay behind a boundary if WebGL or worker rendering is needed later. | Implementation bootstrap |
