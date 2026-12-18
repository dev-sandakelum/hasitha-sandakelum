# UC-01 Next.js Class Design

**PersonalHQ — Task Scheduling Implementation**

TypeScript classes for Next.js application implementing UC-01: Schedule a task.

## Project Structure

```
src/
├── types/
│   ├── task.types.ts          # Core type definitions
│   └── dto.types.ts            # Data transfer objects
├── lib/
│   ├── domain/
│   │   ├── entities/
│   │   │   ├── Owner.ts        # Owner entity
│   │   │   └── Task.ts         # Task entity
│   │   └── value-objects/
│   │       └── Schedule.ts     # Schedule value object
│   ├── services/
│   │   └── TaskService.ts      # Business logic
│   └── repositories/
│       └── TaskRepository.ts   # Database operations
├── app/api/
│   └── tasks/
│       └── route.ts            # Next.js API route
└── components/
    └── TaskForm.tsx            # React component
```

---

## 1. Type Definitions

### types/task.types.ts

```typescript
// Enumerations
export enum Category {
  STUDY = 'STUDY',
  WORK = 'WORK',
  PERSONAL = 'PERSONAL',
  HEALTH = 'HEALTH'
}

export enum TaskStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED'
}

// Core types
export type TaskId = string; // UUID
export type OwnerId = string; // UUID
export type RequestId = string; // UUID
```

### types/dto.types.ts

```typescript
import { Category } from './task.types';

/**
 * Input DTO - Data received from the client
 */
export class TaskDraftDTO {
  constructor(
    public readonly requestId: string,
    public readonly title: string,
    public readonly category: Category,
    public readonly date?: string | null,
    public readonly startTime?: string | null,
    public readonly endTime?: string | null,
    public readonly notes?: string | null
  ) {}

  static fromJSON(json: any): TaskDraftDTO {
    return new TaskDraftDTO(
      json.requestId,
      json.title,
      json.category,
      json.date,
      json.startTime,
      json.endTime,
      json.notes
    );
  }
}

/**
 * Output DTO - Data sent to the client
 */
export class TaskResponseDTO {
  constructor(
    public readonly id: string,
    public readonly requestId: string,
    public readonly title: string,
    public readonly category: Category,
    public readonly status: string,
    public readonly isScheduled: boolean,
    public readonly createdAt: string,
    public readonly updatedAt: string,
    public readonly date?: string | null,
    public readonly startTime?: string | null,
    public readonly endTime?: string | null,
    public readonly notes?: string | null
  ) {}

  toJSON(): Record<string, any> {
    return {
      id: this.id,
      requestId: this.requestId,
      title: this.title,
      category: this.category,
      status: this.status,
      date: this.date,
      startTime: this.startTime,
      endTime: this.endTime,
      notes: this.notes,
      isScheduled: this.isScheduled,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

/**
 * List response DTO
 */
export class TaskListResponseDTO {
  constructor(
    public readonly tasks: TaskResponseDTO[],
    public readonly total: number,
    public readonly pendingCount: number
  ) {}

  toJSON(): Record<string, any> {
    return {
      tasks: this.tasks.map(t => t.toJSON()),
      total: this.total,
      pendingCount: this.pendingCount
    };
  }
}

/**
 * Error response DTO
 */
export class ErrorResponseDTO {
  constructor(
    public readonly error: string,
    public readonly code: string,
    public readonly field?: string
  ) {}

  toJSON(): Record<string, any> {
    const json: Record<string, any> = {
      error: this.error,
      code: this.code
    };
    if (this.field) {
      json.field = this.field;
    }
    return json;
  }
}
```

---

## 2. Domain Layer

### lib/domain/value-objects/Schedule.ts

