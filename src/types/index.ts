/**
 * NØIRSON System - Aggregated System Types
 */

import { AppView, Theme } from '../types'; // fallback or local
import {
  UserRole,
  OrderStatus,
  Priority,
  NotificationType,
  MessageType,
  FileType,
  ProjectStatus,
  ServiceCategory
} from '../enums';

export * from '../enums';
export * from '../entities';

export type { AppView, Theme };

export interface Specialty {
  id: string;
  icon: string;
  title: string;
  description: string;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  avatar: string;
  rating: number;
  content: string;
}

export interface TimelineActivity {
  id: string;
  title: string;
  description: string;
  time: string;
  type: 'primary' | 'success' | 'secondary' | 'warning';
}
