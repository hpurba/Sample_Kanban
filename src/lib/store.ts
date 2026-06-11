import { create } from 'zustand';
import type { BoardState, Priority, Task } from './types';
import { createStorage } from './storage';
import { seedBoard } from './seed';

const storage = createStorage();

let saveTimer: ReturnType<typeof setTimeout> | undefined;
function persist(get: () => BoardStore) {
  // Debounced write-behind — mirrors how the obsidian-synced version batches JSON writes.
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const s = get();
    void storage.save({
      columns: s.columns,
      tasks: s.tasks,
      order: s.order,
      artifacts: s.artifacts,
      lastSyncedAt: s.lastSyncedAt,
    });
  }, 300);
}

export interface BoardStore extends BoardState {
  hydrated: boolean;
  syncing: boolean;
  hydrate: () => Promise<void>;
  addTask: (input: { title: string; priority?: Priority; tags?: string[]; columnId?: string; artifact?: string }) => void;
  deleteTask: (taskId: string) => void;
  moveTask: (taskId: string, toColumnId: string, toIndex: number) => void;
  columnOf: (taskId: string) => string | undefined;
  syncVault: () => Promise<void>;
  resetBoard: () => void;
}

export const useBoard = create<BoardStore>((set, get) => ({
  ...seedBoard(),
  hydrated: false,
  syncing: false,

  hydrate: async () => {
    const saved = await storage.load();
    if (saved) set({ ...saved, hydrated: true });
    else set({ hydrated: true });
  },

  addTask: ({ title, priority = 'medium', tags = [], columnId = 'todo', artifact }) => {
    const id = `tsk-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
    const task: Task = {
      id,
      title: title.trim(),
      priority,
      tags,
      artifact,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    set((s) => ({
      tasks: { ...s.tasks, [id]: task },
      order: { ...s.order, [columnId]: [id, ...(s.order[columnId] ?? [])] },
    }));
    persist(get);
  },

  deleteTask: (taskId) => {
    set((s) => {
      const tasks = { ...s.tasks };
      delete tasks[taskId];
      const order = Object.fromEntries(
        Object.entries(s.order).map(([col, ids]) => [col, ids.filter((x) => x !== taskId)]),
      );
      return { tasks, order };
    });
    persist(get);
  },

  moveTask: (taskId, toColumnId, toIndex) => {
    set((s) => {
      const from = Object.keys(s.order).find((c) => s.order[c].includes(taskId));
      if (!from) return s;
      const order = { ...s.order, [from]: s.order[from].filter((x) => x !== taskId) };
      const dest = [...(order[toColumnId] ?? [])];
      const idx = Math.max(0, Math.min(toIndex, dest.length));
      dest.splice(idx, 0, taskId);
      order[toColumnId] = dest;
      const task = s.tasks[taskId];
      return {
        order,
        tasks: { ...s.tasks, [taskId]: { ...task, updatedAt: new Date().toISOString() } },
      };
    });
    persist(get);
  },

  columnOf: (taskId) => {
    const s = get();
    return Object.keys(s.order).find((c) => s.order[c].includes(taskId));
  },

  /**
   * Mock vault sync. In your repo, replace the body with a call to your
   * actual sync routine (re-read vault files, reconcile, write JSON).
   * The staged state transitions are what drive the sync animations.
   */
  syncVault: async () => {
    if (get().syncing) return;
    set({ syncing: true });
    set((s) => ({
      artifacts: s.artifacts.map((a) => (a.syncState === 'synced' ? a : { ...a, syncState: 'pending' as const })),
    }));
    await new Promise((r) => setTimeout(r, 350));
    for (const a of get().artifacts) {
      if (a.syncState !== 'pending') continue;
      await new Promise((r) => setTimeout(r, 280));
      set((s) => ({
        artifacts: s.artifacts.map((x) =>
          x.path === a.path ? { ...x, syncState: 'synced' as const, modifiedAt: new Date().toISOString() } : x,
        ),
      }));
    }
    set({ syncing: false, lastSyncedAt: new Date().toISOString() });
    persist(get);
  },

  resetBoard: () => {
    set({ ...seedBoard() });
    persist(get);
  },
}));
