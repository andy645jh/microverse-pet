import type { GameConfig } from "../config/gameConfig";
import { advance, advanceAway } from "../simulation";
import { applyCommand, type Command, type CommandResult, type GameEvent, type GameState } from "../game-core";

type Listener = () => void;
type EventListener = (event: GameEvent) => void;

/**
 * Integration layer: owns the current authoritative snapshot, forwards commands to the
 * core, and notifies React/Phaser. Shape is compatible with React's useSyncExternalStore.
 */
export interface GameStore {
  getSnapshot(): GameState;
  subscribe(listener: Listener): () => void;
  onEvent(listener: EventListener): () => void;
  dispatch(command: Command): CommandResult;
  /** Advance passive production by an explicit elapsed time in seconds. */
  tick(elapsedSeconds: number): void;
  /**
   * Like tick, for time the player is not there although the game is open (page hidden, or idle): the
   * gentler away rules for needs, as when a save is restored.
   */
  tickAway(elapsedSeconds: number): void;
}

export function createGameStore(initial: GameState, config: GameConfig): GameStore {
  let state = initial;
  const listeners = new Set<Listener>();
  const eventListeners = new Set<EventListener>();

  return {
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    onEvent(listener) {
      eventListeners.add(listener);
      return () => eventListeners.delete(listener);
    },
    dispatch(command) {
      const result = applyCommand(state, command, config);
      if (result.ok && result.state !== state) {
        state = result.state;
        listeners.forEach((l) => l());
        result.events.forEach((e) => eventListeners.forEach((l) => l(e)));
      }
      return result;
    },
    tick(elapsedSeconds) {
      const next = advance(state, elapsedSeconds, config);
      if (next !== state) {
        state = next;
        listeners.forEach((l) => l());
      }
    },
    tickAway(elapsedSeconds) {
      const next = advanceAway(state, elapsedSeconds, config);
      if (next !== state) {
        state = next;
        listeners.forEach((l) => l());
      }
    },
  };
}
