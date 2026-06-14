import { flattenPixelLayers, PixelDocument, PixelLayer } from "./document";

export function renderDocumentPixels(document: PixelDocument): Uint8ClampedArray {
  const output = new Uint8ClampedArray(document.width * document.height * 4);

  for (const layer of flattenPixelLayers(document.layers)) {
    compositeLayer(output, layer, document.width, document.height);
  }

  return output;
}

function compositeLayer(
  output: Uint8ClampedArray,
  layer: PixelLayer,
  width: number,
  height: number,
): void {
  const pixelCount = width * height;

  for (let pixel = 0; pixel < pixelCount; pixel += 1) {
    const offset = pixel * 4;
    const sourceAlpha = (layer.pixels[offset + 3] / 255) * layer.opacity;

    if (sourceAlpha <= 0) {
      continue;
    }

    const destinationAlpha = output[offset + 3] / 255;
    const blendedRed = blendChannel(layer.blendMode, layer.pixels[offset], output[offset]);
    const blendedGreen = blendChannel(layer.blendMode, layer.pixels[offset + 1], output[offset + 1]);
    const blendedBlue = blendChannel(layer.blendMode, layer.pixels[offset + 2], output[offset + 2]);
    const outAlpha = sourceAlpha + destinationAlpha * (1 - sourceAlpha);

    if (outAlpha <= 0) {
      output[offset] = 0;
      output[offset + 1] = 0;
      output[offset + 2] = 0;
      output[offset + 3] = 0;
      continue;
    }

    output[offset] = Math.round(
      (blendedRed * sourceAlpha + output[offset] * destinationAlpha * (1 - sourceAlpha)) / outAlpha,
    );
    output[offset + 1] = Math.round(
      (blendedGreen * sourceAlpha + output[offset + 1] * destinationAlpha * (1 - sourceAlpha)) / outAlpha,
    );
    output[offset + 2] = Math.round(
      (blendedBlue * sourceAlpha + output[offset + 2] * destinationAlpha * (1 - sourceAlpha)) / outAlpha,
    );
    output[offset + 3] = Math.round(outAlpha * 255);
  }
}

function blendChannel(mode: PixelLayer["blendMode"], source: number, destination: number): number {
  switch (mode) {
    case "multiply":
      return Math.round((source * destination) / 255);
    case "screen":
      return 255 - Math.round(((255 - source) * (255 - destination)) / 255);
    case "overlay":
      return destination < 128
        ? Math.round((2 * source * destination) / 255)
        : 255 - Math.round((2 * (255 - source) * (255 - destination)) / 255);
    case "normal":
    default:
      return source;
  }
}
