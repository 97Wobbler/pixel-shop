import { describe, expect, it } from "vitest";

import { createHardPixelStrokePath, updateStrokeCoordinates } from "./stroke";

describe("createHardPixelStrokePath", () => {
  it("interpolates horizontal document pixels", () => {
    expect(createHardPixelStrokePath([{ x: 1, y: 2 }, { x: 4, y: 2 }])).toEqual([
      { x: 1, y: 2 },
      { x: 2, y: 2 },
      { x: 3, y: 2 },
      { x: 4, y: 2 },
    ]);
  });

  it("interpolates vertical document pixels", () => {
    expect(createHardPixelStrokePath([{ x: 3, y: 1 }, { x: 3, y: 4 }])).toEqual([
      { x: 3, y: 1 },
      { x: 3, y: 2 },
      { x: 3, y: 3 },
      { x: 3, y: 4 },
    ]);
  });

  it("interpolates diagonal document pixels", () => {
    expect(createHardPixelStrokePath([{ x: 0, y: 0 }, { x: 3, y: 3 }])).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 2, y: 2 },
      { x: 3, y: 3 },
    ]);
  });

  it("interpolates steep document pixel lines", () => {
    expect(createHardPixelStrokePath([{ x: 1, y: 1 }, { x: 3, y: 6 }])).toEqual([
      { x: 1, y: 1 },
      { x: 1, y: 2 },
      { x: 2, y: 3 },
      { x: 2, y: 4 },
      { x: 3, y: 5 },
      { x: 3, y: 6 },
    ]);
  });

  it("preserves reversed stroke order", () => {
    expect(createHardPixelStrokePath([{ x: 5, y: 2 }, { x: 0, y: 0 }])).toEqual([
      { x: 5, y: 2 },
      { x: 4, y: 2 },
      { x: 3, y: 1 },
      { x: 2, y: 1 },
      { x: 1, y: 0 },
      { x: 0, y: 0 },
    ]);
  });

  it("collapses repeated input pixels to one coordinate", () => {
    expect(createHardPixelStrokePath([
      { x: 2, y: 2 },
      { x: 2, y: 2 },
      { x: 2, y: 2 },
    ])).toEqual([{ x: 2, y: 2 }]);
  });

  it("deduplicates duplicate inputs while preserving first-seen order", () => {
    expect(createHardPixelStrokePath([
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 3, y: 0 },
    ])).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 3, y: 0 },
    ]);
  });
});

describe("updateStrokeCoordinates", () => {
  it("appends freehand coordinates", () => {
    expect(updateStrokeCoordinates([
      { x: 1, y: 1 },
      { x: 2, y: 1 },
    ], { x: 3, y: 2 })).toEqual([
      { x: 1, y: 1 },
      { x: 2, y: 1 },
      { x: 3, y: 2 },
    ]);
  });

  it("keeps duplicate freehand coordinates unchanged", () => {
    const coordinates = [{ x: 1, y: 1 }];

    expect(updateStrokeCoordinates(coordinates, { x: 1, y: 1 })).toBe(coordinates);
  });

  it("replaces a freehand path with a straight start and end coordinate", () => {
    expect(updateStrokeCoordinates([
      { x: 1, y: 1 },
      { x: 2, y: 4 },
      { x: 5, y: 5 },
    ], { x: 8, y: 2 }, { straightLine: true })).toEqual([
      { x: 1, y: 1 },
      { x: 8, y: 2 },
    ]);
  });

  it("keeps a straight stroke as one coordinate when the endpoint is the start", () => {
    expect(updateStrokeCoordinates([
      { x: 4, y: 4 },
      { x: 8, y: 8 },
    ], { x: 4, y: 4 }, { straightLine: true })).toEqual([
      { x: 4, y: 4 },
    ]);
  });
});
