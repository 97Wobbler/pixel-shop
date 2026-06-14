import { useMemo, useState } from "react";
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
import { collectUsedColors, ToolId } from "./editor/document";
import { createSampleDocument } from "./editor/sampleDocument";

const tools: Array<{ id: ToolId; label: string; icon: typeof Pencil }> = [
  { id: "pencil", label: "Pencil", icon: Pencil },
  { id: "eraser", label: "Eraser", icon: Eraser },
  { id: "eyedropper", label: "Eyedropper", icon: Pipette },
  { id: "bucket", label: "Bucket", icon: PaintBucket },
  { id: "selection", label: "Selection", icon: SquareDashedMousePointer },
  { id: "move", label: "Move", icon: MousePointer2 },
];

const zoomLevels = [8, 12, 16, 20];

function App() {
  const [activeTool, setActiveTool] = useState<ToolId>("pencil");
  const [zoom, setZoom] = useState(16);
  const [showGrid, setShowGrid] = useState(true);
  const [showSelection, setShowSelection] = useState(true);
  const document = useMemo(() => createSampleDocument(), []);
  const usedColors = useMemo(() => collectUsedColors(document), [document]);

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
            <button className="tool-option" type="button" title="Undo" aria-label="Undo">
              <Undo2 size={18} />
            </button>
            <button className="tool-option" type="button" title="Redo" aria-label="Redo">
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
              onClick={() => setShowGrid((current) => !current)}
            >
              <Grid3X3 size={18} />
            </button>
            <button
              className={`tool-option ${showSelection ? "is-active" : ""}`}
              type="button"
              title="Selection"
              aria-label="Selection"
              aria-pressed={showSelection}
              onClick={() => setShowSelection((current) => !current)}
            >
              <SquareDashedMousePointer size={18} />
            </button>
          </div>

          <button className="export-button" type="button">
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
            <li>Sample layers</li>
            <li>Selection preview</li>
          </ol>
        </section>

        <section className="panel compact-panel">
          <div className="status-row">
            <Hand size={17} />
            <span>{activeTool}</span>
            <strong>#34b7ab</strong>
          </div>
        </section>
      </aside>
    </main>
  );
}

export default App;
