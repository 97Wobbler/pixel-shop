import { describe, expect, it } from "vitest";

import { sampleDocumentColor } from "./colorSampling";
import { createPixelBuffer, PixelDocument, PixelLayer, setPixel } from "./document";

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

describe("sampleDocumentColor", () => {
  it("returns RGB from an opaque rendered document pixel", () => {
    const layer = createLayer("base", 2, 1, [
      [23, 45, 67, 255],
      [90, 120, 150, 255],
    ]);
    const document = createDocument(2, 1, [layer]);

    const sampledColor = sampleDocumentColor(document, { x: 1, y: 0 });

    expect(sampledColor).toEqual({ red: 90, green: 120, blue: 150 });
    expect(sampledColor).not.toHaveProperty("alpha");
  });

  it("ignores alpha for non-transparent rendered document pixels", () => {
    const layer = createLayer("base", 1, 1, [
      [40, 80, 120, 128],
    ]);
    const document = createDocument(1, 1, [layer]);

    const sampledColor = sampleDocumentColor(document, { x: 0, y: 0 });

    expect(sampledColor).toEqual({ red: 40, green: 80, blue: 120 });
    expect(sampledColor).not.toHaveProperty("alpha");
  });

  it("returns null from a fully transparent rendered document pixel", () => {
    const layer = createLayer("base", 2, 1, [
      [23, 45, 67, 255],
      [90, 120, 150, 0],
    ]);
    const document = createDocument(2, 1, [layer]);

    expect(sampleDocumentColor(document, { x: 1, y: 0 })).toBeNull();
  });
});
