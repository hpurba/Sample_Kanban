import type { BoardState, Task, VaultArtifact } from './types';

const now = () => new Date().toISOString();

const t = (
  id: string,
  title: string,
  priority: Task['priority'],
  tags: string[],
  artifact?: string,
  description?: string,
): Task => ({ id, title, priority, tags, artifact, description, createdAt: now(), updatedAt: now() });

const tasks: Task[] = [
  t('tsk-001', 'Refactor auth token rotation', 'critical', ['auth', 'backend'], 'Engineering/Auth Refactor.md', 'Rotate refresh tokens on every use; revoke family on reuse detection.'),
  t('tsk-002', 'Design empty states for board', 'medium', ['design', 'ui'], 'Design/Empty States.canvas'),
  t('tsk-003', 'Migrate CI to composite actions', 'low', ['ci', 'infra']),
  t('tsk-004', 'Fix drag ghost offset on Safari', 'high', ['bug', 'ui'], undefined, 'Transform origin is wrong when the page is scrolled.'),
  t('tsk-005', 'Write ADR: local-first sync strategy', 'medium', ['docs', 'architecture'], 'Engineering/ADR-014 Sync.md'),
  t('tsk-006', 'Batch vault writes with debounce', 'high', ['sync', 'perf'], 'Engineering/Vault Sync Notes.md'),
  t('tsk-007', 'Add keyboard nav to card grid', 'medium', ['a11y', 'ui']),
  t('tsk-008', 'Profile re-renders on drag', 'low', ['perf']),
  t('tsk-009', 'Ship quick-add NLP parser', 'high', ['feature', 'parser'], 'Product/Quick Add Spec.md', 'Parse #tags, !priority and column hints from one input.'),
  t('tsk-010', 'Audit npm deps for CVEs', 'medium', ['security', 'infra']),
  t('tsk-011', 'Dark mode contrast pass (WCAG AA)', 'medium', ['a11y', 'design']),
  t('tsk-012', 'Release v0.9.0 notes', 'low', ['docs'], 'Product/Release Notes.md'),
];

const artifacts: VaultArtifact[] = [
  { path: 'Engineering/Auth Refactor.md', title: 'Auth Refactor', kind: 'note', modifiedAt: now(), syncState: 'synced', linkedTaskIds: ['tsk-001'] },
  { path: 'Design/Empty States.canvas', title: 'Empty States', kind: 'canvas', modifiedAt: now(), syncState: 'pending', linkedTaskIds: ['tsk-002'] },
  { path: 'Engineering/ADR-014 Sync.md', title: 'ADR-014 Sync', kind: 'note', modifiedAt: now(), syncState: 'synced', linkedTaskIds: ['tsk-005'] },
  { path: 'Engineering/Vault Sync Notes.md', title: 'Vault Sync Notes', kind: 'note', modifiedAt: now(), syncState: 'conflict', linkedTaskIds: ['tsk-006'] },
  { path: 'Product/Quick Add Spec.md', title: 'Quick Add Spec', kind: 'doc', modifiedAt: now(), syncState: 'pending', linkedTaskIds: ['tsk-009'] },
  { path: 'Product/Release Notes.md', title: 'Release Notes', kind: 'doc', modifiedAt: now(), syncState: 'synced', linkedTaskIds: ['tsk-012'] },
];

export function seedBoard(): BoardState {
  return {
    columns: [
      { id: 'backlog', title: 'Backlog' },
      { id: 'todo', title: 'To Do', wipLimit: 6 },
      { id: 'doing', title: 'In Progress', wipLimit: 3 },
      { id: 'review', title: 'Review', wipLimit: 4 },
      { id: 'done', title: 'Done' },
    ],
    tasks: Object.fromEntries(tasks.map((x) => [x.id, x])),
    order: {
      backlog: ['tsk-003', 'tsk-008', 'tsk-010', 'tsk-012'],
      todo: ['tsk-002', 'tsk-005', 'tsk-007', 'tsk-011'],
      doing: ['tsk-001', 'tsk-006'],
      review: ['tsk-004', 'tsk-009'],
      done: [],
    },
    artifacts,
    lastSyncedAt: null,
  };
}
