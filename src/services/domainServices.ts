/**
 * NØIRSON System - Core Domain Service Layer
 * Consumes repositories, runs centralized Zod validations, handles auto-IDs, and encapsulates business logic.
 */

import {
  UserRepository,
  ClientRepository,
  OrderRepository,
  ProjectRepository,
  ServiceRepository,
  NotificationRepository,
  FileRepository,
  MessageRepository,
  ChatRepository,
  SettingsRepository,
  AuditRepository,
  SiteContentRepository,
  FinancialSettingsRepository
} from '../repositories';
import {
  User,
  Client,
  Project,
  Service,
  File,
  Message,
  Conversation,
  ChatMessage,
  ChatSenderType,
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
import {
  UserSchema,
  ClientSchema,
  ProjectSchema,
  ServiceSchema,
  FileSchema,
  MessageSchema,
  ConversationSchema,
  ChatMessageSchema,
  NotificationSchema,
  AuditLogSchema,
  SettingsSchema,
  OrderSchema,
  TimelineItemSchema,
  SiteContentSchema,
  FinancialSettingsSchema
} from '../schemas';
import {
  generateClientId,
  generateOrderId,
  generateProjectId,
  generateFileId,
  generateMessageId
} from '../utils/idGenerator';
import { emailNotificationService } from './emailNotificationService';


// Helper for deep-cloning values during auditing
function clone(val: any): any {
  return val ? JSON.parse(JSON.stringify(val)) : null;
}

// --- CLIENT SERVICE ---
export const ClientService = {
  async listClients(userProfile?: any): Promise<Client[]> {
    return await ClientRepository.list(userProfile);
  },

  async getClientById(id: string): Promise<Client | null> {
    return await ClientRepository.getById(id);
  },

  async getClientByEmail(email: string): Promise<Client | null> {
    return await ClientRepository.getByEmail(email);
  },

  async createClient(clientData: Omit<Client, 'id' | 'projectsCount' | 'createdAt'>): Promise<Client> {
    const id = generateClientId();
    const newClient: Client = {
      ...clientData,
      id,
      projectsCount: 0,
      createdAt: new Date().toISOString()
    };

    // Run central validation
    ClientSchema.parse(newClient);

    await ClientRepository.save(newClient);

    // Audit log
    await AuditService.logAction(
      'system',
      'CREATE_CLIENT',
      `clients/${id}`,
      null,
      clone(newClient)
    );

    return newClient;
  },

  async updateClient(id: string, updates: Partial<Client>): Promise<Client> {
    const existing = await ClientRepository.getById(id);
    if (!existing) throw new Error('Cliente não encontrado.');

    const before = clone(existing);
    const updatedClient: Client = {
      ...existing,
      ...updates,
      id // Enforce original ID
    };

    // Run central validation
    ClientSchema.parse(updatedClient);

    await ClientRepository.save(updatedClient);

    // Audit log
    await AuditService.logAction(
      'system',
      'UPDATE_CLIENT',
      `clients/${id}`,
      before,
      clone(updatedClient)
    );

    return updatedClient;
  }
};

// --- PROJECT SERVICE ---
export const ProjectService = {
  async listProjects(): Promise<Project[]> {
    return await ProjectRepository.list();
  },

  async getProjectById(id: string): Promise<Project | null> {
    return await ProjectRepository.getById(id);
  },

  async createProject(projectData: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>): Promise<Project> {
    const id = generateProjectId();
    const nowStr = new Date().toISOString();
    const newProject: Project = {
      ...projectData,
      id,
      createdAt: nowStr,
      updatedAt: nowStr
    };

    // Run central validation
    ProjectSchema.parse(newProject);

    await ProjectRepository.save(newProject);

    // Update client projectsCount
    const client = await ClientRepository.getById(projectData.clientId);
    if (client) {
      await ClientRepository.save({
        ...client,
        projectsCount: client.projectsCount + 1
      });
    }

    // Audit log
    await AuditService.logAction(
      'system',
      'CREATE_PROJECT',
      `projects/${id}`,
      null,
      clone(newProject)
    );

    return newProject;
  },

  async updateProject(id: string, updates: Partial<Project>): Promise<Project> {
    const existing = await ProjectRepository.getById(id);
    if (!existing) throw new Error('Projeto não encontrado.');

    const before = clone(existing);
    const updatedProject: Project = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
      id
    };

    // Run central validation
    ProjectSchema.parse(updatedProject);

    await ProjectRepository.save(updatedProject);

    // Audit log
    await AuditService.logAction(
      'system',
      'UPDATE_PROJECT',
      `projects/${id}`,
      before,
      clone(updatedProject)
    );

    return updatedProject;
  },

  async updateProjectCoverImage(id: string, coverImage: string): Promise<Project> {
    const existing = await ProjectRepository.getById(id);
    if (!existing) throw new Error('Projeto não encontrado.');

    const before = clone(existing);
    const updated: Project = { ...existing, coverImage };

    await ProjectRepository.save(updated);

    await AuditService.logAction(
      'system',
      'UPDATE_PROJECT_COVER',
      `projects/${id}/cover`,
      before,
      clone(updated)
    );

    return updated;
  }
};

