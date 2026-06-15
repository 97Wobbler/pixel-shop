import {
  type ChangeEvent,
  type PointerEvent,
  type WheelEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Download,
  Eraser,
  Eye,
  EyeOff,
  FolderOpen,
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
  type PixelDocument,
  type ToolId,
} from "./editor/document";
import { exportDocumentImage } from "./editor/exportImage";
import { createActiveLayerFloodFillPatch } from "./editor/floodFill";
import { canRedo, canUndo, execute, redo, undo } from "./editor/history";
import { importImageData } from "./editor/importImage";
import { getEditorKeyboardShortcut, type EditorKeyboardShortcut } from "./editor/keyboardShortcuts";
import {
  createBlankPixelLayerCommand,
  createDeleteActivePixelLayerCommand,
  createTogglePixelLayerVisibilityCommand,
} from "./editor/layerCommands";
import {
  applyPixelPatch,
  createActiveLayerPixelPatch,
  createPixelPatchCommand,
  type PixelPatchUpdate,
  type Rgba,
} from "./editor/pixelCommands";
import { createInitialEditorState, type EditorState } from "./editor/state";
import {
  createHardPixelStrokePath,
  updateStrokeCoordinates,
  type StrokeCoordinate,
} from "./editor/stroke";
import { SUPPORTED_ZOOM_LEVELS, stepZoomByWheelDelta } from "./editor/zoom";

const tools: Array<{ id: ToolId; label: string; icon: typeof Pencil; available: boolean }> = [
  { id: "pencil", label: "Pencil", icon: Pencil, available: true },
  { id: "eraser", label: "Eraser", icon: Eraser, available: true },
  { id: "eyedropper", label: "Eyedropper", icon: Pipette, available: true },
  { id: "bucket", label: "Bucket", icon: PaintBucket, available: true },
  { id: "selection", label: "Selection", icon: SquareDashedMousePointer, available: false },
  { id: "move", label: "Move", icon: MousePointer2, available: false },
];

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

interface ActivePixelToolStroke {
  readonly pointerId: number;
  readonly label: string;
  readonly baseDocument: PixelDocument;
  readonly coordinates: readonly StrokeCoordinate[];
  readonly rgba: Rgba;
}

