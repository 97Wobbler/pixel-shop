import { describe, expect, it } from "vitest";

import { SUPPORTED_ZOOM_LEVELS, stepZoomByWheelDelta } from "./zoom";

describe("stepZoomByWheelDelta", () => {
  it("zooms in to the next supported level for negative wheel delta", () => {
    expect(stepZoomByWheelDelta(8, -1)).toBe(12);
    expect(stepZoomByWheelDelta(12, -120)).toBe(16);
    expect(stepZoomByWheelDelta(16, -240)).toBe(20);
  });

  it("zooms out to the next supported level for positive wheel delta", () => {
    expect(stepZoomByWheelDelta(20, 1)).toBe(16);
    expect(stepZoomByWheelDelta(16, 120)).toBe(12);
    expect(stepZoomByWheelDelta(12, 240)).toBe(8);
  });

  it("clamps at the minimum and maximum supported levels", () => {
    const minZoom = SUPPORTED_ZOOM_LEVELS[0];
    const maxZoom = SUPPORTED_ZOOM_LEVELS[SUPPORTED_ZOOM_LEVELS.length - 1];

    expect(stepZoomByWheelDelta(minZoom, 120)).toBe(minZoom);
    expect(stepZoomByWheelDelta(maxZoom, -120)).toBe(maxZoom);
    expect(stepZoomByWheelDelta(1, 120)).toBe(minZoom);
    expect(stepZoomByWheelDelta(100, -120)).toBe(maxZoom);
  });
});
