import type { BoardState } from './types';

/**
 * Persistence boundary.
 *
 * The app only ever talks to a StorageAdapter. The template ships with a
 * localStorage implementation so it runs standalone; to integrate with your
 * repo's JSON-file/obsidian sync, implement this interface against your
 * backend (fs writes, a tiny local server, Tauri/Electron IPC — whatever
 * your existing kanban used) and swap it in createStorage().
 */
export interface StorageAdapter {
  load(): Promise<BoardState | null>;
  save(state: BoardState): Promise<void>;
}

const KEY = 'hp-kanban-board-v1';

class LocalStorageAdapter implements StorageAdapter {
  async load(): Promise<BoardState | null> {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as BoardState) : null;
    } catch {
      return null;
    }
  }
  async save(state: BoardState): Promise<void> {
    localStorage.setItem(KEY, JSON.stringify(state, null, 2));
  }
}

/* Example shape for your repo integration:
 *
 * class JsonFileAdapter implements StorageAdapter {
 *   async load() { return (await fetch('/api/board')).json(); }
 *   async save(s: BoardState) {
 *     await fetch('/api/board', { method: 'PUT', body: JSON.stringify(s) });
 *   }
 * }
 */

export function createStorage(): StorageAdapter {
  return new LocalStorageAdapter();
}
