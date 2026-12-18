import 'server-only';

import type { Task, Schedule, TaskInput, TaskOutput, TaskListOutput, Owner } from '@/types/task.types';
import { validateTaskInput } from '../validators/task-validators';
import { parseTime, formatTime, parseDate, formatDate, isSameDate } from '../utils/time';
import { createTask, isScheduled, isPending } from '../utils/task';
import * as db from '../db/tasks';

// ============================================
// Service Functions (Business Logic)
// ============================================

/**
 * Schedule a new task
 */
export async function scheduleTask(
  input: TaskInput,
  owner: Owner
): Promise<Task> {
  // Validate input
  const validated = validateTaskInput(input);

  // Build schedule
  const schedule = buildSchedule(validated);

  // Create task
  const task = createTask({
    requestId: validated.requestId,
    ownerId: owner.id,
    title: validated.title,
    category: validated.category,
    schedule,
    notes: validated.notes || null
  });

  // Save to database with idempotency
  return await db.saveTask(task);
}

/**
 * List all tasks for an owner
 */
export async function getTasks(ownerId: string): Promise<Task[]> {
  return await db.listTasks(ownerId);
}

/**
 * List tasks for a specific date
 */
export async function getTasksForDate(
  ownerId: string,
  date: Date
): Promise<Task[]> {
  const allTasks = await db.listTasks(ownerId);
  return allTasks.filter(task => {
    if (!task.schedule) return false;
    return isSameDate(task.schedule.date, date);
  });
}

/**
 * List unscheduled tasks
 */
export async function getUnscheduledTasks(ownerId: string): Promise<Task[]> {
  const allTasks = await db.listTasks(ownerId);
  return allTasks.filter(task => !isScheduled(task));
}

/**
 * Get a single task
 */
export async function getTask(
  taskId: string,
  ownerId: string
): Promise<Task | null> {
  return await db.findTaskById(taskId, ownerId);
}

/**
 * Count pending tasks
 */
export async function countPending(ownerId: string): Promise<number> {
  return await db.countPendingTasks(ownerId);
}

/**
 * Update a task
 */
export async function updateTask(
  taskId: string,
  updates: Partial<TaskInput>,
  ownerId: string
): Promise<Task> {
  const existing = await db.findTaskById(taskId, ownerId);
  if (!existing) {
    throw new Error('Task not found');
  }

  const schedule = updates.date !== undefined
    ? buildScheduleFromUpdate(updates)
    : undefined;

  const updated = {
    ...existing,
    title: updates.title?.trim() ?? existing.title,
    category: updates.category ?? existing.category,
    schedule: schedule !== undefined ? schedule : existing.schedule,
    notes: updates.notes !== undefined ? updates.notes?.trim() || null : existing.notes,
    updatedAt: new Date()
  };

  return await db.updateTaskInDb(updated);
}

/**
 * Complete a task
 */
export async function completeTask(
  taskId: string,
  ownerId: string
): Promise<Task> {
  const task = await db.findTaskById(taskId, ownerId);
  if (!task) {
    throw new Error('Task not found');
  }

  const completed = {
    ...task,
    status: 'COMPLETED' as const,
    updatedAt: new Date()
  };

  return await db.updateTaskInDb(completed);
}

/**
 * Delete a task
 */
export async function deleteTask(
  taskId: string,
  ownerId: string
): Promise<void> {
  const task = await db.findTaskById(taskId, ownerId);
  if (!task) {
    throw new Error('Task not found');
  }

  await db.deleteTask(taskId, ownerId);
}

// ============================================
// Helper Functions
// ============================================

function buildSchedule(input: {
  date?: string | null;
  startTime?: string | null;
  endTime?: string | null;
}): Schedule | null {
  if (!input.date) {
    return null;
  }

  return {
    date: parseDate(input.date),
    start: input.startTime ? parseTime(input.startTime) : null,
    end: input.endTime ? parseTime(input.endTime) : null
  };
}

function buildScheduleFromUpdate(updates: {
  date?: string | null;
  startTime?: string | null;
  endTime?: string | null;
}): Schedule | null {
  if (updates.date === undefined) {
    return undefined as any; // No change
  }

  if (!updates.date) {
    return null; // Clear schedule
  }

  return {
    date: parseDate(updates.date),
    start: updates.startTime ? parseTime(updates.startTime) : null,
    end: updates.endTime ? parseTime(updates.endTime) : null
  };
}

// ============================================
// DTO Conversion Functions
// ============================================

export function taskToOutput(task: Task): TaskOutput {
  const schedule = task.schedule;

  return {
    id: task.id,
    requestId: task.requestId,
    title: task.title,
    category: task.category,
    status: task.status,
    date: schedule?.date ? formatDate(schedule.date) : null,
    startTime: schedule?.start ? formatTime(schedule.start) : null,
    endTime: schedule?.end ? formatTime(schedule.end) : null,
    notes: task.notes,
    isScheduled: isScheduled(task),
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString()
  };
}

export function tasksToListOutput(
  tasks: Task[],
  pendingCount: number
): TaskListOutput {
  return {
    tasks: tasks.map(taskToOutput),
    total: tasks.length,
    pendingCount
  };
}
