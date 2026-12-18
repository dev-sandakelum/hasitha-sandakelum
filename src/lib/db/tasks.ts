import 'server-only';

import { PrismaClient } from '@prisma/client';
import type { Task, Schedule, TimeOfDay } from '@/types/task.types';
import { parseTime } from '../utils/time';

// ============================================
// Database Client (singleton)
// ============================================

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = db;
}

// ============================================
// Error Classes
// ============================================

export class DatabaseError extends Error {
  constructor(message: string, public readonly cause?: Error) {
    super(message);
    this.name = 'DatabaseError';
  }
}

// ============================================
// Database Query Functions (one per operation)
// ============================================

/**
 * Save a task with idempotency protection
 */
export async function saveTask(task: Task): Promise<Task> {
  try {
    const schedule = task.schedule;

    const saved = await db.task.upsert({
      where: {
        ownerId_requestId: {
          ownerId: task.ownerId,
          requestId: task.requestId
        }
      },
      update: {}, // Don't update if exists
      create: {
        id: task.id,
        requestId: task.requestId,
        ownerId: task.ownerId,
        title: task.title,
        category: task.category,
        status: task.status,
        date: schedule?.date || null,
        startHours: schedule?.start?.hours || null,
        startMinutes: schedule?.start?.minutes || null,
        endHours: schedule?.end?.hours || null,
        endMinutes: schedule?.end?.minutes || null,
        notes: task.notes,
        createdAt: task.createdAt,
        updatedAt: task.updatedAt
      }
    });

    return mapRecordToTask(saved);
  } catch (error) {
    throw new DatabaseError('Failed to save task', error as Error);
  }
}

/**
 * Update an existing task
 */
export async function updateTaskInDb(task: Task): Promise<Task> {
  try {
    const schedule = task.schedule;

    const updated = await db.task.update({
      where: {
        id: task.id,
        ownerId: task.ownerId
      },
      data: {
        title: task.title,
        category: task.category,
        status: task.status,
        date: schedule?.date || null,
        startHours: schedule?.start?.hours || null,
        startMinutes: schedule?.start?.minutes || null,
        endHours: schedule?.end?.hours || null,
        endMinutes: schedule?.end?.minutes || null,
        notes: task.notes,
        updatedAt: task.updatedAt
      }
    });

    return mapRecordToTask(updated);
  } catch (error) {
    throw new DatabaseError('Failed to update task', error as Error);
  }
}

/**
 * Delete a task
 */
export async function deleteTask(id: string, ownerId: string): Promise<void> {
  try {
    await db.task.delete({
      where: {
        id,
        ownerId
      }
    });
  } catch (error) {
    throw new DatabaseError('Failed to delete task', error as Error);
  }
}

/**
 * List all tasks for an owner
 */
export async function listTasks(ownerId: string): Promise<Task[]> {
  try {
    const records = await db.task.findMany({
      where: { ownerId },
      orderBy: [
        { date: 'asc' },
        { startHours: 'asc' },
        { createdAt: 'desc' }
      ]
    });

    return records.map(mapRecordToTask);
  } catch (error) {
    throw new DatabaseError('Failed to list tasks', error as Error);
  }
}

/**
 * Find a task by ID
 */
export async function findTaskById(
  id: string,
  ownerId: string
): Promise<Task | null> {
  try {
    const record = await db.task.findUnique({
      where: {
        id,
        ownerId
      }
    });

    return record ? mapRecordToTask(record) : null;
  } catch (error) {
    throw new DatabaseError('Failed to find task', error as Error);
  }
}

/**
 * Count pending tasks for an owner
 */
export async function countPendingTasks(ownerId: string): Promise<number> {
  try {
    return await db.task.count({
      where: {
        ownerId,
        status: 'PENDING'
      }
    });
  } catch (error) {
    throw new DatabaseError('Failed to count pending tasks', error as Error);
  }
}

/**
 * Find tasks by date range
 */
export async function findTasksByDateRange(
  ownerId: string,
  startDate: Date,
  endDate: Date
): Promise<Task[]> {
  try {
    const records = await db.task.findMany({
      where: {
        ownerId,
        date: {
          gte: startDate,
          lte: endDate
        }
      },
      orderBy: [
        { date: 'asc' },
        { startHours: 'asc' }
      ]
    });

    return records.map(mapRecordToTask);
  } catch (error) {
    throw new DatabaseError('Failed to find tasks by date range', error as Error);
  }
}

// ============================================
// Mapping Functions
// ============================================

function mapRecordToTask(record: any): Task {
  let schedule: Schedule | null = null;

  if (record.date) {
    const start: TimeOfDay | undefined =
      record.startHours !== null
        ? { hours: record.startHours, minutes: record.startMinutes }
        : undefined;

    const end: TimeOfDay | undefined =
      record.endHours !== null
        ? { hours: record.endHours, minutes: record.endMinutes }
        : undefined;

    schedule = {
      date: record.date,
      start: start || null,
      end: end || null
    };
  }

  return {
    id: record.id,
    requestId: record.requestId,
    ownerId: record.ownerId,
    title: record.title,
    category: record.category,
    status: record.status,
    schedule,
    notes: record.notes,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt
  };
}
