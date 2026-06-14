import { pixelOffset } from "./document";
import type { LayerNode, PixelDocument, PixelLayer } from "./document";
import { createActiveLayerPixelPatch } from "./pixelCommands";
import type { PixelPatch, PixelPatchUpdate, Rgba } from "./pixelCommands";

export interface FloodFillCoordinate {
  readonly x: number;
  readonly y: number;
}

export function createActiveLayerFloodFillPatch(
  document: PixelDocument,
  start: FloodFillCoordinate,
  rgba: Rgba,
): PixelPatch | null {
  const targetRgba = copyRgba(rgba);
  const activeLayer = getActivePixelLayerOrThrow(document);

  if (!isInDocumentBounds(document, start.x, start.y)) {
    return null;
  }

  const sourceRgba = readRgba(activeLayer.pixels, document.width, start.x, start.y);

  if (rgbaEquals(sourceRgba, targetRgba)) {
    return null;
  }

  const visited = new Uint8Array(document.width * document.height);
  const stack: FloodFillCoordinate[] = [start];
  const updates: PixelPatchUpdate[] = [];

  while (stack.length > 0) {
    const coordinate = stack.pop();

    if (coordinate === undefined || !isInDocumentBounds(document, coordinate.x, coordinate.y)) {
      continue;
    }

    const visitedIndex = coordinate.y * document.width + coordinate.x;

    if (visited[visitedIndex] === 1) {
      continue;
    }

    visited[visitedIndex] = 1;

    if (!rgbaEquals(readRgba(activeLayer.pixels, document.width, coordinate.x, coordinate.y), sourceRgba)) {
      continue;
    }

    updates.push({
      x: coordinate.x,
      y: coordinate.y,
      rgba: targetRgba,
    });

    stack.push(
      { x: coordinate.x + 1, y: coordinate.y },
      { x: coordinate.x - 1, y: coordinate.y },
      { x: coordinate.x, y: coordinate.y + 1 },
      { x: coordinate.x, y: coordinate.y - 1 },
    );
  }

  const patch = createActiveLayerPixelPatch(document, updates);

  return patch.changes.length === 0 ? null : patch;
}

function getActivePixelLayerOrThrow(document: PixelDocument): PixelLayer {
  const activeNode = findLayerNode(document.layers, document.activeLayerId);

  if (activeNode === null) {
    throw new Error(`Cannot create flood fill patch: active layer "${document.activeLayerId}" was not found.`);
  }

  if (activeNode.kind === "group") {
    throw new Error(`Cannot create flood fill patch: active layer "${document.activeLayerId}" is a group.`);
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
