import { useEffect, useRef, useState, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { Command, FileCode2, GitBranch, Loader2, Terminal, X } from 'lucide-react';
import { BoardDnd } from '../../lib/dnd';
import { useBoard } from '../../lib/store';
import { parseQuickAdd } from '../../lib/quickAdd';
import type { Column, Task } from '../../lib/types';
import './carbon.css';

const PRIO_GLYPH: Record<Task['priority'], string> = {
  low: '○',
  medium: '◐',
  high: '●',
  critical: '◆',
};

/* ---------------------------------- card ---------------------------------- */

function CardInner({ task, overlay = false }: { task: Task; overlay?: boolean }) {
  const deleteTask = useBoard((s) => s.deleteTask);
  return (
    <div className={`cb-card ${overlay ? 'cb-card--overlay' : ''}`} data-priority={task.priority}>
      <div className="cb-card-row">
        <span className="cb-card-id">{task.id.toUpperCase().slice(0, 7)}</span>
        <span className="cb-card-prio" title={task.priority}>
          {PRIO_GLYPH[task.priority]} {task.priority.slice(0, 4)}
        </span>
        {!overlay && (
          <button className="cb-card-x" aria-label="Delete task" onClick={() => deleteTask(task.id)}>
            <X size={11} />
          </button>
        )}
      </div>
      <p className="cb-card-title">{task.title}</p>
      {(task.tags.length > 0 || task.artifact) && (
        <div className="cb-card-meta">
          {task.tags.map((t) => (
            <span key={t} className="cb-tag">
              #{t}
            </span>
          ))}
          {task.artifact && (
            <span className="cb-artifact" title={task.artifact}>
              <FileCode2 size={10} />
              {task.artifact.split('/').pop()}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function SortableCard({ task }: { task: Task }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
  });
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 10 }}
      transition={{ type: 'spring', stiffness: 500, damping: 40 }}
    >
      <div
        ref={setNodeRef}
        style={{ transform: CSS.Transform.toString(transform), transition }}
        className={`cb-slot ${isDragging ? 'cb-slot--ghost' : ''}`}
        {...attributes}
        {...listeners}
      >
        <CardInner task={task} />
      </div>
    </motion.div>
  );
}

/* --------------------------------- column --------------------------------- */

function CarbonColumn({ column, index }: { column: Column; index: number }) {
  const ids = useBoard((s) => s.order[column.id]) ?? [];
  const tasks = useBoard((s) => s.tasks);
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  const overLimit = column.wipLimit !== undefined && ids.length > column.wipLimit;

  return (
    <motion.section
      className={`cb-col ${isOver ? 'cb-col--over' : ''}`}
      data-col={column.id}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 * index, duration: 0.25 }}
    >
      <header className="cb-col-head">
        <span className="cb-col-name">
          <i>[</i> {column.title} <i>]</i>
        </span>
        <span className={`cb-col-count ${overLimit ? 'cb-col-count--over' : ''}`}>
          {String(ids.length).padStart(2, '0')}
          {column.wipLimit !== undefined && `/${String(column.wipLimit).padStart(2, '0')}`}
        </span>
      </header>
      <div className="cb-col-rule" />
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className="cb-col-body">
          <AnimatePresence initial={false}>
            {ids.map((id) => tasks[id] && <SortableCard key={id} task={tasks[id]} />)}
          </AnimatePresence>
          {ids.length === 0 && <div className="cb-col-empty">// empty — drop here</div>}
        </div>
      </SortableContext>
    </motion.section>
  );
}

/* ------------------------------ command palette ---------------------------- */

function Palette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const addTask = useBoard((s) => s.addTask);
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const parsed = useMemo(() => (value.trim() ? parseQuickAdd(value) : null), [value]);

  useEffect(() => {
    if (open) {
      setValue('');
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const submit = () => {
    if (!parsed) return;
    addTask(parsed);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="cb-palette-scrim"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            className="cb-palette"
            initial={{ opacity: 0, y: -14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.985 }}
            transition={{ duration: 0.16 }}
          >
            <div className="cb-palette-bar">
              <span className="cb-prompt">task:add ❯</span>
              <input
                ref={inputRef}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') submit();
                  if (e.key === 'Escape') onClose();
                }}
                placeholder="title #tags !priority /column"
                spellCheck={false}
              />
            </div>
            <div className="cb-palette-hint">
              {parsed ? (
                <>
                  <span className="cb-hint-k" data-priority={parsed.priority}>
                    {PRIO_GLYPH[parsed.priority]} {parsed.priority}
                  </span>
                  {parsed.tags.map((t) => (
                    <span key={t} className="cb-hint-k">
                      #{t}
                    </span>
                  ))}
                  <span className="cb-hint-k cb-hint-col">→ {parsed.columnId ?? 'todo'}</span>
                  <span className="cb-hint-enter">↵ to add</span>
                </>
              ) : (
                <span className="cb-hint-dim">
                  syntax: <b>#tag</b> tags · <b>!high</b> priority · <b>/review</b> column · esc to close
                </span>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------- vault panel ------------------------------- */

function VaultPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const artifacts = useBoard((s) => s.artifacts);
  const syncing = useBoard((s) => s.syncing);
  const syncVault = useBoard((s) => s.syncVault);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="cb-vault"
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', stiffness: 420, damping: 42 }}
        >
          <div className="cb-vault-head">
            <span className="cb-vault-title">
              <Terminal size={13} /> vault://sync
            </span>
            <div className="cb-vault-actions">
              <button className="cb-btn" onClick={() => void syncVault()} disabled={syncing}>
                {syncing ? <Loader2 size={12} className="cb-spin" /> : null}
                {syncing ? 'syncing…' : '$ sync --all'}
              </button>
              <button className="cb-card-x" onClick={onClose} aria-label="Close vault panel">
                <X size={13} />
              </button>
            </div>
          </div>
          <div className="cb-vault-log">
            {artifacts.map((a, i) => (
              <motion.div
                key={a.path}
                className="cb-log-line"
                data-sync={a.syncState}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.03 }}
              >
                <span className="cb-log-state">
                  {a.syncState === 'synced' && '✓'}
                  {a.syncState === 'pending' && '…'}
                  {a.syncState === 'conflict' && '✗'}
                </span>
                <span className="cb-log-path">{a.path}</span>
                <span className="cb-log-info">
                  {a.syncState === 'conflict'
                    ? 'CONFLICT — local & vault diverged'
                    : a.syncState === 'pending'
                      ? 'awaiting sync'
                      : `ok · ${a.linkedTaskIds.length} linked`}
                </span>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------------------------- board ---------------------------------- */

export function CarbonBoard() {
  const columns = useBoard((s) => s.columns);
  const order = useBoard((s) => s.order);
  const artifacts = useBoard((s) => s.artifacts);
  const syncing = useBoard((s) => s.syncing);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [vaultOpen, setVaultOpen] = useState(false);

  const total = Object.values(order).reduce((n, ids) => n + ids.length, 0);
  const doing = order['doing']?.length ?? 0;
  const dirty = artifacts.filter((a) => a.syncState !== 'synced').length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="carbon">
      <div className="cb-scan" aria-hidden />
      <div className="cb-frame">
        <header className="cb-header">
          <div className="cb-brand">
            <span className="cb-brand-mark">▰▰</span>
            <h1>
              kanban<span className="cb-brand-dim">.local</span>
            </h1>
          </div>
          <button className="cb-quick-launch" onClick={() => setPaletteOpen(true)}>
            <Command size={12} />
            <span>quick add</span>
            <kbd>⌘K</kbd>
          </button>
        </header>

        <BoardDnd renderOverlay={(task) => <CardInner task={task} overlay />}>
          <main className="cb-lanes">
            {columns.map((c, i) => (
              <CarbonColumn key={c.id} column={c} index={i} />
            ))}
          </main>
        </BoardDnd>

        <footer className="cb-status">
          <span className="cb-status-cell">
            <GitBranch size={11} /> main
          </span>
          <span className="cb-status-cell">{total} tasks</span>
          <span className="cb-status-cell">{doing} in flight</span>
          <span className="cb-status-spacer" />
          <button
            className={`cb-status-cell cb-status-vault ${dirty > 0 ? 'is-dirty' : ''}`}
            onClick={() => setVaultOpen((v) => !v)}
          >
            {syncing ? <Loader2 size={11} className="cb-spin" /> : <span className="cb-dot" />}
            vault {dirty > 0 ? `· ${dirty} pending` : '· clean'}
          </button>
        </footer>
      </div>

      <Palette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <VaultPanel open={vaultOpen} onClose={() => setVaultOpen(false)} />
    </div>
  );
}
