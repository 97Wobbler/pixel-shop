export interface ClientPoint {
  clientX: number;
  clientY: number;
}

export interface CanvasBoundingRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface DocumentDimensions {
  width: number;
  height: number;
}

export interface DocumentPixel {
  x: number;
  y: number;
}

export function clientToDocumentPixel(
  point: ClientPoint,
  rect: CanvasBoundingRect,
  documentDimensions: DocumentDimensions,
): DocumentPixel | null {
  if (
    !isPositiveFinite(rect.width) ||
    !isPositiveFinite(rect.height) ||
    !isPositiveFinite(documentDimensions.width) ||
    !isPositiveFinite(documentDimensions.height)
  ) {
    return null;
  }

  const xWithinCanvas = point.clientX - rect.left;
  const yWithinCanvas = point.clientY - rect.top;

  if (
    !Number.isFinite(xWithinCanvas) ||
    !Number.isFinite(yWithinCanvas) ||
    xWithinCanvas < 0 ||
    yWithinCanvas < 0 ||
    xWithinCanvas >= rect.width ||
    yWithinCanvas >= rect.height
  ) {
    return null;
  }

  const x = Math.floor((xWithinCanvas / rect.width) * documentDimensions.width);
  const y = Math.floor((yWithinCanvas / rect.height) * documentDimensions.height);

  if (x < 0 || y < 0 || x >= documentDimensions.width || y >= documentDimensions.height) {
    return null;
  }

  return { x, y };
}

function isPositiveFinite(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}
