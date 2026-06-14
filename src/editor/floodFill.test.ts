import { describe, expect, it } from "vitest";

import { createPixelBuffer, setPixel } from "./document";
import type { PixelDocument, PixelLayer } from "./document";
import { createHistory, execute } from "./history";
import { createActiveLayerFloodFillPatch } from "./floodFill";
import { createPixelPatchCommand } from "./pixelCommands";
import type { Rgba } from "./pixelCommands";

function createLayer(
  id: string,
  width: number,
  height: number,
  pixels: Array<readonly [number, number, number, number]>,
): PixelLayer {
  const buffer = createPixelBuffer(width, height);

  pixels.forEach((rgba, index) => {
    setPixel(buffer, width, index % width, Math.floor(index / width), rgba);
  });

  return {
    id,
    name: id,
    kind: "pixel",
    visible: true,
    opacity: 1,
    blendMode: "normal",
    locked: false,
    pixels: buffer,
  };
}

function createDocument(width: number, height: number, layers: PixelLayer[]): PixelDocument {
  return {
    id: "test-document",
    name: "Test Document",
    width,
    height,
    layers,
    activeLayerId: layers[0]?.id ?? "",
    selection: null,
    metadata: {
      createdAt: "2026-06-14T00:00:00.000Z",
      updatedAt: "2026-06-14T00:00:00.000Z",
      colorProfile: "srgb",
    },
  };
}

function readPixel(layer: PixelLayer, width: number, x: number, y: number): Rgba {
  const offset = (y * width + x) * 4;

  return [
    layer.pixels[offset],
    layer.pixels[offset + 1],
    layer.pixels[offset + 2],
    layer.pixels[offset + 3],
  ];
}

describe("createActiveLayerFloodFillPatch", () => {
  it("fills only the bounded 4-connected matching source pixels", () => {
    const source: Rgba = [10, 20, 30, 255];
    const blocker: Rgba = [200, 210, 220, 255];
    const target: Rgba = [1, 2, 3, 255];
    const layer = createLayer("active", 3, 3, [
      source, blocker, source,
      source, blocker, blocker,
      source, source, source,
    ]);
    const document = createDocument(3, 3, [layer]);

    const patch = createActiveLayerFloodFillPatch(document, { x: 0, y: 0 }, target);

    expect(patch).not.toBeNull();

    if (patch === null) {
      throw new Error("Expected a flood fill patch.");
    }

    expect(patch.layerId).toBe("active");
    expect(patch.changes.map((change) => `${change.x},${change.y}`).sort()).toEqual([
      "0,0",
      "0,1",
      "0,2",
      "1,2",
      "2,2",
    ]);
    expect(patch.changes.every((change) => (
      change.before[0] === source[0]
      && change.before[1] === source[1]
      && change.before[2] === source[2]
      && change.before[3] === source[3]
      && change.after[0] === target[0]
      && change.after[1] === target[1]
      && change.after[2] === target[2]
      && change.after[3] === target[3]
    ))).toBe(true);

    const command = createPixelPatchCommand("Flood fill", patch);
    const executed = execute(createHistory<PixelDocument>(), document, command);
    const executedLayer = executed.state.layers[0];

    if (executedLayer?.kind !== "pixel") {
      throw new Error("Expected a pixel layer.");
    }

    expect(readPixel(executedLayer, 3, 0, 0)).toEqual(target);
    expect(readPixel(executedLayer, 3, 0, 1)).toEqual(target);
    expect(readPixel(executedLayer, 3, 0, 2)).toEqual(target);
    expect(readPixel(executedLayer, 3, 1, 2)).toEqual(target);
    expect(readPixel(executedLayer, 3, 2, 2)).toEqual(target);
    expect(readPixel(executedLayer, 3, 2, 0)).toEqual(source);
    expect(readPixel(executedLayer, 3, 1, 0)).toEqual(blocker);
    expect(readPixel(layer, 3, 0, 0)).toEqual(source);
  });

  it("returns no patch when the target color already matches the source pixel", () => {
    const source: Rgba = [10, 20, 30, 255];
    const layer = createLayer("active", 2, 1, [
      source,
      [90, 100, 110, 255],
    ]);
    const document = createDocument(2, 1, [layer]);

    const patch = createActiveLayerFloodFillPatch(document, { x: 0, y: 0 }, source);

    expect(patch).toBeNull();
    expect(readPixel(layer, 2, 0, 0)).toEqual(source);
    expect(readPixel(layer, 2, 1, 0)).toEqual([90, 100, 110, 255]);
  });
});