```typescript
/**
 * Custom error for validation failures
 */
export class ValidationError extends Error {
  constructor(
    message: string,
    public readonly field?: string
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

/**
 * Time of day value object
 */
export class TimeOfDay {
  constructor(
    public readonly hours: number,
    public readonly minutes: number
  ) {
    this.validate();
  }

  private validate(): void {
    if (this.hours < 0 || this.hours > 23) {
      throw new ValidationError('Hours must be between 0 and 23');
    }
    if (this.minutes < 0 || this.minutes > 59) {
      throw new ValidationError('Minutes must be between 0 and 59');
    }
  }

  /**
   * Parse time from HH:mm string format
   */
  static fromString(timeString: string): TimeOfDay {
    const [hours, minutes] = timeString.split(':').map(Number);
    return new TimeOfDay(hours, minutes);
  }

  /**
   * Convert to HH:mm string format
   */
  toString(): string {
    return `${String(this.hours).padStart(2, '0')}:${String(this.minutes).padStart(2, '0')}`;
  }

  /**
   * Get total minutes since midnight
   */
  toMinutes(): number {
    return this.hours * 60 + this.minutes;
  }

  /**
   * Check if this time is before another time
   */
  isBefore(other: TimeOfDay): boolean {
    return this.toMinutes() < other.toMinutes();
  }

  /**
   * Check if this time is after another time
   */
  isAfter(other: TimeOfDay): boolean {
    return this.toMinutes() > other.toMinutes();
  }

  equals(other: TimeOfDay): boolean {
    return this.hours === other.hours && this.minutes === other.minutes;
  }

  toJSON(): { hours: number; minutes: number } {
    return {
      hours: this.hours,
      minutes: this.minutes
    };
  }
}

/**
 * Schedule value object - represents date and optional time range
 */
export class Schedule {
  private constructor(
    public readonly date: Date,
    public readonly start?: TimeOfDay,
    public readonly end?: TimeOfDay
  ) {
    this.validate();
  }

  /**
   * Create a schedule with validation
   */
  static create(
    date: Date,
    start?: TimeOfDay | null,
    end?: TimeOfDay | null
  ): Schedule {
    return new Schedule(
      date,
      start || undefined,
      end || undefined
    );
  }

  /**
   * Validate schedule business rules
   */
  private validate(): void {
    // If there's an end time, there must be a start time
    if (this.end && !this.start) {
      throw new ValidationError(
        'An end time requires a start time',
        'startTime'
      );
    }

    // End time must be after start time
    if (this.start && this.end) {
      if (!this.end.isAfter(this.start)) {
        throw new ValidationError(
          'End time must be after start time',
          'endTime'
        );
      }
    }
  }

  /**
   * Check if the schedule has time information
   */
  hasTime(): boolean {
    return this.start !== undefined;
  }

  /**
   * Check if the schedule has a time range
   */
  hasTimeRange(): boolean {
    return this.start !== undefined && this.end !== undefined;
  }

  /**
   * Calculate duration in minutes (if time range exists)
   */
  getDurationMinutes(): number | null {
    if (!this.start || !this.end) {
      return null;
    }
    return this.end.toMinutes() - this.start.toMinutes();
  }

  /**
   * Check if schedule is valid
   */
  isValid(): boolean {
    try {
      this.validate();
      return true;
    } catch {
      return false;
    }
  }

  toJSON(): {
    date: Date;
    start?: { hours: number; minutes: number };
    end?: { hours: number; minutes: number };
  } {
    return {
      date: this.date,
      start: this.start?.toJSON(),
      end: this.end?.toJSON()
    };
  }
}
```

### lib/domain/entities/Owner.ts

```typescript
import { OwnerId } from '@/types/task.types';

/**
 * Owner entity - represents the authenticated user
 */
export class Owner {
  private constructor(
    public readonly id: OwnerId,
    public readonly timeZone: string
  ) {}

  /**
   * Create an Owner instance
   */
  static create(id: OwnerId, timeZone: string): Owner {
    if (!id) {
      throw new Error('Owner ID is required');
    }
    if (!timeZone) {
      throw new Error('Owner timezone is required');
    }
    return new Owner(id, timeZone);
  }

  /**
   * Create Owner from authentication session data
   */
  static fromSession(sessionData: { 
    userId: string; 
    timeZone?: string 
  }): Owner {
    return Owner.create(
      sessionData.userId,
      sessionData.timeZone || 'UTC'
    );
  }

  /**
   * Check if this owner matches another owner ID
   */
  equals(otherId: OwnerId): boolean {
    return this.id === otherId;
  }

  /**
   * Get current date/time in owner's timezone
   */
  getCurrentDateTime(): Date {
    return new Date(
      new Date().toLocaleString('en-US', { timeZone: this.timeZone })
    );
  }

  toJSON(): { id: OwnerId; timeZone: string } {
    return {
      id: this.id,
      timeZone: this.timeZone
    };
  }
}
```

### lib/domain/entities/Task.ts

