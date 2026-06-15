export interface StrokeCoordinate {
  readonly x: number;
  readonly y: number;
}

export interface UpdateStrokeCoordinatesOptions {
  readonly straightLine?: boolean;
}

export function createHardPixelStrokePath(
  coordinates: readonly StrokeCoordinate[],
): StrokeCoordinate[] {
  const path: StrokeCoordinate[] = [];
  const seenCoordinates = new Set<string>();
  let previous: StrokeCoordinate | null = null;

  for (const coordinate of coordinates) {
    assertDocumentPixel(coordinate);

    if (previous === null) {
      appendCoordinate(path, seenCoordinates, coordinate);
      previous = coordinate;
      continue;
    }

    for (const interpolatedCoordinate of interpolateLine(previous, coordinate)) {
      appendCoordinate(path, seenCoordinates, interpolatedCoordinate);
    }

    previous = coordinate;
  }

  return path;
}

export function updateStrokeCoordinates(
  coordinates: readonly StrokeCoordinate[],
  coordinate: StrokeCoordinate,
  options: UpdateStrokeCoordinatesOptions = {},
): readonly StrokeCoordinate[] {
  assertDocumentPixel(coordinate);

  if (coordinates.length === 0) {
    return [{ x: coordinate.x, y: coordinate.y }];
  }

  const start = coordinates[0];

  if (start === undefined) {
    return [{ x: coordinate.x, y: coordinate.y }];
  }

  assertDocumentPixel(start);

  if (options.straightLine) {
    const nextCoordinates = sameCoordinate(start, coordinate)
      ? [{ x: start.x, y: start.y }]
      : [
          { x: start.x, y: start.y },
          { x: coordinate.x, y: coordinate.y },
        ];

    return sameCoordinateSequence(coordinates, nextCoordinates)
      ? coordinates
      : nextCoordinates;
  }

  const previousCoordinate = coordinates.at(-1);

  if (previousCoordinate !== undefined && sameCoordinate(previousCoordinate, coordinate)) {
    return coordinates;
  }

  return [...coordinates, { x: coordinate.x, y: coordinate.y }];
}

function interpolateLine(
  start: StrokeCoordinate,
  end: StrokeCoordinate,
): StrokeCoordinate[] {
  const coordinates: StrokeCoordinate[] = [];
  let x = start.x;
  let y = start.y;
  const dx = Math.abs(end.x - start.x);
  const dy = Math.abs(end.y - start.y);
  const stepX = start.x < end.x ? 1 : -1;
  const stepY = start.y < end.y ? 1 : -1;
  let error = dx - dy;

  while (true) {
    coordinates.push({ x, y });

    if (x === end.x && y === end.y) {
      break;
    }

    const doubledError = error * 2;

    if (doubledError > -dy) {
      error -= dy;
      x += stepX;
    }

    if (doubledError < dx) {
      error += dx;
      y += stepY;
    }
  }

  return coordinates;
}

function appendCoordinate(
  path: StrokeCoordinate[],
  seenCoordinates: Set<string>,
  coordinate: StrokeCoordinate,
): void {
  const key = coordinateKey(coordinate);

  if (seenCoordinates.has(key)) {
    return;
  }

  seenCoordinates.add(key);
  path.push({ x: coordinate.x, y: coordinate.y });
}

function assertDocumentPixel(coordinate: StrokeCoordinate): void {
  if (!Number.isInteger(coordinate.x) || !Number.isInteger(coordinate.y)) {
    throw new RangeError("Stroke coordinates must be integer document pixels.");
  }
}

function sameCoordinate(left: StrokeCoordinate, right: StrokeCoordinate): boolean {
  return left.x === right.x && left.y === right.y;
}

function sameCoordinateSequence(
  left: readonly StrokeCoordinate[],
  right: readonly StrokeCoordinate[],
): boolean {
  return left.length === right.length
    && left.every((coordinate, index) => {
      const rightCoordinate = right[index];

      return rightCoordinate !== undefined && sameCoordinate(coordinate, rightCoordinate);
    });
}

function coordinateKey(coordinate: StrokeCoordinate): string {
  return `${coordinate.x},${coordinate.y}`;
}
