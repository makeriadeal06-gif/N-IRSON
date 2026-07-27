/**
 * NØIRSON System - Domain/Firestore Mapper Layer
 * Translates Firestore documents (handling Timestamps and raw structures) to typed Domain entities,
 * and Domain entities back to clean Firestore write payloads.
 */

import {
  User,
  Client,
  Project,
  Service,
  File,
  Message,
  Conversation,
  ChatMessage,
  Notification,
  AuditLog,
  Settings,
  Order,
  TimelineItem,
  SiteContent,
  FinancialSettings
} from '../entities';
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

function parseTimestampString(val: unknown): Date | null {
  if (!val) return null;
  const str = String(val);
  const match = str.match(/Timestamp\s*\(\s*seconds\s*=\s*(\d+)\s*,\s*nanoseconds\s*=\s*(\d+)\s*\)/i);
  if (match) {
    const seconds = parseInt(match[1], 10);
    const nanoseconds = parseInt(match[2], 10);
    return new Date(seconds * 1000 + Math.floor(nanoseconds / 1000000));
  }
  return null;
}

interface FirestoreTimestamp {
  seconds: number;
  nanoseconds: number;
  toDate?(): Date;
}

function isTimestamp(val: unknown): val is FirestoreTimestamp {
  if (!val || typeof val !== 'object') return false;
  const obj = val as Record<string, any>;
  return (typeof obj.toDate === 'function') || (typeof obj.seconds === 'number' && typeof obj.nanoseconds === 'number');
}

function mapDate(val: unknown): Date {
  if (!val) return new Date();
  const parsed = parseTimestampString(val);
  if (parsed) return parsed;
  if (isTimestamp(val)) {
    if (typeof val.toDate === 'function') {
      return val.toDate();
    }
    return new Date(val.seconds * 1000 + Math.floor(val.nanoseconds / 1000000));
  }
  if (val instanceof Date) return val;
  if (typeof val === 'string' || typeof val === 'number') {
    const d = new Date(val);
    if (!isNaN(d.getTime())) return d;
  }
  return new Date();
}

function mapDateToString(val: unknown): string {
  if (!val) return new Date().toISOString();
  const parsed = parseTimestampString(val);
  if (parsed) return parsed.toISOString();
  if (isTimestamp(val)) {
    if (typeof val.toDate === 'function') {
      return val.toDate().toISOString();
    }
    return new Date(val.seconds * 1000 + Math.floor(val.nanoseconds / 1000000)).toISOString();
  }
  if (val instanceof Date) return val.toISOString();
  if (typeof val === 'string') return val;
  if (typeof val === 'number') return new Date(val).toISOString();
  if (typeof val === 'object') {
    return new Date().toISOString();
  }
  return String(val);
}

export function deepCleanUndefined(obj: any): any {
  if (obj === undefined) return null;
  if (obj === null) return null;
  if (obj instanceof Date) return obj;
  if (Array.isArray(obj)) {
    return obj.map(deepCleanUndefined);
  }
  if (typeof obj === 'object') {
    const res: Record<string, any> = {};
    for (const key of Object.keys(obj)) {
      const val = obj[key];
      res[key] = deepCleanUndefined(val);
    }
    return res;
  }
  return obj;
}

export const UserMapper = {
  toDomain(raw: Record<string, any>, id: string): User {
    return {
      id,
      name: raw.name || '',
      email: raw.email || '',
      role: (raw.role as UserRole) || UserRole.CLIENT,
      avatar: raw.avatar,
      clientCompany: raw.clientCompany,
      active: raw.active !== false,
      phone: raw.phone,
      permissions: {
        dashboard: !!raw.permissions?.dashboard,
        clients: !!raw.permissions?.clients,
        orders: !!raw.permissions?.orders,
        projects: !!raw.permissions?.projects,
        files: !!raw.permissions?.files,
        reports: !!raw.permissions?.reports,
        settings: !!raw.permissions?.settings,
        users: !!raw.permissions?.users,
      },
      createdAt: mapDateToString(raw.createdAt),
      lastLogin: raw.lastLogin ? mapDateToString(raw.lastLogin) : undefined,
      technicalArea: raw.technicalArea,
    };
  },

  toFirestore(domain: User): Record<string, any> {
    return deepCleanUndefined({
      name: domain.name,
      email: domain.email,
      role: domain.role,
      avatar: domain.avatar || null,
      clientCompany: domain.clientCompany || null,
      active: domain.active,
      phone: domain.phone || null,
      permissions: domain.permissions,
      createdAt: mapDate(domain.createdAt),
      lastLogin: domain.lastLogin ? mapDate(domain.lastLogin) : null,
      technicalArea: domain.technicalArea || null,
    });
  }
};