// --- AUDIT SERVICE ---
export const AuditService = {
  async logAction(
    user: string,
    action: string,
    resource: string,
    before: any = null,
    after: any = null,
    ip?: string,
    device?: string
  ): Promise<AuditLog> {
    const id = `AUD-${Math.floor(Math.random() * 99999999)}`;
    const newLog: AuditLog = {
      id,
      user,
      action,
      resource,
      before,
      after,
      createdAt: new Date().toISOString(),
      ip,
      device
    };

    try {
      // Run validation
      AuditLogSchema.parse(newLog);

      await AuditRepository.save(newLog);
    } catch (error) {
      console.warn('Falha ao registrar log de auditoria no Firestore:', error);
    }
    return newLog;
  },

  async listLogs(): Promise<AuditLog[]> {
    return await AuditRepository.list();
  }
};

// --- SITE CONTENT SERVICE ---
export const SiteContentService = {
  async list(): Promise<SiteContent[]> {
    return await SiteContentRepository.list();
  },

  async getById(id: string): Promise<SiteContent | null> {
    return await SiteContentRepository.getById(id);
  },

  async save(content: SiteContent): Promise<SiteContent> {
    SiteContentSchema.parse(content);
    await SiteContentRepository.save(content);
    return content;
  }
};

// --- FINANCIAL SERVICE ---
export const FinancialService = {
  async getSettings(): Promise<FinancialSettings | null> {
    return await FinancialSettingsRepository.get();
  },

  async saveSettings(settings: FinancialSettings): Promise<FinancialSettings> {
    FinancialSettingsSchema.parse(settings);
    await FinancialSettingsRepository.save(settings);
    return settings;
  },

  generatePixPayload(params: {
    pixKey: string;
    receiverName: string;
    amount: number;
    description: string;
    orderId: string;
    city?: string;
  }): string {
    const { pixKey, receiverName, amount, description, orderId, city } = params;

    const gui = 'BR.GOV.BCB.PIX';
    const txid = orderId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 25);

    const amountStr = amount.toFixed(2);

    const merchantCity = (city || 'SAO PAULO').slice(0, 15);

    const merchantNameClean = receiverName
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9\s]/g, '')
      .trim()
      .slice(0, 25);

    function emvField(id: string, value: string): string {
      const len = value.length.toString().padStart(2, '0');
      return `${id}${len}${value}`;
    }

    const merchantAccountInfo =
      emvField('00', gui) +
      emvField('01', pixKey);

    const additionalData =
      emvField('05', txid);

    let payload =
      emvField('00', '01') +
      emvField('26', merchantAccountInfo) +
      emvField('52', '0000') +
      emvField('53', '986') +
      emvField('54', amountStr) +
      emvField('58', 'BR') +
      emvField('59', merchantNameClean) +
      emvField('60', merchantCity) +
      emvField('62', additionalData);

    const crc = this.calculateCRC16(payload + '6304');
    payload += '6304' + crc.toUpperCase();

    return payload;
  },

  calculateCRC16(data: string): string {
    let crc = 0xFFFF;
    const polynomial = 0x1021;

    for (let i = 0; i < data.length; i++) {
      const charCode = data.charCodeAt(i);
      crc ^= charCode << 8;
      for (let j = 0; j < 8; j++) {
        if (crc & 0x8000) {
          crc = (crc << 1) ^ polynomial;
        } else {
          crc = crc << 1;
        }
        crc &= 0xFFFF;
      }
    }

    return crc.toString(16).toUpperCase().padStart(4, '0');
  },

  generateQrCodeUrl(pixPayload: string): string {
    return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(pixPayload)}`;
  }
};

// --- FILE SERVICE ---
export const FileService = {
  async uploadFile(fileData: Omit<File, 'id' | 'createdAt'>): Promise<File> {
    const id = generateFileId();
    const newFile: File = {
      ...fileData,
      id,
      createdAt: new Date().toISOString()
    };

    // Run validation
    FileSchema.parse(newFile);

    await FileRepository.save(newFile);

    // Audit log
    await AuditService.logAction(
      fileData.uploadedBy,
      'UPLOAD_FILE',
      `files/${id}`,
      null,
      clone(newFile)
    );

    return newFile;
  },

  async getFileById(id: string): Promise<File | null> {
    return await FileRepository.getById(id);
  },

  async listByOrder(orderId: string): Promise<File[]> {
    return await FileRepository.listByOrder(orderId);
  },

  async listByProject(projectId: string): Promise<File[]> {
    return await FileRepository.listByProject(projectId);
  },

  async deleteFile(id: string, deletedBy: string = 'system'): Promise<void> {
    const existing = await FileRepository.getById(id);
    if (!existing) throw new Error('Arquivo não encontrado.');

    await FileRepository.delete(id);

    // Audit log
    await AuditService.logAction(
      deletedBy,
      'DELETE_FILE',
      `files/${id}`,
      clone(existing),
      null
    );
  }
};

// --- MESSAGE SERVICE ---
export const MessageService = {
  async sendMessage(
    sender: string,
    receiver: string,
    text: string,
    type: MessageType = MessageType.TEXT,
    attachments?: string[]
  ): Promise<Message> {
    const id = generateMessageId();
    const newMessage: Message = {
      id,
      sender,
      receiver,
      message: text,
      read: false,
      attachments,
      createdAt: new Date().toISOString(),
      type
    };

    // Run validation
    MessageSchema.parse(newMessage);

    await MessageRepository.save(newMessage);

    // Trigger chat email notification (non-blocking)
    emailNotificationService.sendNewChatMessageEmail(sender, receiver).catch(err => {
      console.error('Error sending chat email notification:', err);
    });

    return newMessage;
  },

  async getChatHistory(userA: string, userB: string): Promise<Message[]> {
    return await MessageRepository.listChat(userA, userB);
  },

  async markAsRead(messageIds: string[]): Promise<void> {
    await MessageRepository.markAsRead(messageIds);
  }
};

// --- CHAT SERVICE ---
export const ChatService = {
  async createConversation(orderId: string, clientId: string, adminId: string): Promise<Conversation> {
    const conversation = await ChatRepository.createConversation(orderId, clientId, adminId);
    ConversationSchema.parse(conversation);
    return conversation;
  },

  async createSupportConversation(clientId: string, adminId: string): Promise<Conversation> {
    const conversation = await ChatRepository.createSupportConversation(clientId, adminId);
    ConversationSchema.parse(conversation);
    return conversation;
  },

  async getConversationByOrderId(orderId: string): Promise<Conversation | null> {
    return await ChatRepository.getConversationByOrderId(orderId);
  },

  async getSupportConversationByClientId(clientId: string): Promise<Conversation | null> {
    return await ChatRepository.getSupportConversationByClientId(clientId);
  },

  async sendMessage(
    conversationId: string,
    senderId: string,
    senderType: ChatSenderType,
    text: string,
    attachments: string[] = []
  ): Promise<ChatMessage> {
    const conversation = await ChatRepository.getConversationById(conversationId);
    if (!conversation) throw new Error('Conversa não encontrada.');

    const message: ChatMessage = {
      messageId: generateMessageId(),
      conversationId,
      senderId,
      senderType,
      text,
      attachments,
      createdAt: new Date().toISOString(),
      editedAt: null,
      deletedAt: null,
      read: false,
      readAt: null,
    };

    ChatMessageSchema.parse(message);
    await ChatRepository.sendMessage(message);

    const receiverId = senderType === 'admin' ? conversation.clientId : conversation.adminId;
    emailNotificationService.sendNewChatMessageEmail(senderId, receiverId).catch(err => {
      console.error('Error sending chat email notification:', err);
    });

    return message;
  },

  async listMessages(conversationId: string): Promise<ChatMessage[]> {
    return await ChatRepository.listMessages(conversationId);
  },

  async updateConversationMetadata(conversationId: string, message: ChatMessage): Promise<void> {
    ChatMessageSchema.parse(message);
    await ChatRepository.updateConversationMetadata(conversationId, message);
  },

  listenToConversation(
    conversationId: string,
    onNext: (conversation: Conversation | null) => void,
    onError?: (error: Error) => void
  ) {
    return ChatRepository.listenToConversation(conversationId, onNext, onError);
  },

  listenToMessages(
    conversationId: string,
    onNext: (messages: ChatMessage[]) => void,
    onError?: (error: Error) => void
  ) {
    return ChatRepository.listenToMessages(conversationId, onNext, onError);
  }
};

// --- NOTIFICATION SERVICE ---
export const NotificationService = {
  async getUserNotifications(userId: string): Promise<Notification[]> {
    return await NotificationRepository.listForUser(userId);
  },

  async markAsRead(notificationId: string): Promise<boolean> {
    const notif = await NotificationRepository.getById(notificationId);
    if (!notif) return false;

    notif.isRead = true;
    await NotificationRepository.save(notif);
    return true;
  },

  async sendNotification(notificationData: Omit<Notification, 'id' | 'isRead' | 'createdAt'>): Promise<Notification> {
    const id = `NOT-${Math.floor(Math.random() * 999999)}`;
    const newNotif: Notification = {
      ...notificationData,
      id,
      isRead: false,
      createdAt: new Date().toISOString()
    };

    // Run validation
    NotificationSchema.parse(newNotif);

    await NotificationRepository.save(newNotif);
    return newNotif;
  }
};

// --- ORDER SERVICE ---
export const OrderService = {
  async listOrders(userProfile?: User | null): Promise<Order[]> {
    return await OrderRepository.list(userProfile);
  },

  async getOrderById(id: string): Promise<Order | null> {
    return await OrderRepository.getById(id);
  },

  async createOrder(orderData: Omit<Order, 'id' | 'createdAt' | 'lastUpdate'>): Promise<Order> {
    if (!orderData.projectId) {
      throw new Error('Criação de pedido bloqueada: projectId é obrigatório. Crie um projeto antes de criar o pedido.');
    }

    const projectExists = await ProjectRepository.getById(orderData.projectId);
    if (!projectExists) {
      throw new Error(`Criação de pedido bloqueada: o projeto ${orderData.projectId} não existe. Crie o projeto antes de criar o pedido.`);
    }

    const id = generateOrderId();
    const nowStr = new Date().toISOString();
    const newOrder: Order = {
      ...orderData,
      id,
      createdAt: nowStr,
      lastUpdate: nowStr
    };

    // Run validation
    OrderSchema.parse(newOrder);

    await OrderRepository.save(newOrder);

    await ChatService.createConversation(
      newOrder.id,
      newOrder.clientId || '',
      newOrder.responsible?.id || 'admin'
    );

    // Also trigger in-app notification for administrators
    NotificationService.sendNotification({
      userId: 'admin',
      title: 'Nova Solicitação de OS!',
      message: `Uma nova Ordem de Serviço (#${id}) foi solicitada por ${newOrder.client} para o projeto: ${newOrder.project}.`,
      link: id,
      type: 'info' as any
    }).catch(err => {
      console.error('Error saving in-app administrative notification:', err);
    });

    // Trigger email notification to admin (non-blocking)
    emailNotificationService.sendAdminNewOrderEmail(
      id,
      newOrder.client,
      new Date(nowStr).toLocaleDateString('pt-BR')
    ).catch(err => {
      console.error('Error sending administrative OS notification:', err);
    });

    // Audit log
    await AuditService.logAction(
      'system',
      'CREATE_ORDER',
      `orders/${id}`,
      null,
      clone(newOrder)
    );

    return newOrder;
  },

  async updateOrderProgress(id: string, progress: number): Promise<Order> {
    const existing = await OrderRepository.getById(id);
    if (!existing) throw new Error('Ordem de serviço não encontrada.');

    const before = clone(existing);
    const updated: Order = {
      ...existing,
      progress,
      lastUpdate: new Date().toISOString()
    };

    // Run validation
    OrderSchema.parse(updated);

    await OrderRepository.save(updated);

    // Audit log
    await AuditService.logAction(
      'system',
      'UPDATE_ORDER_PROGRESS',
      `orders/${id}`,
      before,
      clone(updated)
    );

    return updated;
  },

  async updateOrderFeatured(id: string, featured: boolean, metric?: string): Promise<Order> {
    const existing = await OrderRepository.getById(id);
    if (!existing) throw new Error('Ordem de serviço não encontrada.');

    if (featured) {
      const allOrders = await OrderRepository.list();
      const featuredCount = allOrders.filter(o => o.featured && o.id !== id).length;
      if (featuredCount >= 3) {
        throw new Error('LIMITE_ATINGIDO');
      }
    }

    const before = clone(existing);
    const updated: Order = {
      ...existing,
      featured,
      metric: metric !== undefined ? metric : (existing.metric || ''),
      lastUpdate: new Date().toISOString()
    };

    OrderSchema.parse(updated);
    await OrderRepository.save(updated);

    await AuditService.logAction(
      'system',
      'UPDATE_ORDER_FEATURED',
      `orders/${id}`,
      before,
      clone(updated)
    );

    return updated;
  },

  async updateOrderStatus(id: string, status: OrderStatus): Promise<Order> {
    const existing = await OrderRepository.getById(id);
    if (!existing) throw new Error('Ordem de serviço não encontrada.');

    const before = clone(existing);
    const nowStr = new Date().toISOString();

    // Create a new timeline item recording status change
    const timelineId = `TLI-${Math.floor(Math.random() * 999999)}`;
    const newTimelineItem: TimelineItem = {
      id: timelineId,
      status,
      message: `Status atualizado de ${existing.status} para ${status}`,
      createdAt: nowStr,
      createdBy: 'system',
      internal: false
    };

    const updated: Order = {
      ...existing,
      status,
      lastUpdate: nowStr,
      timeline: [...existing.timeline, newTimelineItem]
    };

    // Run validation
    OrderSchema.parse(updated);

    await OrderRepository.save(updated);

    // Also trigger in-app notification for the client
    if (updated.clientId || updated.projectId) {
      const targetClientUserId = updated.clientId || updated.projectId || '';
      const statusLabelsBr: Record<string, string> = {
        execucao: 'Em Execução',
        analise: 'Em Análise',
        concluido: 'Concluído',
        impedido: 'Impedido / Pausado',
        aguardando_pagamento: 'Aguardando Pagamento'
      };
      NotificationService.sendNotification({
        userId: targetClientUserId,
        title: 'Atualização no seu Pedido!',
        message: `Sua Ordem de Serviço #${id} teve o status atualizado para: ${statusLabelsBr[status] || status}.`,
        link: id,
        type: 'success' as any
      }).catch(err => {
        console.error('Error saving in-app status update notification:', err);
      });
    }

    // Trigger email notification for status change to client (non-blocking)
    emailNotificationService.sendOrderStatusUpdateEmail(
      id,
      status,
      `De ${existing.status} para ${status}`
    ).catch(err => {
      console.error('Error sending status update notification to client:', err);
    });

    // Audit log
    await AuditService.logAction(
      'system',
      'UPDATE_ORDER_STATUS',
      `orders/${id}`,
      before,
      clone(updated)
    );

    return updated;
  },

  async addTimelineItem(id: string, itemData: Omit<TimelineItem, 'id' | 'createdAt'>): Promise<Order> {
    const existing = await OrderRepository.getById(id);
    if (!existing) throw new Error('Ordem de serviço não encontrada.');

    const before = clone(existing);
    const nowStr = new Date().toISOString();
    const timelineId = `TLI-${Math.floor(Math.random() * 999999)}`;

    const newItem: TimelineItem = {
      ...itemData,
      id: timelineId,
      createdAt: nowStr
    };

    // Validate timeline item
    TimelineItemSchema.parse(newItem);

    const updated: Order = {
      ...existing,
      timeline: [...existing.timeline, newItem],
      lastUpdate: nowStr
    };

    // Run validation
    OrderSchema.parse(updated);

    await OrderRepository.save(updated);

    // Audit log
    await AuditService.logAction(
      itemData.createdBy,
      'ADD_TIMELINE_ITEM',
      `orders/${id}/timeline/${timelineId}`,
      before,
      clone(updated)
    );

    return updated;
  },

  async deleteOrder(id: string): Promise<void> {
    await OrderRepository.delete(id);
    await AuditService.logAction(
      'system',
      'DELETE_ORDER',
      `orders/${id}`,
      null,
      null
    );
  },

  async updateOrderResponsible(id: string, responsible: { name: string; role: string; avatar: string }): Promise<Order> {
    const existing = await OrderRepository.getById(id);
    if (!existing) throw new Error('Ordem de serviço não encontrada.');

    const before = clone(existing);
    const updated: Order = {
      ...existing,
      responsible: {
        id: existing.responsible?.id !== undefined ? existing.responsible.id : null,
        name: responsible.name,
        role: responsible.role,
        avatar: responsible.avatar || existing.responsible.avatar || '',
        quote: existing.responsible.quote || ''
      },
      lastUpdate: new Date().toISOString()
    };

    OrderSchema.parse(updated);
    await OrderRepository.save(updated);

    await AuditService.logAction(
      'system',
      'UPDATE_ORDER_RESPONSIBLE',
      `orders/${id}`,
      before,
      clone(updated)
    );

    return updated;
  },

  async updateOrderBudget(
    id: string, 
    budget: { 
      budgetDescription: string; 
      budgetValue: number; 
      budgetItems: { description: string; price: number }[];
      paymentPixKey: string;
      paymentQrCode: string;
    }
  ): Promise<Order> {
    const existing = await OrderRepository.getById(id);
    if (!existing) throw new Error('Ordem de serviço não encontrada.');

    const before = clone(existing);
    const updated: Order = {
      ...existing,
      status: OrderStatus.AGUARDANDO_PAGAMENTO,
      budgetDescription: budget.budgetDescription,
      budgetValue: budget.budgetValue,
      budgetItems: budget.budgetItems,
      paymentPixKey: budget.paymentPixKey,
      paymentQrCode: budget.paymentQrCode,
      lastUpdate: new Date().toISOString()
    };

    OrderSchema.parse(updated);
    await OrderRepository.save(updated);

    // Trigger email notification for budget and status update to client (non-blocking)
    emailNotificationService.sendOrderStatusUpdateEmail(
      id,
      'aguardando_pagamento',
      `Orçamento de R$ ${budget.budgetValue} enviado para aprovação e pagamento.`
    ).catch(err => {
      console.error('Error sending budget status update notification:', err);
    });

    await AuditService.logAction(
      'system',
      'UPDATE_ORDER_BUDGET',
      `orders/${id}`,
      before,
      clone(updated)
    );

    return updated;
  },

  async addOrderFile(id: string, file: any): Promise<Order> {
    const existing = await OrderRepository.getById(id);
    if (!existing) throw new Error('Ordem de serviço não encontrada.');

    const before = clone(existing);
    const updated: Order = {
      ...existing,
      files: [...(existing.files || []), file],
      lastUpdate: new Date().toISOString()
    };

    OrderSchema.parse(updated);
    await OrderRepository.save(updated);

    await AuditService.logAction(
      'system',
      'ADD_ORDER_FILE',
      `orders/${id}/files`,
      before,
      clone(updated)
    );

    return updated;
  }
};
