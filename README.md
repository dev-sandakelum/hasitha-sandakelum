# PersonalHQ - Task Scheduling System

A personal website with task scheduling functionality built using Next.js, TypeScript, and Prisma. Implements UC-01: Schedule a Task with a **functional, Next.js-idiomatic architecture**.

## 🏗️ Architecture

### Functional Architecture (Types + Functions)
```
┌─────────────────────────────────────┐
│          API Layer (Next.js)        │
│     /api/tasks - Thin handlers      │
└─────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────┐
│      Service Functions              │
│   Pure functions for business logic │
└─────────────────────────────────────┘
                 ↓
┌──────────────────┬──────────────────┐
│   DB Functions   │  Utils           │
│   - Query fns    │  - Time utils    │
│   - Prisma       │  - Task utils    │
└──────────────────┴──────────────────┘
```

### Key Design Principles
- **Types for data** - Plain objects, no classes
- **Functions for logic** - Pure functions, composable
- **Zod for validation** - Type-safe runtime validation
- **Server-only code** - Marked with `import 'server-only'`
- **One function per query** - Clear, testable database operations

## 📁 Project Structure

```
src/
├── types/
│   └── task.types.ts           # Plain types (Task, Owner, Schedule, etc.)
├── lib/
│   ├── db/
│   │   └── tasks.ts            # Database query functions (Prisma)
│   ├── services/
│   │   └── TaskService.ts      # Business logic functions
│   ├── validators/
│   │   └── task-validators.ts  # Zod schemas
│   └── utils/
│       ├── time.ts             # Time utility functions
│       └── task.ts             # Task utility functions
├── app/
│   └── api/
│       └── tasks/
│           └── route.ts        # API routes (thin handlers)
└── components/
    └── TaskForm.tsx            # React component (plain props)

prisma/
└── schema.prisma               # Database schema

docs-for-ai/
├── diagrams/UC/                # Use case diagrams
└── progress-records/           # Implementation logs
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn
- PostgreSQL (or MySQL/SQLite)

### Installation

1. **Clone and install dependencies**
   ```bash
   cd hasitha-sandakelum
   npm install
   ```

2. **Set up environment variables**
   ```bash
   copy .env.example .env
   ```
   Edit `.env` and add your database connection string:
   ```
   DATABASE_URL="postgresql://user:password@localhost:5432/personalhq"
   ```

3. **Initialize database**
   ```bash
   npm run db:generate
   npm run db:push
   ```

4. **Run development server**
   ```bash
   npm run dev
   ```

5. **Open browser**
   ```
   http://localhost:3000
   ```

## 🧪 Testing UC-01 Acceptance Criteria

### Test 1: Create scheduled task
```bash
POST /api/tasks
Content-Type: application/json

{
  "requestId": "unique-id-1",
  "title": "Submit lab report",
  "category": "STUDY",
  "date": "2026-12-20",
  "startTime": "14:00",
  "endTime": "15:00"
}
```

Expected: Task created with 201 status

### Test 2: Reload and verify
```bash
GET /api/tasks
```

Expected: Returns list with one task

### Test 3: Invalid time range
```bash
POST /api/tasks
{
  "requestId": "unique-id-2",
  "title": "Invalid task",
  "category": "STUDY",
  "date": "2026-12-20",
  "startTime": "14:00",
  "endTime": "13:00"
}
```

Expected: 400 error with "End time must be after start time"

### Test 4: Unscheduled task
```bash
POST /api/tasks
{
  "requestId": "unique-id-3",
  "title": "Read research paper",
  "category": "STUDY",
  "notes": "Review quantum computing"
}
```

Expected: Task created without schedule (isScheduled: false)

### Test 5: Idempotency
Submit the same requestId twice - should return same task, not duplicate.

## 📚 API Documentation

### POST /api/tasks
Create a new task.

**Request:**
```typescript
{
  requestId: string;      // UUID for idempotency
  title: string;          // Required
  category: Category;     // STUDY | WORK | PERSONAL | HEALTH
  date?: string | null;   // ISO date YYYY-MM-DD
  startTime?: string;     // HH:mm format
  endTime?: string;       // HH:mm format
  notes?: string;
}
```

**Response (201):**
```typescript
{
  id: string;
  requestId: string;
  title: string;
  category: string;
  status: string;
  isScheduled: boolean;
  date?: string;
  startTime?: string;
  endTime?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}
```

**Errors:**
- 400: Validation error
- 401: Unauthorized
- 500: Server error

### GET /api/tasks
List all tasks for authenticated user.

**Response (200):**
```typescript
{
  tasks: TaskResponseDTO[];
  total: number;
  pendingCount: number;
}
```

## 🎨 Code Design Highlights

### Plain Types (Serializable)
```typescript
// types/task.types.ts
export type Task = {
  id: string;
  title: string;
  category: Category;
  status: TaskStatus;
  schedule: Schedule | null;
  // ... all plain data
};
```

### Utility Functions
```typescript
// lib/utils/time.ts
export function parseTime(timeString: string): TimeOfDay {
  const [hours, minutes] = timeString.split(':').map(Number);
  return { hours, minutes };
}

export function isTimeBefore(time1: TimeOfDay, time2: TimeOfDay): boolean {
  return timeToMinutes(time1) < timeToMinutes(time2);
}
```

### Service Functions
```typescript
// lib/services/TaskService.ts
export async function scheduleTask(
  input: TaskInput,
  owner: Owner
): Promise<Task> {
  const validated = validateTaskInput(input);
  const schedule = buildSchedule(validated);
  const task = createTask({ ...params, schedule });
  return await db.saveTask(task);
}
```

### Database Functions (one per operation)
```typescript
// lib/db/tasks.ts
import 'server-only';

export async function saveTask(task: Task): Promise<Task> {
  return await db.task.upsert({ ... });
}

export async function listTasks(ownerId: string): Promise<Task[]> {
  return await db.task.findMany({ ... });
}
```

### Zod Validation
```typescript
// lib/validators/task-validators.ts
export const taskInputSchema = z.object({
  title: z.string().min(1).trim(),
  category: z.nativeEnum(Category),
  // ... validation rules
}).refine(/* custom validation */);
```

## 🔧 Database Schema

The Prisma schema includes:
- UUID primary key
- Idempotency constraint on `(ownerId, requestId)`
- Nullable schedule fields for unscheduled tasks
- Indexes for performance

## 📝 Business Rules

1. **Title is required** - Every task must have a non-empty title
2. **Category is required** - Must be one of: STUDY, WORK, PERSONAL, HEALTH
3. **Times require dates** - Cannot set start/end time without a date
4. **End after start** - End time must be after start time
5. **Optional scheduling** - Tasks can be unscheduled (no date/time)
6. **Idempotency** - Same requestId returns same task (no duplicates)

## 🎯 Features

- ✅ Create scheduled tasks with date and time range
- ✅ Create unscheduled tasks (no date)
- ✅ Automatic validation of business rules
- ✅ Idempotent API (safe retries)
- ✅ Owner isolation (users see only their tasks)
- ✅ Timezone support
- ✅ Rich domain model with methods
- ✅ Type-safe DTOs
- ✅ Comprehensive error handling

## 📖 Development Logs

See `docs-for-ai/progress-records/` for:
- Design documentation
- Implementation logs
- Decision records

## 🤝 Contributing

This is a personal project, but feel free to fork and adapt for your needs.

## 📄 License

Private project - All rights reserved.

---

**Built with** ❤️ **using Next.js, TypeScript, Prisma, and OOP principles**
