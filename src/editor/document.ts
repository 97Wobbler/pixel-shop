export type BlendMode = "normal" | "multiply" | "screen" | "overlay";

export type ToolId =
  | "pencil"
  | "eraser"
  | "eyedropper"
  | "bucket"
  | "selection"
  | "move";

export interface DocumentMetadata {
  createdAt: string;
  updatedAt: string;
  colorProfile: "srgb";
}

export interface RectSelection {
  type: "rect";
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BaseLayer {
  id: string;
  name: string;
  visible: boolean;
  opacity: number;
  blendMode: BlendMode;
  locked: boolean;
}

export interface PixelLayer extends BaseLayer {
  kind: "pixel";
  pixels: Uint8ClampedArray;
}

export interface LayerGroup extends BaseLayer {
  kind: "group";
  children: LayerNode[];
  expanded: boolean;
}

export type LayerNode = PixelLayer | LayerGroup;

export interface PixelDocument {
  id: string;
  name: string;
  width: number;
  height: number;
  layers: LayerNode[];
  activeLayerId: string;
  selection: RectSelection | null;
  metadata: DocumentMetadata;
}

export interface UsedColor {
  hex: string;
  count: number;
}

export interface CreateBlankDocumentOptions {
  id?: string;
  name?: string;
  width: number;
  height: number;
  layerId?: string;
  layerName?: string;
  metadata?: Partial<DocumentMetadata>;
}

export function createBlankDocument(options: CreateBlankDocumentOptions): PixelDocument {
  assertValidDimension(options.width, "width");
  assertValidDimension(options.height, "height");

  const createdAt = options.metadata?.createdAt ?? new Date().toISOString();
  const updatedAt = options.metadata?.updatedAt ?? createdAt;
  const documentId = options.id ?? `doc-${createdAt}`;
  const layer: PixelLayer = {
    id: options.layerId ?? `${documentId}-layer-1`,
    name: options.layerName ?? "Layer 1",
    kind: "pixel",
    visible: true,
    opacity: 1,
    blendMode: "normal",
    locked: false,
    pixels: createPixelBuffer(options.width, options.height),
  };

  return {
    id: documentId,
    name: options.name ?? `Untitled ${options.width}x${options.height}`,
    width: options.width,
    height: options.height,
    layers: [layer],
    activeLayerId: layer.id,
    selection: null,
    metadata: {
      createdAt,
      updatedAt,
      colorProfile: options.metadata?.colorProfile ?? "srgb",
    },
  };
}

export function createPixelBuffer(width: number, height: number): Uint8ClampedArray {
  return new Uint8ClampedArray(width * height * 4);
}

export function pixelOffset(width: number, x: number, y: number): number {
  return (y * width + x) * 4;
}

export function setPixel(
  buffer: Uint8ClampedArray,
  width: number,
  x: number,
  y: number,
  rgba: readonly [number, number, number, number],
): void {
  if (x < 0 || y < 0 || x >= width || pixelOffset(width, x, y) >= buffer.length) {
    return;
  }

  const offset = pixelOffset(width, x, y);
  buffer[offset] = rgba[0];
  buffer[offset + 1] = rgba[1];
  buffer[offset + 2] = rgba[2];
  buffer[offset + 3] = rgba[3];
}

export function setRect(
  buffer: Uint8ClampedArray,
  width: number,
  x: number,
  y: number,
  rectWidth: number,
  rectHeight: number,
  rgba: readonly [number, number, number, number],
): void {
  for (let yy = y; yy < y + rectHeight; yy += 1) {
    for (let xx = x; xx < x + rectWidth; xx += 1) {
      setPixel(buffer, width, xx, yy, rgba);
    }
  }
}

export function flattenPixelLayers(layers: readonly LayerNode[]): PixelLayer[] {
  const flattened: PixelLayer[] = [];

  for (const layer of layers) {
    if (!layer.visible) {
      continue;
    }

    if (layer.kind === "group") {
      flattened.push(...flattenPixelLayers(layer.children));
      continue;
    }

    flattened.push(layer);
  }

  return flattened;
}

export function collectUsedColors(document: PixelDocument): UsedColor[] {
  const colorCounts = new Map<string, number>();

  for (const layer of flattenPixelLayers(document.layers)) {
    for (let index = 0; index < layer.pixels.length; index += 4) {
      const alpha = layer.pixels[index + 3];

      if (alpha === 0) {
        continue;
      }

      const hex = rgbToHex(layer.pixels[index], layer.pixels[index + 1], layer.pixels[index + 2]);
      colorCounts.set(hex, (colorCounts.get(hex) ?? 0) + 1);
    }
  }

  return Array.from(colorCounts, ([hex, count]) => ({ hex, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 18);
}

export function rgbToHex(red: number, green: number, blue: number): string {
  return `#${toHex(red)}${toHex(green)}${toHex(blue)}`;
}

function toHex(value: number): string {
  return Math.max(0, Math.min(255, value)).toString(16).padStart(2, "0");
}

function assertValidDimension(value: number, name: string): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new RangeError(`Document ${name} must be a positive integer.`);
  }
}
