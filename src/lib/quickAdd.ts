import type { Priority } from './types';

export interface QuickAddResult {
  title: string;
  tags: string[];
  priority: Priority;
  columnId?: string;
}

const PRIORITIES: Record<string, Priority> = {
  low: 'low',
  med: 'medium',
  medium: 'medium',
  high: 'high',
  crit: 'critical',
  critical: 'critical',
};

const COLUMN_HINTS: Record<string, string> = {
  backlog: 'backlog',
  todo: 'todo',
  doing: 'doing',
  progress: 'doing',
  review: 'review',
  done: 'done',
};

/**
 * Tiny inline grammar shared by every variant's quick-add:
 *   "Fix drag ghost #bug #ui !high /review"
 *   #tag    → tag          !word  → priority
 *   /word   → column       rest   → title
 */
export function parseQuickAdd(raw: string): QuickAddResult | null {
  const tags: string[] = [];
  let priority: Priority = 'medium';
  let columnId: string | undefined;

  const title = raw
    .replace(/#([\w-]+)/g, (_, tag: string) => {
      tags.push(tag.toLowerCase());
      return '';
    })
    .replace(/!(\w+)/g, (m, p: string) => {
      const hit = PRIORITIES[p.toLowerCase()];
      if (hit) {
        priority = hit;
        return '';
      }
      return m;
    })
    .replace(/\/(\w+)/g, (m, c: string) => {
      const hit = COLUMN_HINTS[c.toLowerCase()];
      if (hit) {
        columnId = hit;
        return '';
      }
      return m;
    })
    .replace(/\s+/g, ' ')
    .trim();

  if (!title) return null;
  return { title, tags, priority, columnId };
}