export const ClientMapper = {
  toDomain(raw: Record<string, any>, id: string): Client {
    return {
      id,
      name: raw.name || '',
      companyName: raw.companyName || '',
      cnpj: raw.cnpj || '',
      email: raw.email || '',
      phone: raw.phone || '',
      status: raw.status === 'inactive' ? 'inactive' : 'active',
      projectsCount: typeof raw.projectsCount === 'number' ? raw.projectsCount : 0,
      createdAt: mapDateToString(raw.createdAt),
    };
  },

  toFirestore(domain: Client): Record<string, any> {
    return deepCleanUndefined({
      name: domain.name,
      companyName: domain.companyName,
      cnpj: domain.cnpj,
      email: domain.email,
      phone: domain.phone,
      status: domain.status,
      projectsCount: domain.projectsCount,
      createdAt: mapDate(domain.createdAt),
    });
  }
};

export const ProjectMapper = {
  toDomain(raw: Record<string, any>, id: string): Project {
    return {
      id,
      name: raw.name || '',
      clientId: raw.clientId || '',
      clientName: raw.clientName || '',
      description: raw.description || '',
      category: raw.category || '',
      startDate: mapDateToString(raw.startDate),
      endDate: raw.endDate ? mapDateToString(raw.endDate) : undefined,
      status: (raw.status as ProjectStatus) || ProjectStatus.PLANNING,
      budget: typeof raw.budget === 'number' ? raw.budget : undefined,
      coverImage: raw.coverImage || undefined,
      beforeImage: raw.beforeImage || undefined,
      duringImage: raw.duringImage || undefined,
      afterImage: raw.afterImage || undefined,
      createdAt: mapDateToString(raw.createdAt),
      updatedAt: mapDateToString(raw.updatedAt || raw.createdAt),
    };
  },

  toFirestore(domain: Project): Record<string, any> {
    return deepCleanUndefined({
      name: domain.name,
      clientId: domain.clientId,
      clientName: domain.clientName,
      description: domain.description,
      category: domain.category,
      startDate: mapDate(domain.startDate),
      endDate: domain.endDate ? mapDate(domain.endDate) : null,
      status: domain.status,
      budget: domain.budget !== undefined ? domain.budget : null,
      coverImage: domain.coverImage || null,
      beforeImage: domain.beforeImage || null,
      duringImage: domain.duringImage || null,
      afterImage: domain.afterImage || null,
      createdAt: mapDate(domain.createdAt),
      updatedAt: mapDate(domain.updatedAt || domain.createdAt),
    });
  }
};

export const ServiceMapper = {
  toDomain(raw: Record<string, any>, id: string): Service {
    return {
      id,
      name: raw.name || '',
      category: (raw.category as ServiceCategory) || ServiceCategory.MANUTENCAO,
      description: raw.description || '',
      basePrice: typeof raw.basePrice === 'number' ? raw.basePrice : 0,
      estimatedHours: typeof raw.estimatedHours === 'number' ? raw.estimatedHours : 1,
      active: raw.active !== false,
      createdAt: mapDateToString(raw.createdAt),
    };
  },

  toFirestore(domain: Service): Record<string, any> {
    return deepCleanUndefined({
      name: domain.name,
      category: domain.category,
      description: domain.description,
      basePrice: domain.basePrice,
      estimatedHours: domain.estimatedHours,
      active: domain.active,
      createdAt: mapDate(domain.createdAt),
    });
  }
};

export const FileMapper = {
  toDomain(raw: Record<string, any>, id: string): File {
    let safeId = id;
    if (!/^FILE-2026-\d{4}$/.test(safeId)) {
      const numbers = safeId.match(/\d+/g)?.join('') || '';
      const seqStr = numbers ? numbers.substring(0, 4).padEnd(4, '0') : '9999';
      safeId = `FILE-2026-${seqStr}`;
    }
    const rawType = typeof raw.type === 'string' ? raw.type.toLowerCase() : '';
    return {
      id: safeId,
      name: raw.name || '',
      url: raw.url || '',
      type: (rawType as FileType) || FileType.OTHER,
      extension: raw.extension || '',
      size: raw.size || '0 KB',
      uploadedBy: raw.uploadedBy || '',
      orderId: raw.orderId,
      projectId: raw.projectId,
      createdAt: mapDateToString(raw.createdAt),
    };
  },

  toFirestore(domain: File): Record<string, any> {
    return deepCleanUndefined({
      name: domain.name,
      url: domain.url,
      type: domain.type,
      extension: domain.extension,
      size: domain.size,
      uploadedBy: domain.uploadedBy,
      orderId: domain.orderId || null,
      projectId: domain.projectId || null,
      createdAt: mapDate(domain.createdAt),
    });
  }
};

