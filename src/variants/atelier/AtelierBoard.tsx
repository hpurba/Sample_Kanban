import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { BookOpen, Feather, FileText, Paperclip, RefreshCw, X } from 'lucide-react';
import { BoardDnd } from '../../lib/dnd';
import { useBoard } from '../../lib/store';
import { parseQuickAdd } from '../../lib/quickAdd';
import type { Column, Task } from '../../lib/types';
import './atelier.css';

/** Deterministic gentle tilt per card, like cards pinned by hand. */
function tilt(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return ((h % 100) / 100) * 2 - 1; // -1..1 deg
}

/* ---------------------------------- card ---------------------------------- */

function CardInner({ task, overlay = false }: { task: Task; overlay?: boolean }) {
  const deleteTask = useBoard((s) => s.deleteTask);
  return (
    <div
      className={`at-card ${overlay ? 'at-card--overlay' : ''}`}
      data-priority={task.priority}
      style={{ ['--tilt' as string]: `${overlay ? 2.2 : tilt(task.id)}deg` }}
    >
      {task.priority === 'critical' && <span className="at-stamp">urgent</span>}
      <p className="at-card-title">{task.title}</p>
      {task.description && <p className="at-card-desc">{task.description}</p>}
      <div className="at-card-foot">
        <span className="at-prio" data-priority={task.priority}>
          {task.priority}
        </span>
        {task.tags.map((t) => (
          <span key={t} className="at-tag">
            {t}
          </span>
        ))}
        {task.artifact && (
          <span className="at-artifact" title={task.artifact}>
            <Paperclip size={10} />
            {task.artifact.split('/').pop()?.replace(/\.\w+$/, '')}
          </span>
        )}
        {!overlay && (
          <button className="at-card-x" aria-label="Delete task" onClick={() => deleteTask(task.id)}>
            <X size={11} />
          </button>
        )}
      </div>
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
      initial={{ opacity: 0, y: 16, rotate: -2 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      exit={{ opacity: 0, scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
    >
      <div
        ref={setNodeRef}
        style={{ transform: CSS.Transform.toString(transform), transition }}
        className={`at-slot ${isDragging ? 'at-slot--ghost' : ''}`}
        {...attributes}
        {...listeners}
      >
        <CardInner task={task} />
      </div>
    </motion.div>
  );
}

/* --------------------------------- column --------------------------------- */

function AtelierColumn({ column, index }: { column: Column; index: number }) {
  const ids = useBoard((s) => s.order[column.id]) ?? [];
  const tasks = useBoard((s) => s.tasks);
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  const overLimit = column.wipLimit !== undefined && ids.length > column.wipLimit;

  return (
    <motion.section
      className={`at-col ${isOver ? 'at-col--over' : ''}`}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.07 * index, duration: 0.4, ease: [0.2, 0.8, 0.3, 1] }}
    >
      <header className="at-col-head">
        <h2>{column.title}</h2>
        <span className={`at-col-count ${overLimit ? 'at-col-count--over' : ''}`}>
          {ids.length}
          {column.wipLimit !== undefined && ` of ${column.wipLimit}`}
        </span>
      </header>
      <div className="at-col-rule" />
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className="at-col-body">
          <AnimatePresence initial={false}>
            {ids.map((id) => tasks[id] && <SortableCard key={id} task={tasks[id]} />)}
          </AnimatePresence>
          {ids.length === 0 && <div className="at-col-empty">nothing here yet</div>}
        </div>
      </SortableContext>
    </motion.section>
  );
}

/* -------------------------------- quick add -------------------------------- */

function QuickAdd() {
  const addTask = useBoard((s) => s.addTask);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const parsed = useMemo(() => (value.trim() ? parseQuickAdd(value) : null), [value]);

  const submit = () => {
    if (!parsed) return;
    addTask(parsed);
    setValue('');
    setOpen(false);
  };

  return (
    <div className="at-quick">
      <AnimatePresence mode="popLayout">
        {!open ? (
          <motion.button
            key="closed"
            className="at-quick-open"
            onClick={() => setOpen(true)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -6 }}
          >
            <Feather size={13} />
            Add a card…
          </motion.button>
        ) : (
          <motion.div
            key="open"
            className="at-composer"
            initial={{ opacity: 0, y: -10, rotate: -1.2 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
          >
            <input
              autoFocus
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submit();
                if (e.key === 'Escape') setOpen(false);
              }}
              placeholder="Polish onboarding copy #ux !high /todo"
            />
            <div className="at-composer-foot">
              {parsed ? (
                <span className="at-composer-parse">
                  <em data-priority={parsed.priority}>{parsed.priority}</em>
                  {parsed.tags.map((t) => (
                    <i key={t}>{t}</i>
                  ))}
                  <b>→ {parsed.columnId ?? 'todo'}</b>
                </span>
              ) : (
                <span className="at-composer-hint">#tag · !priority · /column</span>
              )}
              <span className="at-composer-actions">
                <button className="at-ghost-btn" onClick={() => setOpen(false)}>
                  Cancel
                </button>
                <button className="at-solid-btn" disabled={!parsed} onClick={submit}>
                  Pin card
                </button>
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------- vault popover ----------------------------- */

function Library({ open, onClose }: { open: boolean; onClose: () => void }) {
  const artifacts = useBoard((s) => s.artifacts);
  const syncing = useBoard((s) => s.syncing);
  const lastSyncedAt = useBoard((s) => s.lastSyncedAt);
  const syncVault = useBoard((s) => s.syncVault);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="at-scrim"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            className="at-library"
            initial={{ opacity: 0, y: 10, rotate: 0.6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          >
            <header className="at-library-head">
              <h3>
                <BookOpen size={15} />
                The library
              </h3>
              <button className="at-card-x" onClick={onClose} aria-label="Close library">
                <X size={13} />
              </button>
            </header>
            <p className="at-library-sub">Vault artifacts referenced by cards on this board.</p>
            <div className="at-library-list">
              {artifacts.map((a, i) => (
                <motion.div
                  key={a.path}
                  className="at-book"
                  data-sync={a.syncState}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 * i }}
                >
                  <span className="at-book-mark" />
                  <FileText size={13} className="at-book-icon" />
                  <span className="at-book-text">
                    <strong>{a.title}</strong>
                    <small>{a.path}</small>
                  </span>
                  <span className="at-book-state">{a.syncState}</span>
                </motion.div>
              ))}
            </div>
            <footer className="at-library-foot">
              <span>
                {lastSyncedAt
                  ? `Synced ${new Date(lastSyncedAt).toLocaleTimeString()}`
                  : 'Awaiting first sync'}
              </span>
              <button className="at-solid-btn" onClick={() => void syncVault()} disabled={syncing}>
                <RefreshCw size={12} className={syncing ? 'at-spin' : ''} />
                {syncing ? 'Syncing…' : 'Sync vault'}
              </button>
            </footer>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/* ---------------------------------- board ---------------------------------- */

export function AtelierBoard() {
  const columns = useBoard((s) => s.columns);
  const artifacts = useBoard((s) => s.artifacts);
  const [libOpen, setLibOpen] = useState(false);
  const dirty = artifacts.filter((a) => a.syncState !== 'synced').length;
  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="atelier">
      <div className="at-frame">
        <header className="at-header">
          <div>
            <h1>The Workbench</h1>
            <p className="at-date">{today} · sprint fourteen</p>
          </div>
          <div className="at-header-side">
            <QuickAdd />
            <button className="at-lib-btn" onClick={() => setLibOpen(true)}>
              <BookOpen size={13} />
              Library
              {dirty > 0 && <span className="at-lib-dot">{dirty}</span>}
            </button>
          </div>
        </header>

        <BoardDnd renderOverlay={(task) => <CardInner task={task} overlay />}>
          <main className="at-lanes">
            {columns.map((c, i) => (
              <AtelierColumn key={c.id} column={c} index={i} />
            ))}
          </main>
        </BoardDnd>
      </div>

      <Library open={libOpen} onClose={() => setLibOpen(false)} />
    </div>
  );
}
