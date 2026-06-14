import { describe, expect, it } from "vitest";
import {
  canRedo,
  canUndo,
  createHistory,
  execute,
  redo,
  undo,
} from "./history";
import type { Command } from "./history";

interface CounterState {
  value: number;
  log: string[];
}

function makeCounterCommand(
  label: string,
  applyAmount: number,
  undoAmount: number,
  redoAmount = applyAmount,
): Command<CounterState> {
  return {
    label,
    apply: (state) => ({
      value: state.value + applyAmount,
      log: [...state.log, `${label}:apply`],
    }),
    undo: (state) => ({
      value: state.value + undoAmount,
      log: [...state.log, `${label}:undo`],
    }),
    redo: (state) => ({
      value: state.value + redoAmount,
      log: [...state.log, `${label}:redo`],
    }),
  };
}

describe("command history", () => {
  it("starts with no undo or redo transitions available", () => {
    const history = createHistory<CounterState>();

    expect(canUndo(history)).toBe(false);
    expect(canRedo(history)).toBe(false);
    expect(history.undoStack).toEqual([]);
    expect(history.redoStack).toEqual([]);
  });

  it("executes a command, stores it for undo, and clears redo history", () => {
    const paint = makeCounterCommand("Paint pixel", 1, -1);
    const staleRedo = makeCounterCommand("Stale redo", 10, -10);
    const state: CounterState = { value: 0, log: [] };

    const transition = execute(
      {
        undoStack: [],
        redoStack: [staleRedo],
      },
      state,
      paint,
    );

    expect(transition.state).toEqual({
      value: 1,
      log: ["Paint pixel:apply"],
    });
    expect(transition.command).toBe(paint);
    expect(transition.history.undoStack).toEqual([paint]);
    expect(transition.history.redoStack).toEqual([]);
    expect(canUndo(transition.history)).toBe(true);
    expect(canRedo(transition.history)).toBe(false);
  });

  it("undoes and redoes the latest command using its explicit redo behavior", () => {
    const paint = makeCounterCommand("Paint pixel", 1, -1, 5);
    const executed = execute(createHistory<CounterState>(), { value: 0, log: [] }, paint);

    const undone = undo(executed.history, executed.state);

    expect(undone.state).toEqual({
      value: 0,
      log: ["Paint pixel:apply", "Paint pixel:undo"],
    });
    expect(undone.command).toBe(paint);
    expect(undone.history.undoStack).toEqual([]);
    expect(undone.history.redoStack).toEqual([paint]);
    expect(canUndo(undone.history)).toBe(false);
    expect(canRedo(undone.history)).toBe(true);

    const redone = redo(undone.history, undone.state);

    expect(redone.state).toEqual({
      value: 5,
      log: ["Paint pixel:apply", "Paint pixel:undo", "Paint pixel:redo"],
    });
    expect(redone.command).toBe(paint);
    expect(redone.history.undoStack).toEqual([paint]);
    expect(redone.history.redoStack).toEqual([]);
  });

  it("clears redo when a new command is executed after undo", () => {
    const paint = makeCounterCommand("Paint pixel", 1, -1);
    const erase = makeCounterCommand("Erase pixel", -2, 2);
    const executed = execute(createHistory<CounterState>(), { value: 0, log: [] }, paint);
    const undone = undo(executed.history, executed.state);

    const replacement = execute(undone.history, undone.state, erase);
    const ignoredRedo = redo(replacement.history, replacement.state);

    expect(replacement.state).toEqual({
      value: -2,
      log: ["Paint pixel:apply", "Paint pixel:undo", "Erase pixel:apply"],
    });
    expect(replacement.history.undoStack).toEqual([erase]);
    expect(replacement.history.redoStack).toEqual([]);
    expect(canRedo(replacement.history)).toBe(false);
    expect(ignoredRedo).toEqual({
      state: replacement.state,
      history: replacement.history,
      command: null,
    });
  });

  it("supports commands that mutate the current state in place", () => {
    const state: CounterState = { value: 0, log: [] };
    const mutate: Command<CounterState> = {
      label: "Mutate counter",
      apply: (current) => {
        current.value = 3;
        current.log.push("apply");
      },
      undo: (current) => {
        current.value = 0;
        current.log.push("undo");
      },
      redo: (current) => {
        current.value = 6;
        current.log.push("redo");
      },
    };

    const executed = execute(createHistory<CounterState>(), state, mutate);
    const undone = undo(executed.history, executed.state);
    const redone = redo(undone.history, undone.state);

    expect(executed.state).toBe(state);
    expect(undone.state).toBe(state);
    expect(redone.state).toBe(state);
    expect(redone.state).toEqual({
      value: 6,
      log: ["apply", "undo", "redo"],
    });
  });
});
