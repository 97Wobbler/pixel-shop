import { describe, expect, it } from "vitest";
import { clientToDocumentPixel } from "./coordinates";

describe("clientToDocumentPixel", () => {
  const rect = {
    left: 10,
    top: 20,
    width: 320,
    height: 160,
  };

  const documentDimensions = {
    width: 32,
    height: 16,
  };

  it("maps an inside client point to an integer document pixel", () => {
    expect(
      clientToDocumentPixel(
        {
          clientX: 160,
          clientY: 90,
        },
        rect,
        documentDimensions,
      ),
    ).toEqual({ x: 15, y: 7 });
  });

  it("keeps top-left and bottom-right edge pixels in bounds", () => {
    expect(
      clientToDocumentPixel(
        {
          clientX: rect.left,
          clientY: rect.top,
        },
        rect,
        documentDimensions,
      ),
    ).toEqual({ x: 0, y: 0 });

    expect(
      clientToDocumentPixel(
        {
          clientX: rect.left + rect.width - 0.001,
          clientY: rect.top + rect.height - 0.001,
        },
        rect,
        documentDimensions,
      ),
    ).toEqual({ x: 31, y: 15 });
  });

  it("returns null for outside points", () => {
    expect(
      clientToDocumentPixel(
        {
          clientX: rect.left - 1,
          clientY: rect.top,
        },
        rect,
        documentDimensions,
      ),
    ).toBeNull();

    expect(
      clientToDocumentPixel(
        {
          clientX: rect.left + rect.width,
          clientY: rect.top,
        },
        rect,
        documentDimensions,
      ),
    ).toBeNull();

    expect(
      clientToDocumentPixel(
        {
          clientX: rect.left,
          clientY: rect.top + rect.height,
        },
        rect,
        documentDimensions,
      ),
    ).toBeNull();
  });
});
