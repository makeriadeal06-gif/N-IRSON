/**
 * NØIRSON System - Zod Validation Schemas
 */

import { z } from 'zod';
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

export const UserPermissionsSchema = z.object({
  dashboard: z.boolean(),
  clients: z.boolean(),
  orders: z.boolean(),
  projects: z.boolean(),
  files: z.boolean(),
  reports: z.boolean(),
  settings: z.boolean(),
  users: z.boolean(),
});

export const UserSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(2),
  email: z.string().email(),
  role: z.nativeEnum(UserRole),
  avatar: z.string().optional(),
  clientCompany: z.string().optional(),
  active: z.boolean(),
  phone: z.string().optional(),
  permissions: UserPermissionsSchema,
  createdAt: z.union([z.string(), z.date()]),
  lastLogin: z.union([z.string(), z.date()]).optional(),
});

export const ClientSchema = z.object({
  id: z.string().min(1, "ID do cliente é obrigatório"),
  name: z.string().min(2),
  companyName: z.string().min(2),
  cnpj: z.string(),
  email: z.string().email(),
  phone: z.string(),
  status: z.enum(['active', 'inactive']),
  projectsCount: z.number().int().nonnegative(),
  createdAt: z.union([z.string(), z.date()]),
});

export const ProjectSchema = z.object({
  id: z.string().regex(/^PRJ-2026-\d{4}$/, "Formato de ID de projeto inválido (PRJ-2026-XXXX)"),
  name: z.string().min(2),
  clientId: z.string().min(1),
  clientName: z.string().min(2),
  description: z.string(),
  category: z.string(),
  startDate: z.union([z.string(), z.date()]),
  endDate: z.union([z.string(), z.date()]).optional(),
  status: z.nativeEnum(ProjectStatus),
  budget: z.number().nonnegative().optional(),
  coverImage: z.string().optional(),
  beforeImage: z.string().optional(),
  duringImage: z.string().optional(),
  afterImage: z.string().optional(),
  createdAt: z.union([z.string(), z.date()]),
  updatedAt: z.union([z.string(), z.date()]),
});

export const ServiceSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(2),
  category: z.nativeEnum(ServiceCategory),
  description: z.string(),
  basePrice: z.number().nonnegative(),
  estimatedHours: z.number().positive(),
  active: z.boolean(),
  createdAt: z.union([z.string(), z.date()]),
});

export const FileSchema = z.object({
  id: z.string().regex(/^FILE-2026-\d{4}$/, "Formato de ID de arquivo inválido (FILE-2026-XXXX)"),
  name: z.string().min(1),
  url: z.string().url(),
  type: z.nativeEnum(FileType),
  extension: z.string().min(1),
  size: z.string().min(1),
  uploadedBy: z.string().min(1),
  orderId: z.string().nullable().optional(),
  projectId: z.string().nullable().optional(),
  createdAt: z.union([z.string(), z.date()]),
});

export const MessageSchema = z.object({
  id: z.string().regex(/^MSG-2026-\d{4}$/, "Formato de ID de mensagem inválido (MSG-2026-XXXX)"),
  sender: z.string().min(1),
  receiver: z.string().min(1),
  message: z.string(),
  attachments: z.array(z.string()).optional(),
  read: z.boolean(),
  createdAt: z.union([z.string(), z.date()]),
  type: z.nativeEnum(MessageType),
});

export const ConversationSchema = z.object({
  conversationId: z.string().min(1),
  type: z.enum(['order', 'support']).default('order'),
  orderId: z.string().min(1).nullable(),
  clientId: z.string(),
  adminId: z.string(),
  status: z.enum(['active', 'closed']),
  createdAt: z.union([z.string(), z.date()]),
  updatedAt: z.union([z.string(), z.date()]),
  lastMessage: z.string().nullable(),
  lastMessageAt: z.union([z.string(), z.date()]).nullable(),
  lastSenderId: z.string().nullable(),
  unreadCountClient: z.number().int().nonnegative(),
  unreadCountAdmin: z.number().int().nonnegative(),
  isArchived: z.boolean(),
}).superRefine((conversation, ctx) => {
  if (conversation.type === 'order' && !conversation.orderId) {
    ctx.addIssue({
      code: 'custom',
      path: ['orderId'],
      message: 'Conversas de Ordem de Serviço exigem orderId.',
    });
  }
  if (conversation.type === 'support' && !conversation.clientId) {
    ctx.addIssue({
      code: 'custom',
      path: ['clientId'],
      message: 'Conversas de suporte exigem clientId.',
    });
  }
});

