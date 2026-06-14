import { pixelOffset } from "./document";
import type { LayerNode, PixelDocument, PixelLayer } from "./document";
import type { Command } from "./history";

export type Rgba = readonly [number, number, number, number];

export interface PixelPatchUpdate {
  readonly x: number;
  readonly y: number;
  readonly rgba: Rgba;
}

export interface PixelPatchChange {
  readonly x: number;
  readonly y: number;
  readonly before: Rgba;
  readonly after: Rgba;
}

export interface PixelPatch {
  readonly layerId: string;
  readonly changes: readonly PixelPatchChange[];
}

export type PixelPatchValue = "before" | "after";

export function createActiveLayerPixelPatch(
  document: PixelDocument,
  updates: readonly PixelPatchUpdate[],
): PixelPatch {
  const activeLayer = getActivePixelLayerOrThrow(document);
  const changesByCoordinate = new Map<string, PixelPatchChange>();

  for (const update of updates) {
    if (!isInDocumentBounds(document, update.x, update.y)) {
      continue;
    }

    const after = copyRgba(update.rgba);
    const key = `${update.x},${update.y}`;
    const existingChange = changesByCoordinate.get(key);

    if (existingChange !== undefined) {
      changesByCoordinate.set(key, {
        ...existingChange,
        after,
      });
      continue;
    }

    changesByCoordinate.set(key, {
      x: update.x,
      y: update.y,
      before: readRgba(activeLayer.pixels, document.width, update.x, update.y),
      after,
    });
  }

  return {
    layerId: activeLayer.id,
    changes: Array.from(changesByCoordinate.values()).filter(
      (change) => !rgbaEquals(change.before, change.after),
    ),
  };
}

export function createPixelPatchCommand(
  label: string,
  patch: PixelPatch,
): Command<PixelDocument> {
  return {
    label,
    apply: (document) => applyPixelPatch(document, patch, "after"),
    undo: (document) => applyPixelPatch(document, patch, "before"),
    redo: (document) => applyPixelPatch(document, patch, "after"),
  };
}

export function createActiveLayerPixelPatchCommand(
  document: PixelDocument,
  label: string,
  updates: readonly PixelPatchUpdate[],
): Command<PixelDocument> | null {
  const patch = createActiveLayerPixelPatch(document, updates);

  if (patch.changes.length === 0) {
    return null;
  }

  return createPixelPatchCommand(label, patch);
}

export function applyPixelPatch(
  document: PixelDocument,
  patch: PixelPatch,
  value: PixelPatchValue,
): PixelDocument {
  if (patch.changes.length === 0) {
    return document;
  }

  const replacement = replacePixelLayer(document.layers, patch, document.width, value);

  if (!replacement.replaced) {
    throw new Error(`Cannot apply pixel patch: layer "${patch.layerId}" was not found.`);
  }

  return {
    ...document,
    layers: replacement.layers,
  };
}

function getActivePixelLayerOrThrow(document: PixelDocument): PixelLayer {
  const activeNode = findLayerNode(document.layers, document.activeLayerId);

  if (activeNode === null) {
    throw new Error(`Cannot create pixel patch: active layer "${document.activeLayerId}" was not found.`);
  }

  if (activeNode.kind === "group") {
    throw new Error(`Cannot create pixel patch: active layer "${document.activeLayerId}" is a group.`);
  }

  return activeNode;
}

function findLayerNode(layers: readonly LayerNode[], id: string): LayerNode | null {
  for (const layer of layers) {
    if (layer.id === id) {
      return layer;
    }

    if (layer.kind === "group") {
      const nestedLayer = findLayerNode(layer.children, id);

      if (nestedLayer !== null) {
        return nestedLayer;
      }
    }
  }

  return null;
}

interface LayerReplacement {
  readonly layers: LayerNode[];
  readonly replaced: boolean;
}

function replacePixelLayer(
  layers: readonly LayerNode[],
  patch: PixelPatch,
  width: number,
  value: PixelPatchValue,
): LayerReplacement {
  let replaced = false;
  const nextLayers = layers.map((layer) => {
    if (layer.id === patch.layerId) {
      if (layer.kind === "group") {
        throw new Error(`Cannot apply pixel patch: layer "${patch.layerId}" is a group.`);
      }

      replaced = true;
      return {
        ...layer,
        pixels: writePatchToBuffer(layer.pixels, width, patch, value),
      };
    }

    if (layer.kind === "group") {
      const nestedReplacement = replacePixelLayer(layer.children, patch, width, value);

      if (nestedReplacement.replaced) {
        replaced = true;
        return {
          ...layer,
          children: nestedReplacement.layers,
        };
      }
    }

    return layer;
  });

  return {
    layers: replaced ? nextLayers : [...layers],
    replaced,
  };
}

function writePatchToBuffer(
  pixels: Uint8ClampedArray,
  width: number,
  patch: PixelPatch,
  value: PixelPatchValue,
): Uint8ClampedArray {
  const nextPixels = new Uint8ClampedArray(pixels);

  for (const change of patch.changes) {
    writeRgba(nextPixels, width, change.x, change.y, change[value]);
  }

  return nextPixels;
}

function readRgba(
  pixels: Uint8ClampedArray,
  width: number,
  x: number,
  y: number,
): Rgba {
  const offset = pixelOffset(width, x, y);

  return [
    pixels[offset],
    pixels[offset + 1],
    pixels[offset + 2],
    pixels[offset + 3],
  ];
}

function writeRgba(
  pixels: Uint8ClampedArray,
  width: number,
  x: number,
  y: number,
  rgba: Rgba,
): void {
  const offset = pixelOffset(width, x, y);

  pixels[offset] = rgba[0];
  pixels[offset + 1] = rgba[1];
  pixels[offset + 2] = rgba[2];
  pixels[offset + 3] = rgba[3];
}

function copyRgba(rgba: Rgba): Rgba {
  if (rgba.length !== 4) {
    throw new RangeError("RGBA values must contain exactly four channels.");
  }

  for (const channel of rgba) {
    if (!Number.isInteger(channel) || channel < 0 || channel > 255) {
      throw new RangeError("RGBA channels must be integers between 0 and 255.");
    }
  }

  return [rgba[0], rgba[1], rgba[2], rgba[3]];
}

function rgbaEquals(left: Rgba, right: Rgba): boolean {
  return (
    left[0] === right[0]
    && left[1] === right[1]
    && left[2] === right[2]
    && left[3] === right[3]
  );
}

function isInDocumentBounds(
  document: PixelDocument,
  x: number,
  y: number,
): boolean {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0
    && x < document.width && y < document.height;
}
