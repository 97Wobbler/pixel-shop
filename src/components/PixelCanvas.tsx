import { useEffect, useMemo, useRef, type PointerEvent } from "react";
import type { PixelDocument } from "../editor/document";
import { clientToDocumentPixel, type DocumentPixel } from "../editor/coordinates";
import { renderDocumentPixels } from "../editor/render";

type PixelCanvasPointerCallback = (
  pixel: DocumentPixel,
  event: PointerEvent<HTMLCanvasElement>,
) => void;

interface PixelCanvasProps {
  document: PixelDocument;
  zoom: number;
  showGrid: boolean;
  showSelection: boolean;
  onPointerDown?: PixelCanvasPointerCallback;
  onPointerMove?: PixelCanvasPointerCallback;
  onPointerUp?: PixelCanvasPointerCallback;
}

export function PixelCanvas({
  document,
  zoom,
  showGrid,
  showSelection,
  onPointerDown,
  onPointerMove,
  onPointerUp,
}: PixelCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderedPixels = useMemo(() => renderDocumentPixels(document), [document]);

  function handlePointerEvent(
    event: PointerEvent<HTMLCanvasElement>,
    callback: PixelCanvasPointerCallback | undefined,
  ): void {
    if (!callback) {
      return;
    }

    const pixel = clientToDocumentPixel(event, event.currentTarget.getBoundingClientRect(), {
      width: document.width,
      height: document.height,
    });

    if (!pixel) {
      return;
    }

    callback(pixel, event);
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
      onPointerDown={(event) => handlePointerEvent(event, onPointerDown)}
      onPointerMove={(event) => handlePointerEvent(event, onPointerMove)}
      onPointerUp={(event) => handlePointerEvent(event, onPointerUp)}
      role="img"
    />
  );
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

  for (let x = 0; x <= width; x += 1) {
    context.beginPath();
    context.moveTo(x * zoom + 0.5, 0);
    context.lineTo(x * zoom + 0.5, height * zoom);
    context.stroke();
  }

  for (let y = 0; y <= height; y += 1) {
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
