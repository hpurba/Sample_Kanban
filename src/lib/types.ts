/**
 * Core domain types.
 *
 * INTEGRATION NOTE: these mirror a typical obsidian-synced kanban JSON shape.
 * When dropping into your repo, map your existing JSON schema onto these
 * types (or adjust them) and swap the StorageAdapter in storage.ts.
 */

export type Priority = 'low' | 'medium' | 'high' | 'critical';

export type SyncState = 'synced' | 'pending' | 'conflict';

export interface Task {
  id: string;
  title: string;
  description?: string;
  priority: Priority;
  tags: string[];
  /** Path of a linked vault artifact (e.g. "Projects/Auth Refactor.md") */
  artifact?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Column {
  id: string;
  title: string;
  /** Soft cap shown in the UI; not enforced */
  wipLimit?: number;
}

export interface VaultArtifact {
  path: string;
  title: string;
  kind: 'note' | 'canvas' | 'doc';
  modifiedAt: string;
  syncState: SyncState;
  linkedTaskIds: string[];
}

export interface BoardState {
  columns: Column[];
  /** All tasks keyed by id */
  tasks: Record<string, Task>;
  /** Ordered task ids per column id — the single source of truth for position */
  order: Record<string, string[]>;
  artifacts: VaultArtifact[];
  lastSyncedAt: string | null;
}

export type VariantId = 'aurora' | 'carbon' | 'atelier';
export type Theme = 'dark' | 'light';
