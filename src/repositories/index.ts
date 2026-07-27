/**
 * NØIRSON System - Repository Layer
 * Implements access to Firestore with resilient fallback mechanisms for development.
 */

import {
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  collection,
  getDocs,
  query,
  where,
  orderBy,
  onSnapshot,
  CollectionReference,
  DocumentReference,
  Unsubscribe
} from 'firebase/firestore';
import { db, auth } from '../services/firebase';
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
  SiteContent,
  FinancialSettings
} from '../entities';
import {
  UserMapper,
  ClientMapper,
  ProjectMapper,
  ServiceMapper,
  FileMapper,
  MessageMapper,
  ConversationMapper,
  ChatMessageMapper,
  NotificationMapper,
  AuditLogMapper,
  SettingsMapper,
  OrderMapper,
  SiteContentMapper,
  FinancialSettingsMapper
} from '../mappers';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrorHandler';

// --- IN-MEMORY BACKUP STORE FOR GRACEFUL FALLBACKS WHEN FIREBASE IS NOT INITIALIZED ---
const fallbackDb: Record<string, Record<string, any>> = {
  users: {},
  clients: {},
  projects: {},
  services: {},
  files: {},
  messages: {},
  conversations: {},
  conversation_messages: {},
  notifications: {},
  audit_logs: {},
  settings: {},
  orders: {},
  site_content: {},
  financial_settings: {}
};

function getCollectionRef(colName: string): CollectionReference | null {
  if (!db) return null;
  return collection(db, colName);
}

function getDocRef(colName: string, id: string): DocumentReference | null {
  if (!db) return null;
  return doc(db, colName, id);
}

// --- USER REPOSITORY ---
export const UserRepository = {
  async getById(id: string): Promise<User | null> {
    try {
      const ref = getDocRef('users', id);
      if (!ref) {
        const raw = fallbackDb.users[id];
        return raw ? UserMapper.toDomain(raw, id) : null;
      }
      const snapshot = await getDoc(ref);
      if (!snapshot.exists()) return null;
      return UserMapper.toDomain(snapshot.data() as Record<string, any>, id);
    } catch (error) {
      console.warn(`[Resilient DB] UserRepository.getById falhou, usando backup local:`, error);
      const raw = fallbackDb.users[id];
      return raw ? UserMapper.toDomain(raw, id) : null;
    }
  },

  async getByEmail(email: string): Promise<User | null> {
    try {
      const col = getCollectionRef('users');
      if (!col) {
        const found = Object.entries(fallbackDb.users).find(([_, u]) => u.email === email);
        return found ? UserMapper.toDomain(found[1], found[0]) : null;
      }
      const q = query(col, where('email', '==', email));
      const snapshot = await getDocs(q);
      if (snapshot.empty) return null;
      const firstDoc = snapshot.docs[0];
      return UserMapper.toDomain(firstDoc.data() as Record<string, any>, firstDoc.id);
    } catch (error) {
      console.warn(`[Resilient DB] UserRepository.getByEmail falhou, usando backup local:`, error);
      const found = Object.entries(fallbackDb.users).find(([_, u]) => (u.email || '').toLowerCase() === email.toLowerCase());
      return found ? UserMapper.toDomain(found[1], found[0]) : null;
    }
  },

  async save(user: User): Promise<void> {
    try {
      const data = UserMapper.toFirestore(user);
      const ref = getDocRef('users', user.id);
      if (!ref) {
        fallbackDb.users[user.id] = data;
        return;
      }
      await setDoc(ref, data);
    } catch (error) {
      console.warn(`[Resilient DB] UserRepository.save falhou, usando backup local:`, error);
      fallbackDb.users[user.id] = UserMapper.toFirestore(user);
    }
  },

  async listActive(): Promise<User[]> {
    try {
      const col = getCollectionRef('users');
      if (!col) {
        return Object.entries(fallbackDb.users)
          .filter(([_, u]) => u.active !== false)
          .map(([id, raw]) => UserMapper.toDomain(raw, id));
      }
      const q = query(col, where('active', '==', true));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(docSnap => UserMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id));
    } catch (error) {
      console.warn(`[Resilient DB] UserRepository.listActive falhou, usando backup local:`, error);
      return Object.entries(fallbackDb.users)
        .filter(([_, u]) => u.active !== false)
        .map(([id, raw]) => UserMapper.toDomain(raw, id));
    }
  },

  async delete(id: string): Promise<void> {
    try {
      const ref = getDocRef('users', id);
      if (!ref) {
        delete fallbackDb.users[id];
        return;
      }
      await deleteDoc(ref);
    } catch (error) {
      console.warn(`[Resilient DB] UserRepository.delete falhou, usando backup local:`, error);
      delete fallbackDb.users[id];
    }
  }
};

