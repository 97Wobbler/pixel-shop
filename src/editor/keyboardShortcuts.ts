export type EditorKeyboardShortcut = "undo" | "redo";

export interface EditorKeyboardShortcutEvent {
  readonly altKey: boolean;
  readonly code?: string;
  readonly ctrlKey: boolean;
  readonly isComposing?: boolean;
  readonly key: string;
  readonly metaKey: boolean;
  readonly shiftKey: boolean;
}

export function getEditorKeyboardShortcut(
  event: EditorKeyboardShortcutEvent,
): EditorKeyboardShortcut | null {
  if (event.isComposing) {
    return null;
  }

  if (!(event.metaKey || event.ctrlKey) || event.altKey || !isUndoRedoKey(event)) {
    return null;
  }

  return event.shiftKey ? "redo" : "undo";
}

function isUndoRedoKey(event: EditorKeyboardShortcutEvent): boolean {
  return event.key.toLowerCase() === "z" || event.code === "KeyZ";
}
