import type { Task, Schedule, TaskStatus, Category, Owner } from '@/types/task.types';
import { getDurationMinutes, hasTimeRange } from './time';

// ============================================
// Task Utility Functions
// ============================================

export function isScheduled(task: Task): boolean {
  return task.schedule !== null;
}

export function isPending(task: Task): boolean {
  return task.status === 'PENDING';
}

export function isCompleted(task: Task): boolean {
  return task.status === 'COMPLETED';
}

export function taskHasTimeRange(task: Task): boolean {
  return task.schedule ? hasTimeRange(task.schedule) : false;
}

export function getTaskDuration(task: Task): number | null {
  return task.schedule ? getDurationMinutes(task.schedule) : null;
}

export function belongsToOwner(task: Task, ownerId: string): boolean {
  return task.ownerId === ownerId;
}

// ============================================
// Task Factory Functions
// ============================================

export function createTask(params: {
  requestId: string;
  ownerId: string;
  title: string;
  category: Category;
  schedule: Schedule | null;
  notes: string | null;
}): Task {
  return {
    id: crypto.randomUUID(),
    requestId: params.requestId,
    ownerId: params.ownerId,
    title: params.title.trim(),
    category: params.category,
    status: 'PENDING',
    schedule: params.schedule,
    notes: params.notes?.trim() || null,
    createdAt: new Date(),
    updatedAt: new Date()
  };
}

export function completeTask(task: Task): Task {
  return {
    ...task,
    status: 'COMPLETED',
    updatedAt: new Date()
  };
}

export function updateTask(
  task: Task,
  updates: {
    title?: string;
    category?: Category;
    schedule?: Schedule | null;
    notes?: string | null;
  }
): Task {
  return {
    ...task,
    title: updates.title?.trim() ?? task.title,
    category: updates.category ?? task.category,
    schedule: updates.schedule !== undefined ? updates.schedule : task.schedule,
    notes: updates.notes !== undefined ? updates.notes?.trim() || null : task.notes,
    updatedAt: new Date()
  };
}

// ============================================
// Owner Utility Functions
// ============================================

export function createOwner(id: string, timeZone: string): Owner {
  return { id, timeZone };
}

export function ownerFromSession(sessionData: {
  userId: string;
  timeZone?: string;
}): Owner {
  return createOwner(sessionData.userId, sessionData.timeZone || 'UTC');
}

export function getCurrentDateTime(owner: Owner): Date {
  return new Date(
    new Date().toLocaleString('en-US', { timeZone: owner.timeZone })
  );
}