// --- CLIENT REPOSITORY ---
export const ClientRepository = {
  async getById(id: string): Promise<Client | null> {
    try {
      const ref = getDocRef('clients', id);
      if (!ref) {
        const raw = fallbackDb.clients[id];
        return raw ? ClientMapper.toDomain(raw, id) : null;
      }
      const snapshot = await getDoc(ref);
      if (!snapshot.exists()) return null;
      return ClientMapper.toDomain(snapshot.data() as Record<string, any>, id);
    } catch (error) {
      console.warn(`[Resilient DB] ClientRepository.getById falhou, usando backup local:`, error);
      const raw = fallbackDb.clients[id];
      return raw ? ClientMapper.toDomain(raw, id) : null;
    }
  },

  async save(client: Client): Promise<void> {
    try {
      const data = ClientMapper.toFirestore(client);
      const ref = getDocRef('clients', client.id);
      if (!ref) {
        fallbackDb.clients[client.id] = data;
        return;
      }
      await setDoc(ref, data);
    } catch (error) {
      console.warn(`[Resilient DB] ClientRepository.save falhou, usando backup local:`, error);
      fallbackDb.clients[client.id] = ClientMapper.toFirestore(client);
    }
  },

  async list(userProfile?: User | null): Promise<Client[]> {
    try {
      const col = getCollectionRef('clients');
      if (!col) {
        return Object.entries(fallbackDb.clients).map(([id, raw]) => ClientMapper.toDomain(raw, id));
      }

      let activeUser: User | null = userProfile || null;
      if (!activeUser) {
        const currentUser = auth?.currentUser;
        if (currentUser) {
          activeUser = await UserRepository.getById(currentUser.uid);
        }
      }

      if (!activeUser) {
        return [];
      }

      const role = activeUser.role;
      const uid = activeUser.id;
      const email = activeUser.email || '';

      if (role === 'admin' || role === 'manager') {
        const snapshot = await getDocs(col);
        return snapshot.docs.map(docSnap => ClientMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id));
      }

      // Non-managers should only get client documents belonging to them
      const q1 = query(col, where('userId', '==', uid));
      const [snap1] = await Promise.all([getDocs(q1)]);
      const mergedMap = new Map<string, Client>();

      if (snap1) {
        snap1.docs.forEach(docSnap => {
          mergedMap.set(docSnap.id, ClientMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id));
        });
      }

      if (email) {
        const q2 = query(col, where('email', '==', email));
        const q3 = query(col, where('email', '==', email.toLowerCase()));
        const [snap2, snap3] = await Promise.all([getDocs(q2), getDocs(q3)]);
        
        if (snap2) {
          snap2.docs.forEach(docSnap => {
            mergedMap.set(docSnap.id, ClientMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id));
          });
        }
        if (snap3) {
          snap3.docs.forEach(docSnap => {
            mergedMap.set(docSnap.id, ClientMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id));
          });
        }
      }

      return Array.from(mergedMap.values());
    } catch (error) {
      console.warn(`[Resilient DB] ClientRepository.list falhou, usando backup local:`, error);
      return Object.entries(fallbackDb.clients).map(([id, raw]) => ClientMapper.toDomain(raw, id));
    }
  },

  async getByEmail(email: string): Promise<Client | null> {
    try {
      const col = getCollectionRef('clients');
      if (!col) {
        const found = Object.entries(fallbackDb.clients)
          .find(([_, raw]) => (raw.email || '').toLowerCase() === email.toLowerCase());
        return found ? ClientMapper.toDomain(found[1], found[0]) : null;
      }
      const q = query(col, where('email', '==', email));
      const snapshot = await getDocs(q);
      if (snapshot.empty) {
        const qLower = query(col, where('email', '==', email.toLowerCase()));
        const snapshotLower = await getDocs(qLower);
        if (snapshotLower.empty) return null;
        return ClientMapper.toDomain(snapshotLower.docs[0].data() as Record<string, any>, snapshotLower.docs[0].id);
      }
      return ClientMapper.toDomain(snapshot.docs[0].data() as Record<string, any>, snapshot.docs[0].id);
    } catch (error) {
      console.warn(`[Resilient DB] ClientRepository.getByEmail falhou, usando backup local:`, error);
      const found = Object.entries(fallbackDb.clients)
        .find(([_, raw]) => (raw.email || '').toLowerCase() === email.toLowerCase());
      return found ? ClientMapper.toDomain(found[1], found[0]) : null;
    }
  },

  async delete(id: string): Promise<void> {
    try {
      const ref = getDocRef('clients', id);
      if (!ref) {
        delete fallbackDb.clients[id];
        return;
      }
      await deleteDoc(ref);
    } catch (error) {
      console.warn(`[Resilient DB] ClientRepository.delete falhou, usando backup local:`, error);
      delete fallbackDb.clients[id];
    }
  }
};

// --- PROJECT REPOSITORY ---
export const ProjectRepository = {
  async getById(id: string): Promise<Project | null> {
    try {
      const ref = getDocRef('projects', id);
      if (!ref) {
        const raw = fallbackDb.projects[id];
        return raw ? ProjectMapper.toDomain(raw, id) : null;
      }
      const snapshot = await getDoc(ref);
      if (!snapshot.exists()) return null;
      return ProjectMapper.toDomain(snapshot.data() as Record<string, any>, id);
    } catch (error) {
      console.warn(`[Resilient DB] ProjectRepository.getById falhou, usando backup local:`, error);
      const raw = fallbackDb.projects[id];
      return raw ? ProjectMapper.toDomain(raw, id) : null;
    }
  },

  async save(project: Project): Promise<void> {
    try {
      const data = ProjectMapper.toFirestore(project);
      const ref = getDocRef('projects', project.id);
      if (!ref) {
        fallbackDb.projects[project.id] = data;
        return;
      }
      await setDoc(ref, data);
    } catch (error) {
      console.warn(`[Resilient DB] ProjectRepository.save falhou, usando backup local:`, error);
      fallbackDb.projects[project.id] = ProjectMapper.toFirestore(project);
    }
  },

  async list(): Promise<Project[]> {
    try {
      const col = getCollectionRef('projects');
      if (!col) {
        return Object.entries(fallbackDb.projects).map(([id, raw]) => ProjectMapper.toDomain(raw, id));
      }
      const snapshot = await getDocs(col);
      return snapshot.docs.map(docSnap => ProjectMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id));
    } catch (error) {
      console.warn(`[Resilient DB] ProjectRepository.list falhou, usando backup local:`, error);
      return Object.entries(fallbackDb.projects).map(([id, raw]) => ProjectMapper.toDomain(raw, id));
    }
  },

  async delete(id: string): Promise<void> {
    try {
      const ref = getDocRef('projects', id);
      if (!ref) {
        delete fallbackDb.projects[id];
        return;
      }
      await deleteDoc(ref);
    } catch (error) {
      console.warn(`[Resilient DB] ProjectRepository.delete falhou, usando backup local:`, error);
      delete fallbackDb.projects[id];
    }
  }
};

