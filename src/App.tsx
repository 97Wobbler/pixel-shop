import { useState } from "react";
import {
  Download,
  Eraser,
  Eye,
  Grid3X3,
  Hand,
  History,
  Layers,
  MousePointer2,
  PaintBucket,
  Pencil,
  Pipette,
  Plus,
  Redo2,
  SquareDashedMousePointer,
  Trash2,
  Undo2,
  ZoomIn,
} from "lucide-react";
import { PixelCanvas } from "./components/PixelCanvas";
import { sampleDocumentColor } from "./editor/colorSampling";
import {
  collectUsedColors,
  createBlankDocument,
  rgbToHex,
  type ToolId,
} from "./editor/document";
import { exportDocumentImage } from "./editor/exportImage";
import { createActiveLayerFloodFillPatch } from "./editor/floodFill";
import { canRedo, canUndo, execute, redo, undo } from "./editor/history";
import {
  createActiveLayerPixelPatchCommand,
  createPixelPatchCommand,
  type Rgba,
} from "./editor/pixelCommands";
import { createInitialEditorState, type EditorState } from "./editor/state";

const tools: Array<{ id: ToolId; label: string; icon: typeof Pencil }> = [
  { id: "pencil", label: "Pencil", icon: Pencil },
  { id: "eraser", label: "Eraser", icon: Eraser },
  { id: "eyedropper", label: "Eyedropper", icon: Pipette },
  { id: "bucket", label: "Bucket", icon: PaintBucket },
  { id: "selection", label: "Selection", icon: SquareDashedMousePointer },
  { id: "move", label: "Move", icon: MousePointer2 },
];

const zoomLevels = [8, 12, 16, 20];

function createStartupEditorState(): EditorState {
  return createInitialEditorState({
    document: createBlankDocument({
      name: "Untitled 32x32",
      width: 32,
      height: 32,
    }),
  });
}

interface PixelToolEdit {
  readonly label: string;
  readonly rgba: Rgba;
}

