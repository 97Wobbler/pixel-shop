import { describe, expect, it } from "vitest";

import { createBlankDocument } from "./document";

describe("createBlankDocument", () => {
  it("creates a transparent RGBA document with deterministic metadata", () => {
    const document = createBlankDocument({
      id: "doc-test",
      name: "Test document",
      width: 16,
      height: 24,
      layerId: "layer-test",
      metadata: {
        createdAt: "2026-06-14T00:00:00.000Z",
        updatedAt: "2026-06-14T01:00:00.000Z",
      },
    });

    expect(document).toMatchObject({
      id: "doc-test",
      name: "Test document",
      width: 16,
      height: 24,
      activeLayerId: "layer-test",
      selection: null,
      metadata: {
        createdAt: "2026-06-14T00:00:00.000Z",
        updatedAt: "2026-06-14T01:00:00.000Z",
        colorProfile: "srgb",
      },
    });
    expect(document.layers).toHaveLength(1);
    expect(document.layers[0]?.kind).toBe("pixel");

    const layer = document.layers[0];
    expect(layer?.kind).toBe("pixel");

    if (layer?.kind !== "pixel") {
      throw new Error("Expected a pixel layer.");
    }

    expect(layer.pixels).toBeInstanceOf(Uint8ClampedArray);
    expect(layer.pixels).toHaveLength(16 * 24 * 4);
    expect(Array.from(layer.pixels)).toEqual(new Array(16 * 24 * 4).fill(0));
  });

  it("uses one unlocked visible normal pixel layer as the default active layer", () => {
    const document = createBlankDocument({
      width: 32,
      height: 32,
      metadata: {
        createdAt: "2026-06-14T00:00:00.000Z",
      },
    });

    expect(document.name).toBe("Untitled 32x32");
    expect(document.metadata.updatedAt).toBe("2026-06-14T00:00:00.000Z");
    expect(document.layers).toHaveLength(1);

    const layer = document.layers[0];
    expect(layer).toMatchObject({
      id: document.activeLayerId,
      name: "Layer 1",
      kind: "pixel",
      visible: true,
      opacity: 1,
      blendMode: "normal",
      locked: false,
    });
  });

  it("rejects dimensions that cannot describe a pixel buffer", () => {
    expect(() => createBlankDocument({ width: 0, height: 32 })).toThrow(RangeError);
    expect(() => createBlankDocument({ width: 32.5, height: 32 })).toThrow(RangeError);
    expect(() => createBlankDocument({ width: 32, height: -1 })).toThrow(RangeError);
  });
});
