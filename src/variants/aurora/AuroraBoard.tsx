import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import {
  Sparkles,
  FileText,
  PenTool,
  LayoutGrid,
  RefreshCw,
  X,
  Check,
  CloudOff,
  AlertTriangle,
  FolderSync,
} from 'lucide-react';
import { BoardDnd } from '../../lib/dnd';
import { useBoard } from '../../lib/store';
import { parseQuickAdd } from '../../lib/quickAdd';
import type { Column, Task, VaultArtifact } from '../../lib/types';
import './aurora.css';

/* ---------------------------------- card ---------------------------------- */

function CardInner({ task, overlay = false }: { task: Task; overlay?: boolean }) {
  const deleteTask = useBoard((s) => s.deleteTask);
  return (
    <div className={`au-card ${overlay ? 'au-card--overlay' : ''}`} data-priority={task.priority}>
      <div className="au-card-edge" />
      <div className="au-card-top">
        <span className="au-prio">
          <span className="au-prio-dot" />
          {task.priority}
        </span>
        {!overlay && (
          <button className="au-card-x" aria-label="Delete task" onClick={() => deleteTask(task.id)}>
            <X size={12} />
          </button>
        )}
      </div>
      <p className="au-card-title">{task.title}</p>
      {(task.tags.length > 0 || task.artifact) && (
        <div className="au-card-meta">
          {task.tags.map((tag) => (
            <span key={tag} className="au-tag">
              {tag}
            </span>
          ))}
          {task.artifact && (
            <span className="au-artifact" title={task.artifact}>
              <FileText size={10} />
              {task.artifact.split('/').pop()?.replace(/\.\w+$/, '')}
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
      initial={{ opacity: 0, y: -14, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 480, damping: 36 }}
    >
      <div
        ref={setNodeRef}
        style={{ transform: CSS.Transform.toString(transform), transition }}
        className={`au-card-slot ${isDragging ? 'au-card-slot--ghost' : ''}`}
        {...attributes}
        {...listeners}
      >
        <CardInner task={task} />
      </div>
    </motion.div>
  );
}

/* --------------------------------- column --------------------------------- */

function AuroraColumn({ column, index }: { column: Column; index: number }) {
  const ids = useBoard((s) => s.order[column.id]) ?? [];
  const tasks = useBoard((s) => s.tasks);
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  const overLimit = column.wipLimit !== undefined && ids.length > column.wipLimit;

  return (
    <motion.section
      className={`au-col ${isOver ? 'au-col--over' : ''}`}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.06 * index, type: 'spring', stiffness: 320, damping: 30 }}
    >
      <header className="au-col-head">
        <h2>{column.title}</h2>
        <span className={`au-col-count ${overLimit ? 'au-col-count--over' : ''}`}>
          {ids.length}
          {column.wipLimit !== undefined && <em>/{column.wipLimit}</em>}
        </span>
      </header>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className="au-col-body">
          <AnimatePresence initial={false}>
            {ids.map((id) => tasks[id] && <SortableCard key={id} task={tasks[id]} />)}
          </AnimatePresence>
          {ids.length === 0 && (
            <div className="au-col-empty">
              <LayoutGrid size={16} />
              drop tasks here
            </div>
          )}
        </div>
      </SortableContext>
    </motion.section>
  );
}

/* -------------------------------- quick add -------------------------------- */

function QuickAdd() {
  const addTask = useBoard((s) => s.addTask);
  const [value, setValue] = useState('');
  const parsed = useMemo(() => (value.trim() ? parseQuickAdd(value) : null), [value]);

  const submit = () => {
    if (!parsed) return;
    addTask(parsed);
    setValue('');
  };

  return (
    <div className="au-quick">
      <div className="au-quick-bar">
        <Sparkles size={15} className="au-quick-spark" />
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder="Quick add — try: Fix drag ghost #bug #ui !high /review"
          aria-label="Quick add task"
        />
        <AnimatePresence>
          {parsed && (
            <motion.button
              className="au-quick-go"
              onClick={submit}
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.7 }}
            >
              Add
            </motion.button>
          )}
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {parsed && (
          <motion.div
            className="au-quick-preview"
            initial={{ opacity: 0, y: -6, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -6, height: 0 }}
            transition={{ duration: 0.18 }}
          >
            <span className="au-chip au-chip--prio" data-priority={parsed.priority}>
              {parsed.priority}
            </span>
            {parsed.tags.map((t) => (
              <span key={t} className="au-chip">
                #{t}
              </span>
            ))}
            <span className="au-chip au-chip--col">→ {parsed.columnId ?? 'todo'}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------- vault drawer ------------------------------ */

function syncIcon(state: VaultArtifact['syncState']) {
  if (state === 'synced') return <Check size={12} />;
  if (state === 'conflict') return <AlertTriangle size={12} />;
  return <CloudOff size={12} />;
}

function VaultDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const artifacts = useBoard((s) => s.artifacts);
  const syncing = useBoard((s) => s.syncing);
  const lastSyncedAt = useBoard((s) => s.lastSyncedAt);
  const syncVault = useBoard((s) => s.syncVault);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="au-scrim"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.aside
            className="au-drawer"
            initial={{ x: '110%' }}
            animate={{ x: 0 }}
            exit={{ x: '110%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 38 }}
          >
            <header className="au-drawer-head">
              <h3>
                <FolderSync size={16} /> Vault artifacts
              </h3>
              <button className="au-card-x" onClick={onClose} aria-label="Close vault panel">
                <X size={14} />
              </button>
            </header>
            <button className="au-sync-btn" onClick={() => void syncVault()} disabled={syncing}>
              <RefreshCw size={14} className={syncing ? 'au-spin' : ''} />
              {syncing ? 'Syncing…' : 'Sync vault'}
            </button>
            <div className="au-drawer-list">
              {artifacts.map((a, i) => (
                <motion.div
                  key={a.path}
                  className="au-vault-row"
                  data-sync={a.syncState}
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.04 * i }}
                >
                  <span className="au-vault-kind">
                    {a.kind === 'canvas' ? <PenTool size={13} /> : <FileText size={13} />}
                  </span>
                  <span className="au-vault-text">
                    <strong>{a.title}</strong>
                    <small>{a.path}</small>
                  </span>
                  <span className="au-vault-state">{syncIcon(a.syncState)}</span>
                </motion.div>
              ))}
            </div>
            <footer className="au-drawer-foot">
              {lastSyncedAt
                ? `Last synced ${new Date(lastSyncedAt).toLocaleTimeString()}`
                : 'Not synced this session'}
            </footer>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

/* ---------------------------------- board ---------------------------------- */

export function AuroraBoard() {
  const columns = useBoard((s) => s.columns);
  const artifacts = useBoard((s) => s.artifacts);
  const [vaultOpen, setVaultOpen] = useState(false);
  const dirty = artifacts.filter((a) => a.syncState !== 'synced').length;

  return (
    <div className="aurora">
      <div className="au-bg" aria-hidden>
        <span className="au-blob au-blob-1" />
        <span className="au-blob au-blob-2" />
        <span className="au-blob au-blob-3" />
        <span className="au-grain" />
      </div>

      <div className="au-frame">
        <header className="au-header">
          <div className="au-brand">
            <span className="au-logo" />
            <h1>Flowboard</h1>
            <span className="au-sub">software · sprint 14</span>
          </div>
          <button className="au-vault-btn" onClick={() => setVaultOpen(true)}>
            <FolderSync size={14} />
            Vault
            {dirty > 0 && <span className="au-vault-badge">{dirty}</span>}
          </button>
        </header>

        <QuickAdd />

        <BoardDnd renderOverlay={(task) => <CardInner task={task} overlay />}>
          <main className="au-lanes">
            {columns.map((c, i) => (
              <AuroraColumn key={c.id} column={c} index={i} />
            ))}
          </main>
        </BoardDnd>
      </div>

      <VaultDrawer open={vaultOpen} onClose={() => setVaultOpen(false)} />
    </div>
  );
}
