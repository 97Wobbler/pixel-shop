import { pixelOffset, type PixelDocument } from "./document";
import { renderDocumentPixels } from "./render";

export interface PixelCoordinate {
  x: number;
  y: number;
}

export interface RgbColor {
  red: number;
  green: number;
  blue: number;
}

export function sampleDocumentColor(
  document: PixelDocument,
  coordinate: PixelCoordinate,
): RgbColor | null {
  return sampleRenderedPixelColor(
    renderDocumentPixels(document),
    document.width,
    document.height,
    coordinate,
  );
}

export function sampleRenderedPixelColor(
  renderedPixels: Uint8ClampedArray,
  width: number,
  height: number,
  coordinate: PixelCoordinate,
): RgbColor | null {
  const { x, y } = coordinate;

  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= width || y >= height) {
    return null;
  }

  const offset = pixelOffset(width, x, y);

  if (offset + 3 >= renderedPixels.length || renderedPixels[offset + 3] === 0) {
    return null;
  }

  return {
    red: renderedPixels[offset],
    green: renderedPixels[offset + 1],
    blue: renderedPixels[offset + 2],
  };
}
