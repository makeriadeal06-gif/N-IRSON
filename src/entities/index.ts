/**
 * NØIRSON System - Core Domain Entities
 */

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
  active: boolean;
  phone?: string;
  permissions: UserPermissions;
  createdAt: string | Date;
  lastLogin?: string | Date;
  technicalArea?: string;
}

export interface Client {
  id: string; // CLI-2026-XXXX
  name: string;
  companyName: string;
  cnpj: string;
  email: string;
  phone: string;
  status: 'active' | 'inactive';
  projectsCount: number;
  createdAt: string | Date;
}

export interface Project {
  id: string; // PRJ-2026-XXXX
  name: string;
  clientId: string;
  clientName: string;
  description: string;
  category: string;
  startDate: string | Date;
  endDate?: string | Date;
  status: ProjectStatus;
  budget?: number;
  coverImage?: string;
  beforeImage?: string;
  duringImage?: string;
  afterImage?: string;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface Service {
  id: string;
  name: string;
  category: ServiceCategory;
  description: string;
  basePrice: number;
  estimatedHours: number;
  active: boolean;
  createdAt: string | Date;
}

export interface File {
  id: string; // FILE-2026-XXXX
  name: string;
  url: string;
  type: FileType;
  extension: string;
  size: string;
  uploadedBy: string; // User ID or User Name
  orderId?: string;
  projectId?: string;
  createdAt: string | Date;
}

export interface Message {
  id: string; // MSG-2026-XXXX
  sender: string; // User ID
  receiver: string; // User ID or 'broadcast' / channel name
  message: string;
  attachments?: string[]; // File URLs or File IDs
  read: boolean;
  createdAt: string | Date;
  type: MessageType;
}

export type ConversationStatus = 'active' | 'closed';
export type ConversationType = 'order' | 'support';
export type ChatSenderType = 'client' | 'admin';

export interface Conversation {
  conversationId: string;
  type: ConversationType;
  orderId: string | null;
  clientId: string;
  adminId: string;
  status: ConversationStatus;
  createdAt: string | Date;
  updatedAt: string | Date;
  lastMessage: string | null;
  lastMessageAt: string | Date | null;
  lastSenderId: string | null;
  unreadCountClient: number;
  unreadCountAdmin: number;
  isArchived: boolean;
}

export interface ChatMessage {
  messageId: string;
  conversationId: string;
  senderId: string;
  senderType: ChatSenderType;
  text: string;
  attachments: string[];
  createdAt: string | Date;
  editedAt: string | Date | null;
  deletedAt: string | Date | null;
  read: boolean;
  readAt: string | Date | null;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: string | Date;
  link?: string;
}

export interface AuditLog {
  id: string;
  user: string; // User ID, email, or username
  action: string; // e.g. 'create_order', 'update_project'
  resource: string; // e.g. 'orders/OS-2026-0001'
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  createdAt: string | Date;
  ip?: string;
  device?: string;
}

export interface Settings {
  id: string; // usually 'system' or the user's ID
  twoFactorAuth: boolean;
  interfaceScaling: 'compact' | 'standard' | 'enhanced';
  routingAlerts: {
    critical: boolean;
    audit: boolean;
    status: boolean;
  };
  telemetryOptIn: boolean;
  theme: 'light' | 'dark';
  language: string;
  updatedAt: string | Date;
}

export type SiteContent = {
  id: string;
  type: string;
  label: string;
  value: string;
  updatedAt: string;
};

export interface FinancialSettings {
  id: string;
  receiverName: string;
  bank: string;
  pixKeyType: 'cpf' | 'cnpj' | 'email' | 'phone' | 'random';
  pixKey: string;
  paymentMessage: string;
  paymentObservations: string;
  updatedAt: string;
}

export interface PixTransaction {
  orderId: string;
  amount: number;
  description: string;
  receiverName: string;
  pixKey: string;
  pixKeyType: string;
  payload: string;
  qrCodeUrl: string;
  createdAt: string;
}

export interface TimelineItem {
  id: string;
  status: OrderStatus;
  message: string;
  createdAt: string | Date;
  createdBy: string; // User ID or name
  internal: boolean;
  attachments?: string[];
}

export interface Order {
  id: string; // OS-2026-XXXX
  project: string; // e.g. "PCB Calibration"
  projectId: string;
  client: string;
  clientId?: string;
  status: OrderStatus;
  priority: Priority;
  limitDate: string | Date;
  startDate: string | Date;
  lastUpdate: string | Date;
  progress: number;
  description: string;
  responsible: {
    id?: string;
    name: string;
    role: string;
    avatar: string;
    quote: string;
  };
  files: File[];
  steps: {
    label: string;
    date?: string;
    status: 'completed' | 'current' | 'pending';
  }[];
  timeline: TimelineItem[];
  createdAt: string | Date;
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
}