```typescript
import { 
  TaskId, 
  OwnerId, 
  RequestId, 
  Category, 
  TaskStatus 
} from '@/types/task.types';
import { Schedule, ValidationError } from '../value-objects/Schedule';

/**
 * Task entity - main business object
 */
export class Task {
  private constructor(
    public readonly id: TaskId,
    public readonly requestId: RequestId,
    public readonly ownerId: OwnerId,
    public readonly title: string,
    public readonly category: Category,
    public readonly status: TaskStatus,
    public readonly schedule: Schedule | null,
    public readonly notes: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date
  ) {}

  /**
   * Create a new Task with validation
   */
  static create(
    requestId: RequestId,
    ownerId: OwnerId,
    title: string,
    category: Category,
    schedule: Schedule | null = null,
    notes: string | null = null
  ): Task {
    // Validate required fields
    if (!title?.trim()) {
      throw new ValidationError('Task title is required', 'title');
    }
    if (!category) {
      throw new ValidationError('Task category is required', 'category');
    }
    if (!requestId) {
      throw new ValidationError('Request ID is required', 'requestId');
    }
    if (!ownerId) {
      throw new ValidationError('Owner ID is required', 'ownerId');
    }

    return new Task(
      crypto.randomUUID(), // Generate new task ID
      requestId,
      ownerId,
      title.trim(),
      category,
      TaskStatus.PENDING,
      schedule,
      notes?.trim() || null,
      new Date(),
      new Date()
    );
  }

  /**
   * Reconstruct Task from database data
   */
  static fromDatabase(data: {
    id: TaskId;
    requestId: RequestId;
    ownerId: OwnerId;
    title: string;
    category: Category;
    status: TaskStatus;
    schedule: Schedule | null;
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
  }): Task {
    return new Task(
      data.id,
      data.requestId,
      data.ownerId,
      data.title,
      data.category,
      data.status,
      data.schedule,
      data.notes,
      data.createdAt,
      data.updatedAt
    );
  }

  /**
   * Check if the task has a schedule (is not unscheduled)
   */
  isScheduled(): boolean {
    return this.schedule !== null;
  }

  /**
   * Check if the task is pending
   */
  isPending(): boolean {
    return this.status === TaskStatus.PENDING;
  }

  /**
   * Check if the task is completed
   */
  isCompleted(): boolean {
    return this.status === TaskStatus.COMPLETED;
  }

  /**
   * Check if the task has a time range
   */
  hasTimeRange(): boolean {
    return this.schedule?.hasTimeRange() || false;
  }

  /**
   * Mark task as completed (returns new instance)
   */
  complete(): Task {
    return new Task(
      this.id,
      this.requestId,
      this.ownerId,
      this.title,
      this.category,
      TaskStatus.COMPLETED,
      this.schedule,
      this.notes,
      this.createdAt,
      new Date() // Update timestamp
    );
  }

  /**
   * Update task details (returns new instance)
   */
  update(updates: {
    title?: string;
    category?: Category;
    schedule?: Schedule | null;
    notes?: string | null;
  }): Task {
    return new Task(
      this.id,
      this.requestId,
      this.ownerId,
      updates.title?.trim() || this.title,
      updates.category || this.category,
      this.status,
      updates.schedule !== undefined ? updates.schedule : this.schedule,
      updates.notes !== undefined ? updates.notes?.trim() || null : this.notes,
      this.createdAt,
      new Date() // Update timestamp
    );
  }

  /**
   * Check if this task belongs to a specific owner
   */
  belongsTo(ownerId: OwnerId): boolean {
    return this.ownerId === ownerId;
  }

  /**
   * Get task duration in minutes (if scheduled with time range)
   */
  getDurationMinutes(): number | null {
    return this.schedule?.getDurationMinutes() || null;
  }

  toJSON(): {
    id: TaskId;
    requestId: RequestId;
    ownerId: OwnerId;
    title: string;
    category: Category;
    status: TaskStatus;
    schedule: any;
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
  } {
    return {
      id: this.id,
      requestId: this.requestId,
      ownerId: this.ownerId,
      title: this.title,
      category: this.category,
      status: this.status,
      schedule: this.schedule?.toJSON() || null,
      notes: this.notes,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}
```

---

## 3. Service Layer

### lib/services/TaskService.ts

