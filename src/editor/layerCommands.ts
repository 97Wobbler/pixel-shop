import { createPixelBuffer } from "./document";
import type { LayerNode, PixelDocument, PixelLayer } from "./document";
import type { Command } from "./history";

export interface CreateBlankPixelLayerOptions {
  readonly id?: string;
  readonly name?: string;
}

export interface CreateBlankPixelLayerCommandOptions extends CreateBlankPixelLayerOptions {
  readonly label?: string;
}

export function createBlankPixelLayer(
  document: PixelDocument,
  options: CreateBlankPixelLayerOptions = {},
): PixelLayer {
  return {
    id: options.id ?? createUniqueLayerId(document),
    name: options.name ?? createLayerName(document),
    kind: "pixel",
    visible: true,
    opacity: 1,
    blendMode: "normal",
    locked: false,
    pixels: createPixelBuffer(document.width, document.height),
  };
}

export function createBlankPixelLayerCommand(
  document: PixelDocument,
  options: CreateBlankPixelLayerCommandOptions = {},
): Command<PixelDocument> {
  const layer = createBlankPixelLayer(document, options);
  const previousActiveLayerId = document.activeLayerId;

  return {
    label: options.label ?? "Add layer",
    apply: (currentDocument) => addLayer(currentDocument, layer),
    undo: (currentDocument) => removeLayer(currentDocument, layer.id, previousActiveLayerId),
    redo: (currentDocument) => addLayer(currentDocument, layer),
  };
}

function addLayer(document: PixelDocument, layer: PixelLayer): PixelDocument {
  if (hasLayerNode(document.layers, layer.id)) {
    throw new Error(`Cannot add layer: layer "${layer.id}" already exists.`);
  }

  return {
    ...document,
    layers: [...document.layers, clonePixelLayer(layer)],
    activeLayerId: layer.id,
  };
}

function removeLayer(
  document: PixelDocument,
  layerId: string,
  previousActiveLayerId: string,
): PixelDocument {
  if (!document.layers.some((layer) => layer.id === layerId)) {
    throw new Error(`Cannot remove layer: layer "${layerId}" was not found.`);
  }

  const layers = document.layers.filter((layer) => layer.id !== layerId);

  return {
    ...document,
    layers,
    activeLayerId: hasLayerNode(layers, previousActiveLayerId)
      ? previousActiveLayerId
      : document.activeLayerId === layerId
        ? layers[0]?.id ?? previousActiveLayerId
        : document.activeLayerId,
  };
}

function clonePixelLayer(layer: PixelLayer): PixelLayer {
  return {
    ...layer,
    pixels: new Uint8ClampedArray(layer.pixels),
  };
}

function createUniqueLayerId(document: PixelDocument): string {
  const existingIds = new Set<string>();
  collectLayerIds(document.layers, existingIds);

  let index = existingIds.size + 1;
  let id = `layer-${index}`;

  while (existingIds.has(id)) {
    index += 1;
    id = `layer-${index}`;
  }

  return id;
}

function createLayerName(document: PixelDocument): string {
  return `Layer ${countPixelLayers(document.layers) + 1}`;
}

function collectLayerIds(layers: readonly LayerNode[], ids: Set<string>): void {
  for (const layer of layers) {
    ids.add(layer.id);

    if (layer.kind === "group") {
      collectLayerIds(layer.children, ids);
    }
  }
}

function countPixelLayers(layers: readonly LayerNode[]): number {
  let count = 0;

  for (const layer of layers) {
    if (layer.kind === "group") {
      count += countPixelLayers(layer.children);
      continue;
    }

    count += 1;
  }

  return count;
}

function hasLayerNode(layers: readonly LayerNode[], id: string): boolean {
  for (const layer of layers) {
    if (layer.id === id) {
      return true;
    }

    if (layer.kind === "group" && hasLayerNode(layer.children, id)) {
      return true;
    }
  }

  return false;
}