export const MessageMapper = {
  toDomain(raw: Record<string, any>, id: string): Message {
    return {
      id,
      sender: raw.sender || '',
      receiver: raw.receiver || '',
      message: raw.message || '',
      attachments: Array.isArray(raw.attachments) ? raw.attachments : [],
      read: !!raw.read,
      createdAt: mapDateToString(raw.createdAt),
      type: (raw.type as MessageType) || MessageType.TEXT,
    };
  },

  toFirestore(domain: Message): Record<string, any> {
    return deepCleanUndefined({
      sender: domain.sender,
      receiver: domain.receiver,
      message: domain.message,
      attachments: domain.attachments || [],
      read: domain.read,
      createdAt: mapDate(domain.createdAt),
      type: domain.type,
    });
  }
};

export const ConversationMapper = {
  toDomain(raw: Record<string, any>, id: string): Conversation {
    const type = raw.type === 'support' ? 'support' : 'order';
    return {
      conversationId: raw.conversationId || id,
      type,
      orderId: raw.orderId || (type === 'order' ? id : null),
      clientId: raw.clientId || '',
      adminId: raw.adminId || '',
      status: raw.status === 'closed' ? 'closed' : 'active',
      createdAt: mapDateToString(raw.createdAt),
      updatedAt: mapDateToString(raw.updatedAt),
      lastMessage: raw.lastMessage || null,
      lastMessageAt: raw.lastMessageAt ? mapDateToString(raw.lastMessageAt) : null,
      lastSenderId: raw.lastSenderId || null,
      unreadCountClient: typeof raw.unreadCountClient === 'number' ? raw.unreadCountClient : 0,
      unreadCountAdmin: typeof raw.unreadCountAdmin === 'number' ? raw.unreadCountAdmin : 0,
      isArchived: !!raw.isArchived,
    };
  },

  toFirestore(domain: Conversation): Record<string, any> {
    return deepCleanUndefined({
      conversationId: domain.conversationId,
      type: domain.type,
      orderId: domain.orderId,
      clientId: domain.clientId,
      adminId: domain.adminId,
      status: domain.status,
      createdAt: mapDate(domain.createdAt),
      updatedAt: mapDate(domain.updatedAt),
      lastMessage: domain.lastMessage,
      lastMessageAt: domain.lastMessageAt ? mapDate(domain.lastMessageAt) : null,
      lastSenderId: domain.lastSenderId,
      unreadCountClient: domain.unreadCountClient,
      unreadCountAdmin: domain.unreadCountAdmin,
      isArchived: domain.isArchived,
    });
  }
};

export const ChatMessageMapper = {
  toDomain(raw: Record<string, any>, id: string): ChatMessage {
    return {
      messageId: raw.messageId || id,
      conversationId: raw.conversationId || '',
      senderId: raw.senderId || '',
      senderType: raw.senderType === 'admin' ? 'admin' : 'client',
      text: raw.text || '',
      attachments: Array.isArray(raw.attachments) ? raw.attachments : [],
      createdAt: mapDateToString(raw.createdAt),
      editedAt: raw.editedAt ? mapDateToString(raw.editedAt) : null,
      deletedAt: raw.deletedAt ? mapDateToString(raw.deletedAt) : null,
      read: !!raw.read,
      readAt: raw.readAt ? mapDateToString(raw.readAt) : null,
    };
  },

  toFirestore(domain: ChatMessage): Record<string, any> {
    return deepCleanUndefined({
      messageId: domain.messageId,
      conversationId: domain.conversationId,
      senderId: domain.senderId,
      senderType: domain.senderType,
      text: domain.text,
      attachments: domain.attachments,
      createdAt: mapDate(domain.createdAt),
      editedAt: domain.editedAt ? mapDate(domain.editedAt) : null,
      deletedAt: domain.deletedAt ? mapDate(domain.deletedAt) : null,
      read: domain.read,
      readAt: domain.readAt ? mapDate(domain.readAt) : null,
    });
  }
};

