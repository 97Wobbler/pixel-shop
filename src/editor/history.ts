export type CommandEffect<TState> = (state: TState) => TState | void;

export interface Command<TState> {
  readonly label: string;
  readonly apply: CommandEffect<TState>;
  readonly undo: CommandEffect<TState>;
  readonly redo: CommandEffect<TState>;
}

export interface CommandHistory<TState> {
  readonly undoStack: readonly Command<TState>[];
  readonly redoStack: readonly Command<TState>[];
}

export interface HistoryTransition<TState> {
  readonly state: TState;
  readonly history: CommandHistory<TState>;
  readonly command: Command<TState> | null;
}

export function createHistory<TState>(): CommandHistory<TState> {
  return {
    undoStack: [],
    redoStack: [],
  };
}

export function execute<TState>(
  history: CommandHistory<TState>,
  state: TState,
  command: Command<TState>,
): HistoryTransition<TState> {
  const nextState = applyCommandEffect(command.apply, state);

  return {
    state: nextState,
    command,
    history: {
      undoStack: [...history.undoStack, command],
      redoStack: [],
    },
  };
}

export function undo<TState>(
  history: CommandHistory<TState>,
  state: TState,
): HistoryTransition<TState> {
  const command = history.undoStack.at(-1);

  if (command === undefined) {
    return {
      state,
      history,
      command: null,
    };
  }

  const nextState = applyCommandEffect(command.undo, state);

  return {
    state: nextState,
    command,
    history: {
      undoStack: history.undoStack.slice(0, -1),
      redoStack: [...history.redoStack, command],
    },
  };
}

export function redo<TState>(
  history: CommandHistory<TState>,
  state: TState,
): HistoryTransition<TState> {
  const command = history.redoStack.at(-1);

  if (command === undefined) {
    return {
      state,
      history,
      command: null,
    };
  }

  const nextState = applyCommandEffect(command.redo, state);

  return {
    state: nextState,
    command,
    history: {
      undoStack: [...history.undoStack, command],
      redoStack: history.redoStack.slice(0, -1),
    },
  };
}

export function canUndo<TState>(history: CommandHistory<TState>): boolean {
  return history.undoStack.length > 0;
}

export function canRedo<TState>(history: CommandHistory<TState>): boolean {
  return history.redoStack.length > 0;
}

function applyCommandEffect<TState>(effect: CommandEffect<TState>, state: TState): TState {
  const nextState = effect(state);

  return nextState === undefined ? state : nextState;
}