function App() {
  const [editorState, setEditorState] = useState<EditorState>(createStartupEditorState);
  const editorStateRef = useRef(editorState);
  const activePixelToolStrokeRef = useRef<ActivePixelToolStroke | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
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

  function updateEditorState(updater: (current: EditorState) => EditorState): void {
    const current = editorStateRef.current;
    const next = updater(current);

    if (next === current) {
      return;
    }

    editorStateRef.current = next;
    setEditorState(next);
  }

  function setActiveTool(activeTool: ToolId): void {
    if (!isToolAvailable(activeTool)) {
      return;
    }

    updateEditorState((current) =>
      current.activeTool === activeTool ? current : { ...current, activeTool },
    );
  }

  function setCurrentColor(nextColor: EditorState["currentColor"]): void {
    updateEditorState((current) => applyCurrentColor(current, nextColor));
  }

  function setZoom(zoom: number): void {
    updateEditorState((current) => (current.zoom === zoom ? current : { ...current, zoom }));
  }

  function toggleGrid(): void {
    updateEditorState((current) => ({ ...current, showGrid: !current.showGrid }));
  }

  function toggleSelectionPreview(): void {
    updateEditorState((current) => ({ ...current, showSelection: !current.showSelection }));
  }

  function handleCurrentColorChange(event: ChangeEvent<HTMLInputElement>): void {
    setCurrentColor(hexToRgb(event.currentTarget.value));
  }

  function handleSwatchClick(hex: string): void {
    setCurrentColor(hexToRgb(hex));
  }

  function handleAddLayer(): void {
    updateEditorState((current) => {
      const transition = execute(
        current.history,
        current.document,
        createBlankPixelLayerCommand(current.document),
      );

      return {
        ...current,
        document: transition.state,
        history: transition.history,
      };
    });
  }

  function handleDeleteLayer(): void {
    updateEditorState((current) => {
      const command = createDeleteActivePixelLayerCommand(current.document);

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

  function handleToggleLayerVisibility(layerId: string): void {
    updateEditorState((current) => {
      const command = createTogglePixelLayerVisibilityCommand(current.document, layerId);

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

  function setActiveLayer(layerId: string): void {
    updateEditorState((current) => {
      if (current.document.activeLayerId === layerId) {
        return current;
      }

      return {
        ...current,
        document: {
          ...current.document,
          activeLayerId: layerId,
        },
      };
    });
  }

  function handleStageWheel(event: WheelEvent<HTMLDivElement>): void {
    const currentZoom = editorStateRef.current.zoom;
    const nextZoom = stepZoomByWheelDelta(currentZoom, event.deltaY);

    if (nextZoom === currentZoom) {
      return;
    }

    event.preventDefault();
    setZoom(nextZoom);
  }

  function handleUndo(): void {
    updateEditorState((current) => {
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
    updateEditorState((current) => {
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

  useEffect(() => {
    let lastKeyboardShortcut: { readonly shortcut: EditorKeyboardShortcut; readonly time: number }
      | null = null;

    function markKeyboardShortcutHandled(shortcut: EditorKeyboardShortcut): void {
      lastKeyboardShortcut = {
        shortcut,
        time: window.performance.now(),
      };
    }

    function wasShortcutJustHandled(shortcut: EditorKeyboardShortcut): boolean {
      if (lastKeyboardShortcut === null || lastKeyboardShortcut.shortcut !== shortcut) {
        return false;
      }

      return window.performance.now() - lastKeyboardShortcut.time < 100;
    }

    function runHistoryShortcut(shortcut: EditorKeyboardShortcut): void {
      if (shortcut === "redo") {
        handleRedo();
        return;
      }

      handleUndo();
    }

    function handleKeyDown(event: KeyboardEvent): void {
      if (isTextEditingShortcutTarget(event.target)) {
        return;
      }

      const shortcut = getEditorKeyboardShortcut(event);

      if (shortcut === null) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      markKeyboardShortcutHandled(shortcut);
      runHistoryShortcut(shortcut);
    }

    function handleBeforeInput(event: InputEvent): void {
      if (isTextEditingShortcutTarget(event.target)) {
        return;
      }

      const shortcut = getHistoryShortcutFromBeforeInput(event);

      if (shortcut === null) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      if (wasShortcutJustHandled(shortcut)) {
        return;
      }

      runHistoryShortcut(shortcut);
    }

    window.addEventListener("keydown", handleKeyDown, { capture: true });
    window.addEventListener("beforeinput", handleBeforeInput, { capture: true });

    return () => {
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
      window.removeEventListener("beforeinput", handleBeforeInput, { capture: true });
    };
  }, []);

  function handleCanvasPointerDown(
    pixel: StrokeCoordinate,
    event: PointerEvent<HTMLCanvasElement>,
  ): void {
    const current = editorStateRef.current;

    if (current.activeTool === "pencil" || current.activeTool === "eraser") {
      beginPixelToolStroke(pixel, event.pointerId, current);
      return;
    }

    updateEditorState((current) => {
      if (current.activeTool === "eyedropper") {
        const sampledColor = sampleDocumentColor(current.document, pixel);

        if (sampledColor === null) {
          return current;
        }

        return applyCurrentColor(current, sampledColor);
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

      return current;
    });
  }

  function handleCanvasPointerMove(
    pixel: StrokeCoordinate,
    event: PointerEvent<HTMLCanvasElement>,
  ): void {
    const stroke = activePixelToolStrokeRef.current;

    if (stroke === null || stroke.pointerId !== event.pointerId) {
      return;
    }

    const nextStroke = updatePixelToolStrokeCoordinate(stroke, pixel, event.shiftKey);

    if (nextStroke === stroke) {
      return;
    }

    activePixelToolStrokeRef.current = nextStroke;
    updateEditorState((current) => previewPixelToolStroke(current, nextStroke));
  }

  function handleCanvasPointerEnd(
    pixel: StrokeCoordinate | null,
    event: PointerEvent<HTMLCanvasElement>,
  ): void {
    const stroke = activePixelToolStrokeRef.current;

    if (stroke === null || stroke.pointerId !== event.pointerId) {
      return;
    }

    const finishedStroke = pixel === null
      ? stroke
      : updatePixelToolStrokeCoordinate(stroke, pixel, event.shiftKey);

    activePixelToolStrokeRef.current = null;
    updateEditorState((current) => commitPixelToolStroke(current, finishedStroke));
  }

  function handleCanvasPointerCancel(
    _pixel: StrokeCoordinate | null,
    event: PointerEvent<HTMLCanvasElement>,
  ): void {
    const stroke = activePixelToolStrokeRef.current;

    if (stroke === null || stroke.pointerId !== event.pointerId) {
      return;
    }

    activePixelToolStrokeRef.current = null;
    updateEditorState((current) => rollbackPixelToolStroke(current, stroke));
  }

  function beginPixelToolStroke(
    pixel: StrokeCoordinate,
    pointerId: number,
    current: EditorState,
  ): void {
    if (activePixelToolStrokeRef.current !== null) {
      return;
    }

    const edit = createPixelToolEdit(current);

    if (edit === null) {
      return;
    }

    const stroke: ActivePixelToolStroke = {
      pointerId,
      label: edit.label,
      baseDocument: current.document,
      coordinates: [pixel],
      rgba: edit.rgba,
    };

    activePixelToolStrokeRef.current = stroke;
    updateEditorState((current) => previewPixelToolStroke(current, stroke));
  }

  function openImportPicker(): void {
    fileInputRef.current?.click();
  }

  async function handleImportFileChange(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const input = event.currentTarget;
    const file = input.files?.[0] ?? null;

    if (file === null || isImporting) {
      input.value = "";
      return;
    }

    if (!isPngFile(file)) {
      console.error("PNG import skipped: selected file is not a PNG.");
      input.value = "";
      return;
    }

    setIsImporting(true);

    try {
      const imageData = await decodePngFile(file);
      const importedDocument = importImageData(imageData, createImportedDocumentName(file.name));

      activePixelToolStrokeRef.current = null;
      updateEditorState((current) =>
        createInitialEditorState({
          document: importedDocument,
          activeTool: current.activeTool,
          currentColor: current.currentColor,
          zoom: current.zoom,
          showGrid: current.showGrid,
          showSelection: current.showSelection,
        }),
      );
    } catch (error) {
      console.error("PNG import failed.", error);
    } finally {
      setIsImporting(false);
      input.value = "";
    }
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
            const label = tool.available ? tool.label : `${tool.label} unavailable`;

            return (
              <button
                className={`icon-button ${isActive ? "is-active" : ""} ${tool.available ? "" : "is-unavailable"}`}
                key={tool.id}
                title={label}
                aria-label={label}
                aria-pressed={isActive}
                disabled={!tool.available}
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
              title="Undo (Ctrl/Cmd+Z)"
              aria-label="Undo"
              disabled={!hasUndo}
              onClick={handleUndo}
            >
              <Undo2 size={18} />
            </button>
            <button
              className="tool-option"
              type="button"
              title="Redo (Ctrl/Cmd+Shift+Z)"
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
                {SUPPORTED_ZOOM_LEVELS.map((level) => (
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

          <div className="option-strip" aria-label="File actions">
            <input
              accept="image/png,.png"
              hidden
              onChange={(event) => {
                void handleImportFileChange(event);
              }}
              ref={fileInputRef}
              type="file"
            />
            <button
              className="export-button"
              type="button"
              title="Import PNG"
              aria-label="Import PNG"
              aria-busy={isImporting}
              disabled={isImporting}
              onClick={openImportPicker}
            >
              <FolderOpen size={18} />
              Open
            </button>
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
          </div>
        </header>

        <div className="stage-wrap" onWheel={handleStageWheel}>
          <div className="stage-mat">
            <PixelCanvas
              document={document}
              zoom={zoom}
              showGrid={showGrid}
              showSelection={showSelection}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerEnd={handleCanvasPointerEnd}
              onPointerCancel={handleCanvasPointerCancel}
            />
          </div>
        </div>
      </section>

      <aside className="panel-rail" aria-label="Panels">
        <section className="panel">
          <header className="panel-heading">
            <span><Layers size={17} /> Layers</span>
            <div className="panel-actions">
              <button
                type="button"
                title="Add layer"
                aria-label="Add layer"
                onClick={handleAddLayer}
              >
                <Plus size={16} />
              </button>
              <button
                type="button"
                title="Delete layer"
                aria-label="Delete layer"
                onClick={handleDeleteLayer}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </header>
          <div className="layer-list">
            {[...document.layers].reverse().map((layer) => {
              const isActiveLayer = layer.id === document.activeLayerId;
              const VisibilityIcon = layer.visible ? Eye : EyeOff;
              const visibilityLabel = `${layer.visible ? "Hide" : "Show"} ${layer.name}`;

              return (
                <div className="layer-row-wrap" key={layer.id}>
                  <button
                    className="layer-visibility-button"
                    type="button"
                    title={visibilityLabel}
                    aria-label={visibilityLabel}
                    aria-pressed={layer.visible}
                    onClick={() => {
                      handleToggleLayerVisibility(layer.id);
                    }}
                  >
                    <VisibilityIcon size={16} />
                  </button>
                  <button
                    className={`layer-row ${isActiveLayer ? "is-active" : ""}`}
                    type="button"
                    aria-pressed={isActiveLayer}
                    onClick={() => setActiveLayer(layer.id)}
                  >
                    <span>{layer.name}</span>
                    <small>{Math.round(layer.opacity * 100)}%</small>
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="panel">
          <header className="panel-heading">
            <span><Pipette size={17} /> Colors</span>
          </header>
          <label className="current-color-control">
            <span>Current</span>
            <input
              aria-label="Current color"
              type="color"
              value={currentColorHex}
              onChange={handleCurrentColorChange}
            />
            <strong>{currentColorHex}</strong>
          </label>
          <div className="swatch-grid">
            {usedColors.map((color) => {
              const isCurrentColor = color.hex === currentColorHex;

              return (
                <button
                  className={`swatch ${isCurrentColor ? "is-active" : ""}`}
                  key={color.hex}
                  style={{ backgroundColor: color.hex }}
                  title={`${color.hex} ${color.count}`}
                  aria-label={`${color.hex} ${color.count}`}
                  aria-pressed={isCurrentColor}
                  onClick={() => handleSwatchClick(color.hex)}
                  type="button"
                />
              );
            })}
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

function isToolAvailable(toolId: ToolId): boolean {
  return tools.some((tool) => tool.id === toolId && tool.available);
}

function getHistoryShortcutFromBeforeInput(event: InputEvent): EditorKeyboardShortcut | null {
  if (event.inputType === "historyUndo") {
    return "undo";
  }

  if (event.inputType === "historyRedo") {
    return "redo";
  }

  return null;
}

function isTextEditingShortcutTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  if (target.isContentEditable || target instanceof HTMLTextAreaElement) {
    return true;
  }

  if (!(target instanceof HTMLInputElement)) {
    return false;
  }

  return isTextEditingInputType(target.type);
}

function isTextEditingInputType(type: string): boolean {
  return [
    "",
    "email",
    "number",
    "password",
    "search",
    "tel",
    "text",
    "url",
  ].includes(type);
}

function applyCurrentColor(
  editorState: EditorState,
  nextColor: EditorState["currentColor"],
): EditorState {
  if (
    editorState.currentColor.red === nextColor.red &&
    editorState.currentColor.green === nextColor.green &&
    editorState.currentColor.blue === nextColor.blue
  ) {
    return editorState;
  }

  return {
    ...editorState,
    currentColor: {
      red: nextColor.red,
      green: nextColor.green,
      blue: nextColor.blue,
    },
  };
}

function updatePixelToolStrokeCoordinate(
  stroke: ActivePixelToolStroke,
  coordinate: StrokeCoordinate,
  straightLine: boolean,
): ActivePixelToolStroke {
  const nextCoordinates = updateStrokeCoordinates(stroke.coordinates, coordinate, {
    straightLine,
  });

  if (nextCoordinates === stroke.coordinates) {
    return stroke;
  }

  return {
    ...stroke,
    coordinates: nextCoordinates,
  };
}

function previewPixelToolStroke(
  editorState: EditorState,
  stroke: ActivePixelToolStroke,
): EditorState {
  const document = applyPixelToolStrokeToBaseDocument(stroke);

  if (editorState.document === document) {
    return editorState;
  }

  return {
    ...editorState,
    document,
  };
}

function commitPixelToolStroke(
  editorState: EditorState,
  stroke: ActivePixelToolStroke,
): EditorState {
  const updates = createPixelToolStrokeUpdates(stroke);
  const patch = createActiveLayerPixelPatch(stroke.baseDocument, updates);

  if (patch.changes.length === 0) {
    return rollbackPixelToolStroke(editorState, stroke);
  }

  const transition = execute(
    editorState.history,
    editorState.document,
    createPixelPatchCommand(stroke.label, patch),
  );

  return {
    ...editorState,
    document: transition.state,
    history: transition.history,
  };
}

function rollbackPixelToolStroke(
  editorState: EditorState,
  stroke: ActivePixelToolStroke,
): EditorState {
  if (editorState.document === stroke.baseDocument) {
    return editorState;
  }

  return {
    ...editorState,
    document: stroke.baseDocument,
  };
}

function applyPixelToolStrokeToBaseDocument(stroke: ActivePixelToolStroke): PixelDocument {
  const updates = createPixelToolStrokeUpdates(stroke);
  const patch = createActiveLayerPixelPatch(stroke.baseDocument, updates);

  if (patch.changes.length === 0) {
    return stroke.baseDocument;
  }

  return applyPixelPatch(stroke.baseDocument, patch, "after");
}

function createPixelToolStrokeUpdates(stroke: ActivePixelToolStroke): PixelPatchUpdate[] {
  return createHardPixelStrokePath(stroke.coordinates).map((coordinate) => ({
    x: coordinate.x,
    y: coordinate.y,
    rgba: stroke.rgba,
  }));
}

function hexToRgb(hex: string): EditorState["currentColor"] {
  const normalizedHex = hex.trim().replace(/^#/, "");

  return {
    red: Number.parseInt(normalizedHex.slice(0, 2), 16),
    green: Number.parseInt(normalizedHex.slice(2, 4), 16),
    blue: Number.parseInt(normalizedHex.slice(4, 6), 16),
  };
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

function createImportedDocumentName(fileName: string): string {
  const trimmedName = fileName.trim();
  const baseName = trimmedName.replace(/\.png$/i, "").trim();

  return baseName.length > 0 ? baseName : "Imported PNG";
}

function isPngFile(file: File): boolean {
  return file.type === "image/png" || file.name.toLowerCase().endsWith(".png");
}

async function decodePngFile(file: File): Promise<ImageData> {
  const objectUrl = window.URL.createObjectURL(file);

  try {
    const image = await loadImageElement(objectUrl);
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;

    if (width <= 0 || height <= 0) {
      throw new Error("Imported PNG has no pixels.");
    }

    const canvas = window.document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d", { willReadFrequently: true });

    if (context === null) {
      throw new Error("Canvas 2D context is unavailable.");
    }

    context.drawImage(image, 0, 0, width, height);

    return context.getImageData(0, 0, width, height);
  } finally {
    window.URL.revokeObjectURL(objectUrl);
  }
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Unable to decode PNG image."));
    image.src = src;
  });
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
