import { describe, expect, it } from "vitest";

import { createPixelBuffer, setPixel } from "./document";
import type { LayerGroup, LayerNode, PixelDocument, PixelLayer } from "./document";
import { createHistory, execute, redo, undo } from "./history";
import {
  createActiveLayerPixelPatch,
  createActiveLayerPixelPatchCommand,
  createPixelPatchCommand,
} from "./pixelCommands";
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

function createGroup(id: string, children: LayerNode[]): LayerGroup {
  return {
    id,
    name: id,
    kind: "group",
    visible: true,
    opacity: 1,
    blendMode: "normal",
    locked: false,
    expanded: true,
    children,
  };
}

function createDocument(
  width: number,
  height: number,
  layers: LayerNode[],
  activeLayerId: string,
): PixelDocument {
  return {
    id: "test-document",
    name: "Test Document",
    width,
    height,
    layers,
    activeLayerId,
    selection: null,
    metadata: {
      createdAt: "2026-06-14T00:00:00.000Z",
      updatedAt: "2026-06-14T00:00:00.000Z",
      colorProfile: "srgb",
    },
  };
}

function getLayer(document: PixelDocument, id: string): PixelLayer {
  const layer = findLayer(document.layers, id);

  if (layer === null || layer.kind !== "pixel") {
    throw new Error(`Expected pixel layer "${id}".`);
  }

  return layer;
}

function findLayer(layers: readonly LayerNode[], id: string): LayerNode | null {
  for (const layer of layers) {
    if (layer.id === id) {
      return layer;
    }

    if (layer.kind === "group") {
      const nestedLayer = findLayer(layer.children, id);

      if (nestedLayer !== null) {
        return nestedLayer;
      }
    }
  }

  return null;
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

describe("pixel patch commands", () => {
  it("stores original before values and final after values for duplicate pixels", () => {
    const activeLayer = createLayer("active", 2, 1, [
      [10, 20, 30, 40],
      [50, 60, 70, 80],
    ]);
    const document = createDocument(2, 1, [activeLayer], "active");

    const patch = createActiveLayerPixelPatch(document, [
      { x: 0, y: 0, rgba: [90, 91, 92, 93] },
      { x: 0, y: 0, rgba: [100, 101, 102, 103] },
      { x: 1, y: 0, rgba: [50, 60, 70, 80] },
      { x: 5, y: 5, rgba: [1, 2, 3, 4] },
    ]);

    expect(patch).toEqual({
      layerId: "active",
      changes: [
        {
          x: 0,
          y: 0,
          before: [10, 20, 30, 40],
          after: [100, 101, 102, 103],
        },
      ],
    });
  });

  it("applies patch commands to the active pixel layer and restores pixels exactly", () => {
    const backgroundLayer = createLayer("background", 2, 1, [
      [1, 2, 3, 4],
      [5, 6, 7, 8],
    ]);
    const activeLayer = createLayer("active", 2, 1, [
      [10, 20, 30, 40],
      [50, 60, 70, 80],
    ]);
    const document = createDocument(2, 1, [backgroundLayer, activeLayer], "active");
    const originalActivePixels = Array.from(activeLayer.pixels);
    const originalBackgroundPixels = Array.from(backgroundLayer.pixels);
    const patch = createActiveLayerPixelPatch(document, [
      { x: 0, y: 0, rgba: [110, 120, 130, 140] },
      { x: 1, y: 0, rgba: [210, 220, 230, 240] },
    ]);
    const command = createPixelPatchCommand("Paint pixels", patch);

    const executed = execute(createHistory<PixelDocument>(), document, command);
    const undone = undo(executed.history, executed.state);
    const redone = redo(undone.history, undone.state);

    expect(executed.state).not.toBe(document);
    expect(Array.from(getLayer(document, "active").pixels)).toEqual(originalActivePixels);
    expect(Array.from(getLayer(executed.state, "background").pixels)).toEqual(originalBackgroundPixels);
    expect(readPixel(getLayer(executed.state, "active"), 2, 0, 0)).toEqual([110, 120, 130, 140]);
    expect(readPixel(getLayer(executed.state, "active"), 2, 1, 0)).toEqual([210, 220, 230, 240]);
    expect(Array.from(getLayer(undone.state, "active").pixels)).toEqual(originalActivePixels);
    expect(readPixel(getLayer(redone.state, "active"), 2, 0, 0)).toEqual([110, 120, 130, 140]);
    expect(readPixel(getLayer(redone.state, "active"), 2, 1, 0)).toEqual([210, 220, 230, 240]);
  });

  it("can create a no-op command result when no active-layer pixels change", () => {
    const activeLayer = createLayer("active", 1, 1, [
      [10, 20, 30, 40],
    ]);
    const document = createDocument(1, 1, [activeLayer], "active");

    const command = createActiveLayerPixelPatchCommand(document, "No-op paint", [
      { x: 0, y: 0, rgba: [10, 20, 30, 40] },
    ]);

    expect(command).toBeNull();
  });

  it("applies patches to nested active pixel layers inside groups", () => {
    const nestedLayer = createLayer("nested", 1, 1, [
      [10, 20, 30, 40],
    ]);
    const group = createGroup("group", [nestedLayer]);
    const document = createDocument(1, 1, [group], "nested");
    const command = createActiveLayerPixelPatchCommand(document, "Paint nested", [
      { x: 0, y: 0, rgba: [90, 100, 110, 120] },
    ]);

    if (command === null) {
      throw new Error("Expected a pixel patch command.");
    }

    const executed = execute(createHistory<PixelDocument>(), document, command);

    expect(readPixel(getLayer(executed.state, "nested"), 1, 0, 0)).toEqual([90, 100, 110, 120]);
  });

  it("throws when the active layer is missing or is a group", () => {
    const pixelLayer = createLayer("pixel", 1, 1, [
      [10, 20, 30, 40],
    ]);
    const group = createGroup("group", [pixelLayer]);

    expect(() => {
      createActiveLayerPixelPatch(createDocument(1, 1, [pixelLayer], "missing"), [
        { x: 0, y: 0, rgba: [1, 2, 3, 4] },
      ]);
    }).toThrow('active layer "missing" was not found');

    expect(() => {
      createActiveLayerPixelPatch(createDocument(1, 1, [group], "group"), [
        { x: 0, y: 0, rgba: [1, 2, 3, 4] },
      ]);
    }).toThrow('active layer "group" is a group');
  });
});