export const NotificationMapper = {
  toDomain(raw: Record<string, any>, id: string): Notification {
    return {
      id,
      userId: raw.userId || '',
      title: raw.title || '',
      message: raw.message || '',
      type: (raw.type as NotificationType) || NotificationType.INFO,
      isRead: !!raw.isRead,
      createdAt: mapDateToString(raw.createdAt),
      link: raw.link,
    };
  },

  toFirestore(domain: Notification): Record<string, any> {
    return deepCleanUndefined({
      userId: domain.userId,
      title: domain.title,
      message: domain.message,
      type: domain.type,
      isRead: domain.isRead,
      createdAt: mapDate(domain.createdAt),
      link: domain.link || null,
    });
  }
};

export const AuditLogMapper = {
  toDomain(raw: Record<string, any>, id: string): AuditLog {
    return {
      id,
      user: raw.user || '',
      action: raw.action || '',
      resource: raw.resource || '',
      before: raw.before || null,
      after: raw.after || null,
      createdAt: mapDateToString(raw.createdAt),
      ip: raw.ip,
      device: raw.device,
    };
  },

  toFirestore(domain: AuditLog): Record<string, any> {
    return deepCleanUndefined({
      user: domain.user,
      action: domain.action,
      resource: domain.resource,
      before: domain.before || null,
      after: domain.after || null,
      createdAt: mapDate(domain.createdAt),
      ip: domain.ip || null,
      device: domain.device || null,
    });
  }
};

export const SettingsMapper = {
  toDomain(raw: Record<string, any>, id: string): Settings {
    return {
      id,
      twoFactorAuth: !!raw.twoFactorAuth,
      interfaceScaling: raw.interfaceScaling || 'standard',
      routingAlerts: {
        critical: raw.routingAlerts?.critical !== false,
        audit: !!raw.routingAlerts?.audit,
        status: raw.routingAlerts?.status !== false,
      },
      telemetryOptIn: raw.telemetryOptIn !== false,
      theme: raw.theme === 'light' ? 'light' : 'dark',
      language: raw.language || 'pt-BR',
      updatedAt: mapDateToString(raw.updatedAt),
    };
  },

  toFirestore(domain: Settings): Record<string, any> {
    return deepCleanUndefined({
      twoFactorAuth: domain.twoFactorAuth,
      interfaceScaling: domain.interfaceScaling,
      routingAlerts: domain.routingAlerts,
      telemetryOptIn: domain.telemetryOptIn,
      theme: domain.theme,
      language: domain.language,
      updatedAt: mapDate(domain.updatedAt),
    });
  }
};

export const SiteContentMapper = {
  toDomain(raw: Record<string, any>, id: string): SiteContent {
    return {
      id,
      type: raw.type || '',
      label: raw.label || '',
      value: raw.value || '',
      updatedAt: mapDateToString(raw.updatedAt),
    };
  },

  toFirestore(domain: SiteContent): Record<string, any> {
    return deepCleanUndefined({
      type: domain.type,
      label: domain.label,
      value: domain.value,
      updatedAt: mapDate(domain.updatedAt),
    });
  }
};

export const FinancialSettingsMapper = {
  toDomain(raw: Record<string, any>, id: string): FinancialSettings {
    return {
      id,
      receiverName: raw.receiverName || '',
      bank: raw.bank || '',
      pixKeyType: raw.pixKeyType || 'random',
      pixKey: raw.pixKey || '',
      paymentMessage: raw.paymentMessage || '',
      paymentObservations: raw.paymentObservations || '',
      updatedAt: mapDateToString(raw.updatedAt),
    };
  },

  toFirestore(domain: FinancialSettings): Record<string, any> {
    return deepCleanUndefined({
      receiverName: domain.receiverName,
      bank: domain.bank,
      pixKeyType: domain.pixKeyType,
      pixKey: domain.pixKey,
      paymentMessage: domain.paymentMessage,
      paymentObservations: domain.paymentObservations,
      updatedAt: mapDate(domain.updatedAt),
    });
  }
};

