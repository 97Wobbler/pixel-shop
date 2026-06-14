import { describe, expect, it } from "vitest";

import { createPixelBuffer, setPixel } from "./document";
import type { PixelDocument, PixelLayer } from "./document";
import { createHistory, execute, redo, undo } from "./history";
import {
  createBlankPixelLayer,
  createBlankPixelLayerCommand,
  createDeleteActivePixelLayerCommand,
  createTogglePixelLayerVisibilityCommand,
} from "./layerCommands";

function createLayer(id: string, width: number, height: number): PixelLayer {
  const pixels = createPixelBuffer(width, height);
  setPixel(pixels, width, 0, 0, [10, 20, 30, 255]);

  return {
    id,
    name: id,
    kind: "pixel",
    visible: true,
    opacity: 1,
    blendMode: "normal",
    locked: false,
    pixels,
  };
}

function createDocument(width: number, height: number): PixelDocument {
  const background = createLayer("background", width, height);

  return createDocumentWithLayers(width, height, [background], background.id);
}

function createDocumentWithLayers(
  width: number,
  height: number,
  layers: PixelLayer[],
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

function getPixelLayer(document: PixelDocument, id: string): PixelLayer {
  const layer = document.layers.find((candidate) => candidate.id === id);

  if (layer === undefined || layer.kind !== "pixel") {
    throw new Error(`Expected pixel layer "${id}".`);
  }

  return layer;
}

describe("layer commands", () => {
  it("creates a transparent pixel layer that matches document dimensions", () => {
    const document = createDocument(3, 2);

    const layer = createBlankPixelLayer(document, {
      id: "new-layer",
      name: "New Layer",
    });

    expect(layer).toMatchObject({
      id: "new-layer",
      name: "New Layer",
      kind: "pixel",
      visible: true,
      opacity: 1,
      blendMode: "normal",
      locked: false,
    });
    expect(layer.pixels).toBeInstanceOf(Uint8ClampedArray);
    expect(layer.pixels).toHaveLength(3 * 2 * 4);
    expect(Array.from(layer.pixels)).toEqual(new Array(3 * 2 * 4).fill(0));
  });

  it("adds a blank pixel layer to history and makes it active", () => {
    const document = createDocument(2, 2);
    const originalPixels = Array.from(getPixelLayer(document, "background").pixels);
    const command = createBlankPixelLayerCommand(document, {
      id: "new-layer",
      name: "New Layer",
    });

    const executed = execute(createHistory<PixelDocument>(), document, command);
    const layer = getPixelLayer(executed.state, "new-layer");

    expect(command.label).toBe("Add layer");
    expect(executed.state).not.toBe(document);
    expect(executed.state.layers).toHaveLength(2);
    expect(executed.state.layers.at(-1)).toMatchObject({
      id: "new-layer",
      name: "New Layer",
    });
    expect(executed.state.activeLayerId).toBe("new-layer");
    expect(layer.pixels).toHaveLength(document.width * document.height * 4);
    expect(Array.from(layer.pixels)).toEqual(new Array(document.width * document.height * 4).fill(0));
    expect(Array.from(getPixelLayer(document, "background").pixels)).toEqual(originalPixels);
  });

  it("undoes and redoes layer creation through command history", () => {
    const document = createDocument(2, 1);
    const command = createBlankPixelLayerCommand(document, {
      id: "new-layer",
      name: "New Layer",
    });

    const executed = execute(createHistory<PixelDocument>(), document, command);
    const undone = undo(executed.history, executed.state);
    const redone = redo(undone.history, undone.state);

    expect(executed.state.layers.map((layer) => layer.id)).toEqual([
      "background",
      "new-layer",
    ]);
    expect(executed.state.activeLayerId).toBe("new-layer");
    expect(undone.state.layers.map((layer) => layer.id)).toEqual(["background"]);
    expect(undone.state.activeLayerId).toBe("background");
    expect(redone.state.layers.map((layer) => layer.id)).toEqual([
      "background",
      "new-layer",
    ]);
    expect(redone.state.activeLayerId).toBe("new-layer");
    expect(Array.from(getPixelLayer(redone.state, "new-layer").pixels)).toEqual(
      new Array(document.width * document.height * 4).fill(0),
    );
  });

  it("toggles the requested pixel layer visibility without changing the active layer", () => {
    const background = createLayer("background", 2, 1);
    const foreground = createLayer("foreground", 2, 1);
    const document = createDocumentWithLayers(2, 1, [background, foreground], "foreground");
    const command = createTogglePixelLayerVisibilityCommand(document, "background");

    if (command === null) {
      throw new Error("Expected a visibility toggle command.");
    }

    const executed = execute(createHistory<PixelDocument>(), document, command);

    expect(command.label).toBe("Toggle layer visibility");
    expect(executed.state).not.toBe(document);
    expect(getPixelLayer(executed.state, "background").visible).toBe(false);
    expect(getPixelLayer(executed.state, "foreground").visible).toBe(true);
    expect(executed.state.activeLayerId).toBe("foreground");
    expect(getPixelLayer(document, "background").visible).toBe(true);
  });

  it("undoes and redoes layer visibility through command history", () => {
    const background = createLayer("background", 2, 1);
    const foreground = createLayer("foreground", 2, 1);
    const document = createDocumentWithLayers(2, 1, [background, foreground], "foreground");
    const command = createTogglePixelLayerVisibilityCommand(document, "background");

    if (command === null) {
      throw new Error("Expected a visibility toggle command.");
    }

    const executed = execute(createHistory<PixelDocument>(), document, command);
    const undone = undo(executed.history, executed.state);
    const redone = redo(undone.history, undone.state);

    expect(getPixelLayer(executed.state, "background").visible).toBe(false);
    expect(executed.state.activeLayerId).toBe("foreground");
    expect(getPixelLayer(undone.state, "background").visible).toBe(true);
    expect(undone.state.activeLayerId).toBe("foreground");
    expect(getPixelLayer(redone.state, "background").visible).toBe(false);
    expect(redone.state.activeLayerId).toBe("foreground");
  });

  it("deletes the active pixel layer through command history", () => {
    const background = createLayer("background", 2, 1);
    const activeLayer = createLayer("active", 2, 1);
    const document = createDocumentWithLayers(2, 1, [background, activeLayer], "active");
    const originalActivePixels = Array.from(activeLayer.pixels);
    const command = createDeleteActivePixelLayerCommand(document);

    if (command === null) {
      throw new Error("Expected a delete layer command.");
    }

    const executed = execute(createHistory<PixelDocument>(), document, command);
    const undone = undo(executed.history, executed.state);
    const redone = redo(undone.history, undone.state);

    expect(command.label).toBe("Delete layer");
    expect(executed.state).not.toBe(document);
    expect(executed.state.layers.map((layer) => layer.id)).toEqual(["background"]);
    expect(executed.state.activeLayerId).toBe("background");
    expect(undone.state.layers.map((layer) => layer.id)).toEqual([
      "background",
      "active",
    ]);
    expect(undone.state.activeLayerId).toBe("active");
    expect(Array.from(getPixelLayer(undone.state, "active").pixels)).toEqual(originalActivePixels);
    expect(redone.state.layers.map((layer) => layer.id)).toEqual(["background"]);
    expect(redone.state.activeLayerId).toBe("background");
  });

  it("chooses a neighboring pixel layer when deleting the active layer", () => {
    const bottom = createLayer("bottom", 1, 1);
    const middle = createLayer("middle", 1, 1);
    const top = createLayer("top", 1, 1);
    const middleActiveDocument = createDocumentWithLayers(1, 1, [bottom, middle, top], "middle");
    const bottomActiveDocument = createDocumentWithLayers(1, 1, [bottom, middle, top], "bottom");
    const middleCommand = createDeleteActivePixelLayerCommand(middleActiveDocument);
    const bottomCommand = createDeleteActivePixelLayerCommand(bottomActiveDocument);

    if (middleCommand === null || bottomCommand === null) {
      throw new Error("Expected delete layer commands.");
    }

    const deletedMiddle = execute(createHistory<PixelDocument>(), middleActiveDocument, middleCommand);
    const deletedBottom = execute(createHistory<PixelDocument>(), bottomActiveDocument, bottomCommand);

    expect(deletedMiddle.state.layers.map((layer) => layer.id)).toEqual(["bottom", "top"]);
    expect(deletedMiddle.state.activeLayerId).toBe("bottom");
    expect(deletedBottom.state.layers.map((layer) => layer.id)).toEqual(["middle", "top"]);
    expect(deletedBottom.state.activeLayerId).toBe("middle");
  });

  it("returns null when active layer deletion is invalid", () => {
    const singleLayerDocument = createDocument(1, 1);
    const missingActiveDocument = createDocumentWithLayers(1, 1, [
      createLayer("background", 1, 1),
      createLayer("foreground", 1, 1),
    ], "missing");

    expect(createDeleteActivePixelLayerCommand(singleLayerDocument)).toBeNull();
    expect(createDeleteActivePixelLayerCommand(missingActiveDocument)).toBeNull();
  });
});