```typescript
import { Task } from '../domain/entities/Task';
import { Owner } from '../domain/entities/Owner';
import { Schedule, TimeOfDay, ValidationError } from '../value-objects/Schedule';
import { TaskRepository } from '../repositories/TaskRepository';
import { TaskDraftDTO, TaskResponseDTO, TaskListResponseDTO } from '@/types/dto.types';
import { Category } from '@/types/task.types';

/**
 * Task Service - Business logic layer
 * Coordinates between domain objects and repository
 */
export class TaskService {
  constructor(
    private readonly repository: TaskRepository,
    private readonly owner: Owner
  ) {}

  /**
   * Schedule a new task from a draft
   */
  async schedule(draft: TaskDraftDTO): Promise<Task> {
    // Validate the draft
    this.validateDraft(draft);

    // Convert draft to domain objects
    const schedule = this.createScheduleFromDraft(draft);

    // Create task entity
    const task = Task.create(
      draft.requestId,
      this.owner.id,
      draft.title,
      draft.category,
      schedule,
      draft.notes
    );

    // Persist with idempotency protection
    const savedTask = await this.repository.saveOnce(task);

    return savedTask;
  }

  /**
   * List all tasks for the owner
   */
  async listTasks(): Promise<Task[]> {
    return this.repository.list(this.owner.id);
  }

  /**
   * List scheduled tasks for a specific date
   */
  async listTasksForDate(date: Date): Promise<Task[]> {
    const allTasks = await this.repository.list(this.owner.id);
    return allTasks.filter(task => {
      if (!task.schedule) return false;
      return this.isSameDate(task.schedule.date, date);
    });
  }

  /**
   * List unscheduled tasks
   */
  async listUnscheduledTasks(): Promise<Task[]> {
    const allTasks = await this.repository.list(this.owner.id);
    return allTasks.filter(task => !task.isScheduled());
  }

  /**
   * Count open (pending) tasks for the owner
   */
  async countPendingTasks(): Promise<number> {
    return this.repository.countOpen(this.owner.id);
  }

  /**
   * Get a specific task
   */
  async getTask(taskId: string): Promise<Task | null> {
    const task = await this.repository.findById(taskId, this.owner.id);
    
    // Ensure the task belongs to this owner
    if (task && !task.belongsTo(this.owner.id)) {
      return null;
    }
    
    return task;
  }

  /**
   * Update a task
   */
  async updateTask(
    taskId: string,
    updates: {
      title?: string;
      category?: Category;
      date?: string | null;
      startTime?: string | null;
      endTime?: string | null;
      notes?: string | null;
    }
  ): Promise<Task> {
    const existingTask = await this.getTask(taskId);
    if (!existingTask) {
      throw new Error('Task not found');
    }

    const schedule = this.createScheduleFromUpdate(updates);
    const updatedTask = existingTask.update({
      title: updates.title,
      category: updates.category,
      schedule,
      notes: updates.notes
    });

    return this.repository.update(updatedTask);
  }

  /**
   * Mark a task as completed
   */
  async completeTask(taskId: string): Promise<Task> {
    const task = await this.getTask(taskId);
    if (!task) {
      throw new Error('Task not found');
    }

    const completedTask = task.complete();
    return this.repository.update(completedTask);
  }

  /**
   * Delete a task
   */
  async deleteTask(taskId: string): Promise<void> {
    const task = await this.getTask(taskId);
    if (!task) {
      throw new Error('Task not found');
    }

    await this.repository.delete(taskId, this.owner.id);
  }

  /**
   * Validate task draft according to business rules
   */
  private validateDraft(draft: TaskDraftDTO): void {
    // Title is required
    if (!draft.title?.trim()) {
      throw new ValidationError('Task title is required', 'title');
    }

    // Category is required
    if (!draft.category) {
      throw new ValidationError('Task category is required', 'category');
    }

    // If there's a time, there must be a date
    if ((draft.startTime || draft.endTime) && !draft.date) {
      throw new ValidationError(
        'A time requires a date',
        'date'
      );
    }
  }

  /**
   * Create Schedule from draft DTO
   */
  private createScheduleFromDraft(draft: TaskDraftDTO): Schedule | null {
    if (!draft.date) {
      return null;
    }

    const date = new Date(draft.date);
    const start = draft.startTime ? TimeOfDay.fromString(draft.startTime) : undefined;
    const end = draft.endTime ? TimeOfDay.fromString(draft.endTime) : undefined;

    return Schedule.create(date, start, end);
  }

  /**
   * Create Schedule from update data
   */
  private createScheduleFromUpdate(updates: {
    date?: string | null;
    startTime?: string | null;
    endTime?: string | null;
  }): Schedule | null | undefined {
    if (updates.date === undefined) {
      return undefined; // No change to schedule
    }

    if (!updates.date) {
      return null; // Clear schedule
    }

    const date = new Date(updates.date);
    const start = updates.startTime ? TimeOfDay.fromString(updates.startTime) : undefined;
    const end = updates.endTime ? TimeOfDay.fromString(updates.endTime) : undefined;

    return Schedule.create(date, start, end);
  }

  /**
   * Check if two dates are the same day
   */
  private isSameDate(date1: Date, date2: Date): boolean {
    return (
      date1.getFullYear() === date2.getFullYear() &&
      date1.getMonth() === date2.getMonth() &&
      date1.getDate() === date2.getDate()
    );
  }

  /**
   * Convert Task entity to response DTO
   */
  static toResponseDTO(task: Task): TaskResponseDTO {
    const schedule = task.schedule?.toJSON();

    return new TaskResponseDTO(
      task.id,
      task.requestId,
      task.title,
      task.category,
      task.status,
      task.isScheduled(),
      task.createdAt.toISOString(),
      task.updatedAt.toISOString(),
      schedule?.date?.toISOString().split('T')[0] || null,
      schedule?.start ? TimeOfDay.fromString(
        `${schedule.start.hours}:${schedule.start.minutes}`
      ).toString() : null,
      schedule?.end ? TimeOfDay.fromString(
        `${schedule.end.hours}:${schedule.end.minutes}`
      ).toString() : null,
      task.notes
    );
  }

  /**
   * Convert Task list to list response DTO
   */
  static toListResponseDTO(tasks: Task[], pendingCount: number): TaskListResponseDTO {
    return new TaskListResponseDTO(
      tasks.map(TaskService.toResponseDTO),
      tasks.length,
      pendingCount
    );
  }
}
```