// --- SERVICE REPOSITORY ---
export const ServiceRepository = {
  async getById(id: string): Promise<Service | null> {
    try {
      const ref = getDocRef('services', id);
      if (!ref) {
        const raw = fallbackDb.services[id];
        return raw ? ServiceMapper.toDomain(raw, id) : null;
      }
      const snapshot = await getDoc(ref);
      if (!snapshot.exists()) return null;
      return ServiceMapper.toDomain(snapshot.data() as Record<string, any>, id);
    } catch (error) {
      console.warn(`[Resilient DB] ServiceRepository.getById falhou, usando backup local:`, error);
      const raw = fallbackDb.services[id];
      return raw ? ServiceMapper.toDomain(raw, id) : null;
    }
  },

  async save(srv: Service): Promise<void> {
    try {
      const data = ServiceMapper.toFirestore(srv);
      const ref = getDocRef('services', srv.id);
      if (!ref) {
        fallbackDb.services[srv.id] = data;
        return;
      }
      await setDoc(ref, data);
    } catch (error) {
      console.warn(`[Resilient DB] ServiceRepository.save falhou, usando backup local:`, error);
      fallbackDb.services[srv.id] = ServiceMapper.toFirestore(srv);
    }
  },

  async listActive(): Promise<Service[]> {
    try {
      const col = getCollectionRef('services');
      if (!col) {
        return Object.entries(fallbackDb.services)
          .filter(([_, s]) => s.active !== false)
          .map(([id, raw]) => ServiceMapper.toDomain(raw, id));
      }
      const q = query(col, where('active', '==', true));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(docSnap => ServiceMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id));
    } catch (error) {
      console.warn(`[Resilient DB] ServiceRepository.listActive falhou, usando backup local:`, error);
      return Object.entries(fallbackDb.services)
        .filter(([_, s]) => s.active !== false)
        .map(([id, raw]) => ServiceMapper.toDomain(raw, id));
    }
  }
};

// --- NOTIFICATION REPOSITORY ---
export const NotificationRepository = {
  async getById(id: string): Promise<Notification | null> {
    try {
      const ref = getDocRef('notifications', id);
      if (!ref) {
        const raw = fallbackDb.notifications[id];
        return raw ? NotificationMapper.toDomain(raw, id) : null;
      }
      const snapshot = await getDoc(ref);
      if (!snapshot.exists()) return null;
      return NotificationMapper.toDomain(snapshot.data() as Record<string, any>, id);
    } catch (error) {
      console.warn(`[Resilient DB] NotificationRepository.getById falhou, usando backup local:`, error);
      const raw = fallbackDb.notifications[id];
      return raw ? NotificationMapper.toDomain(raw, id) : null;
    }
  },

  async save(notif: Notification): Promise<void> {
    try {
      const data = NotificationMapper.toFirestore(notif);
      const ref = getDocRef('notifications', notif.id);
      if (!ref) {
        fallbackDb.notifications[notif.id] = data;
        return;
      }
      await setDoc(ref, data);
    } catch (error) {
      console.warn(`[Resilient DB] NotificationRepository.save falhou, usando backup local:`, error);
      fallbackDb.notifications[notif.id] = NotificationMapper.toFirestore(notif);
    }
  },

  async listForUser(userId: string): Promise<Notification[]> {
    try {
      const col = getCollectionRef('notifications');
      if (!col) {
        return Object.entries(fallbackDb.notifications)
          .filter(([_, n]) => n.userId === userId)
          .map(([id, raw]) => NotificationMapper.toDomain(raw, id));
      }
      const q = query(col, where('userId', '==', userId), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(docSnap => NotificationMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id));
    } catch (error) {
      console.warn(`[Resilient DB] NotificationRepository.listForUser falhou, usando backup local:`, error);
      return Object.entries(fallbackDb.notifications)
        .filter(([_, n]) => n.userId === userId)
        .map(([id, raw]) => NotificationMapper.toDomain(raw, id));
    }
  },

  async markAllAsRead(userId: string): Promise<void> {
    try {
      const notifs = await this.listForUser(userId);
      for (const notif of notifs) {
        if (!notif.isRead) {
          notif.isRead = true;
          await this.save(notif);
        }
      }
    } catch (error) {
      console.warn(`[Resilient DB] NotificationRepository.markAllAsRead falhou, ignorando erro:`, error);
    }
  }
};

