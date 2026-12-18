'use client';

import { useState, FormEvent } from 'react';
import type { TaskInput, TaskOutput, ApiError } from '@/types/task.types';
import { Category } from '@/types/task.types';

interface TaskFormProps {
  selectedDate?: string;
  onSuccess?: (task: TaskOutput) => void;
  onCancel?: () => void;
}

interface FormData {
  title: string;
  category: Category;
  date: string;
  startTime: string;
  endTime: string;
  notes: string;
}

export default function TaskForm({ selectedDate, onSuccess, onCancel }: TaskFormProps) {
  const [formData, setFormData] = useState<FormData>({
    title: '',
    category: Category.STUDY,
    date: selectedDate || '',
    startTime: '',
    endTime: '',
    notes: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      // Create request payload (plain object)
      const payload: TaskInput = {
        requestId: crypto.randomUUID(),
        title: formData.title,
        category: formData.category,
        date: formData.date || null,
        startTime: formData.startTime || null,
        endTime: formData.endTime || null,
        notes: formData.notes || null
      };

      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData: ApiError = await response.json();
        setError({
          message: errorData.error,
          field: errorData.field
        });
        return;
      }

      // Success!
      const task: TaskOutput = await response.json();
      console.log('Task created:', task);

      // Reset form
      setFormData({
        title: '',
        category: Category.STUDY,
        date: selectedDate || '',
        startTime: '',
        endTime: '',
        notes: ''
      });

      onSuccess?.(task);
    } catch (err) {
      console.error('Submit error:', err);
      setError({
        message: 'An unexpected error occurred. Please try again.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (
    field: keyof FormData,
    value: string | Category
  ) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (error?.field === field) {
      setError(null);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="task-form">
      <h2>Add Task</h2>

      {/* Global error message */}
      {error && !error.field && (
        <div className="error-message global">
          {error.message}
        </div>
      )}

      {/* Title */}
      <div className="form-group">
        <label htmlFor="title">
          Title <span className="required">*</span>
        </label>
        <input
          id="title"
          type="text"
          value={formData.title}
          onChange={(e) => handleChange('title', e.target.value)}
          className={error?.field === 'title' ? 'error' : ''}
          placeholder="Enter task title"
          disabled={isSubmitting}
          required
        />
        {error?.field === 'title' && (
          <span className="error-message">{error.message}</span>
        )}
      </div>

      {/* Category */}
      <div className="form-group">
        <label htmlFor="category">
          Category <span className="required">*</span>
        </label>
        <select
          id="category"
          value={formData.category}
          onChange={(e) => handleChange('category', e.target.value as Category)}
          className={error?.field === 'category' ? 'error' : ''}
          disabled={isSubmitting}
          required
        >
          <option value={Category.STUDY}>Study</option>
          <option value={Category.WORK}>Work</option>
          <option value={Category.PERSONAL}>Personal</option>
          <option value={Category.HEALTH}>Health</option>
        </select>
        {error?.field === 'category' && (
          <span className="error-message">{error.message}</span>
        )}
      </div>

      {/* Date */}
      <div className="form-group">
        <label htmlFor="date">Date</label>
        <input
          id="date"
          type="date"
          value={formData.date}
          onChange={(e) => handleChange('date', e.target.value)}
          className={error?.field === 'date' ? 'error' : ''}
          disabled={isSubmitting}
        />
        {error?.field === 'date' && (
          <span className="error-message">{error.message}</span>
        )}
        <small>Leave blank for unscheduled task</small>
      </div>

      {/* Start Time */}
      <div className="form-group">
        <label htmlFor="startTime">Start Time</label>
        <input
          id="startTime"
          type="time"
          value={formData.startTime}
          onChange={(e) => handleChange('startTime', e.target.value)}
          className={error?.field === 'startTime' ? 'error' : ''}
          disabled={isSubmitting}
        />
        {error?.field === 'startTime' && (
          <span className="error-message">{error.message}</span>
        )}
      </div>

      {/* End Time */}
      <div className="form-group">
        <label htmlFor="endTime">End Time</label>
        <input
          id="endTime"
          type="time"
          value={formData.endTime}
          onChange={(e) => handleChange('endTime', e.target.value)}
          className={error?.field === 'endTime' ? 'error' : ''}
          disabled={isSubmitting}
        />
        {error?.field === 'endTime' && (
          <span className="error-message">{error.message}</span>
        )}
        <small>End time must be after start time</small>
      </div>

      {/* Notes */}
      <div className="form-group">
        <label htmlFor="notes">Notes</label>
        <textarea
          id="notes"
          value={formData.notes}
          onChange={(e) => handleChange('notes', e.target.value)}
          className={error?.field === 'notes' ? 'error' : ''}
          placeholder="Add any additional notes..."
          rows={4}
          disabled={isSubmitting}
        />
        {error?.field === 'notes' && (
          <span className="error-message">{error.message}</span>
        )}
      </div>

      {/* Actions */}
      <div className="form-actions">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="btn-secondary"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-primary"
        >
          {isSubmitting ? 'Adding...' : 'Add Task'}
        </button>
      </div>
    </form>
  );
}
