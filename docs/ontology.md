# Ontology

Define shared terms used by code, docs, issues, and release notes.

| Term | Meaning |
|---|---|
| Pixel Shop | The personal pixel-art editor built in this repository. |
| True MVP | The smallest first implementation that is useful enough to continue building: canvas/file basics, core pixel tools, selections, history, and basic layers. |
| First usable release | The first version the user expects to use for real work: true MVP plus project files, used-color palette, mixing eyedropper, color adjustments, posterization, indexed color, and dithering. |
| Hard pencil | A pixel brush with crisp edges and no anti-aliasing. It may support size, shape, opacity, and straight-line drawing. |
| Mixing eyedropper | Eyedropper variant that blends the current color with the sampled color, commonly at 50% or 10%, instead of replacing the current color outright. |
| Current color | The active drawing color used by pencil, fill, and related tools. |
| Used-color palette | A palette generated from colors currently present in the document or active image, ignoring alpha except fully transparent pixels. |
| Palette color replacement | Editing a used-color entry so matching image pixels are replaced with the new RGB value. |
| Posterize | Reduce continuous color or tonal ranges into fewer discrete steps. |
| Quantization | Reduce an image or layer to a limited set of colors. |
| Indexed color | A color-reduction mode where pixels map to a limited color table. |
| Dithering | Use patterned or distributed pixels to simulate intermediate colors after color reduction. |
| Adjustment layer | A non-destructive layer that applies color or tonal changes to layers beneath it; it can be clipped to the immediately below layer or group. |
| Layer mask | A grayscale mask attached to a layer or group that controls opacity independently of layer pixels. |
| Clipping mask | A layer relationship where an upper layer or adjustment is constrained by the layer or group immediately below it. |
| Project file | Pixel Shop's own save format for full editing state, expected to be versioned and migration-friendly. |
| Tile sheet | A grid of reusable tile images, commonly 32x32 cells for this project. |
| Tile repeat preview | A view that repeats one or more selected tiles to inspect how they look when tiled. |
| Seam check | A tile view that makes edge continuity and repeat boundaries easier to inspect. |
| Sprite sheet | A grid or strip of animation frames. Animation support is deferred beyond early releases. |
