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

export interface CreateDeleteActivePixelLayerCommandOptions {
  readonly label?: string;
}

export interface CreateTogglePixelLayerVisibilityCommandOptions {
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

export function createDeleteActivePixelLayerCommand(
  document: PixelDocument,
  options: CreateDeleteActivePixelLayerCommandOptions = {},
): Command<PixelDocument> | null {
  const activeLayer = findPixelLayerLocation(document.layers, document.activeLayerId);

  if (activeLayer === null || countPixelLayers(document.layers) <= 1) {
    return null;
  }

  const fallbackActiveLayerId = findFallbackActivePixelLayerId(
    document.layers,
    activeLayer.layer.id,
  );

  if (fallbackActiveLayerId === null) {
    return null;
  }

  const deletedLayer = clonePixelLayer(activeLayer.layer);
  const deletedLayerPath = activeLayer.path;

  return {
    label: options.label ?? "Delete layer",
    apply: (currentDocument) => deletePixelLayer(
      currentDocument,
      deletedLayer.id,
      fallbackActiveLayerId,
    ),
    undo: (currentDocument) => restorePixelLayer(
      currentDocument,
      deletedLayer,
      deletedLayerPath,
    ),
    redo: (currentDocument) => deletePixelLayer(
      currentDocument,
      deletedLayer.id,
      fallbackActiveLayerId,
    ),
  };
}

export function createTogglePixelLayerVisibilityCommand(
  document: PixelDocument,
  layerId: string,
  options: CreateTogglePixelLayerVisibilityCommandOptions = {},
): Command<PixelDocument> | null {
  const targetLayer = findPixelLayerLocation(document.layers, layerId);

  if (targetLayer === null) {
    return null;
  }

  const previousVisible = targetLayer.layer.visible;
  const nextVisible = !previousVisible;

  return {
    label: options.label ?? "Toggle layer visibility",
    apply: (currentDocument) => setPixelLayerVisibility(
      currentDocument,
      layerId,
      nextVisible,
    ),
    undo: (currentDocument) => setPixelLayerVisibility(
      currentDocument,
      layerId,
      previousVisible,
    ),
    redo: (currentDocument) => setPixelLayerVisibility(
      currentDocument,
      layerId,
      nextVisible,
    ),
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

function deletePixelLayer(
  document: PixelDocument,
  layerId: string,
  fallbackActiveLayerId: string,
): PixelDocument {
  const removal = removePixelLayer(document.layers, layerId);

  if (!removal.removed) {
    throw new Error(`Cannot delete layer: layer "${layerId}" was not found.`);
  }

  if (!hasLayerNode(removal.layers, fallbackActiveLayerId)) {
    throw new Error(`Cannot delete layer: fallback layer "${fallbackActiveLayerId}" was not found.`);
  }

  return {
    ...document,
    layers: removal.layers,
    activeLayerId: fallbackActiveLayerId,
  };
}

function restorePixelLayer(
  document: PixelDocument,
  layer: PixelLayer,
  path: readonly number[],
): PixelDocument {
  if (hasLayerNode(document.layers, layer.id)) {
    throw new Error(`Cannot restore layer: layer "${layer.id}" already exists.`);
  }

  return {
    ...document,
    layers: insertLayerAtPath(document.layers, layer, path),
    activeLayerId: layer.id,
  };
}

function setPixelLayerVisibility(
  document: PixelDocument,
  layerId: string,
  visible: boolean,
): PixelDocument {
  const update = updatePixelLayerVisibility(document.layers, layerId, visible);

  if (!update.updated) {
    throw new Error(`Cannot set layer visibility: layer "${layerId}" was not found.`);
  }

  return {
    ...document,
    layers: update.layers,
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

interface PixelLayerLocation {
  readonly layer: PixelLayer;
  readonly path: readonly number[];
}

function findPixelLayerLocation(
  layers: readonly LayerNode[],
  id: string,
  path: readonly number[] = [],
): PixelLayerLocation | null {
  for (let index = 0; index < layers.length; index += 1) {
    const layer = layers[index];
    const layerPath = [...path, index];

    if (layer.id === id) {
      if (layer.kind !== "pixel") {
        return null;
      }

      return {
        layer,
        path: layerPath,
      };
    }

    if (layer.kind === "group") {
      const nestedLayer = findPixelLayerLocation(layer.children, id, layerPath);

      if (nestedLayer !== null) {
        return nestedLayer;
      }
    }
  }

  return null;
}

interface PixelLayerRemoval {
  readonly layers: LayerNode[];
  readonly removed: boolean;
}

interface PixelLayerVisibilityUpdate {
  readonly layers: LayerNode[];
  readonly updated: boolean;
}

function removePixelLayer(
  layers: readonly LayerNode[],
  layerId: string,
): PixelLayerRemoval {
  let removed = false;
  const nextLayers: LayerNode[] = [];

  for (const layer of layers) {
    if (layer.id === layerId) {
      if (layer.kind !== "pixel") {
        throw new Error(`Cannot delete layer: layer "${layerId}" is not a pixel layer.`);
      }

      removed = true;
      continue;
    }

    if (layer.kind === "group") {
      const nestedRemoval = removePixelLayer(layer.children, layerId);

      if (nestedRemoval.removed) {
        removed = true;
        nextLayers.push({
          ...layer,
          children: nestedRemoval.layers,
        });
        continue;
      }
    }

    nextLayers.push(layer);
  }

  return {
    layers: removed ? nextLayers : [...layers],
    removed,
  };
}

function updatePixelLayerVisibility(
  layers: readonly LayerNode[],
  layerId: string,
  visible: boolean,
): PixelLayerVisibilityUpdate {
  let updated = false;
  const nextLayers = layers.map((layer) => {
    if (layer.id === layerId) {
      if (layer.kind !== "pixel") {
        throw new Error(`Cannot set layer visibility: layer "${layerId}" is not a pixel layer.`);
      }

      updated = true;

      return {
        ...layer,
        visible,
      };
    }

    if (layer.kind === "group") {
      const nestedUpdate = updatePixelLayerVisibility(layer.children, layerId, visible);

      if (nestedUpdate.updated) {
        updated = true;

        return {
          ...layer,
          children: nestedUpdate.layers,
        };
      }
    }

    return layer;
  });

  return {
    layers: updated ? nextLayers : [...layers],
    updated,
  };
}

function insertLayerAtPath(
  layers: readonly LayerNode[],
  layer: PixelLayer,
  path: readonly number[],
): LayerNode[] {
  const [index, ...nestedPath] = path;

  if (index === undefined) {
    throw new Error(`Cannot restore layer: path for layer "${layer.id}" is empty.`);
  }

  if (nestedPath.length === 0) {
    const insertionIndex = Math.min(index, layers.length);

    return [
      ...layers.slice(0, insertionIndex),
      clonePixelLayer(layer),
      ...layers.slice(insertionIndex),
    ];
  }

  const parent = layers[index];

  if (parent === undefined || parent.kind !== "group") {
    throw new Error(`Cannot restore layer: parent for layer "${layer.id}" was not found.`);
  }

  return layers.map((candidate, candidateIndex) => {
    if (candidateIndex !== index) {
      return candidate;
    }

    return {
      ...parent,
      children: insertLayerAtPath(parent.children, layer, nestedPath),
    };
  });
}

function clonePixelLayer(layer: PixelLayer): PixelLayer {
  return {
    ...layer,
    pixels: new Uint8ClampedArray(layer.pixels),
  };
}

function findFallbackActivePixelLayerId(
  layers: readonly LayerNode[],
  activeLayerId: string,
): string | null {
  const pixelLayerIds = collectPixelLayerIds(layers);
  const activeIndex = pixelLayerIds.indexOf(activeLayerId);

  if (activeIndex === -1 || pixelLayerIds.length <= 1) {
    return null;
  }

  return pixelLayerIds[activeIndex - 1] ?? pixelLayerIds[activeIndex + 1] ?? null;
}

function collectPixelLayerIds(layers: readonly LayerNode[]): string[] {
  const ids: string[] = [];

  for (const layer of layers) {
    if (layer.kind === "group") {
      ids.push(...collectPixelLayerIds(layer.children));
      continue;
    }

    ids.push(layer.id);
  }

  return ids;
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
