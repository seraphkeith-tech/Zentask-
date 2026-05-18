/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Priority = 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'inprogress' | 'completed';

export interface Task {
  id: string;
  title: string;
  description?: string;
  dueDate: string; // ISO string
  priority: Priority;
  status: TaskStatus;
  tags: string[];
  isCompleted: boolean; // Keeping for backward compatibility or simple toggles, but status is primary
  createdAt: string;
}

export type FilterType = 'all' | 'todo' | 'inprogress' | 'completed';
export type SortType = 'date' | 'priority' | 'title';