function App() {
  const [editorState, setEditorState] = useState<EditorState>(createStartupEditorState);
  const [isExporting, setIsExporting] = useState(false);
  const {
    activeTool,
    currentColor,
    document,
    history,
    showGrid,
    showSelection,
    zoom,
  } = editorState;
  const usedColors = collectUsedColors(document);
  const currentColorHex = rgbToHex(currentColor.red, currentColor.green, currentColor.blue);
  const hasUndo = canUndo(history);
  const hasRedo = canRedo(history);

  function setActiveTool(activeTool: ToolId): void {
    setEditorState((current) =>
      current.activeTool === activeTool ? current : { ...current, activeTool },
    );
  }

  function setZoom(zoom: number): void {
    setEditorState((current) => (current.zoom === zoom ? current : { ...current, zoom }));
  }

  function toggleGrid(): void {
    setEditorState((current) => ({ ...current, showGrid: !current.showGrid }));
  }

  function toggleSelectionPreview(): void {
    setEditorState((current) => ({ ...current, showSelection: !current.showSelection }));
  }

  function handleUndo(): void {
    setEditorState((current) => {
      const transition = undo(current.history, current.document);

      if (transition.command === null) {
        return current;
      }

      return {
        ...current,
        document: transition.state,
        history: transition.history,
      };
    });
  }

  function handleRedo(): void {
    setEditorState((current) => {
      const transition = redo(current.history, current.document);

      if (transition.command === null) {
        return current;
      }

      return {
        ...current,
        document: transition.state,
        history: transition.history,
      };
    });
  }

  function handleCanvasPointerDown(pixel: { x: number; y: number }): void {
    setEditorState((current) => {
      if (current.activeTool === "eyedropper") {
        const sampledColor = sampleDocumentColor(current.document, pixel);

        if (sampledColor === null) {
          return current;
        }

        return {
          ...current,
          currentColor: sampledColor,
        };
      }

      if (current.activeTool === "bucket") {
        const patch = createActiveLayerFloodFillPatch(current.document, pixel, [
          current.currentColor.red,
          current.currentColor.green,
          current.currentColor.blue,
          255,
        ]);

        if (patch === null) {
          return current;
        }

        const transition = execute(
          current.history,
          current.document,
          createPixelPatchCommand("Bucket", patch),
        );

        return {
          ...current,
          document: transition.state,
          history: transition.history,
        };
      }

      const edit = createPixelToolEdit(current);

      if (edit === null) {
        return current;
      }

      const command = createActiveLayerPixelPatchCommand(current.document, edit.label, [
        {
          x: pixel.x,
          y: pixel.y,
          rgba: edit.rgba,
        },
      ]);

      if (command === null) {
        return current;
      }

      const transition = execute(current.history, current.document, command);

      return {
        ...current,
        document: transition.state,
        history: transition.history,
      };
    });
  }

  async function handleExport(): Promise<void> {
    if (isExporting) {
      return;
    }

    setIsExporting(true);

    try {
      const blob = await exportDocumentImage(document, { format: "png" });
      downloadBlob(blob, createExportFileName(document.name));
    } catch (error) {
      console.error("PNG export failed.", error);
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <main className="app-shell">
      <aside className="tool-rail" aria-label="Tools">
        <div className="app-mark">PS</div>
        <div className="tool-stack">
          {tools.map((tool) => {
            const Icon = tool.icon;
            const isActive = activeTool === tool.id;

            return (
              <button
                className={`icon-button ${isActive ? "is-active" : ""}`}
                key={tool.id}
                title={tool.label}
                aria-label={tool.label}
                aria-pressed={isActive}
                onClick={() => setActiveTool(tool.id)}
                type="button"
              >
                <Icon size={20} strokeWidth={2} />
              </button>
            );
          })}
        </div>
      </aside>

      <section className="workspace" aria-label="Editor workspace">
        <header className="top-bar">
          <div className="document-heading">
            <strong>{document.name}</strong>
            <span>{document.width}x{document.height}px</span>
          </div>

          <div className="option-strip" aria-label="Canvas options">
            <button
              className="tool-option"
              type="button"
              title="Undo"
              aria-label="Undo"
              disabled={!hasUndo}
              onClick={handleUndo}
            >
              <Undo2 size={18} />
            </button>
            <button
              className="tool-option"
              type="button"
              title="Redo"
              aria-label="Redo"
              disabled={!hasRedo}
              onClick={handleRedo}
            >
              <Redo2 size={18} />
            </button>
            <span className="divider" />
            <label className="select-control">
              <ZoomIn size={17} />
              <select value={zoom} onChange={(event) => setZoom(Number(event.target.value))}>
                {zoomLevels.map((level) => (
                  <option key={level} value={level}>
                    {level * 100}%
                  </option>
                ))}
              </select>
            </label>
            <button
              className={`tool-option ${showGrid ? "is-active" : ""}`}
              type="button"
              title="Grid"
              aria-label="Grid"
              aria-pressed={showGrid}
              onClick={toggleGrid}
            >
              <Grid3X3 size={18} />
            </button>
            <button
              className={`tool-option ${showSelection ? "is-active" : ""}`}
              type="button"
              title="Selection"
              aria-label="Selection"
              aria-pressed={showSelection}
              onClick={toggleSelectionPreview}
            >
              <SquareDashedMousePointer size={18} />
            </button>
          </div>

          <button
            className="export-button"
            type="button"
            title="Export PNG"
            aria-label="Export PNG"
            aria-busy={isExporting}
            disabled={isExporting}
            onClick={() => {
              void handleExport();
            }}
          >
            <Download size={18} />
            Export
          </button>
        </header>

        <div className="stage-wrap">
          <div className="stage-mat">
            <PixelCanvas
              document={document}
              zoom={zoom}
              showGrid={showGrid}
              showSelection={showSelection}
              onPointerDown={handleCanvasPointerDown}
            />
          </div>
        </div>
      </section>

      <aside className="panel-rail" aria-label="Panels">
        <section className="panel">
          <header className="panel-heading">
            <span><Layers size={17} /> Layers</span>
            <div className="panel-actions">
              <button type="button" title="Add layer" aria-label="Add layer">
                <Plus size={16} />
              </button>
              <button type="button" title="Delete layer" aria-label="Delete layer">
                <Trash2 size={16} />
              </button>
            </div>
          </header>
          <div className="layer-list">
            {[...document.layers].reverse().map((layer) => (
              <button
                className={`layer-row ${layer.id === document.activeLayerId ? "is-active" : ""}`}
                key={layer.id}
                type="button"
              >
                <Eye size={16} />
                <span>{layer.name}</span>
                <small>{Math.round(layer.opacity * 100)}%</small>
              </button>
            ))}
          </div>
        </section>

        <section className="panel">
          <header className="panel-heading">
            <span><Pipette size={17} /> Colors</span>
          </header>
          <div className="swatch-grid">
            {usedColors.map((color) => (
              <button
                className="swatch"
                key={color.hex}
                style={{ backgroundColor: color.hex }}
                title={`${color.hex} ${color.count}`}
                aria-label={`${color.hex} ${color.count}`}
                type="button"
              />
            ))}
          </div>
        </section>

        <section className="panel">
          <header className="panel-heading">
            <span><History size={17} /> History</span>
          </header>
          <ol className="history-list">
            <li>New document</li>
            {history.undoStack.map((command, index) => (
              <li key={`${command.label}-${index}`}>{command.label}</li>
            ))}
          </ol>
        </section>

        <section className="panel compact-panel">
          <div className="status-row">
            <Hand size={17} />
            <span>{activeTool}</span>
            <strong>{currentColorHex}</strong>
          </div>
        </section>
      </aside>
    </main>
  );
}

function createPixelToolEdit(editorState: EditorState): PixelToolEdit | null {
  if (editorState.activeTool === "pencil") {
    return {
      label: "Pencil",
      rgba: [
        editorState.currentColor.red,
        editorState.currentColor.green,
        editorState.currentColor.blue,
        255,
      ],
    };
  }

  if (editorState.activeTool === "eraser") {
    return {
      label: "Eraser",
      rgba: [0, 0, 0, 0],
    };
  }

  return null;
}

function createExportFileName(documentName: string): string {
  const trimmedName = documentName.trim();
  const baseName = trimmedName.length > 0 ? trimmedName : "pixel-shop";
  const safeName = baseName
    .replace(/\.(png|webp)$/i, "")
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, " ")
    .trim();

  return `${safeName || "pixel-shop"}.png`;
}

function downloadBlob(blob: Blob, fileName: string): void {
  const objectUrl = window.URL.createObjectURL(blob);

  try {
    const link = window.document.createElement("a");
    link.href = objectUrl;
    link.download = fileName;
    link.style.display = "none";
    window.document.body.append(link);
    link.click();
    link.remove();
  } finally {
    window.setTimeout(() => {
      window.URL.revokeObjectURL(objectUrl);
    }, 0);
  }
}

export default App;
