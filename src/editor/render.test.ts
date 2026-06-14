import { describe, expect, it } from "vitest";

import { createPixelBuffer, setPixel } from "./document";
import type { PixelDocument, PixelLayer } from "./document";
import { renderDocumentPixels } from "./render";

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

describe("renderDocumentPixels", () => {
  it("composites a normal semi-transparent pixel over an opaque layer", () => {
    const width = 2;
    const height = 1;
    const baseLayer = createLayer("base", width, height, [
      [255, 0, 0, 255],
      [10, 20, 30, 255],
    ]);
    const overlayLayer = createLayer("overlay", width, height, [
      [0, 255, 0, 128],
      [200, 200, 200, 0],
    ]);

    const rendered = renderDocumentPixels(createDocument(width, height, [baseLayer, overlayLayer]));

    expect(Array.from(rendered)).toEqual([
      127, 128, 0, 255,
      10, 20, 30, 255,
    ]);
  });
});
