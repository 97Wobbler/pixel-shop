import { describe, expect, it } from "vitest";

import { importImageData } from "./importImage";

describe("importImageData", () => {
  it("creates a one-layer document from ImageData dimensions and name", () => {
    const imageData = createImageDataLike(3, 2, [
      255, 0, 0, 255,
      0, 255, 0, 255,
      0, 0, 255, 255,
      255, 255, 0, 128,
      255, 0, 255, 64,
      0, 255, 255, 0,
    ]);

    const document = importImageData(imageData, "Imported sprite");

    expect(document).toMatchObject({
      name: "Imported sprite",
      width: 3,
      height: 2,
      selection: null,
    });
    expect(document.layers).toHaveLength(1);
    expect(document.activeLayerId).toBe(document.layers[0]?.id);
    expect(document.layers[0]).toMatchObject({
      kind: "pixel",
      visible: true,
      opacity: 1,
      blendMode: "normal",
      locked: false,
    });
  });

  it("preserves RGBA pixel content in the imported layer", () => {
    const pixels = [
      10, 20, 30, 40,
      50, 60, 70, 80,
      90, 100, 110, 120,
      130, 140, 150, 160,
    ];
    const imageData = createImageDataLike(2, 2, pixels);

    const document = importImageData(imageData, "Pixel content");
    const layer = document.layers[0];

    expect(layer?.kind).toBe("pixel");

    if (layer?.kind !== "pixel") {
      throw new Error("Expected a pixel layer.");
    }

    expect(layer.pixels).toBeInstanceOf(Uint8ClampedArray);
    expect(layer.pixels).not.toBe(imageData.data);
    expect(Array.from(layer.pixels)).toEqual(pixels);
  });
});

function createImageDataLike(width: number, height: number, pixels: number[]): ImageData {
  return {
    width,
    height,
    data: new Uint8ClampedArray(pixels),
    colorSpace: "srgb",
  } as ImageData;
}