export const OrderMapper = {
  toDomain(raw: Record<string, any>, id: string): Order {
    return {
      id,
      project: raw.project || '',
      projectId: raw.projectId || '',
      client: raw.client || '',
      clientId: raw.clientId,
      status: (raw.status as OrderStatus) || OrderStatus.EXECUCAO,
      priority: (raw.priority as Priority) || Priority.MEDIUM,
      limitDate: mapDateToString(raw.limitDate),
      startDate: mapDateToString(raw.startDate),
      lastUpdate: mapDateToString(raw.lastUpdate),
      progress: typeof raw.progress === 'number' ? raw.progress : 0,
      description: raw.description || '',
      responsible: {
        id: raw.responsible?.id !== undefined ? raw.responsible.id : null,
        name: raw.responsible?.name || '',
        role: raw.responsible?.role || '',
        avatar: raw.responsible?.avatar || '',
        quote: raw.responsible?.quote || '',
      },
      files: Array.isArray(raw.files)
        ? raw.files.map((f: any, idx: number) => FileMapper.toDomain(f, f.id || `FILE-${id}-${idx}`))
        : [],
      steps: Array.isArray(raw.steps)
        ? raw.steps.map((s: any) => ({
            label: s.label || '',
            date: s.date,
            status: s.status || 'pending',
          }))
        : [],
      timeline: Array.isArray(raw.timeline)
        ? raw.timeline.map((t: any) => ({
            id: t.id || '',
            status: (t.status as OrderStatus) || OrderStatus.EXECUCAO,
            message: t.message || '',
            createdAt: mapDateToString(t.createdAt),
            createdBy: t.createdBy || '',
            internal: !!t.internal,
            attachments: Array.isArray(t.attachments) ? t.attachments : [],
          }))
        : [],
      createdAt: mapDateToString(raw.createdAt || raw.startDate),
      budgetDescription: raw.budgetDescription || undefined,
      budgetValue: typeof raw.budgetValue === 'number' ? raw.budgetValue : undefined,
      budgetItems: Array.isArray(raw.budgetItems)
        ? raw.budgetItems.map((bi: any) => ({
            description: bi.description || '',
            price: typeof bi.price === 'number' ? bi.price : 0,
          }))
        : undefined,
      paymentPixKey: raw.paymentPixKey || undefined,
      paymentQrCode: raw.paymentQrCode || undefined,
      clientEmail: raw.clientEmail || undefined,
      paymentMethod: raw.paymentMethod || undefined,
      localMethod: raw.localMethod || undefined,
      localInstallments: typeof raw.localInstallments === 'number' ? raw.localInstallments : undefined,
      localPaymentStatus: raw.localPaymentStatus || undefined,
      featured: !!raw.featured,
      metric: raw.metric || undefined,
    };
  },

  toFirestore(domain: Order): Record<string, any> {
    return deepCleanUndefined({
      project: domain.project,
      projectId: domain.projectId,
      client: domain.client,
      clientId: domain.clientId || null,
      status: domain.status,
      priority: domain.priority,
      limitDate: mapDate(domain.limitDate),
      startDate: mapDate(domain.startDate),
      lastUpdate: mapDate(domain.lastUpdate),
      progress: domain.progress,
      description: domain.description,
      responsible: domain.responsible
        ? {
            id: domain.responsible.id !== undefined ? domain.responsible.id : null,
            name: domain.responsible.name || '',
            role: domain.responsible.role || '',
            avatar: domain.responsible.avatar || '',
            quote: domain.responsible.quote || '',
          }
        : null,
      files: (domain.files || []).map(f => FileMapper.toFirestore(f)),
      steps: domain.steps,
      timeline: domain.timeline.map((t: TimelineItem) => ({
        id: t.id,
        status: t.status,
        message: t.message,
        createdAt: mapDate(t.createdAt),
        createdBy: t.createdBy,
        internal: t.internal,
        attachments: t.attachments || null,
      })),
      createdAt: mapDate(domain.createdAt),
      budgetDescription: domain.budgetDescription || null,
      budgetValue: domain.budgetValue !== undefined ? domain.budgetValue : null,
      budgetItems: domain.budgetItems !== undefined ? domain.budgetItems : null,
      paymentPixKey: domain.paymentPixKey || null,
      paymentQrCode: domain.paymentQrCode || null,
      clientEmail: domain.clientEmail || null,
      paymentMethod: domain.paymentMethod || null,
      localMethod: domain.localMethod || null,
      localInstallments: domain.localInstallments !== undefined ? domain.localInstallments : null,
      localPaymentStatus: domain.localPaymentStatus || null,
      featured: domain.featured || false,
      metric: domain.metric || null,
    });
  }
};