// --- FILE REPOSITORY ---
export const FileRepository = {
  async getById(id: string): Promise<File | null> {
    try {
      const ref = getDocRef('files', id);
      if (!ref) {
        const raw = fallbackDb.files[id];
        return raw ? FileMapper.toDomain(raw, id) : null;
      }
      const snapshot = await getDoc(ref);
      if (!snapshot.exists()) return null;
      return FileMapper.toDomain(snapshot.data() as Record<string, any>, id);
    } catch (error) {
      console.warn(`[Resilient DB] FileRepository.getById falhou, usando backup local:`, error);
      const raw = fallbackDb.files[id];
      return raw ? FileMapper.toDomain(raw, id) : null;
    }
  },

  async save(file: File): Promise<void> {
    try {
      const data = FileMapper.toFirestore(file);
      const ref = getDocRef('files', file.id);
      if (!ref) {
        fallbackDb.files[file.id] = data;
        return;
      }
      await setDoc(ref, data);
    } catch (error) {
      console.warn(`[Resilient DB] FileRepository.save falhou, usando backup local:`, error);
      fallbackDb.files[file.id] = FileMapper.toFirestore(file);
    }
  },

  async listByOrder(orderId: string): Promise<File[]> {
    try {
      const col = getCollectionRef('files');
      if (!col) {
        return Object.entries(fallbackDb.files)
          .filter(([_, f]) => f.orderId === orderId)
          .map(([id, raw]) => FileMapper.toDomain(raw, id));
      }
      const q = query(col, where('orderId', '==', orderId));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(docSnap => FileMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id));
    } catch (error) {
      console.warn(`[Resilient DB] FileRepository.listByOrder falhou, usando backup local:`, error);
      return Object.entries(fallbackDb.files)
        .filter(([_, f]) => f.orderId === orderId)
        .map(([id, raw]) => FileMapper.toDomain(raw, id));
    }
  },

  async listByProject(projectId: string): Promise<File[]> {
    try {
      const col = getCollectionRef('files');
      if (!col) {
        return Object.entries(fallbackDb.files)
          .filter(([_, f]) => f.projectId === projectId)
          .map(([id, raw]) => FileMapper.toDomain(raw, id));
      }
      const q = query(col, where('projectId', '==', projectId));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(docSnap => FileMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id));
    } catch (error) {
      console.warn(`[Resilient DB] FileRepository.listByProject falhou, usando backup local:`, error);
      return Object.entries(fallbackDb.files)
        .filter(([_, f]) => f.projectId === projectId)
        .map(([id, raw]) => FileMapper.toDomain(raw, id));
    }
  },

  async delete(id: string): Promise<void> {
    try {
      const ref = getDocRef('files', id);
      if (!ref) {
        delete fallbackDb.files[id];
        return;
      }
      await deleteDoc(ref);
    } catch (error) {
      console.warn(`[Resilient DB] FileRepository.delete falhou, usando backup local:`, error);
      delete fallbackDb.files[id];
    }
  }
};

// --- MESSAGE REPOSITORY ---
export const MessageRepository = {
  async getById(id: string): Promise<Message | null> {
    try {
      const ref = getDocRef('messages', id);
      if (!ref) {
        const raw = fallbackDb.messages[id];
        return raw ? MessageMapper.toDomain(raw, id) : null;
      }
      const snapshot = await getDoc(ref);
      if (!snapshot.exists()) return null;
      return MessageMapper.toDomain(snapshot.data() as Record<string, any>, id);
    } catch (error) {
      console.warn(`[Resilient DB] MessageRepository.getById falhou, usando backup local:`, error);
      const raw = fallbackDb.messages[id];
      return raw ? MessageMapper.toDomain(raw, id) : null;
    }
  },

  async save(msg: Message): Promise<void> {
    try {
      const data = MessageMapper.toFirestore(msg);
      const ref = getDocRef('messages', msg.id);
      if (!ref) {
        fallbackDb.messages[msg.id] = data;
        return;
      }
      await setDoc(ref, data);
    } catch (error) {
      console.warn(`[Resilient DB] MessageRepository.save falhou, usando backup local:`, error);
      fallbackDb.messages[msg.id] = MessageMapper.toFirestore(msg);
    }
  },

  async listChat(userA: string, userB: string): Promise<Message[]> {
    try {
      const col = getCollectionRef('messages');
      if (!col) {
        return Object.entries(fallbackDb.messages)
          .filter(([_, m]) => (m.sender === userA && m.receiver === userB) || (m.sender === userB && m.receiver === userA))
          .map(([id, raw]) => MessageMapper.toDomain(raw, id))
          .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      }
      const snapshot = await getDocs(col);
      return snapshot.docs
        .map(docSnap => MessageMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id))
        .filter(m => (m.sender === userA && m.receiver === userB) || (m.sender === userB && m.receiver === userA))
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    } catch (error) {
      console.warn(`[Resilient DB] MessageRepository.listChat falhou, usando backup local:`, error);
      return Object.entries(fallbackDb.messages)
        .filter(([_, m]) => (m.sender === userA && m.receiver === userB) || (m.sender === userB && m.receiver === userA))
        .map(([id, raw]) => MessageMapper.toDomain(raw, id))
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    }
  },

  async markAsRead(messageIds: string[]): Promise<void> {
    try {
      for (const id of messageIds) {
        const msg = await this.getById(id);
        if (msg && !msg.read) {
          msg.read = true;
          await this.save(msg);
        }
      }
    } catch (error) {
      console.warn(`[Resilient DB] MessageRepository.markAsRead falhou, ignorando erro:`, error);
    }
  }
};

