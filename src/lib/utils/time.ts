import type { TimeOfDay, Schedule } from '@/types/task.types';

// ============================================
// Time Utility Functions
// ============================================

export function parseTime(timeString: string): TimeOfDay {
  const [hours, minutes] = timeString.split(':').map(Number);
  return { hours, minutes };
}

export function formatTime(time: TimeOfDay): string {
  return `${String(time.hours).padStart(2, '0')}:${String(time.minutes).padStart(2, '0')}`;
}

export function timeToMinutes(time: TimeOfDay): number {
  return time.hours * 60 + time.minutes;
}

export function isTimeBefore(time1: TimeOfDay, time2: TimeOfDay): boolean {
  return timeToMinutes(time1) < timeToMinutes(time2);
}

export function isTimeAfter(time1: TimeOfDay, time2: TimeOfDay): boolean {
  return timeToMinutes(time1) > timeToMinutes(time2);
}

export function areTimesEqual(time1: TimeOfDay, time2: TimeOfDay): boolean {
  return time1.hours === time2.hours && time1.minutes === time2.minutes;
}

// ============================================
// Schedule Utility Functions
// ============================================

export function hasTime(schedule: Schedule): boolean {
  return schedule.start !== undefined && schedule.start !== null;
}

export function hasTimeRange(schedule: Schedule): boolean {
  return hasTime(schedule) && schedule.end !== undefined && schedule.end !== null;
}

export function getDurationMinutes(schedule: Schedule): number | null {
  if (!schedule.start || !schedule.end) {
    return null;
  }
  return timeToMinutes(schedule.end) - timeToMinutes(schedule.start);
}

// ============================================
// Date Utility Functions
// ============================================

export function isSameDate(date1: Date, date2: Date): boolean {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
}

export function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

export function parseDate(dateString: string): Date {
  return new Date(dateString);
}
