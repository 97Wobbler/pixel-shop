import type { PixelDocument, ToolId } from "./document";
import { createHistory, type CommandHistory } from "./history";

export interface RgbColor {
  red: number;
  green: number;
  blue: number;
}

export type EditorHistory = CommandHistory<PixelDocument>;

export interface EditorState {
  document: PixelDocument;
  activeTool: ToolId;
  currentColor: RgbColor;
  zoom: number;
  showGrid: boolean;
  showSelection: boolean;
  history: EditorHistory;
}

export interface CreateInitialEditorStateOptions {
  document: PixelDocument;
  activeTool?: ToolId;
  currentColor?: RgbColor;
  zoom?: number;
  showGrid?: boolean;
  showSelection?: boolean;
  history?: EditorHistory;
}

export const DEFAULT_ACTIVE_TOOL: ToolId = "pencil";
export const DEFAULT_CURRENT_COLOR = Object.freeze({
  red: 0,
  green: 0,
  blue: 0,
});
export const DEFAULT_ZOOM = 16;
export const DEFAULT_SHOW_GRID = true;
export const DEFAULT_SHOW_SELECTION = true;

export function createInitialEditorState(
  options: CreateInitialEditorStateOptions,
): EditorState {
  return {
    document: options.document,
    activeTool: options.activeTool ?? DEFAULT_ACTIVE_TOOL,
    currentColor: copyRgbColor(options.currentColor ?? DEFAULT_CURRENT_COLOR),
    zoom: options.zoom ?? DEFAULT_ZOOM,
    showGrid: options.showGrid ?? DEFAULT_SHOW_GRID,
    showSelection: options.showSelection ?? DEFAULT_SHOW_SELECTION,
    history: options.history ?? createHistory<PixelDocument>(),
  };
}

function copyRgbColor(color: RgbColor): RgbColor {
  return {
    red: color.red,
    green: color.green,
    blue: color.blue,
  };
}