// --- CHAT REPOSITORY ---
export const ChatRepository = {
  async createConversation(orderId: string, clientId: string, adminId: string): Promise<Conversation> {
    const existing = await this.getConversationByOrderId(orderId);
    if (existing) return existing;

    const nowStr = new Date().toISOString();
    const conversation: Conversation = {
      conversationId: orderId,
      type: 'order',
      orderId,
      clientId,
      adminId,
      status: 'active',
      createdAt: nowStr,
      updatedAt: nowStr,
      lastMessage: null,
      lastMessageAt: null,
      lastSenderId: null,
      unreadCountClient: 0,
      unreadCountAdmin: 0,
      isArchived: false,
    };

    try {
      const data = ConversationMapper.toFirestore(conversation);
      const ref = getDocRef('conversations', conversation.conversationId);
      if (!ref) {
        fallbackDb.conversations[conversation.conversationId] = data;
        return conversation;
      }
      await setDoc(ref, data);
      return conversation;
    } catch (error) {
      console.warn(`[Resilient DB] ChatRepository.createConversation falhou, usando backup local:`, error);
      fallbackDb.conversations[conversation.conversationId] = ConversationMapper.toFirestore(conversation);
      return conversation;
    }
  },

  async createSupportConversation(clientId: string, adminId: string): Promise<Conversation> {
    const existing = await this.getSupportConversationByClientId(clientId);
    if (existing) return existing;

    const nowStr = new Date().toISOString();
    const conversationId = `support-${clientId}`;
    const conversation: Conversation = {
      conversationId,
      type: 'support',
      orderId: null,
      clientId,
      adminId,
      status: 'active',
      createdAt: nowStr,
      updatedAt: nowStr,
      lastMessage: null,
      lastMessageAt: null,
      lastSenderId: null,
      unreadCountClient: 0,
      unreadCountAdmin: 0,
      isArchived: false,
    };

    try {
      const data = ConversationMapper.toFirestore(conversation);
      const ref = getDocRef('conversations', conversation.conversationId);
      if (!ref) {
        fallbackDb.conversations[conversation.conversationId] = data;
        return conversation;
      }
      await setDoc(ref, data);
      return conversation;
    } catch (error) {
      console.warn(`[Resilient DB] ChatRepository.createSupportConversation falhou, usando backup local:`, error);
      fallbackDb.conversations[conversation.conversationId] = ConversationMapper.toFirestore(conversation);
      return conversation;
    }
  },

  async getConversationByOrderId(orderId: string): Promise<Conversation | null> {
    try {
      const directRef = getDocRef('conversations', orderId);
      if (!directRef) {
        const found = Object.entries(fallbackDb.conversations)
          .find(([_, raw]) => raw.orderId === orderId);
        return found ? ConversationMapper.toDomain(found[1], found[0]) : null;
      }

      const directSnapshot = await getDoc(directRef);
      if (directSnapshot.exists()) {
        const conversation = ConversationMapper.toDomain(directSnapshot.data() as Record<string, any>, directSnapshot.id);
        return conversation.type === 'order' ? conversation : null;
      }

      const col = getCollectionRef('conversations');
      if (!col) return null;
      const q = query(col, where('orderId', '==', orderId));
      const snapshot = await getDocs(q);
      if (snapshot.empty) return null;
      const firstDoc = snapshot.docs[0];
      return ConversationMapper.toDomain(firstDoc.data() as Record<string, any>, firstDoc.id);
    } catch (error) {
      console.warn(`[Resilient DB] ChatRepository.getConversationByOrderId falhou, usando backup local:`, error);
      const found = Object.entries(fallbackDb.conversations)
        .find(([_, raw]) => raw.orderId === orderId);
      return found ? ConversationMapper.toDomain(found[1], found[0]) : null;
    }
  },

  async getSupportConversationByClientId(clientId: string): Promise<Conversation | null> {
    try {
      const directId = `support-${clientId}`;
      const directRef = getDocRef('conversations', directId);
      if (!directRef) {
        const found = Object.entries(fallbackDb.conversations)
          .find(([_, raw]) => raw.type === 'support' && raw.clientId === clientId);
        return found ? ConversationMapper.toDomain(found[1], found[0]) : null;
      }

      const directSnapshot = await getDoc(directRef);
      if (directSnapshot.exists()) {
        const conversation = ConversationMapper.toDomain(directSnapshot.data() as Record<string, any>, directSnapshot.id);
        return conversation.type === 'support' ? conversation : null;
      }

      const col = getCollectionRef('conversations');
      if (!col) return null;
      const q = query(col, where('type', '==', 'support'), where('clientId', '==', clientId));
      const snapshot = await getDocs(q);
      if (snapshot.empty) return null;
      const firstDoc = snapshot.docs[0];
      return ConversationMapper.toDomain(firstDoc.data() as Record<string, any>, firstDoc.id);
    } catch (error) {
      console.warn(`[Resilient DB] ChatRepository.getSupportConversationByClientId falhou, usando backup local:`, error);
      const found = Object.entries(fallbackDb.conversations)
        .find(([_, raw]) => raw.type === 'support' && raw.clientId === clientId);
      return found ? ConversationMapper.toDomain(found[1], found[0]) : null;
    }
  },

  async getConversationById(conversationId: string): Promise<Conversation | null> {
    try {
      const ref = getDocRef('conversations', conversationId);
      if (!ref) {
        const raw = fallbackDb.conversations[conversationId];
        return raw ? ConversationMapper.toDomain(raw, conversationId) : null;
      }
      const snapshot = await getDoc(ref);
      if (!snapshot.exists()) return null;
      return ConversationMapper.toDomain(snapshot.data() as Record<string, any>, snapshot.id);
    } catch (error) {
      console.warn(`[Resilient DB] ChatRepository.getConversationById falhou, usando backup local:`, error);
      const raw = fallbackDb.conversations[conversationId];
      return raw ? ConversationMapper.toDomain(raw, conversationId) : null;
    }
  },

  async sendMessage(message: ChatMessage): Promise<void> {
    try {
      const data = ChatMessageMapper.toFirestore(message);
      if (!db) {
        fallbackDb.conversation_messages[`${message.conversationId}/${message.messageId}`] = data;
        await this.updateConversationMetadata(message.conversationId, message);
        return;
      }
      const ref = doc(db, 'conversations', message.conversationId, 'messages', message.messageId);
      await setDoc(ref, data);
      await this.updateConversationMetadata(message.conversationId, message);
    } catch (error) {
      console.warn(`[Resilient DB] ChatRepository.sendMessage falhou, usando backup local:`, error);
      fallbackDb.conversation_messages[`${message.conversationId}/${message.messageId}`] = ChatMessageMapper.toFirestore(message);
      await this.updateConversationMetadata(message.conversationId, message);
    }
  },

  async listMessages(conversationId: string): Promise<ChatMessage[]> {
    try {
      if (!db) {
        return Object.entries(fallbackDb.conversation_messages)
          .filter(([key]) => key.startsWith(`${conversationId}/`))
          .map(([key, raw]) => ChatMessageMapper.toDomain(raw, key.split('/')[1]))
          .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      }
      const messagesCol = collection(db, 'conversations', conversationId, 'messages');
      const q = query(messagesCol, orderBy('createdAt', 'asc'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(docSnap => ChatMessageMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id));
    } catch (error) {
      console.warn(`[Resilient DB] ChatRepository.listMessages falhou, usando backup local:`, error);
      return Object.entries(fallbackDb.conversation_messages)
        .filter(([key]) => key.startsWith(`${conversationId}/`))
        .map(([key, raw]) => ChatMessageMapper.toDomain(raw, key.split('/')[1]))
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    }
  },

  async updateConversationMetadata(conversationId: string, message: ChatMessage): Promise<void> {
    const existing = await this.getConversationById(conversationId);
    if (!existing) return;

    const updated: Conversation = {
      ...existing,
      lastMessage: message.text,
      lastMessageAt: message.createdAt,
      lastSenderId: message.senderId,
      updatedAt: message.createdAt,
      unreadCountClient: message.senderType === 'admin'
        ? existing.unreadCountClient + 1
        : existing.unreadCountClient,
      unreadCountAdmin: message.senderType === 'client'
        ? existing.unreadCountAdmin + 1
        : existing.unreadCountAdmin,
    };

    try {
      const data = ConversationMapper.toFirestore(updated);
      const ref = getDocRef('conversations', conversationId);
      if (!ref) {
        fallbackDb.conversations[conversationId] = data;
        return;
      }
      await setDoc(ref, data, { merge: true });
    } catch (error) {
      console.warn(`[Resilient DB] ChatRepository.updateConversationMetadata falhou, usando backup local:`, error);
      fallbackDb.conversations[conversationId] = ConversationMapper.toFirestore(updated);
    }
  },

  listenToConversation(
    conversationId: string,
    onNext: (conversation: Conversation | null) => void,
    onError?: (error: Error) => void
  ): Unsubscribe {
    const ref = getDocRef('conversations', conversationId);
    if (!ref) {
      const raw = fallbackDb.conversations[conversationId];
      onNext(raw ? ConversationMapper.toDomain(raw, conversationId) : null);
      return () => undefined;
    }
    return onSnapshot(
      ref,
      snapshot => onNext(snapshot.exists() ? ConversationMapper.toDomain(snapshot.data() as Record<string, any>, snapshot.id) : null),
      error => onError?.(error)
    );
  },

  listenToMessages(
    conversationId: string,
    onNext: (messages: ChatMessage[]) => void,
    onError?: (error: Error) => void
  ): Unsubscribe {
    if (!db) {
      const messages = Object.entries(fallbackDb.conversation_messages)
        .filter(([key]) => key.startsWith(`${conversationId}/`))
        .map(([key, raw]) => ChatMessageMapper.toDomain(raw, key.split('/')[1]))
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      onNext(messages);
      return () => undefined;
    }
    const messagesCol = collection(db, 'conversations', conversationId, 'messages');
    const q = query(messagesCol, orderBy('createdAt', 'asc'));
    return onSnapshot(
      q,
      snapshot => onNext(snapshot.docs.map(docSnap => ChatMessageMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id))),
      error => onError?.(error)
    );
  }
};