---

## 4. Repository Layer

### lib/repositories/TaskRepository.ts

```typescript
import { Task } from '../domain/entities/Task';
import { Schedule, TimeOfDay } from '../domain/value-objects/Schedule';
import { OwnerId, TaskId } from '@/types/task.types';
import { PrismaClient } from '@prisma/client';

/**
 * Custom error for database operations
 */
export class DatabaseError extends Error {
  constructor(
    message: string,
    public readonly cause?: Error
  ) {
    super(message);
    this.name = 'DatabaseError';
  }
}

/**
 * Task Repository - Database persistence layer
 * Handles all database operations for tasks
 */
export class TaskRepository {
  constructor(private readonly db: PrismaClient) {}

  /**
   * Save a task with idempotency protection
   * Uses requestId to prevent duplicate writes
   */
  async saveOnce(task: Task): Promise<Task> {
    try {
      const taskData = task.toJSON();
      const schedule = taskData.schedule;

      // Try to create, but if duplicate requestId exists, return existing
      const saved = await this.db.task.upsert({
        where: {
          ownerId_requestId: {
            ownerId: task.ownerId,
            requestId: task.requestId
          }
        },
        update: {}, // Don't update if exists
        create: {
          id: taskData.id,
          requestId: taskData.requestId,
          ownerId: taskData.ownerId,
          title: taskData.title,
          category: taskData.category,
          status: taskData.status,
          date: schedule?.date || null,
          startHours: schedule?.start?.hours || null,
          startMinutes: schedule?.start?.minutes || null,
          endHours: schedule?.end?.hours || null,
          endMinutes: schedule?.end?.minutes || null,
          notes: taskData.notes,
          createdAt: taskData.createdAt,
          updatedAt: taskData.updatedAt
        }
      });

      return this.mapRecordToTask(saved);
    } catch (error) {
      throw new DatabaseError(
        'Failed to save task',
        error as Error
      );
    }
  }

  /**
   * Update an existing task
   */
  async update(task: Task): Promise<Task> {
    try {
      const taskData = task.toJSON();
      const schedule = taskData.schedule;

      const updated = await this.db.task.update({
        where: {
          id: task.id,
          ownerId: task.ownerId
        },
        data: {
          title: taskData.title,
          category: taskData.category,
          status: taskData.status,
          date: schedule?.date || null,
          startHours: schedule?.start?.hours || null,
          startMinutes: schedule?.start?.minutes || null,
          endHours: schedule?.end?.hours || null,
          endMinutes: schedule?.end?.minutes || null,
          notes: taskData.notes,
          updatedAt: taskData.updatedAt
        }
      });

      return this.mapRecordToTask(updated);
    } catch (error) {
      throw new DatabaseError(
        'Failed to update task',
        error as Error
      );
    }
  }

  /**
   * Delete a task
   */
  async delete(id: TaskId, ownerId: OwnerId): Promise<void> {
    try {
      await this.db.task.delete({
        where: {
          id,
          ownerId
        }
      });
    } catch (error) {
      throw new DatabaseError(
        'Failed to delete task',
        error as Error
      );
    }
  }

  /**
   * List all tasks for an owner
   */
  async list(ownerId: OwnerId): Promise<Task[]> {
    try {
      const records = await this.db.task.findMany({
        where: { ownerId },
        orderBy: [
          { date: 'asc' },
          { startHours: 'asc' },
          { createdAt: 'desc' }
        ]
      });

      return records.map(record => this.mapRecordToTask(record));
    } catch (error) {
      throw new DatabaseError(
        'Failed to list tasks',
        error as Error
      );
    }
  }

  /**
   * Count open (pending) tasks for an owner
   */
  async countOpen(ownerId: OwnerId): Promise<number> {
    try {
      return await this.db.task.count({
        where: {
          ownerId,
          status: 'PENDING'
        }
      });
    } catch (error) {
      throw new DatabaseError(
        'Failed to count pending tasks',
        error as Error
      );
    }
  }

  /**
   * Find a task by ID
   */
  async findById(id: TaskId, ownerId: OwnerId): Promise<Task | null> {
    try {
      const record = await this.db.task.findUnique({
        where: { 
          id,
          ownerId // Ensure owner can only access their tasks
        }
      });

      return record ? this.mapRecordToTask(record) : null;
    } catch (error) {
      throw new DatabaseError(
        'Failed to find task',
        error as Error
      );
    }
  }

  /**
   * Find tasks by date range
   */
  async findByDateRange(
    ownerId: OwnerId,
    startDate: Date,
    endDate: Date
  ): Promise<Task[]> {
    try {
      const records = await this.db.task.findMany({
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

      return records.map(record => this.mapRecordToTask(record));
    } catch (error) {
      throw new DatabaseError(
        'Failed to find tasks by date range',
        error as Error
      );
    }
  }

  /**
   * Map database record to Task entity
   */
  private mapRecordToTask(record: any): Task {
    // Reconstruct Schedule if date exists
    let schedule: Schedule | null = null;
    if (record.date) {
      const start = record.startHours !== null
        ? new TimeOfDay(record.startHours, record.startMinutes)
        : undefined;
      const end = record.endHours !== null
        ? new TimeOfDay(record.endHours, record.endMinutes)
        : undefined;

      schedule = Schedule.create(record.date, start, end);
    }

    // Reconstruct Task entity
    return Task.fromDatabase({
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
    });
  }
}
```

