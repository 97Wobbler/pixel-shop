import type { PixelDocument } from "./document";
import { renderDocumentPixels } from "./render";

export const EXPORT_IMAGE_MIME_TYPES = {
  png: "image/png",
  webp: "image/webp",
} as const;

export type ExportImageFormat = keyof typeof EXPORT_IMAGE_MIME_TYPES;
export type ExportImageMimeType = (typeof EXPORT_IMAGE_MIME_TYPES)[ExportImageFormat];

export interface ExportImageOptions {
  format?: ExportImageFormat;
  quality?: number;
}

export async function exportDocumentImage(
  pixelDocument: PixelDocument,
  options: ExportImageOptions = {},
): Promise<Blob> {
  const format = options.format ?? "png";
  const mimeType = EXPORT_IMAGE_MIME_TYPES[format];
  const canvas = createExportCanvas(pixelDocument);

  return serializeCanvas(canvas, mimeType, normalizeQuality(options.quality));
}

export function createExportCanvas(pixelDocument: PixelDocument): HTMLCanvasElement {
  assertValidCanvasSize(pixelDocument);

  const canvas = createTemporaryCanvas(pixelDocument.width, pixelDocument.height);
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Canvas 2D context is unavailable.");
  }

  const imageData = context.createImageData(pixelDocument.width, pixelDocument.height);
  imageData.data.set(renderDocumentPixels(pixelDocument));
  context.putImageData(imageData, 0, 0);

  return canvas;
}

function createTemporaryCanvas(width: number, height: number): HTMLCanvasElement {
  if (typeof window === "undefined" || !window.document) {
    throw new Error("Image export requires a browser document.");
  }

  const canvas = window.document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  return canvas;
}

function serializeCanvas(
  canvas: HTMLCanvasElement,
  mimeType: ExportImageMimeType,
  quality: number | undefined,
): Promise<Blob> {
  if (typeof canvas.toBlob !== "function") {
    return Promise.reject(new Error("Canvas blob export is unavailable."));
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error(`Unable to serialize ${mimeType} export.`));
        return;
      }

      if (mimeType === "image/webp" && blob.type !== mimeType) {
        reject(new Error("WebP export is not supported by this browser."));
        return;
      }

      resolve(blob);
    }, mimeType, quality);
  });
}

function normalizeQuality(quality: number | undefined): number | undefined {
  if (quality === undefined) {
    return undefined;
  }

  if (!Number.isFinite(quality) || quality < 0 || quality > 1) {
    throw new RangeError("Export quality must be a number between 0 and 1.");
  }

  return quality;
}

function assertValidCanvasSize(pixelDocument: PixelDocument): void {
  if (!Number.isInteger(pixelDocument.width) || pixelDocument.width <= 0) {
    throw new RangeError("Export width must be a positive integer.");
  }

  if (!Number.isInteger(pixelDocument.height) || pixelDocument.height <= 0) {
    throw new RangeError("Export height must be a positive integer.");
  }
}
