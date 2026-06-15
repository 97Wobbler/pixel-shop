import { describe, expect, it } from "vitest";

import { getEditorKeyboardShortcut } from "./keyboardShortcuts";

describe("getEditorKeyboardShortcut", () => {
  it("maps ctrl z to undo", () => {
    expect(getEditorKeyboardShortcut({
      altKey: false,
      ctrlKey: true,
      key: "z",
      metaKey: false,
      shiftKey: false,
    })).toBe("undo");
  });

  it("maps cmd shift z to redo", () => {
    expect(getEditorKeyboardShortcut({
      altKey: false,
      ctrlKey: false,
      key: "Z",
      metaKey: true,
      shiftKey: true,
    })).toBe("redo");
  });

  it("uses physical KeyZ as a fallback for alternate keyboard layouts", () => {
    expect(getEditorKeyboardShortcut({
      altKey: false,
      code: "KeyZ",
      ctrlKey: true,
      key: "ㅋ",
      metaKey: false,
      shiftKey: false,
    })).toBe("undo");
  });

  it("ignores alt-modified z shortcuts", () => {
    expect(getEditorKeyboardShortcut({
      altKey: true,
      ctrlKey: true,
      key: "z",
      metaKey: false,
      shiftKey: false,
    })).toBeNull();
  });

  it("ignores unrelated keys", () => {
    expect(getEditorKeyboardShortcut({
      altKey: false,
      ctrlKey: true,
      key: "x",
      metaKey: false,
      shiftKey: false,
    })).toBeNull();
  });
});
