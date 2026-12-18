// ============================================
// Enums (safe to use in Next.js)
// ============================================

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

// ============================================
// Core Data Types (plain objects)
// ============================================

export type TaskId = string;
export type OwnerId = string;
export type RequestId = string;

export type TimeOfDay = {
  hours: number;
  minutes: number;
};

export type Schedule = {
  date: Date;
  start?: TimeOfDay | null;
  end?: TimeOfDay | null;
};

export type Owner = {
  id: OwnerId;
  timeZone: string;
};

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

// ============================================
// API Types (for HTTP requests/responses)
// ============================================

export type TaskInput = {
  requestId: string;
  title: string;
  category: Category;
  date?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  notes?: string | null;
};

export type TaskOutput = {
  id: string;
  requestId: string;
  title: string;
  category: Category;
  status: TaskStatus;
  date: string | null;
  startTime: string | null;
  endTime: string | null;
  notes: string | null;
  isScheduled: boolean;
  createdAt: string;
  updatedAt: string;
};

export type TaskListOutput = {
  tasks: TaskOutput[];
  total: number;
  pendingCount: number;
};

export type ApiError = {
  error: string;
  code: string;
  field?: string;
};
