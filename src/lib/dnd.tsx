import { useState, type ReactNode } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  defaultDropAnimationSideEffects,
  type DragStartEvent,
  type DragOverEvent,
  type DragEndEvent,
  type DropAnimation,
} from '@dnd-kit/core';
import { useBoard } from './store';
import type { Task } from './types';

/**
 * Shared drag-and-drop wiring (dnd-kit, multi-container pattern).
 * Variants own all markup; they just render inside <BoardDnd> and use
 * useSortable per card + SortableContext per column.
 */

const dropAnimation: DropAnimation = {
  duration: 220,
  easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)',
  sideEffects: defaultDropAnimationSideEffects({
    styles: { active: { opacity: '0.35' } },
  }),
};

export function BoardDnd({
  children,
  renderOverlay,
}: {
  children: ReactNode;
  renderOverlay: (task: Task) => ReactNode;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const tasks = useBoard((s) => s.tasks);
  const order = useBoard((s) => s.order);
  const moveTask = useBoard((s) => s.moveTask);
  const columnOf = useBoard((s) => s.columnOf);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const isColumn = (id: string) => id in order;
  const containerOf = (id: string) => (isColumn(id) ? id : columnOf(id));

  function onDragStart(e: DragStartEvent) {
    setActiveId(String(e.active.id));
  }

  function onDragOver(e: DragOverEvent) {
    const { active, over } = e;
    if (!over) return;
    const activeTaskId = String(active.id);
    const overId = String(over.id);
    const from = containerOf(activeTaskId);
    const to = containerOf(overId);
    if (!from || !to || from === to) return;

    // Moving into another column: insert relative to the hovered card.
    let toIndex = order[to].length;
    if (!isColumn(overId)) {
      const overIndex = order[to].indexOf(overId);
      const activeRect = active.rect.current.translated;
      const isBelow = activeRect
        ? activeRect.top > over.rect.top + over.rect.height / 2
        : false;
      toIndex = overIndex + (isBelow ? 1 : 0);
    }
    moveTask(activeTaskId, to, toIndex);
  }

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    setActiveId(null);
    if (!over) return;
    const activeTaskId = String(active.id);
    const overId = String(over.id);
    const from = containerOf(activeTaskId);
    const to = containerOf(overId);
    if (!from || !to || from !== to) return;
    if (activeTaskId === overId || isColumn(overId)) return;
    // Same-column reorder (remove-then-insert ≡ arrayMove semantics).
    const newIndex = order[to].indexOf(overId);
    if (newIndex >= 0) moveTask(activeTaskId, to, newIndex);
  }

  const activeTask = activeId ? tasks[activeId] : null;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      {children}
      <DragOverlay dropAnimation={dropAnimation}>
        {activeTask ? renderOverlay(activeTask) : null}
      </DragOverlay>
    </DndContext>
  );
}
