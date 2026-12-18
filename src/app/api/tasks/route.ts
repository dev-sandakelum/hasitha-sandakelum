import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import type { TaskInput, ApiError } from '@/types/task.types';
import { ownerFromSession } from '@/lib/utils/task';
import { ValidationError } from '@/lib/validators/task-validators';
import { DatabaseError } from '@/lib/db/tasks';
import * as taskService from '@/lib/services/TaskService';

/**
 * POST /api/tasks - Schedule a new task
 */
export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json<ApiError>(
        { error: 'Unauthorized', code: 'AUTH_REQUIRED' },
        { status: 401 }
      );
    }

    // 2. Get owner
    const owner = ownerFromSession({
      userId: session.user.id,
      timeZone: session.user.timeZone
    });

    // 3. Parse and validate input
    const input: TaskInput = await request.json();

    // 4. Schedule task
    const task = await taskService.scheduleTask(input, owner);

    // 5. Convert to output format
    const output = taskService.taskToOutput(task);

    return NextResponse.json(output, { status: 201 });

  } catch (error: any) {
    console.error('Task scheduling error:', error);

    // Validation errors
    if (error instanceof ValidationError) {
      return NextResponse.json<ApiError>(
        {
          error: error.message,
          code: 'VALIDATION_ERROR',
          field: error.field
        },
        { status: 400 }
      );
    }

    // Database errors
    if (error instanceof DatabaseError) {
      return NextResponse.json<ApiError>(
        { error: 'Database error occurred', code: 'DATABASE_ERROR' },
        { status: 500 }
      );
    }

    // Generic error
    return NextResponse.json<ApiError>(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/tasks - List all tasks
 */
export async function GET(request: NextRequest) {
  try {
    // 1. Authenticate
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json<ApiError>(
        { error: 'Unauthorized', code: 'AUTH_REQUIRED' },
        { status: 401 }
      );
    }

    // 2. Get tasks and count in parallel
    const [tasks, pendingCount] = await Promise.all([
      taskService.getTasks(session.user.id),
      taskService.countPending(session.user.id)
    ]);

    // 3. Convert to output format
    const output = taskService.tasksToListOutput(tasks, pendingCount);

    return NextResponse.json(output);

  } catch (error) {
    console.error('Task listing error:', error);
    return NextResponse.json<ApiError>(
      { error: 'Failed to list tasks', code: 'LIST_ERROR' },
      { status: 500 }
    );
  }
}
