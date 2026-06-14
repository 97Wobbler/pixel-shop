import { describe, expect, it } from "vitest";

import { createBlankDocument, type PixelDocument } from "./document";
import { canRedo, canUndo, type CommandHistory } from "./history";
import {
  DEFAULT_ACTIVE_TOOL,
  DEFAULT_CURRENT_COLOR,
  DEFAULT_SHOW_GRID,
  DEFAULT_SHOW_SELECTION,
  DEFAULT_ZOOM,
  createInitialEditorState,
  type EditorState,
} from "./state";

describe("editor state", () => {
  it("creates initial editor state around the active document", () => {
    const document = createTestDocument();

    const state: EditorState = createInitialEditorState({ document });

    expect(state.document).toBe(document);
    expect(state.activeTool).toBe(DEFAULT_ACTIVE_TOOL);
    expect(state.currentColor).toEqual(DEFAULT_CURRENT_COLOR);
    expect(state.currentColor).not.toBe(DEFAULT_CURRENT_COLOR);
    expect(state.zoom).toBe(DEFAULT_ZOOM);
    expect(state.showGrid).toBe(DEFAULT_SHOW_GRID);
    expect(state.showSelection).toBe(DEFAULT_SHOW_SELECTION);
    expect(state.history.undoStack).toEqual([]);
    expect(state.history.redoStack).toEqual([]);
    expect(canUndo(state.history)).toBe(false);
    expect(canRedo(state.history)).toBe(false);
  });

  it("allows callers to provide tool, color, view flags, and document history", () => {
    const document = createTestDocument();
    const history: CommandHistory<PixelDocument> = {
      undoStack: [],
      redoStack: [],
    };

    const state = createInitialEditorState({
      document,
      activeTool: "bucket",
      currentColor: { red: 52, green: 183, blue: 171 },
      zoom: 12,
      showGrid: false,
      showSelection: false,
      history,
    });

    expect(state).toMatchObject({
      document,
      activeTool: "bucket",
      currentColor: { red: 52, green: 183, blue: 171 },
      zoom: 12,
      showGrid: false,
      showSelection: false,
    });
    expect(state.history).toBe(history);
  });

  it("creates independent default history and color objects for each state", () => {
    const first = createInitialEditorState({ document: createTestDocument("doc-first") });
    const second = createInitialEditorState({ document: createTestDocument("doc-second") });

    expect(first.history).not.toBe(second.history);
    expect(first.currentColor).not.toBe(second.currentColor);
  });
});

function createTestDocument(id = "doc-state-test"): PixelDocument {
  return createBlankDocument({
    id,
    name: "State test",
    width: 8,
    height: 8,
    layerId: `${id}-layer-1`,
    metadata: {
      createdAt: "2026-06-14T00:00:00.000Z",
    },
  });
}