// --- SITE CONTENT REPOSITORY ---
export const SiteContentRepository = {
  async getById(id: string): Promise<SiteContent | null> {
    try {
      const ref = getDocRef('site_content', id);
      if (!ref) {
        const raw = fallbackDb.site_content[id];
        return raw ? SiteContentMapper.toDomain(raw, id) : null;
      }
      const snapshot = await getDoc(ref);
      if (!snapshot.exists()) return null;
      return SiteContentMapper.toDomain(snapshot.data() as Record<string, any>, id);
    } catch (error) {
      console.warn(`[Resilient DB] SiteContentRepository.getById falhou, usando backup local:`, error);
      const raw = fallbackDb.site_content[id];
      return raw ? SiteContentMapper.toDomain(raw, id) : null;
    }
  },

  async save(content: SiteContent): Promise<void> {
    try {
      const data = SiteContentMapper.toFirestore(content);
      const ref = getDocRef('site_content', content.id);
      if (!ref) {
        fallbackDb.site_content[content.id] = data;
        return;
      }
      await setDoc(ref, data);
    } catch (error) {
      console.warn(`[Resilient DB] SiteContentRepository.save falhou, usando backup local:`, error);
      fallbackDb.site_content[content.id] = SiteContentMapper.toFirestore(content);
    }
  },

  async list(): Promise<SiteContent[]> {
    try {
      const col = getCollectionRef('site_content');
      if (!col) {
        return Object.entries(fallbackDb.site_content)
          .map(([id, raw]) => SiteContentMapper.toDomain(raw, id));
      }
      const snapshot = await getDocs(col);
      return snapshot.docs.map(docSnap =>
        SiteContentMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id)
      );
    } catch (error) {
      console.warn(`[Resilient DB] SiteContentRepository.list falhou, usando backup local:`, error);
      return Object.entries(fallbackDb.site_content)
        .map(([id, raw]) => SiteContentMapper.toDomain(raw, id));
    }
  }
};

