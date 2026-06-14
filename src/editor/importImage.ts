import { createBlankDocument } from "./document";
import type { PixelDocument } from "./document";

export function importImageData(imageData: ImageData, name: string): PixelDocument {
  const document = createBlankDocument({
    name,
    width: imageData.width,
    height: imageData.height,
  });
  const layer = document.layers[0];

  if (layer?.kind !== "pixel") {
    throw new Error("Imported image document must contain a pixel layer.");
  }

  layer.pixels = new Uint8ClampedArray(imageData.data);

  return document;
}