export const ChatMessageSchema = z.object({
  messageId: z.string().min(1),
  conversationId: z.string().min(1),
  senderId: z.string().min(1),
  senderType: z.enum(['client', 'admin']),
  text: z.string(),
  attachments: z.array(z.string()),
  createdAt: z.union([z.string(), z.date()]),
  editedAt: z.union([z.string(), z.date()]).nullable(),
  deletedAt: z.union([z.string(), z.date()]).nullable(),
  read: z.boolean(),
  readAt: z.union([z.string(), z.date()]).nullable(),
});

export const NotificationSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  title: z.string().min(2),
  message: z.string(),
  type: z.nativeEnum(NotificationType),
  isRead: z.boolean(),
  createdAt: z.union([z.string(), z.date()]),
  link: z.string().optional(),
});

export const AuditLogSchema = z.object({
  id: z.string().min(1),
  user: z.string().min(1),
  action: z.string().min(1),
  resource: z.string().min(1),
  before: z.any().nullable().optional(),
  after: z.any().nullable().optional(),
  createdAt: z.union([z.string(), z.date()]),
  ip: z.string().optional(),
  device: z.string().optional(),
});

export const SettingsSchema = z.object({
  id: z.string().min(1),
  twoFactorAuth: z.boolean(),
  interfaceScaling: z.enum(['compact', 'standard', 'enhanced']),
  routingAlerts: z.object({
    critical: z.boolean(),
    audit: z.boolean(),
    status: z.boolean(),
  }),
  telemetryOptIn: z.boolean(),
  theme: z.enum(['light', 'dark']),
  language: z.string(),
  updatedAt: z.union([z.string(), z.date()]),
});

export const SiteContentSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  label: z.string().min(1),
  value: z.string(),
  updatedAt: z.union([z.string(), z.date()]),
});

export const FinancialSettingsSchema = z.object({
  id: z.string().min(1),
  receiverName: z.string().min(1),
  bank: z.string().min(1),
  pixKeyType: z.enum(['cpf', 'cnpj', 'email', 'phone', 'random']),
  pixKey: z.string().min(1),
  paymentMessage: z.string(),
  paymentObservations: z.string(),
  updatedAt: z.union([z.string(), z.date()]),
});

export const TimelineItemSchema = z.object({
  id: z.string().min(1),
  status: z.nativeEnum(OrderStatus),
  message: z.string(),
  createdAt: z.union([z.string(), z.date()]),
  createdBy: z.string().min(1),
  internal: z.boolean(),
  attachments: z.array(z.string()).optional(),
});

export const OrderSchema = z.object({
  id: z.string().min(1),
  project: z.string().min(1),
  projectId: z.string().min(1),
  client: z.string().min(1),
  clientId: z.string().nullable().optional(),
  status: z.any().optional(),
  priority: z.any().optional(),
  limitDate: z.any().optional(),
  startDate: z.any().optional(),
  lastUpdate: z.any().optional(),
  progress: z.number().min(0).max(100).optional().or(z.any()),
  description: z.string().optional().or(z.any()),
  responsible: z.any().optional(),
  files: z.any().optional(),
  steps: z.any().optional(),
  timeline: z.any().optional(),
  createdAt: z.any().optional(),
  budgetDescription: z.string().optional(),
  budgetValue: z.number().optional(),
  budgetItems: z.any().optional(),
  paymentPixKey: z.string().optional(),
  paymentQrCode: z.string().optional(),
  featured: z.boolean().optional(),
  metric: z.string().optional(),
});