// --- FINANCIAL SETTINGS REPOSITORY ---
export const FinancialSettingsRepository = {
  async get(): Promise<FinancialSettings | null> {
    try {
      const ref = getDocRef('financial_settings', 'default');
      if (!ref) {
        const raw = fallbackDb.financial_settings['default'];
        return raw ? FinancialSettingsMapper.toDomain(raw, 'default') : null;
      }
      const snapshot = await getDoc(ref);
      if (!snapshot.exists()) return null;
      return FinancialSettingsMapper.toDomain(snapshot.data() as Record<string, any>, 'default');
    } catch (error) {
      console.warn(`[Resilient DB] FinancialSettingsRepository.get falhou, usando backup local:`, error);
      const raw = fallbackDb.financial_settings['default'];
      return raw ? FinancialSettingsMapper.toDomain(raw, 'default') : null;
    }
  },

  async save(settings: FinancialSettings): Promise<void> {
    try {
      const data = FinancialSettingsMapper.toFirestore(settings);
      const ref = getDocRef('financial_settings', 'default');
      if (!ref) {
        fallbackDb.financial_settings['default'] = data;
        return;
      }
      await setDoc(ref, data);
    } catch (error) {
      console.warn(`[Resilient DB] FinancialSettingsRepository.save falhou, usando backup local:`, error);
      fallbackDb.financial_settings['default'] = FinancialSettingsMapper.toFirestore(settings);
    }
  },

  async update(settings: Partial<FinancialSettings>): Promise<void> {
    const existing = await this.get();
    const merged: FinancialSettings = {
      id: 'default',
      receiverName: '',
      bank: '',
      pixKeyType: 'random',
      pixKey: '',
      paymentMessage: '',
      paymentObservations: '',
      ...existing,
      ...settings,
      updatedAt: new Date().toISOString(),
    };
    await this.save(merged);
  }
};

// --- SETTINGS REPOSITORY ---
export const SettingsRepository = {
  async getById(id: string): Promise<Settings | null> {
    try {
      const ref = getDocRef('settings', id);
      if (!ref) {
        const raw = fallbackDb.settings[id];
        return raw ? SettingsMapper.toDomain(raw, id) : null;
      }
      const snapshot = await getDoc(ref);
      if (!snapshot.exists()) return null;
      return SettingsMapper.toDomain(snapshot.data() as Record<string, any>, id);
    } catch (error) {
      console.warn(`[Resilient DB] SettingsRepository.getById falhou, usando backup local:`, error);
      const raw = fallbackDb.settings[id];
      return raw ? SettingsMapper.toDomain(raw, id) : null;
    }
  },

  async save(setts: Settings): Promise<void> {
    try {
      const data = SettingsMapper.toFirestore(setts);
      const ref = getDocRef('settings', setts.id);
      if (!ref) {
        fallbackDb.settings[setts.id] = data;
        return;
      }
      await setDoc(ref, data);
    } catch (error) {
      console.warn(`[Resilient DB] SettingsRepository.save falhou, usando backup local:`, error);
      fallbackDb.settings[setts.id] = SettingsMapper.toFirestore(setts);
    }
  }
};