---

## 5. API Layer

### app/api/tasks/route.ts

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PrismaClient } from '@prisma/client';
import { TaskService } from '@/lib/services/TaskService';
import { TaskRepository } from '@/lib/repositories/TaskRepository';
import { Owner } from '@/lib/domain/entities/Owner';
import { TaskDraftDTO, ErrorResponseDTO } from '@/types/dto.types';

const prisma = new PrismaClient();

/**
 * POST /api/tasks - Schedule a new task
 */
export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate and get owner
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      const error = new ErrorResponseDTO('Unauthorized', 'AUTH_REQUIRED');
      return NextResponse.json(error.toJSON(), { status: 401 });
    }

    const owner = Owner.fromSession({
      userId: session.user.id,
      timeZone: session.user.timeZone
    });

    // 2. Parse request body and create DTO
    const body = await request.json();
    const draft = TaskDraftDTO.fromJSON(body);

    // 3. Create service and schedule task
    const repository = new TaskRepository(prisma);
    const service = new TaskService(repository, owner);
    
    const task = await service.schedule(draft);

    // 4. Return response
    const response = TaskService.toResponseDTO(task);
    
    return NextResponse.json(response.toJSON(), { status: 201 });

  } catch (error: any) {
    console.error('Task scheduling error:', error);

    // Validation errors
    if (error.name === 'ValidationError') {
      const errorResponse = new ErrorResponseDTO(
        error.message,
        'VALIDATION_ERROR',
        error.field
      );
      return NextResponse.json(errorResponse.toJSON(), { status: 400 });
    }

    // Database errors
    if (error.name === 'DatabaseError') {
      const errorResponse = new ErrorResponseDTO(
        'Database error occurred',
        'DATABASE_ERROR'
      );
      return NextResponse.json(errorResponse.toJSON(), { status: 500 });
    }

    // Generic error
    const errorResponse = new ErrorResponseDTO(
      'Internal server error',
      'INTERNAL_ERROR'
    );
    return NextResponse.json(errorResponse.toJSON(), { status: 500 });
  }
}

