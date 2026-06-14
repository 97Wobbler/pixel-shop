export const SUPPORTED_ZOOM_LEVELS = Object.freeze([8, 12, 16, 20] as const);

export type SupportedZoomLevel = (typeof SUPPORTED_ZOOM_LEVELS)[number];

export function stepZoomByWheelDelta(
  currentZoom: number,
  wheelDeltaY: number,
): SupportedZoomLevel {
  if (wheelDeltaY < 0) {
    return nextHigherZoomLevel(currentZoom);
  }

  if (wheelDeltaY > 0) {
    return nextLowerZoomLevel(currentZoom);
  }

  return nearestSupportedZoomLevel(currentZoom);
}

function nextHigherZoomLevel(currentZoom: number): SupportedZoomLevel {
  if (!Number.isFinite(currentZoom)) {
    return SUPPORTED_ZOOM_LEVELS[0];
  }

  for (const zoomLevel of SUPPORTED_ZOOM_LEVELS) {
    if (zoomLevel > currentZoom) {
      return zoomLevel;
    }
  }

  return SUPPORTED_ZOOM_LEVELS[SUPPORTED_ZOOM_LEVELS.length - 1];
}

function nextLowerZoomLevel(currentZoom: number): SupportedZoomLevel {
  if (!Number.isFinite(currentZoom)) {
    return SUPPORTED_ZOOM_LEVELS[0];
  }

  for (let index = SUPPORTED_ZOOM_LEVELS.length - 1; index >= 0; index -= 1) {
    const zoomLevel = SUPPORTED_ZOOM_LEVELS[index];

    if (zoomLevel < currentZoom) {
      return zoomLevel;
    }
  }

  return SUPPORTED_ZOOM_LEVELS[0];
}

function nearestSupportedZoomLevel(currentZoom: number): SupportedZoomLevel {
  if (!Number.isFinite(currentZoom)) {
    return SUPPORTED_ZOOM_LEVELS[0];
  }

  let nearestZoomLevel: SupportedZoomLevel = SUPPORTED_ZOOM_LEVELS[0];
  let nearestDistance = Math.abs(currentZoom - nearestZoomLevel);

  for (const zoomLevel of SUPPORTED_ZOOM_LEVELS) {
    const distance = Math.abs(currentZoom - zoomLevel);

    if (distance < nearestDistance) {
      nearestZoomLevel = zoomLevel;
      nearestDistance = distance;
    }
  }

  return nearestZoomLevel;
}