// --- AUDIT REPOSITORY ---
export const AuditRepository = {
  async getById(id: string): Promise<AuditLog | null> {
    try {
      const ref = getDocRef('audit_logs', id);
      if (!ref) {
        const raw = fallbackDb.audit_logs[id];
        return raw ? AuditLogMapper.toDomain(raw, id) : null;
      }
      const snapshot = await getDoc(ref);
      if (!snapshot.exists()) return null;
      return AuditLogMapper.toDomain(snapshot.data() as Record<string, any>, id);
    } catch (error) {
      console.warn(`[Resilient DB] AuditRepository.getById falhou, usando backup local:`, error);
      const raw = fallbackDb.audit_logs[id];
      return raw ? AuditLogMapper.toDomain(raw, id) : null;
    }
  },

  async save(log: AuditLog): Promise<void> {
    try {
      const data = AuditLogMapper.toFirestore(log);
      const ref = getDocRef('audit_logs', log.id);
      if (!ref) {
        fallbackDb.audit_logs[log.id] = data;
        return;
      }
      await setDoc(ref, data);
    } catch (error) {
      console.warn(`[Resilient DB] AuditRepository.save falhou, usando backup local:`, error);
      fallbackDb.audit_logs[log.id] = AuditLogMapper.toFirestore(log);
    }
  },

  async list(): Promise<AuditLog[]> {
    try {
      const col = getCollectionRef('audit_logs');
      if (!col) {
        return Object.entries(fallbackDb.audit_logs)
          .map(([id, raw]) => AuditLogMapper.toDomain(raw, id))
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      }
      const snapshot = await getDocs(col);
      return snapshot.docs
        .map(docSnap => AuditLogMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (error) {
      console.warn(`[Resilient DB] AuditRepository.list falhou, usando backup local:`, error);
      return Object.entries(fallbackDb.audit_logs)
        .map(([id, raw]) => AuditLogMapper.toDomain(raw, id))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
  }
};

// --- ORDER REPOSITORY ---
export const OrderRepository = {
  async getById(id: string): Promise<Order | null> {
    try {
      const ref = getDocRef('orders', id);
      if (!ref) {
        const raw = fallbackDb.orders[id];
        return raw ? OrderMapper.toDomain(raw, id) : null;
      }
      const snapshot = await getDoc(ref);
      if (!snapshot.exists()) return null;
      return OrderMapper.toDomain(snapshot.data() as Record<string, any>, id);
    } catch (error) {
      console.warn(`[Resilient DB] OrderRepository.getById falhou, usando backup local:`, error);
      const raw = fallbackDb.orders[id];
      return raw ? OrderMapper.toDomain(raw, id) : null;
    }
  },

async save(order: Order): Promise<void> {
  try {
    const data = OrderMapper.toFirestore(order);
    const ref = getDocRef('orders', order.id);
    if (!ref) {
      // In development we allow fallback, but in production this should never happen.
      if (process.env.NODE_ENV !== 'production') {
        fallbackDb.orders[order.id] = data;
        return;
      }
      throw new Error('Firestore document reference not found');
    }
    await setDoc(ref, data, { merge: true });
  } catch (error) {
    // Log the error loudly and re‑throw so callers can handle it.
    console.error(`[Resilient DB] OrderRepository.save falhou, usando backup local:`, error);
    if (process.env.NODE_ENV !== 'production') {
      // Preserve previous fallback behaviour for non‑production environments.
      fallbackDb.orders[order.id] = OrderMapper.toFirestore(order);
    }
    throw error;
  }
},

  async list(userProfile?: User | null): Promise<Order[]> {
    try {
      const col = getCollectionRef('orders');
      if (!col) {
        return Object.entries(fallbackDb.orders).map(([id, raw]) => OrderMapper.toDomain(raw, id));
      }

      let activeUser: User | null = userProfile || null;
      if (!activeUser) {
        const currentUser = auth?.currentUser;
        if (currentUser) {
          activeUser = await UserRepository.getById(currentUser.uid);
        }
      }

      if (!activeUser) {
        return [];
      }

      const role = activeUser.role;
      const uid = activeUser.id;
      const email = activeUser.email || '';

      // --- SECURITY AUDIT: RBAC & QUERY ENFORCER COMPLIANCE ---
      // We explicitly audit that non-privileged roles (clients & technicians) NEVER execute blanket collection reads.
      // They are strictly filtered using query() and where() clauses matching request.auth.uid or email, 
      // ensuring compliance with the Firestore security rules.
      
      if (role === 'admin' || role === 'manager') {
        // Admins and managers have global visibility permissions under RBAC (isManager() in firestore.rules), 
        // allowing them to list all documents securely without filtering constraints.
        const snapshot = await getDocs(col);
        return snapshot.docs.map(docSnap => OrderMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id));
      }

      if (role === 'technician') {
        // Technicians are strictly restricted to orders where they are assigned (technicianId) or responsible (responsible.id)
        const q1 = query(col, where('technicianId', '==', uid));
        const q2 = query(col, where('responsible.id', '==', uid));

        const [snap1, snap2] = await Promise.all([getDocs(q1), getDocs(q2)]);
        const mergedMap = new Map<string, Order>();

        if (snap1) {
          snap1.docs.forEach(docSnap => {
            mergedMap.set(docSnap.id, OrderMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id));
          });
        }
        if (snap2) {
          snap2.docs.forEach(docSnap => {
            mergedMap.set(docSnap.id, OrderMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id));
          });
        }

        return Array.from(mergedMap.values());
      }

      if (role === 'client') {
        // Clients are strictly restricted to their own orders (clientId, userId, or clientEmail matching auth.email)
        const q1 = query(col, where('clientId', '==', uid));
        const q2 = query(col, where('userId', '==', uid));

        const [snap1, snap2] = await Promise.all([getDocs(q1), getDocs(q2)]);
        const mergedMap = new Map<string, Order>();

        if (snap1) {
          snap1.docs.forEach(docSnap => {
            mergedMap.set(docSnap.id, OrderMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id));
          });
        }
        if (snap2) {
          snap2.docs.forEach(docSnap => {
            mergedMap.set(docSnap.id, OrderMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id));
          });
        }

        if (email) {
          const q3 = query(col, where('clientEmail', '==', email));
          const snap3 = await getDocs(q3);
          if (snap3) {
            snap3.docs.forEach(docSnap => {
              mergedMap.set(docSnap.id, OrderMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id));
            });
          }

          const q4 = query(col, where('clientEmail', '==', email.toLowerCase()));
          const snap4 = await getDocs(q4);
          if (snap4) {
            snap4.docs.forEach(docSnap => {
              mergedMap.set(docSnap.id, OrderMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id));
            });
          }
        }

        return Array.from(mergedMap.values());
      }

      return [];
    } catch (error) {
      console.warn(`[Resilient DB] OrderRepository.list falhou, usando backup local:`, error);
      return Object.entries(fallbackDb.orders).map(([id, raw]) => OrderMapper.toDomain(raw, id));
    }
  },

  async delete(id: string): Promise<void> {
    try {
      const ref = getDocRef('orders', id);
      if (!ref) {
        delete fallbackDb.orders[id];
        return;
      }
      await deleteDoc(ref);
    } catch (error) {
      console.warn(`[Resilient DB] OrderRepository.delete falhou, usando backup local:`, error);
      delete fallbackDb.orders[id];
    }
  }
};
