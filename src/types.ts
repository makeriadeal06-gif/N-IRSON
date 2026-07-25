/**
 * NØIRSON System - Root Types & Presentation Facade
 * Houses the presentation-level interfaces used by the UI and layouts.
 * Seamlessly exports the core domain enums and entities for clean architecture.
 */

import {
  UserRole as DomainUserRole,
  OrderStatus as DomainOrderStatus,
  Priority as DomainPriority,
  NotificationType as DomainNotificationType,
  MessageType as DomainMessageType,
  FileType as DomainFileType,
  ProjectStatus as DomainProjectStatus,
  ServiceCategory as DomainServiceCategory
} from './enums';

// Export all core enums and entities for domain consumers
export * from './enums';
export * from './entities';

// --- PRESENTATION LAYOUT TYPES ---
export type AppView = 'landing' | 'portal' | 'dashboard' | 'adminSupport' | 'consulta' | 'about' | 'services' | 'contact' | 'auth';
export type Theme = 'light' | 'dark';

// --- PRESENTATION USER TYPES ---
export type UserRole = 'admin' | 'client' | 'technician' | 'manager';

export interface UserPermissions {
  dashboard: boolean;
  clients: boolean;
  orders: boolean;
  projects: boolean;
  files: boolean;
  reports: boolean;
  settings: boolean;
  users: boolean;
}

export interface User {
  id: string;
  name: string;
  fullName?: string;
  email: string;
  role: UserRole;
  avatar?: string;
  clientCompany?: string;
  active?: boolean;
  phone?: string;
  permissions?: UserPermissions;
  createdAt?: string;
  technicalArea?: string;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  photoURL: string;
  phone: string;
  company: string;
  createdAt: string;
  lastLogin: string;
  permissions: UserPermissions;
  technicalArea?: string;
}

// --- PRESENTATION CLIENT & PROJECT TYPES ---
export interface Client {
  id: string;
  name: string;
  companyName: string;
  cnpj: string;
  email: string;
  phone: string;
  status: 'active' | 'inactive';
  projectsCount: number;
}

export interface Project {
  id: string;
  name: string;
  clientId: string;
  clientName: string;
  description: string;
  category: string;
  startDate: string;
  endDate?: string;
  status: 'planning' | 'execution' | 'delivered' | 'on_hold';
  budget?: number;
  coverImage?: string;
  beforeImage?: string;
  duringImage?: string;
  afterImage?: string;
  updatedAt?: string;
}

// --- PRESENTATION SERVICE ORDER & LANDING TYPES ---
export interface Specialty {
  id: string;
  icon: string;
  title: string;
  description: string;
}

export interface ServiceOrder {
  id: string; // e.g. OS-2025-1248
  project: string; // e.g. Automação Linha A
  projectId: string;
  client: string; // e.g. Petrobras S.A.
  status: 'execucao' | 'analise' | 'concluido' | 'impedido' | 'aguardando_pagamento';
  priority?: DomainPriority;
  limitDate: string; // e.g. 15/05/2025
  startDate: string;
  lastUpdate: string;
  progress: number; // e.g. 65
  description: string;
  responsible: {
    name: string;
    role: string;
    avatar: string;
    quote: string;
  };
  files: {
    name: string;
    size: string;
    date: string;
    type: 'pdf' | 'dwg' | 'xlsx' | 'zip';
  }[];
  steps: {
    label: string;
    date?: string;
    status: 'completed' | 'current' | 'pending';
  }[];
  budgetDescription?: string;
  budgetValue?: number;
  budgetItems?: { description: string; price: number }[];
  paymentPixKey?: string;
  paymentQrCode?: string;
  clientEmail?: string;
  paymentMethod?: 'pix' | 'local';
  localMethod?: 'debito' | 'credito';
  localInstallments?: number;
  localPaymentStatus?: 'pending' | 'completed';
  featured?: boolean;
  metric?: string;
  createdAt?: string;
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

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  link?: string;
  type?: string;
}
