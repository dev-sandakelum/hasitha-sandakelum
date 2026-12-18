# Quick Start Guide - PersonalHQ UC-01

Get your task scheduling system running in minutes with the **functional architecture**!

## ⚡ Quick Setup (5 minutes)

### 1. Install Dependencies
```bash
npm install
```

This now includes:
- Next.js 14+
- React 18+
- Prisma 5+
- Zod 3+ (for validation)
- NextAuth 4+

### 2. Configure Database
Create a `.env` file:
```bash
copy .env.example .env
```

Edit `.env` and set your database URL:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/personalhq"
```

### 3. Initialize Database
```bash
npm run db:generate
npm run db:push
```

### 4. Create Auth Configuration
Create `src/lib/auth.ts`:
```typescript
import { NextAuthOptions } from 'next-auth';

export const authOptions: NextAuthOptions = {
  // Add your auth configuration here
  // For testing, you can use a simple credential provider
  providers: [],
  session: {
    strategy: 'jwt'
  },
  callbacks: {
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub!;
        session.user.timeZone = 'UTC'; // Or get from user profile
      }
      return session;
    }
  }
};
```

### 5. Run Development Server
```bash
npm run dev
```

Visit: http://localhost:3000

## 🧪 Test the API

### Create a Task
```bash
curl -X POST http://localhost:3000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{
    "requestId": "test-123",
    "title": "Submit lab report",
    "category": "STUDY",
    "date": "2026-12-20",
    "startTime": "14:00",
    "endTime": "15:00"
  }'
```

### List Tasks
```bash
curl http://localhost:3000/api/tasks
```

## 📋 New Project Structure (Functional)

```
src/
├── types/
│   └── task.types.ts       # Plain types (Task, Owner, etc.)
│
├── lib/
│   ├── db/
│   │   └── tasks.ts        # Database queries (server-only)
│   │
│   ├── services/
│   │   └── TaskService.ts  # Business logic functions
│   │
│   ├── validators/
│   │   └── task-validators.ts  # Zod schemas
│   │
│   └── utils/
│       ├── time.ts         # Time utilities
│       └── task.ts         # Task utilities
│
├── app/api/
│   └── tasks/
│       └── route.ts        # Thin API handlers
│
└── components/
    └── TaskForm.tsx        # React component
```

## 🎯 Key Design Principles

### 1. **Types for Data**
```typescript
// Plain, serializable objects
export type Task = {
  id: string;
  title: string;
  category: Category;
  // ... all plain properties
};
```

### 2. **Functions for Logic**
```typescript
// Pure functions in modules
export async function scheduleTask(
  input: TaskInput,
  owner: Owner
): Promise<Task> {
  // Business logic here
}
```

### 3. **Zod for Validation**
```typescript
// Type-safe runtime validation
export const taskInputSchema = z.object({
  title: z.string().min(1).trim(),
  category: z.nativeEnum(Category),
  // ... validation rules
});
```

### 4. **Server-Only Protection**
```typescript
// In lib/db/tasks.ts
import 'server-only';

// This code can NEVER run on client
export async function saveTask(task: Task) {
  // Database operations
}
```

## 🎨 Usage Examples

### Creating a Task (Service Layer)
```typescript
import { scheduleTask, taskToOutput } from '@/lib/services/TaskService';
import { ownerFromSession } from '@/lib/utils/task';

// In API route
const owner = ownerFromSession({ userId: 'user-123', timeZone: 'UTC' });
const task = await scheduleTask(input, owner);
const output = taskToOutput(task);
```

### Using Time Utils
```typescript
import { parseTime, formatTime, isTimeBefore } from '@/lib/utils/time';

const start = parseTime('14:00'); // { hours: 14, minutes: 0 }
const end = parseTime('15:00');

if (isTimeBefore(start, end)) {
  console.log('Valid time range!');
}

console.log(formatTime(start)); // "14:00"
```

### Validating Input
```typescript
import { validateTaskInput } from '@/lib/validators/task-validators';

try {
  const validated = validateTaskInput(input);
  // Now type-safe and validated!
} catch (error) {
  // ValidationError with field info
}
```

## 🔧 Database Commands

```bash
# Generate Prisma client
npm run db:generate

# Push schema to database (dev)
npm run db:push

# Create migration (production)
npm run db:migrate

# Open Prisma Studio (GUI)
npm run db:studio
```

## 📖 Architecture Flow

```
1. Client → TaskInput (plain JSON)
2. API validates with Zod
3. Service function processes
4. DB function saves
5. Convert to TaskOutput
6. Return plain JSON → Client
```

**Everything is serializable! No class instances!** ✨

## 🐛 Troubleshooting

### "Cannot find module 'zod'"
```bash
npm install
```

### Database Connection Error
- Check DATABASE_URL in .env
- Ensure database server is running
- Verify credentials

### TypeScript Errors
```bash
npm run db:generate
```

### "Module not found: Can't resolve 'server-only'"
```bash
npm install server-only
```

## 📚 Documentation

- [README.md](./README.md) - Full documentation
- [Refactoring Log](./docs-for-ai/progress-records/2026-12-18-refactor-to-functions.md)
- [Complete Refactoring Summary](./docs-for-ai/progress-records/REFACTORING-COMPLETE.md)

## 🎉 You're Ready!

Your functional, Next.js-idiomatic task scheduling system is ready!

```bash
npm run dev
# Open http://localhost:3000
```

## 🚀 Next Steps

1. **Style the UI** - Add CSS to TaskForm
2. **Build Views** - Create calendar and list components
3. **Add Tests** - Write tests for utility functions
4. **Deploy** - Deploy to Vercel or your preferred host

**Happy coding!** 🎊
