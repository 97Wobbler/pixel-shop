import { useEffect, useMemo, useRef, type PointerEvent } from "react";
import type { PixelDocument } from "../editor/document";
import { clientToDocumentPixel, type DocumentPixel } from "../editor/coordinates";
import { renderDocumentPixels } from "../editor/render";

const CHECKERBOARD_DOCUMENT_CELL_SIZE = 2;
const CHECKERBOARD_LIGHT = "#d2d0c8";
const CHECKERBOARD_DARK = "#9f9d96";

type PixelCanvasPointerCallback = (
  pixel: DocumentPixel,
  event: PointerEvent<HTMLCanvasElement>,
) => void;

type PixelCanvasPointerEndCallback = (
  pixel: DocumentPixel | null,
  event: PointerEvent<HTMLCanvasElement>,
) => void;

interface PixelCanvasProps {
  document: PixelDocument;
  zoom: number;
  showGrid: boolean;
  showSelection: boolean;
  onPointerDown?: PixelCanvasPointerCallback;
  onPointerMove?: PixelCanvasPointerCallback;
  onPointerEnd?: PixelCanvasPointerEndCallback;
  onPointerCancel?: PixelCanvasPointerEndCallback;
  onPointerUp?: PixelCanvasPointerCallback;
}

export function PixelCanvas({
  document,
  zoom,
  showGrid,
  showSelection,
  onPointerDown,
  onPointerMove,
  onPointerEnd,
  onPointerCancel,
  onPointerUp,
}: PixelCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activePointerIdsRef = useRef<Set<number>>(new Set());
  const lastPointerPixelsRef = useRef<Map<number, DocumentPixel>>(new Map());
  const renderedPixels = useMemo(() => renderDocumentPixels(document), [document]);

  function getDocumentPixel(event: PointerEvent<HTMLCanvasElement>): DocumentPixel | null {
    return clientToDocumentPixel(event, event.currentTarget.getBoundingClientRect(), {
      width: document.width,
      height: document.height,
    });
  }

  function dispatchPointerCallback(
    event: PointerEvent<HTMLCanvasElement>,
    callback: PixelCanvasPointerCallback | undefined,
  ): void {
    if (!callback) {
      return;
    }

    const pixel = getDocumentPixel(event);

    if (pixel) {
      rememberPointerPixel(event.pointerId, pixel);
      callback(pixel, event);
    }
  }

  function dispatchPointerEndCallback(
    event: PointerEvent<HTMLCanvasElement>,
    callback: PixelCanvasPointerEndCallback | undefined,
    fallbackCallback?: PixelCanvasPointerCallback,
  ): void {
    const pixel = getDocumentPixel(event) ?? lastPointerPixelsRef.current.get(event.pointerId) ?? null;

    if (callback) {
      callback(pixel, event);
      return;
    }

    if (pixel && fallbackCallback) {
      fallbackCallback(pixel, event);
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLCanvasElement>): void {
    const pixel = getDocumentPixel(event);

    if (!pixel) {
      return;
    }

    activePointerIdsRef.current.add(event.pointerId);
    rememberPointerPixel(event.pointerId, pixel);
    event.currentTarget.setPointerCapture(event.pointerId);
    onPointerDown?.(pixel, event);
  }

  function handlePointerMove(event: PointerEvent<HTMLCanvasElement>): void {
    if (!activePointerIdsRef.current.has(event.pointerId)) {
      return;
    }

    dispatchPointerCallback(event, onPointerMove);
  }

  function handlePointerEnd(event: PointerEvent<HTMLCanvasElement>): void {
    if (!activePointerIdsRef.current.has(event.pointerId)) {
      return;
    }

    dispatchPointerEndCallback(event, onPointerEnd, onPointerUp);
    releasePointer(event);
  }

  function handlePointerCancel(event: PointerEvent<HTMLCanvasElement>): void {
    if (!activePointerIdsRef.current.has(event.pointerId)) {
      return;
    }

    dispatchPointerEndCallback(event, onPointerCancel);
    releasePointer(event);
  }

  function handleLostPointerCapture(event: PointerEvent<HTMLCanvasElement>): void {
    if (activePointerIdsRef.current.has(event.pointerId)) {
      dispatchPointerEndCallback(event, onPointerEnd, onPointerUp);
    }

    forgetPointer(event.pointerId);
  }

  function releasePointer(event: PointerEvent<HTMLCanvasElement>): void {
    forgetPointer(event.pointerId);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function rememberPointerPixel(pointerId: number, pixel: DocumentPixel): void {
    lastPointerPixelsRef.current.set(pointerId, { x: pixel.x, y: pixel.y });
  }

  function forgetPointer(pointerId: number): void {
    activePointerIdsRef.current.delete(pointerId);
    lastPointerPixelsRef.current.delete(pointerId);
  }

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const context = canvas.getContext("2d");

    if (!context) {
      return;
    }

    const pixelCanvas = window.document.createElement("canvas");
    const pixelContext = pixelCanvas.getContext("2d");

    if (!pixelContext) {
      return;
    }

    pixelCanvas.width = document.width;
    pixelCanvas.height = document.height;
    const imageData = pixelContext.createImageData(document.width, document.height);
    imageData.data.set(renderedPixels);
    pixelContext.putImageData(imageData, 0, 0);

    canvas.width = document.width * zoom;
    canvas.height = document.height * zoom;
    context.imageSmoothingEnabled = false;
    context.clearRect(0, 0, canvas.width, canvas.height);
    drawCheckerboard(context, document.width, document.height, zoom);
    context.drawImage(pixelCanvas, 0, 0, canvas.width, canvas.height);

    if (showSelection && document.selection?.type === "rect") {
      drawSelection(context, document.selection, zoom);
    }

    if (showGrid) {
      drawGrid(context, document.width, document.height, zoom);
    }
  }, [document, renderedPixels, showGrid, showSelection, zoom]);

  return (
    <canvas
      ref={canvasRef}
      className="pixel-canvas"
      aria-label={`${document.name} canvas`}
      onLostPointerCapture={handleLostPointerCapture}
      onPointerCancel={handlePointerCancel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      role="img"
    />
  );
}

function drawCheckerboard(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  zoom: number,
): void {
  const cellSize = CHECKERBOARD_DOCUMENT_CELL_SIZE * zoom;
  const canvasWidth = width * zoom;
  const canvasHeight = height * zoom;

  context.save();
  context.fillStyle = CHECKERBOARD_LIGHT;
  context.fillRect(0, 0, canvasWidth, canvasHeight);
  context.fillStyle = CHECKERBOARD_DARK;

  for (let y = 0; y < height; y += CHECKERBOARD_DOCUMENT_CELL_SIZE) {
    for (let x = 0; x < width; x += CHECKERBOARD_DOCUMENT_CELL_SIZE) {
      const cellX = x / CHECKERBOARD_DOCUMENT_CELL_SIZE;
      const cellY = y / CHECKERBOARD_DOCUMENT_CELL_SIZE;

      if ((cellX + cellY) % 2 === 0) {
        context.fillRect(x * zoom, y * zoom, cellSize, cellSize);
      }
    }
  }

  context.restore();
}

function drawGrid(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  zoom: number,
): void {
  if (zoom < 8) {
    return;
  }

  context.save();
  context.lineWidth = 1;
  context.strokeStyle = "rgba(255, 255, 255, 0.14)";

  for (let x = 1; x < width; x += 1) {
    context.beginPath();
    context.moveTo(x * zoom + 0.5, 0);
    context.lineTo(x * zoom + 0.5, height * zoom);
    context.stroke();
  }

  for (let y = 1; y < height; y += 1) {
    context.beginPath();
    context.moveTo(0, y * zoom + 0.5);
    context.lineTo(width * zoom, y * zoom + 0.5);
    context.stroke();
  }

  context.restore();
}

function drawSelection(
  context: CanvasRenderingContext2D,
  selection: NonNullable<PixelDocument["selection"]>,
  zoom: number,
): void {
  context.save();
  context.lineWidth = 2;
  context.setLineDash([6, 4]);
  context.strokeStyle = "#f2b84b";
  context.strokeRect(
    selection.x * zoom + 1,
    selection.y * zoom + 1,
    selection.width * zoom - 2,
    selection.height * zoom - 2,
  );
  context.restore();
}
