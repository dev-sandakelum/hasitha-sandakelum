import { z } from 'zod';
import { Category } from '@/types/task.types';

// ============================================
// Zod Schemas for Validation
// ============================================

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
    // If there's a time, there must be a date
    if ((data.startTime || data.endTime) && !data.date) {
      return false;
    }
    return true;
  },
  {
    message: 'A time requires a date',
    path: ['date']
  }
).refine(
  (data) => {
    // End time must be after start time
    if (data.startTime && data.endTime) {
      const [startH, startM] = data.startTime.split(':').map(Number);
      const [endH, endM] = data.endTime.split(':').map(Number);
      const startMinutes = startH * 60 + startM;
      const endMinutes = endH * 60 + endM;
      
      if (endMinutes <= startMinutes) {
        return false;
      }
    }
    return true;
  },
  {
    message: 'End time must be after start time',
    path: ['endTime']
  }
);

export type TaskInputValidated = z.infer<typeof taskInputSchema>;

// ============================================
// Validation Functions
// ============================================

export class ValidationError extends Error {
  constructor(
    message: string,
    public readonly field?: string
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

export function validateTaskInput(input: unknown): TaskInputValidated {
  try {
    return taskInputSchema.parse(input);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const firstError = error.errors[0];
      throw new ValidationError(
        firstError.message,
        firstError.path.join('.')
      );
    }
    throw error;
  }
}
