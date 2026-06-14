import {
  createPixelBuffer,
  PixelDocument,
  PixelLayer,
  setPixel,
  setRect,
} from "./document";

const WIDTH = 32;
const HEIGHT = 32;

export function createSampleDocument(): PixelDocument {
  const createdAt = new Date().toISOString();
  const shadow = makeLayer("layer-shadow", "Ground shadow", 0.72, "multiply");
  const tile = makeLayer("layer-tile", "Base tile", 1, "normal");
  const sprite = makeLayer("layer-sprite", "Gem sprite", 1, "normal");
  const highlights = makeLayer("layer-highlights", "Highlights", 0.86, "screen");

  drawShadow(shadow.pixels);
  drawTile(tile.pixels);
  drawGem(sprite.pixels);
  drawHighlights(highlights.pixels);

  return {
    id: "doc-sample-32",
    name: "Untitled 32x32",
    width: WIDTH,
    height: HEIGHT,
    layers: [shadow, tile, sprite, highlights],
    activeLayerId: sprite.id,
    selection: { type: "rect", x: 8, y: 7, width: 16, height: 18 },
    metadata: {
      createdAt,
      updatedAt: createdAt,
      colorProfile: "srgb",
    },
  };
}

function makeLayer(
  id: string,
  name: string,
  opacity: number,
  blendMode: PixelLayer["blendMode"],
): PixelLayer {
  return {
    id,
    name,
    kind: "pixel",
    visible: true,
    opacity,
    blendMode,
    locked: false,
    pixels: createPixelBuffer(WIDTH, HEIGHT),
  };
}

function drawTile(buffer: Uint8ClampedArray): void {
  setRect(buffer, WIDTH, 4, 24, 24, 3, [39, 42, 46, 255]);
  setRect(buffer, WIDTH, 6, 21, 20, 3, [80, 89, 91, 255]);
  setRect(buffer, WIDTH, 7, 20, 18, 1, [122, 132, 120, 255]);
  setRect(buffer, WIDTH, 5, 27, 22, 1, [22, 24, 27, 255]);
}

function drawShadow(buffer: Uint8ClampedArray): void {
  for (let y = 22; y <= 27; y += 1) {
    for (let x = 5; x <= 26; x += 1) {
      const dx = (x - 15.5) / 11;
      const dy = (y - 24.5) / 3;

      if (dx * dx + dy * dy <= 1) {
        setPixel(buffer, WIDTH, x, y, [14, 18, 22, 140]);
      }
    }
  }
}

function drawGem(buffer: Uint8ClampedArray): void {
  const outline: [number, number, number, number] = [16, 27, 32, 255];
  const deep: [number, number, number, number] = [29, 105, 116, 255];
  const mid: [number, number, number, number] = [52, 183, 171, 255];
  const light: [number, number, number, number] = [123, 231, 201, 255];
  const ember: [number, number, number, number] = [236, 123, 73, 255];

  for (let y = 5; y <= 23; y += 1) {
    const distanceFromCenter = Math.abs(y - 14);
    const halfWidth = Math.max(1, 10 - distanceFromCenter);
    const left = 16 - halfWidth;
    const right = 16 + halfWidth;

    for (let x = left; x <= right; x += 1) {
      const isOutline = x === left || x === right || y === 5 || y === 23;
      const color = isOutline ? outline : x < 14 && y < 15 ? light : y > 16 ? deep : mid;
      setPixel(buffer, WIDTH, x, y, color);
    }
  }

  setRect(buffer, WIDTH, 11, 8, 3, 2, light);
  setRect(buffer, WIDTH, 14, 7, 5, 1, [159, 244, 210, 255]);
  setRect(buffer, WIDTH, 20, 15, 2, 4, [31, 128, 137, 255]);
  setPixel(buffer, WIDTH, 10, 16, ember);
  setPixel(buffer, WIDTH, 11, 17, ember);
  setPixel(buffer, WIDTH, 12, 18, [246, 174, 95, 255]);
}

function drawHighlights(buffer: Uint8ClampedArray): void {
  setPixel(buffer, WIDTH, 12, 9, [255, 255, 255, 180]);
  setPixel(buffer, WIDTH, 13, 9, [255, 255, 255, 150]);
  setPixel(buffer, WIDTH, 11, 10, [255, 255, 255, 110]);
  setPixel(buffer, WIDTH, 19, 8, [255, 245, 203, 110]);
  setPixel(buffer, WIDTH, 21, 14, [255, 245, 203, 96]);
}
