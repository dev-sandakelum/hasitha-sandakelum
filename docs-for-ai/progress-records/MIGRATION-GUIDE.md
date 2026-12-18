# Migration Guide: Classes → Functions + Types

A complete guide for understanding how the codebase was refactored from class-based OOP to functional programming with types.

## Table of Contents

1. [Overview](#overview)
2. [Type Definitions](#type-definitions)
3. [Domain Layer Migration](#domain-layer-migration)
4. [Service Layer Migration](#service-layer-migration)
5. [Repository Layer Migration](#repository-layer-migration)
6. [API Layer Migration](#api-layer-migration)
7. [Component Migration](#component-migration)
8. [Validation Migration](#validation-migration)
9. [Testing Changes](#testing-changes)
10. [Common Patterns](#common-patterns)

---

## Overview

### Why Migrate?

**Problems with Classes in Next.js:**
- ❌ Class instances don't serialize across server/client boundary
- ❌ Can't pass instances as props to Client Components
- ❌ Breaks with Server Actions
- ❌ Incompatible with RSC (React Server Components)
- ❌ Over-engineered for simple CRUD operations

**Benefits of Functions + Types:**
- ✅ Plain objects serialize perfectly
- ✅ Works seamlessly with Server Components
- ✅ Compatible with Server Actions
- ✅ Simpler, less code
- ✅ Easier to test
- ✅ Next.js idiomatic

---

## Type Definitions

### Before: DTOs as Classes

```typescript
// types/dto.types.ts
export class TaskDraftDTO {
  constructor(
    public readonly requestId: string,
    public readonly title: string,
    public readonly category: Category,
    // ... more fields
  ) {}

  static fromJSON(json: any): TaskDraftDTO {
    return new TaskDraftDTO(
      json.requestId,
      json.title,
      json.category
    );
  }
}
```

### After: Plain Types

```typescript
// types/task.types.ts
export type TaskInput = {
  requestId: string;
  title: string;
  category: Category;
  date?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  notes?: string | null;
};
```

**Key Changes:**
- `class` → `type`
- Constructor → plain object literal
- `fromJSON()` method → not needed (it's already JSON!)

---

## Domain Layer Migration

### Before: TimeOfDay Class

```typescript
// lib/domain/value-objects/Schedule.ts
export class TimeOfDay {
  constructor(
    public readonly hours: number,
    public readonly minutes: number
  ) {
    this.validate();
  }

  static fromString(timeString: string): TimeOfDay {
    const [hours, minutes] = timeString.split(':').map(Number);
    return new TimeOfDay(hours, minutes);
  }

  toString(): string {
    return `${String(this.hours).padStart(2, '0')}:${String(this.minutes).padStart(2, '0')}`;
  }

  isBefore(other: TimeOfDay): boolean {
    return this.toMinutes() < other.toMinutes();
  }
}
```

### After: Plain Type + Utility Functions

```typescript
// types/task.types.ts
export type TimeOfDay = {
  hours: number;
  minutes: number;
};

// lib/utils/time.ts
export function parseTime(timeString: string): TimeOfDay {
  const [hours, minutes] = timeString.split(':').map(Number);
  return { hours, minutes };
}

export function formatTime(time: TimeOfDay): string {
  return `${String(time.hours).padStart(2, '0')}:${String(time.minutes).padStart(2, '0')}`;
}

export function isTimeBefore(time1: TimeOfDay, time2: TimeOfDay): boolean {
  return timeToMinutes(time1) < timeToMinutes(time2);
}
```

**Migration Pattern:**
1. Convert class → plain type
2. Static methods → standalone functions
3. Instance methods → functions accepting the type as parameter

**Usage Comparison:**

```typescript
// Before
const time = new TimeOfDay(14, 0);
const str = time.toString();
if (time.isBefore(otherTime)) { ... }

// After
const time: TimeOfDay = { hours: 14, minutes: 0 };
const str = formatTime(time);
if (isTimeBefore(time, otherTime)) { ... }
```

---

### Before: Task Entity Class

```typescript
// lib/domain/entities/Task.ts
export class Task {
  private constructor(
    public readonly id: TaskId,
    public readonly title: string,
    // ... more fields
  ) {}

  static create(
    requestId: RequestId,
    ownerId: OwnerId,
    title: string,
    category: Category,
    schedule: Schedule | null = null,
    notes: string | null = null
  ): Task {
    if (!title?.trim()) {
      throw new ValidationError('Task title is required', 'title');
    }
    return new Task(
      crypto.randomUUID(),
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

  isScheduled(): boolean {
    return this.schedule !== null;
  }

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
      new Date()
    );
  }
}
```

### After: Plain Type + Factory/Utility Functions

```typescript
// types/task.types.ts
export type Task = {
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
};

// lib/utils/task.ts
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

export function isScheduled(task: Task): boolean {
  return task.schedule !== null;
}

export function completeTask(task: Task): Task {
  return {
    ...task,
    status: 'COMPLETED',
    updatedAt: new Date()
  };
}
```

**Usage Comparison:**

```typescript
// Before
const task = Task.create(requestId, ownerId, title, category, schedule);
if (task.isScheduled()) { ... }
const completed = task.complete();

// After
const task = createTask({ requestId, ownerId, title, category, schedule, notes });
if (isScheduled(task)) { ... }
const completed = completeTask(task);
```

---

## Service Layer Migration

### Before: Service Class

```typescript
// lib/services/TaskService.ts
export class TaskService {
  constructor(
    private readonly repository: TaskRepository,
    private readonly owner: Owner
  ) {}

  async schedule(draft: TaskDraftDTO): Promise<Task> {
    this.validateDraft(draft);
    const schedule = this.createScheduleFromDraft(draft);
    const task = Task.create(
      draft.requestId,
      this.owner.id,
      draft.title,
      draft.category,
      schedule,
      draft.notes
    );
    return await this.repository.saveOnce(task);
  }

  async listTasks(): Promise<Task[]> {
    return this.repository.list(this.owner.id);
  }

  static toResponseDTO(task: Task): TaskResponseDTO {
    // Conversion logic
  }
}
```

### After: Pure Service Functions

```typescript
// lib/services/TaskService.ts
import 'server-only';

export async function scheduleTask(
  input: TaskInput,
  owner: Owner
): Promise<Task> {
  const validated = validateTaskInput(input);
  const schedule = buildSchedule(validated);
  const task = createTask({
    requestId: validated.requestId,
    ownerId: owner.id,
    title: validated.title,
    category: validated.category,
    schedule,
    notes: validated.notes || null
  });
  return await saveTask(task);
}

export async function getTasks(ownerId: string): Promise<Task[]> {
  return await listTasks(ownerId);
}

export function taskToOutput(task: Task): TaskOutput {
  // Conversion logic
}
```

**Usage Comparison:**

```typescript
// Before
const repository = new TaskRepository(prisma);
const service = new TaskService(repository, owner);
const task = await service.schedule(draft);
const response = TaskService.toResponseDTO(task);

// After
const task = await scheduleTask(input, owner);
const output = taskToOutput(task);
```

**Key Changes:**
- Constructor dependency injection → function parameters
- Instance methods → standalone functions
- Static methods → standalone functions
- Added `import 'server-only'` for security

---

## Repository Layer Migration

### Before: Repository Class

```typescript
// lib/repositories/TaskRepository.ts
export class TaskRepository {
  constructor(private readonly db: PrismaClient) {}

  async saveOnce(task: Task): Promise<Task> {
    const taskData = task.toJSON();
    const saved = await this.db.task.upsert({
      // ... prisma operations
    });
    return this.mapToTask(saved);
  }

  async list(ownerId: OwnerId): Promise<Task[]> {
    const records = await this.db.task.findMany({
      where: { ownerId }
    });
    return records.map(this.mapToTask);
  }

  private mapToTask(record: any): Task {
    return Task.fromDatabase(record);
  }
}
```

### After: Query Functions

```typescript
// lib/db/tasks.ts
import 'server-only';

// Singleton database client
export const db = /* ... prisma singleton ... */;

export async function saveTask(task: Task): Promise<Task> {
  const saved = await db.task.upsert({
    // ... prisma operations
  });
  return mapRecordToTask(saved);
}

export async function listTasks(ownerId: string): Promise<Task[]> {
  const records = await db.task.findMany({
    where: { ownerId }
  });
  return records.map(mapRecordToTask);
}

function mapRecordToTask(record: any): Task {
  // Mapping logic
  return {
    id: record.id,
    // ... plain object construction
  };
}
```

**Usage Comparison:**

```typescript
// Before
const repository = new TaskRepository(prisma);
const task = await repository.saveOnce(task);
const tasks = await repository.list(ownerId);

// After
const task = await saveTask(task);
const tasks = await listTasks(ownerId);
```

**Key Changes:**
- One class → Multiple standalone functions
- One function per database operation
- Private method → module-scoped function
- Singleton Prisma client instead of injection

---

## API Layer Migration

### Before: API with Classes

```typescript
// app/api/tasks/route.ts
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json(
      new ErrorResponseDTO('Unauthorized', 'AUTH_REQUIRED').toJSON(),
      { status: 401 }
    );
  }

  const owner = Owner.fromSession({
    userId: session.user.id,
    timeZone: session.user.timeZone
  });

  const body = await request.json();
  const draft = TaskDraftDTO.fromJSON(body);

  const repository = new TaskRepository(prisma);
  const service = new TaskService(repository, owner);
  
  const task = await service.schedule(draft);
  const response = TaskService.toResponseDTO(task);
  
  return NextResponse.json(response.toJSON(), { status: 201 });
}
```

### After: API with Functions

```typescript
// app/api/tasks/route.ts
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json<ApiError>(
      { error: 'Unauthorized', code: 'AUTH_REQUIRED' },
      { status: 401 }
    );
  }

  const owner = ownerFromSession({
    userId: session.user.id,
    timeZone: session.user.timeZone
  });

  const input: TaskInput = await request.json();
  
  const task = await scheduleTask(input, owner);
  const output = taskToOutput(task);
  
  return NextResponse.json(output, { status: 201 });
}
```

**Key Changes:**
- No class instantiation
- Direct function calls
- Plain objects for errors
- Simpler, more direct flow

---

## Component Migration

### Before: Component with Classes

```typescript
// components/TaskForm.tsx
const payload = {
  requestId: crypto.randomUUID(),
  title: formData.title,
  // ...
};

const response = await fetch('/api/tasks', {
  method: 'POST',
  body: JSON.stringify(payload)
});

const task = await response.json();
```

### After: Component with Types

```typescript
// components/TaskForm.tsx
const payload: TaskInput = {
  requestId: crypto.randomUUID(),
  title: formData.title,
  // ...
};

const response = await fetch('/api/tasks', {
  method: 'POST',
  body: JSON.stringify(payload)
});

const task: TaskOutput = await response.json();
```

**Key Changes:**
- Explicit type annotations (`TaskInput`, `TaskOutput`)
- No class instantiation needed
- Plain objects all the way

---

## Validation Migration

### Before: Manual Validation in Classes

```typescript
// lib/services/TaskService.ts
class TaskService {
  private validateDraft(draft: TaskDraftDTO): void {
    if (!draft.title?.trim()) {
      throw new ValidationError('Task title is required', 'title');
    }
    if (!draft.category) {
      throw new ValidationError('Task category is required', 'category');
    }
    if ((draft.startTime || draft.endTime) && !draft.date) {
      throw new ValidationError('A time requires a date', 'date');
    }
  }
}
```

### After: Zod Schemas

```typescript
// lib/validators/task-validators.ts
export const taskInputSchema = z.object({
  requestId: z.string().uuid(),
  title: z.string().min(1, 'Task title is required').trim(),
  category: z.nativeEnum(Category),
  date: z.string().date().nullable().optional(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  endTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  notes: z.string().nullable().optional()
}).refine(
  (data) => {
    if ((data.startTime || data.endTime) && !data.date) {
      return false;
    }
    return true;
  },
  { message: 'A time requires a date', path: ['date'] }
);

export function validateTaskInput(input: unknown): TaskInputValidated {
  try {
    return taskInputSchema.parse(input);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const firstError = error.errors[0];
      throw new ValidationError(firstError.message, firstError.path.join('.'));
    }
    throw error;
  }
}
```

**Benefits:**
- Declarative validation rules
- Type inference from schema
- Better error messages
- Runtime type safety

---

## Testing Changes

### Before: Testing Classes

```typescript
// Mock classes
const mockRepository = {
  saveOnce: jest.fn(),
  list: jest.fn()
};

const owner = new Owner('user-id', 'UTC');
const service = new TaskService(mockRepository as any, owner);

const result = await service.schedule(draft);
expect(mockRepository.saveOnce).toHaveBeenCalled();
```

### After: Testing Functions

```typescript
// Mock functions
jest.mock('@/lib/db/tasks', () => ({
  saveTask: jest.fn(),
  listTasks: jest.fn()
}));

import { saveTask } from '@/lib/db/tasks';
import { scheduleTask } from '@/lib/services/TaskService';

const owner = { id: 'user-id', timeZone: 'UTC' };
const result = await scheduleTask(input, owner);
expect(saveTask).toHaveBeenCalled();
```

**Benefits:**
- Simpler mocking
- No class instantiation
- Pure function testing

---

## Common Patterns

### Pattern 1: Class Method → Function

```typescript
// Before
class MyClass {
  myMethod(param: string): string {
    return this.doSomething(param);
  }
}

// After
export function myFunction(param: string): string {
  return doSomething(param);
}
```

### Pattern 2: Static Method → Function

```typescript
// Before
class MyClass {
  static myStaticMethod(param: string): string {
    return param.toUpperCase();
  }
}

// After
export function myFunction(param: string): string {
  return param.toUpperCase();
}
```

### Pattern 3: Private Method → Module Function

```typescript
// Before
class MyClass {
  private helperMethod(param: string): string {
    return param.trim();
  }
}

// After
function helperFunction(param: string): string {
  return param.trim();
}
// Not exported - stays private to module
```

### Pattern 4: Immutable Update

```typescript
// Before
class Task {
  update(changes: Partial<Task>): Task {
    return new Task(/* ... new instance ... */);
  }
}

// After
export function updateTask(task: Task, changes: Partial<Task>): Task {
  return {
    ...task,
    ...changes,
    updatedAt: new Date()
  };
}
```

---

## Summary Checklist

When migrating from classes to functions:

- [ ] Convert classes to plain types
- [ ] Convert methods to standalone functions
- [ ] Add `server-only` to database/service files
- [ ] Replace manual validation with Zod schemas
- [ ] Update imports across the codebase
- [ ] Remove unnecessary abstractions
- [ ] Test serialization (JSON.stringify/parse)
- [ ] Update documentation
- [ ] Run tests to ensure functionality preserved

---

## Key Takeaways

1. **Types for data, functions for logic** - The Next.js way
2. **Serialization matters** - Classes break, plain objects work
3. **Less is more** - Simpler code is better code
4. **Framework conventions** - Follow Next.js patterns
5. **Testing is easier** - Pure functions are simple to test

---

**Happy migrating!** 🚀
