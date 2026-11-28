import { useSyncExternalStore } from 'react';
import type { Game, State } from '../game/game';

/** Re-render when the game changes, and return its state. */
export function useGame(game: Game): State {
  useSyncExternalStore(game.subscribe, game.getVersion);
  return game.state;
}

export const moodFace = (m: number) => (m > 65 ? '😄' : m > 50 ? '🙂' : m > 35 ? '😐' : '😟');