/**
 * GET /api/tasks - List all tasks
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      const error = new ErrorResponseDTO('Unauthorized', 'AUTH_REQUIRED');
      return NextResponse.json(error.toJSON(), { status: 401 });
    }

    const owner = Owner.fromSession({
      userId: session.user.id,
      timeZone: session.user.timeZone
    });

    const repository = new TaskRepository(prisma);
    const service = new TaskService(repository, owner);

    const [tasks, pendingCount] = await Promise.all([
      service.listTasks(),
      service.countPendingTasks()
    ]);

    const response = TaskService.toListResponseDTO(tasks, pendingCount);

    return NextResponse.json(response.toJSON());

  } catch (error) {
    console.error('Task listing error:', error);
    const errorResponse = new ErrorResponseDTO(
      'Failed to list tasks',
      'LIST_ERROR'
    );
    return NextResponse.json(errorResponse.toJSON(), { status: 500 });
  }
}
```

---

## 6. Database Schema (Prisma)

### prisma/schema.prisma

```prisma
model Task {
  id          String   @id @default(uuid())
  requestId   String   // Client-generated for idempotency
  ownerId     String
  title       String
  category    String   // STUDY, WORK, PERSONAL, HEALTH
  status      String   @default("PENDING") // PENDING, COMPLETED
  
  // Schedule fields (nullable for unscheduled tasks)
  date        DateTime? @db.Date
  startHours  Int?
  startMinutes Int?
  endHours    Int?
  endMinutes  Int?
  
  notes       String?  @db.Text
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  // Unique constraint for idempotency
  @@unique([ownerId, requestId], name: "ownerId_requestId")
  @@index([ownerId, status])
  @@index([ownerId, date])
}
```

---

## Design Principles

1. **Domain-Driven Design**: Clear separation between entities, value objects, and services
2. **Type Safety**: Full TypeScript coverage with strict types
3. **Idempotency**: Request ID ensures safe retries
4. **Validation**: Business rules enforced at multiple layers
5. **Error Handling**: Specific error types with meaningful messages
6. **Next.js Integration**: API routes follow Next.js 13+ app router patterns
7. **Database Agnostic**: Repository pattern allows swapping Prisma for other ORMs

## Key Features

- ✅ Optional scheduling (tasks can be unscheduled)
- ✅ Time validation (end must be after start)
- ✅ Idempotent writes (duplicate prevention via requestId)
- ✅ Owner isolation (tasks filtered by authenticated user)
- ✅ Timezone support (via Owner entity)
- ✅ Comprehensive error handling
- ✅ Type-safe DTOs for API contracts

## Usage Example

```typescript
// Client-side React component usage
import { TaskDraftDTO } from '@/types/dto.types';
import { Category } from '@/types/task.types';

interface TaskFormData {
  title: string;
  category: Category;
  date?: string;
  startTime?: string;
  endTime?: string;
  notes?: string;
}

const handleSubmit = async (formData: TaskFormData) => {
  // Create DTO instance
  const draft = new TaskDraftDTO(
    crypto.randomUUID(), // Generate requestId on client for idempotency
    formData.title,
    formData.category,
    formData.date,
    formData.startTime,
    formData.endTime,
    formData.notes
  );

  const response = await fetch('/api/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      requestId: draft.requestId,
      title: draft.title,
      category: draft.category,
      date: draft.date,
      startTime: draft.startTime,
      endTime: draft.endTime,
      notes: draft.notes
    })
  });

  if (!response.ok) {
    const errorData = await response.json();
    console.error('Error:', errorData.error, 'Field:', errorData.field);
    // Handle validation error - show user-friendly message
  } else {
    const taskData = await response.json();
    console.log('Task created:', taskData);
    // Update UI with new task
  }
};

// Example: Creating a scheduled task
await handleSubmit({
  title: 'Submit lab report',
  category: Category.STUDY,
  date: '2026-12-20',
  startTime: '14:00',
  endTime: '15:00',
  notes: 'Complete physics lab report'
});

// Example: Creating an unscheduled task
await handleSubmit({
  title: 'Read research paper',
  category: Category.STUDY,
  notes: 'Review quantum computing paper'
});
```

## Class Diagram Summary

The final class design follows object-oriented principles:

```
┌─────────────────────────────────────────────────────────────┐
│                        API Layer                            │
│  - POST /api/tasks → TaskService.schedule()                 │
│  - GET /api/tasks → TaskService.listTasks()                 │
│  - Uses: TaskDraftDTO, TaskResponseDTO, ErrorResponseDTO    │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                      Service Layer                          │
│  TaskService                                                │
│  - schedule(draft: TaskDraftDTO): Task                      │
│  - listTasks(): Task[]                                      │
│  - updateTask(id, updates): Task                            │
│  - completeTask(id): Task                                   │
│  - Validates business rules                                 │
│  - Coordinates domain objects                               │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌───────────────────────────────────┬─────────────────────────┐
│         Domain Layer              │   Repository Layer      │
│                                   │                         │
│  Task (Entity)                    │  TaskRepository         │
│  - Encapsulates task logic        │  - saveOnce()           │
│  - Immutable operations           │  - update()             │
│  - Business methods               │  - delete()             │
│                                   │  - list()               │
│  Schedule (Value Object)          │  - findById()           │
│  - Date + optional time range     │  - Prisma integration   │
│  - Validation rules               │                         │
│                                   │                         │
│  TimeOfDay (Value Object)         │                         │
│  - Hours + minutes                │                         │
│  - Time comparisons               │                         │
│                                   │                         │
│  Owner (Entity)                   │                         │
│  - User identity + timezone       │                         │
└───────────────────────────────────┴─────────────────────────┘
```



---

## Object-Oriented Design Benefits

### 1. **Encapsulation**
- All business logic is encapsulated within classes
- Private methods enforce access control
- Data and behavior are co-located

```typescript
// Example: TimeOfDay encapsulates time logic
const startTime = new TimeOfDay(14, 0);
const endTime = new TimeOfDay(15, 0);

if (startTime.isBefore(endTime)) {
  console.log('Valid time range');
}
```

### 2. **Immutability**
- Domain entities return new instances on updates
- Value objects are immutable by design
- Prevents accidental state mutations

```typescript
// Task.update() returns a new Task instance
const originalTask = Task.create(...);
const updatedTask = originalTask.update({ title: 'New title' });
// originalTask remains unchanged
```

### 3. **Type Safety**
- Classes provide compile-time type checking
- Constructor enforcement ensures valid objects
- IDE autocomplete and IntelliSense support

```typescript
// Invalid construction caught at compile time
const time = new TimeOfDay(25, 70); // ❌ Throws ValidationError
```

### 4. **Rich Domain Model**
- Methods express business operations clearly
- Self-documenting code through meaningful names
- Domain logic stays close to data

```typescript
// Rich methods instead of procedural code
task.isScheduled()
task.hasTimeRange()
task.getDurationMinutes()
task.belongsTo(ownerId)
```

### 5. **Testability**
- Classes can be easily mocked
- Dependencies injected through constructors
- Pure methods without side effects

```typescript
// Easy to test with mocks
const mockRepo = new MockTaskRepository();
const mockOwner = Owner.create('test-id', 'UTC');
const service = new TaskService(mockRepo, mockOwner);
```

### 6. **Single Responsibility**
Each class has one clear purpose:
- **Task**: Task entity and lifecycle
- **Schedule**: Date/time validation and logic
- **TimeOfDay**: Time representation and comparison
- **Owner**: User identity and timezone
- **TaskService**: Business operations coordination
- **TaskRepository**: Database persistence

### 7. **Factory Patterns**
- Static factory methods for controlled instantiation
- Clear separation between creation and reconstruction
- Validation at construction time

```typescript
// Creating new entities
Task.create(requestId, ownerId, title, category);

// Reconstructing from database
Task.fromDatabase(data);

// Creating from session
Owner.fromSession(sessionData);

// Parsing from string
TimeOfDay.fromString('14:30');
```

### 8. **Error Handling**
- Custom error classes with metadata
- Type-safe error handling
- Meaningful error messages with field context

```typescript
try {
  const task = Task.create(...);
} catch (error) {
  if (error instanceof ValidationError) {
    console.log(`Error in ${error.field}: ${error.message}`);
  }
}
```

---

## Comparison: Class-Based vs Interface-Based

### **Class-Based Approach (This Design)**
✅ Encapsulation of behavior with data  
✅ Rich domain methods  
✅ Factory methods for controlled creation  
✅ Runtime type checking  
✅ Inheritance and polymorphism support  
✅ Clear object lifecycle  
✅ Self-validating objects  

### **Interface-Based Approach** (Alternative)
✅ Lighter memory footprint  
✅ Simpler serialization  
✅ More functional programming style  
❌ No behavior encapsulation  
❌ Validation must be external  
❌ No method chaining  
❌ Less discoverable API  

---

## Next Steps for Implementation

1. **Install Dependencies**
   ```bash
   npm install @prisma/client next-auth
   npm install -D prisma typescript @types/node
   ```

2. **Initialize Prisma**
   ```bash
   npx prisma init
   ```

3. **Create Database Schema**
   - Copy the Prisma schema from section 6
   - Run `npx prisma migrate dev --name init`

4. **Implement Classes**
   - Start with value objects (TimeOfDay, Schedule)
   - Then entities (Owner, Task)
   - Then service and repository layers
   - Finally API routes

5. **Add Authentication**
   - Configure NextAuth.js
   - Implement session handling
   - Add middleware for protected routes

6. **Build Frontend**
   - Create TaskForm component
   - Add calendar view
   - Implement list view
   - Add pending count display

7. **Testing**
   - Unit tests for domain objects
   - Integration tests for service layer
   - E2E tests for API routes
   - Acceptance tests from UC-01 requirements

---

## Conclusion

This class-based design provides:
- **Clear separation of concerns** through layered architecture
- **Rich domain model** with self-contained business logic
- **Type safety** throughout the application
- **Testability** through dependency injection
- **Maintainability** through object-oriented principles
- **Idempotency** for safe retries
- **Full UC-01 compliance** meeting all acceptance criteria

The design is production-ready and follows Next.js, TypeScript, and Domain-Driven Design best practices. 🚀
