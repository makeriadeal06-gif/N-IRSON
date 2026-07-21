import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../hooks/useAuth';
import {
  LayoutDashboard, ClipboardList, Users, Wrench, Package, Coins, BarChart3, Settings, Menu,
  Search, Bell, Plus, ChevronDown, Calendar, Smartphone, Laptop, BatteryCharging, Cpu, Wind, Terminal,
  ArrowRight, ArrowLeft, Filter, Edit, Trash2, Download, AlertTriangle, CheckCircle2, MessageSquare, RefreshCw, X, User, Star,
  Send, Shield, Zap, Circle, Check, ChevronRight, FileText, Lock, Volume2, LogOut, Clock, Minus,
  Infinity, ChevronUp, XCircle, Activity, Mail, Phone, MapPin, TrendingUp, DollarSign, MoreVertical, CreditCard
} from 'lucide-react';
import { AppView, ServiceOrder, Client } from '../types';
import { SERVICE_ORDERS, TIMELINE_ACTIVITIES } from '../utils/mockData';
import TechCircuit from '../components/TechCircuit';
import PortalOrderDetail from '../components/portal/PortalOrderDetail';
import LocalPaymentsDashboard from '../components/portal/LocalPaymentsDashboard';
import BentoCard from '../components/ui/bento-card';
import { AnimatedCard, CardBody, CardTitle, CardDescription, CardVisual, Visual3 } from '../components/AnimatedTelemetryCard';
import { orderService } from '../services/orderService';
import { notificationService } from '../services/notificationService';
import { clientService } from '../services/clientService';
import { UserRepository } from '../repositories';
import { emailNotificationService } from '../services/emailNotificationService';
import DeleteConfirmationModal from '../components/DeleteConfirmationModal';
import InstitutionalContentSettings from '../components/admin/InstitutionalContentSettings';

import { db } from '../services/firebase';
import { collection, query, onSnapshot, doc, setDoc, deleteDoc, where, updateDoc } from 'firebase/firestore';
import { cloudinaryService } from '../services/cloudinary';
import { FileType } from '../enums';
import { generateFileId, formatOrderId } from '../utils/idGenerator';
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell, LineChart, Line
} from 'recharts';

interface DashboardProps {
  currentView: AppView;
  onViewChange: (view: AppView) => void;
}

// Defining Message interfaces for the chat protocol
interface ChatMessage {
  id: string;
  sender: 'operator' | 'peer';
  text: string;
  time: string;
  attachment?: {
    name: string;
    size: string;
    type: string;
    version?: number;
  };
}

interface ChatThread {
  id: string;
  name: string;
  role: string;
  subtext: string;
  avatar: string;
  messages: ChatMessage[];
  status: 'active' | 'offline';
}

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

export default function Dashboard({ currentView, onViewChange }: DashboardProps) {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role === 'manager';

  // Budget Modal States
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [budgetOrderId, setBudgetOrderId] = useState<string | null>(null);
  const [budgetDescription, setBudgetDescription] = useState('');
  const [budgetItems, setBudgetItems] = useState<{ description: string; price: number }[]>([]);
  const [newItemDescription, setNewItemDescription] = useState('');
  const [newItemPrice, setNewItemPrice] = useState<number | ''>('');
  const [budgetPixKey, setBudgetPixKey] = useState('operacoes@noirson.com');
  const [isSubmittingBudget, setIsSubmittingBudget] = useState(false);

  // Real-time UTC Clock State
  const [utcTime, setUtcTime] = useState<string>('');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const hours = String(now.getUTCHours()).padStart(2, '0');
      const minutes = String(now.getUTCMinutes()).padStart(2, '0');
      const seconds = String(now.getUTCSeconds()).padStart(2, '0');
      setUtcTime(`${hours}:${minutes}:${seconds} UTC`);
    };

    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  const [activeTab, setActiveTab] = useState<'dashboard' | 'clients' | 'orders' | 'projects' | 'files' | 'reports' | 'users' | 'configuracoes' | 'new-request' | 'analytics' | 'messaging' | 'estoque' | 'financeiro'>('dashboard');
  const [financeSubTab, setFinanceSubTab] = useState<'geral' | 'local'>('geral');
  const [sidebarMinimized, setSidebarMinimized] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [hoveredAtividade, setHoveredAtividade] = useState(false);

  // Reusable Delete Confirmation Modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteTitle, setDeleteTitle] = useState('');
  const [deleteMessage, setDeleteMessage] = useState('');
  const [deleteItemName, setDeleteItemName] = useState('');
  const [deleteAction, setDeleteAction] = useState<(() => void) | null>(null);
  const [hoveredDesempenho, setHoveredDesempenho] = useState(false);
  const [hoveredCard, setHoveredCard] = useState<number | null>(null);
  const [demandPeriod, setDemandPeriod] = useState<string>("7d");
  const [reportsPeriod, setReportsPeriod] = useState<string>("30d");

  const [terminalLogs, setTerminalLogs] = useState<string[]>([
    '// SYSTEM_CORE: ESTABLISHING NETWORK SECURE LAYER...',
    '// [SYS.OPR_01]: SECURITY TOKEN AUTHENTICATED [LEVEL 4 CLEARANCE]',
    '// [NODE_EAST_01]: SYNCING CLUSTER REPOSITORIES (LATENCY: 12ms)',
    '// [DATABASE]: CLUSTER FIRESTORE ACCESS INITIATED',
  ]);

  useEffect(() => {
    if (activeTab !== 'dashboard') return;
    const logPool = [
      '// [DIAGNOSTICS]: scanning local nodes for component-level anomalies...',
      '// [TELEMETRY]: core region temperature: 38.2°C [STABLE]',
      '// [SECURE_COMMS]: encrypted terminal handshake verified with Dr. Elias Vance',
      '// [PIPELINE]: building production-ready bundle // target: CLOUD RUN',
      '// [DATABASE]: queried auth.uid / matching RBAC firestore policies',
      '// [NODE_EAST_01]: memory footprint optimized. garbage collector nominal',
      '// [SYS_OPR_01]: rotated active cryptographic key blocks',
      '// [HARDWARE]: checking TrueTone frequency parameters on calibration units',
      '// [AUTOMATION]: robotic arm stepper angles within tolerance (+/- 0.02°)',
    ];

    const interval = setInterval(() => {
      const randomLine = logPool[Math.floor(Math.random() * logPool.length)];
      const timestamp = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setTerminalLogs(prev => [...prev.slice(-10), `// [${timestamp}] ${randomLine.replace('// ', '')}`]);
    }, 4500);

    return () => clearInterval(interval);
  }, [activeTab]);

  // activeTab controls the visible section in our high-tech dashboard
  // Support views mapped to original options for full backwards capability:
  // 'dashboard' -> Active Operations (Image 1, 2)
  // 'projects' -> Active Dimensions (Image 8)
  // 'messaging' -> Secure Comms Protocol (Image 6)
  // 'files' -> Capabilties / Blueprints Cabinet
  // 'estoque' -> Parts & Inventory Control
  // 'financeiro' -> Financial Summary / Auditing
  // 'configuracoes' -> System Profile (Image 9)
  // 'new-request' -> Engineering Category select flow (Image 10)
  const [adminSubTab, setAdminSubTab] = useState<'overview' | 'clients' | 'ledger'>('overview');
  const [clientSearchTerm, setClientSearchTerm] = useState('');
  const [clientStatusFilter, setClientStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [orderPriorityFilter, setOrderPriorityFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');

  const [showAddClientForm, setShowAddClientForm] = useState(false);
  const [newClientInput, setNewClientInput] = useState({
    name: '',
    companyName: '',
    cnpj: '',
    email: '',
    phone: '',
    status: 'active' as 'active' | 'inactive'
  });

  // Core Data State
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [clientsList, setClientsList] = useState<Client[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [orderFilter, setOrderFilter] = useState<'all' | 'execucao' | 'analise' | 'concluido' | 'impedido' | 'aguardando_pagamento'>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [expandedOSId, setExpandedOSId] = useState<string | null>(null);
  const [selectedAdminOSId, setSelectedAdminOSId] = useState<string | null>(null);
  const [visibleOrdersCount, setVisibleOrdersCount] = useState<number>(6);

  // Sync live database data on load
  useEffect(() => {
    async function syncData() {
      try {
        setIsLoading(true);
        const [dbOrders, dbClients] = await Promise.all([
          orderService.listOrders(user),
          clientService.listClients(user)
        ]);
        setOrders((dbOrders || []) as any);
        setClientsList(dbClients || []);
      } catch (error) {
        console.error('Falha ao sincronizar dados com o Firebase:', error);
        triggerToast('Sincronização offline ativada para contingência.');
      } finally {
        setIsLoading(false);
      }
    }
    syncData();
  }, []);

  // Real-time Firestore synchronization for Orders, Stock/Inventory and Messages
  useEffect(() => {
    if (!db || !user) return;

    // Helper to map order document snap to Order object
    const mapDocToOrder = (docSnap: any) => {
      const raw = docSnap.data();
      return {
        id: docSnap.id,
        project: raw.project || '',
        projectId: raw.projectId || '',
        client: raw.client || '',
        clientId: raw.clientId || '',
        status: raw.status || 'execucao',
        priority: raw.priority || 'medium',
        limitDate: mapDateToString(raw.limitDate),
        startDate: mapDateToString(raw.startDate),
        lastUpdate: mapDateToString(raw.lastUpdate),
        progress: raw.progress || 0,
        description: raw.description || '',
        responsible: raw.responsible || null,
        files: raw.files || [],
        steps: Array.isArray(raw.steps)
          ? raw.steps.map((s: any) => ({
            label: s.label || '',
            date: s.date ? mapDateToString(s.date) : '',
            status: s.status || 'pending',
          }))
          : [],
        timeline: Array.isArray(raw.timeline)
          ? raw.timeline.map((t: any) => ({
            id: t.id || '',
            status: t.status || 'execucao',
            message: t.message || '',
            createdAt: mapDateToString(t.createdAt),
            createdBy: t.createdBy || '',
            internal: !!t.internal,
            attachments: Array.isArray(t.attachments) ? t.attachments : [],
          }))
          : [],
        createdAt: mapDateToString(raw.createdAt || raw.startDate),
        budgetValue: typeof raw.budgetValue === 'number' ? raw.budgetValue : undefined,
        budgetDescription: raw.budgetDescription || undefined,
        budgetItems: raw.budgetItems || undefined,
        clientEmail: raw.clientEmail || undefined,
        paymentMethod: raw.paymentMethod || undefined,
        localMethod: raw.localMethod || undefined,
        localInstallments: typeof raw.localInstallments === 'number' ? raw.localInstallments : undefined,
        localPaymentStatus: raw.localPaymentStatus || undefined,
      };
    };

    // Helper to map message document snap to Message object
    const mapDocToMessage = (docSnap: any) => {
      const raw = docSnap.data();
      return {
        id: docSnap.id,
        sender: raw.sender || '',
        receiver: raw.receiver || '',
        message: raw.message || '',
        createdAt: mapDateToString(raw.createdAt),
        read: raw.read || false,
        type: raw.type || 'text'
      };
    };

    // Active unsubscription handlers list to dispose on unmount
    const unsubscribes: (() => void)[] = [];

    // A. Sync Orders based on Role
    const ordersResults: Record<string, any[]> = {};
    const updateOrdersState = () => {
      const mergedMap = new Map<string, any>();
      Object.entries(ordersResults).forEach(([_, docList]) => {
        docList.forEach(d => mergedMap.set(d.id, d));
      });
      setOrders(Array.from(mergedMap.values()));
    };

    const handleOrdersSnapshot = (queryKey: string, snapshot: any) => {
      if (!snapshot.empty) {
        ordersResults[queryKey] = snapshot.docs.map((d: any) => mapDocToOrder(d));
      } else {
        ordersResults[queryKey] = [];
      }
      updateOrdersState();
    };

    if (user.role === 'admin' || user.role === 'manager') {
      const u = onSnapshot(collection(db, 'orders'), (snapshot) => {
        handleOrdersSnapshot('global', snapshot);
      }, (error) => {
        console.error("Live orders sync failed:", error);
      });
      unsubscribes.push(u);
    } else if (user.role === 'technician') {
      const q1 = query(collection(db, 'orders'), where('technicianId', '==', user.id));
      const q2 = query(collection(db, 'orders'), where('responsible.id', '==', user.id));

      const u1 = onSnapshot(q1, (snapshot) => handleOrdersSnapshot('techId', snapshot), (error) => console.error("Tech orders sync failed q1:", error));
      const u2 = onSnapshot(q2, (snapshot) => handleOrdersSnapshot('respId', snapshot), (error) => console.error("Tech orders sync failed q2:", error));
      unsubscribes.push(u1, u2);
    } else if (user.role === 'client') {
      const q1 = query(collection(db, 'orders'), where('clientId', '==', user.id));
      const q2 = query(collection(db, 'orders'), where('userId', '==', user.id));

      const u1 = onSnapshot(q1, (snapshot) => handleOrdersSnapshot('clientId', snapshot), (error) => console.error("Client orders sync failed q1:", error));
      const u2 = onSnapshot(q2, (snapshot) => handleOrdersSnapshot('userId', snapshot), (error) => console.error("Client orders sync failed q2:", error));
      unsubscribes.push(u1, u2);

      if (user.email) {
        const q3 = query(collection(db, 'orders'), where('clientEmail', '==', user.email));
        const q4 = query(collection(db, 'orders'), where('clientEmail', '==', user.email.toLowerCase()));

        const u3 = onSnapshot(q3, (snapshot) => handleOrdersSnapshot('email', snapshot), (error) => console.error("Client orders sync failed q3:", error));
        const u4 = onSnapshot(q4, (snapshot) => handleOrdersSnapshot('emailLower', snapshot), (error) => console.error("Client orders sync failed q4:", error));
        unsubscribes.push(u3, u4);
      }
    }

    // B. Sync Stock / Inventory Items in real-time (Only Manager/Admin/Technician)
    if (user.role === 'admin' || user.role === 'manager' || user.role === 'technician') {
      const unsubStock = onSnapshot(collection(db, 'inventory'), (snapshot) => {
        if (!snapshot.empty) {
          const liveStock = snapshot.docs.map(docSnap => {
            const raw = docSnap.data();
            return {
              id: docSnap.id,
              name: raw.name || '',
              category: raw.category || 'Outros',
              qty: raw.qty || 0,
              minQty: raw.minQty || 5,
              location: raw.location || 'Gave-05',
              price: raw.price || 'Sob Consulta',
              statusOverride: raw.statusOverride || null
            };
          });
          setStockItems(liveStock);
        } else {
          setStockItems([]);
        }
      }, (error) => {
        console.error("Live stock sync failed:", error);
      });
      unsubscribes.push(unsubStock);

      const unsubStockLogs = onSnapshot(collection(db, 'inventory_logs'), (snapshot) => {
        if (!snapshot.empty) {
          const logs = snapshot.docs.map(docSnap => {
            const raw = docSnap.data();
            return {
              id: docSnap.id,
              userName: raw.userName || 'Sistema',
              itemName: raw.itemName || '',
              actionType: raw.actionType || 'update',
              difference: raw.difference || 0,
              prevQty: raw.prevQty || 0,
              nextQty: raw.nextQty || 0,
              timestamp: mapDateToString(raw.timestamp)
            };
          }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
          setInventoryLogs(logs);
        } else {
          setInventoryLogs([]);
        }
      }, (error) => {
        console.error("Live inventory logs sync failed:", error);
      });
      unsubscribes.push(unsubStockLogs);
    } else {
      setStockItems([]);
      setInventoryLogs([]);
    }

    // C. Sync Chat Messages in real-time based on role to avoid read permission errors
    const messagesResults: Record<string, any[]> = {};
    const updateMessagesState = () => {
      const mergedMap = new Map<string, any>();
      Object.entries(messagesResults).forEach(([_, docList]) => {
        docList.forEach(d => mergedMap.set(d.id, d));
      });
      const allMsgs = Array.from(mergedMap.values()).sort((a, b) => {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      });

      setThreads(prevThreads => {
        return prevThreads.map(thread => {
          const realMsgs = allMsgs
            .filter(m =>
              (m.sender === thread.id && (m.receiver === (user?.id || 'admin_user_id') || m.receiver === 'admin_user_id')) ||
              ((m.sender === (user?.id || 'admin_user_id') || m.sender === 'admin_user_id') && m.receiver === thread.id)
            )
            .map(m => {
              const isOperator = m.sender === (user?.id || 'admin_user_id') || m.sender === 'admin_user_id';
              return {
                id: m.id,
                sender: (isOperator ? 'operator' : 'peer') as 'operator' | 'peer',
                text: m.message,
                time: m.createdAt
                  ? new Date(m.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
                  : 'Agora'
              };
            });

          const hasRealMsgs = realMsgs.length > 0;
          const updatedMessages = hasRealMsgs ? realMsgs : thread.messages;

          return {
            ...thread,
            messages: updatedMessages,
            subtext: updatedMessages.length > 0 ? updatedMessages[updatedMessages.length - 1].text : thread.subtext
          };
        });
      });
    };

    const handleMessagesSnapshot = (queryKey: string, snapshot: any) => {
      if (!snapshot.empty) {
        messagesResults[queryKey] = snapshot.docs.map((d: any) => mapDocToMessage(d));
      } else {
        messagesResults[queryKey] = [];
      }
      updateMessagesState();
    };

    if (user.role === 'admin' || user.role === 'manager') {
      const unsubMessages = onSnapshot(collection(db, 'messages'), (snapshot) => {
        handleMessagesSnapshot('global', snapshot);
      }, (error) => {
        console.error("Live global messages sync failed:", error);
      });
      unsubscribes.push(unsubMessages);
    } else {
      const q1 = query(collection(db, 'messages'), where('sender', '==', user.id));
      const q2 = query(collection(db, 'messages'), where('receiver', '==', user.id));
      const q3 = query(collection(db, 'messages'), where('receiver', '==', 'broadcast'));

      const u1 = onSnapshot(q1, (snapshot) => handleMessagesSnapshot('sender', snapshot), (error) => console.error("Messages sync q1 failed:", error));
      const u2 = onSnapshot(q2, (snapshot) => handleMessagesSnapshot('receiver', snapshot), (error) => console.error("Messages sync q2 failed:", error));
      const u3 = onSnapshot(q3, (snapshot) => handleMessagesSnapshot('broadcast', snapshot), (error) => console.error("Messages sync q3 failed:", error));
      unsubscribes.push(u1, u2, u3);
    }

    // D. Sync Client Users in real-time (Only Manager/Admin is allowed to read full users list)
    if (user.role === 'admin' || user.role === 'manager') {
      const unsubUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
        if (snapshot.empty) {
          setUsersList([]);
          setThreads([]);
          return;
        }
        const rawUsers = snapshot.docs.map(docSnap => {
          const raw = docSnap.data();
          return {
            id: docSnap.id,
            name: raw.name || 'Sem nome',
            email: raw.email || '',
            role: raw.role || 'client',
            technicalArea: raw.technicalArea || '',
            company: raw.company || 'Cliente Corporativo',
            photoURL: raw.photoURL || '',
            avatar: raw.photoURL || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E",
            status: 'Online'
          };
        });

        // Update usersList tab
        setUsersList(rawUsers);

        // Update messaging threads list with client users
        const clientUsers = rawUsers.filter(u => u.role?.toLowerCase() === 'client' || u.role?.toLowerCase() === 'cliente');
        setThreads(prev => {
          const updated = [...prev];
          clientUsers.forEach(u => {
            const idx = updated.findIndex(t => t.id === u.id);
            if (idx === -1) {
              updated.push({
                id: u.id,
                name: u.name,
                role: u.company || 'Cliente Corporativo',
                subtext: 'Nenhuma mensagem registrada.',
                avatar: u.photoURL || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E",
                status: 'active',
                messages: []
              });
            } else {
              updated[idx] = {
                ...updated[idx],
                name: u.name,
                role: u.company || updated[idx].role,
                avatar: u.photoURL || updated[idx].avatar
              };
            }
          });
          return updated;
        });
      }, (error) => {
        console.error("Live sync failed for users in dashboard:", error);
      });
      unsubscribes.push(unsubUsers);
    } else {
      setUsersList([]);
    }

    // E. Sync Notifications in Real-time from Firestore
    const unsubNotifications = onSnapshot(collection(db, 'notifications'), (snapshot) => {
      if (snapshot.empty) {
        setNotifications([]);
        return;
      }
      const list = snapshot.docs
        .map(docSnap => {
          const raw = docSnap.data();
          return {
            id: docSnap.id,
            userId: raw.userId || '',
            title: raw.title || '',
            desc: raw.message || '',
            type: raw.type || 'info',
            unread: !raw.isRead,
            time: raw.createdAt ? new Date(raw.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : 'Recente',
            createdAt: raw.createdAt || '',
          };
        })
        .filter(n => {
          if (user.role === 'admin' || user.role === 'manager') {
            return n.userId === user.id || n.userId === 'admin' || n.userId === 'makeriadeal06@gmail.com' || n.userId === '';
          }
          return n.userId === user.id;
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      setNotifications(list);
    }, (error) => {
      console.error("Live notifications sync failed:", error);
    });
    unsubscribes.push(unsubNotifications);

    return () => {
      unsubscribes.forEach(unsub => unsub());
    };
  }, [user]);

  // Dynamically add real clients from Firestore to Chat Threads list
  useEffect(() => {
    if (clientsList.length === 0) return;

    setThreads(prev => {
      const updated = [...prev];
      clientsList.forEach(c => {
        const exists = updated.some(t => t.name.toLowerCase() === c.name.toLowerCase() || t.id === c.id);
        if (!exists) {
          updated.push({
            id: c.id || `cli-${Date.now()}`,
            name: c.name,
            role: c.companyName || 'Cliente Corporativo',
            subtext: 'Nenhuma mensagem registrada.',
            avatar: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E",
            status: 'active',
            messages: []
          });
        }
      });
      return updated;
    });
  }, [clientsList]);

  // High-Tech Toast State
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Notification lists state
  const [notifications, setNotifications] = useState<{ id: string; userId?: string; title: string; desc: string; type?: string; unread: boolean; time: string; createdAt?: string }[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);

  // Dynamic Charts Data generators based on actual database orders
  const getChartsData = useMemo(() => {
    const monthsBR = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const result = [];
    const now = new Date();

    // We want the last 6 months ending with the current month
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthIndex = d.getMonth();
      const year = d.getFullYear();
      const monthLabel = monthsBR[monthIndex];

      const ordersInMonth = orders.filter(o => {
        const oDate = new Date(o.startDate || '');
        return !isNaN(oDate.getTime()) && oDate.getMonth() === monthIndex && oDate.getFullYear() === year;
      });

      const revenue = ordersInMonth.reduce((acc, o) => acc + (Number(o.budgetValue) || 0), 0);
      const margin = Math.round(revenue * 0.35); // 35% margin

      result.push({
        month: monthLabel,
        revenue,
        margin
      });
    }

    // If there's absolutely 0 revenue logged across all months, fall back to a beautiful baseline,
    // but overlay any single logged order value to ensure it is dynamic from day one.
    const totalRevenue = result.reduce((sum, item) => sum + item.revenue, 0);
    if (totalRevenue === 0) {
      const baseline = [
        { month: 'Jan', revenue: 12000, margin: 4200 },
        { month: 'Fev', revenue: 15500, margin: 5425 },
        { month: 'Mar', revenue: 19200, margin: 6720 },
        { month: 'Abr', revenue: 22400, margin: 7840 },
        { month: 'Mai', revenue: 25100, margin: 8785 },
        { month: 'Jun', revenue: 28420, margin: 9947 },
      ];

      // Add any non-zero budgets to the current month in baseline
      const currentMonthLabel = monthsBR[now.getMonth()];
      const currentMonthOrdersVal = orders.reduce((acc, o) => acc + (Number(o.budgetValue) || 0), 0);
      if (currentMonthOrdersVal > 0) {
        return baseline.map(b => {
          if (b.month === currentMonthLabel) {
            return {
              ...b,
              revenue: b.revenue + currentMonthOrdersVal,
              margin: Math.round((b.revenue + currentMonthOrdersVal) * 0.35)
            };
          }
          return b;
        });
      }
      return baseline;
    }

    return result;
  }, [orders]);

  const servicesByCategoryData = useMemo(() => {
    let eletricaCount = 0;
    let eletronicaCount = 0;
    let automacaoCount = 0;
    let cad3dCount = 0;
    let outrosCount = 0;

    orders.forEach(o => {
      const proj = (o.project || '').toLowerCase();
      const desc = (o.description || '').toLowerCase();

      if (
        proj.includes('elétrica') || proj.includes('eletrica') || proj.includes('tensão') || proj.includes('potência') || proj.includes('instalacao') || proj.includes('fiação') || proj.includes('painel') || proj.includes('quadro') ||
        desc.includes('elétrica') || desc.includes('eletrica') || desc.includes('tensão') || desc.includes('potência') || desc.includes('instalacao') || desc.includes('fiação') || desc.includes('painel') || desc.includes('quadro')
      ) {
        eletricaCount++;
      } else if (
        proj.includes('eletrônica') || proj.includes('eletronica') || proj.includes('pcb') || proj.includes('solda') || proj.includes('placa') || proj.includes('resistor') || proj.includes('bateria') || proj.includes('iphone') || proj.includes('tela') ||
        desc.includes('eletrônica') || desc.includes('eletronica') || desc.includes('pcb') || desc.includes('solda') || desc.includes('placa') || desc.includes('resistor') || desc.includes('bateria') || desc.includes('iphone') || desc.includes('tela')
      ) {
        eletronicaCount++;
      } else if (
        proj.includes('automação') || proj.includes('automacao') || proj.includes('plc') || proj.includes('clp') || proj.includes('scada') || proj.includes('sensor') || proj.includes('robó') || proj.includes('robotic') || proj.includes('industrial') ||
        desc.includes('automação') || desc.includes('automacao') || desc.includes('plc') || desc.includes('clp') || desc.includes('scada') || desc.includes('sensor') || desc.includes('robó') || desc.includes('robotic') || desc.includes('industrial')
      ) {
        automacaoCount++;
      } else if (
        proj.includes('cad') || proj.includes('modelagem') || proj.includes('impressão') || proj.includes('impressao') || proj.includes('3d') || proj.includes('solidworks') || proj.includes('pla') || proj.includes('resina') || proj.includes('protótipo') ||
        desc.includes('cad') || desc.includes('modelagem') || desc.includes('impressão') || desc.includes('impressao') || desc.includes('3d') || desc.includes('solidworks') || desc.includes('pla') || desc.includes('resina') || desc.includes('protótipo')
      ) {
        cad3dCount++;
      } else {
        outrosCount++;
      }
    });

    const totalCount = eletricaCount + eletronicaCount + automacaoCount + cad3dCount + outrosCount;
    if (totalCount === 0) {
      return [
        { name: 'Eng. Elétrica', value: 4 },
        { name: 'Eletrônica', value: 7 },
        { name: 'Automação', value: 5 },
        { name: 'CAD e Impressão 3D', value: 6 },
        { name: 'Outros', value: 2 }
      ];
    }

    return [
      { name: 'Eng. Elétrica', value: eletricaCount },
      { name: 'Eletrônica', value: eletronicaCount },
      { name: 'Automação', value: automacaoCount },
      { name: 'CAD e Impressão 3D', value: cad3dCount },
      { name: 'Outros', value: outrosCount }
    ];
  }, [orders]);

  // Dynamic computations for Visual3 charts
  const demandChartData = useMemo(() => {
    const labels: string[] = [];
    const heights: number[] = [];
    const percentages: string[] = [];
    const now = new Date();

    if (demandPeriod === '7d') {
      const days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const dayLabel = days[(d.getDay() + 6) % 7];
        labels.push(`${dayLabel} AM`, `${dayLabel} PM`);

        const amOrders = orders.filter(o => {
          const oDate = new Date(o.createdAt || o.startDate || '');
          if (isNaN(oDate.getTime())) return false;
          return oDate.toDateString() === d.toDateString() && oDate.getHours() < 12;
        }).length;

        const pmOrders = orders.filter(o => {
          const oDate = new Date(o.createdAt || o.startDate || '');
          if (isNaN(oDate.getTime())) return false;
          return oDate.toDateString() === d.toDateString() && oDate.getHours() >= 12;
        }).length;

        heights.push(Math.min(15 + amOrders * 35, 110), Math.min(15 + pmOrders * 35, 110));
        percentages.push(`${amOrders} OS`, `${pmOrders} OS`);
      }
    } else if (demandPeriod === '30d' || demandPeriod === 'mes') {
      for (let i = 13; i >= 0; i--) {
        const targetDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i * 2);
        labels.push(`${targetDate.getDate()}/${targetDate.getMonth() + 1}`);

        const blockOrders = orders.filter(o => {
          const oDate = new Date(o.createdAt || o.startDate || '');
          if (isNaN(oDate.getTime())) return false;
          const diffTime = Math.abs(now.getTime() - oDate.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          return diffDays >= (i * 2) && diffDays < (i * 2) + 2;
        }).length;

        heights.push(Math.min(15 + blockOrders * 25, 110));
        percentages.push(`${blockOrders} OS`);
      }
    } else {
      const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
      for (let i = 0; i < 12; i++) {
        labels.push(months[i]);
        const mOrders = orders.filter(o => {
          const oDate = new Date(o.createdAt || o.startDate || '');
          if (isNaN(oDate.getTime())) return false;
          return oDate.getFullYear() === now.getFullYear() && oDate.getMonth() === i;
        }).length;
        heights.push(Math.min(15 + mOrders * 25, 110));
        percentages.push(`${mOrders} OS`);
      }
      labels.push('Média', 'Geral');
      const avg = Math.round(heights.reduce((a, b) => a + b, 0) / 12);
      const tot = orders.length;
      heights.push(avg, Math.min(15 + tot * 5, 110));
      percentages.push(`Média: ${Math.round(tot / 12)}`, `${tot} Total`);
    }

    return { heights, percentages, labels };
  }, [orders, demandPeriod]);

  const performanceChartData = useMemo(() => {
    const labels: string[] = [];
    const heights: number[] = [];
    const percentages: string[] = [];
    const now = new Date();

    if (reportsPeriod === '7d') {
      const days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const dayLabel = days[(d.getDay() + 6) % 7];
        labels.push(`${dayLabel} AM`, `${dayLabel} PM`);

        const amOrders = orders.filter(o => {
          const oDate = new Date(o.createdAt || o.startDate || '');
          return oDate.toDateString() === d.toDateString() && oDate.getHours() < 12;
        });
        const pmOrders = orders.filter(o => {
          const oDate = new Date(o.createdAt || o.startDate || '');
          return oDate.toDateString() === d.toDateString() && oDate.getHours() >= 12;
        });

        const amAvg = amOrders.length > 0 ? Math.round(amOrders.reduce((acc, o) => acc + (o.progress || 0), 0) / amOrders.length) : 100;
        const pmAvg = pmOrders.length > 0 ? Math.round(pmOrders.reduce((acc, o) => acc + (o.progress || 0), 0) / pmOrders.length) : 100;

        heights.push(Math.max(15, amAvg), Math.max(15, pmAvg));
        percentages.push(`${amAvg}%`, `${pmAvg}%`);
      }
    } else if (reportsPeriod === '30d' || reportsPeriod === 'mes') {
      for (let i = 13; i >= 0; i--) {
        labels.push(`P${14 - i}`);
        const blockOrders = orders.filter(o => {
          const oDate = new Date(o.createdAt || o.startDate || '');
          if (isNaN(oDate.getTime())) return false;
          const diffTime = Math.abs(now.getTime() - oDate.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          return diffDays >= (i * 2) && diffDays < (i * 2) + 2;
        });
        const avg = blockOrders.length > 0 ? Math.round(blockOrders.reduce((acc, o) => acc + (o.progress || 0), 0) / blockOrders.length) : 100;
        heights.push(Math.max(15, avg));
        percentages.push(`${avg}%`);
      }
    } else {
      const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
      for (let i = 0; i < 12; i++) {
        labels.push(months[i]);
        const mOrders = orders.filter(o => {
          const oDate = new Date(o.createdAt || o.startDate || '');
          return oDate.getFullYear() === now.getFullYear() && oDate.getMonth() === i;
        });
        const avg = mOrders.length > 0 ? Math.round(mOrders.reduce((acc, o) => acc + (o.progress || 0), 0) / mOrders.length) : 100;
        heights.push(Math.max(15, avg));
        percentages.push(`${avg}%`);
      }
      labels.push('Média', 'Geral');
      const overallAvg = orders.length > 0 ? Math.round(orders.reduce((acc, o) => acc + (o.progress || 0), 0) / orders.length) : 100;
      heights.push(overallAvg, overallAvg);
      percentages.push(`${overallAvg}%`, `${overallAvg}%`);
    }

    return { heights, percentages, labels };
  }, [orders, reportsPeriod]);

  // Modal Form States
  const [showNewOSModal, setShowNewOSModal] = useState(false);
  const [selectedWizardCategory, setSelectedWizardCategory] = useState<'pcb' | 'cad' | 'auto'>('pcb');

  // File Upload State inside Secured Cabinet
  const [selectedOSIdForUpload, setSelectedOSIdForUpload] = useState<string>('');
  const [fileToUpload, setFileToUpload] = useState<File | null>(null);
  const [customFileName, setCustomFileName] = useState<string>('');
  const [isUploadingFile, setIsUploadingFile] = useState<boolean>(false);

  const handleSelectFileToUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setFileToUpload(file);
      setCustomFileName(file.name);
    }
  };

  const handleUploadFileToOS = async () => {
    if (!selectedOSIdForUpload) {
      triggerToast('Por favor, selecione uma Ordem de Serviço!');
      return;
    }
    if (!fileToUpload) {
      triggerToast('Por favor, selecione um arquivo para transmitir!');
      return;
    }

    setIsUploadingFile(true);

    try {
      const targetOrder = orders.find(o => o.id === selectedOSIdForUpload);
      if (!targetOrder) {
        triggerToast('Ordem de serviço não localizada.');
        setIsUploadingFile(false);
        return;
      }

      const sizeInMB = (fileToUpload.size / (1024 * 1024)).toFixed(2) + ' MB';
      const fileExt = fileToUpload.name.split('.').pop() || 'pdf';

      let uploadedUrl = '';
      try {
        triggerToast(`Fazendo upload de "${fileToUpload.name}" para o Cloudinary...`);
        uploadedUrl = await cloudinaryService.uploadImage(fileToUpload);
      } catch (uploadErr) {
        console.error("Cloudinary upload failed for document:", uploadErr);
        triggerToast(`Falha no upload para o Cloudinary: ${uploadErr instanceof Error ? uploadErr.message : 'Erro desconhecido'}`);
        setIsUploadingFile(false);
        return;
      }

      const getFileType = (ext: string): FileType => {
        const lower = ext.toLowerCase();
        if (lower === 'pdf') return FileType.PDF;
        if (lower === 'dwg') return FileType.DWG;
        if (['xlsx', 'xls', 'csv'].includes(lower)) return FileType.XLSX;
        if (['zip', 'rar', '7z', 'tar', 'gz'].includes(lower)) return FileType.ZIP;
        if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'].includes(lower)) return FileType.IMAGE;
        return FileType.OTHER;
      };

      const newFileObj = {
        id: generateFileId(),
        name: customFileName || fileToUpload.name,
        url: uploadedUrl,
        type: getFileType(fileExt),
        extension: fileExt,
        size: sizeInMB,
        uploadedBy: user?.name || 'Carlos Eduardo',
        createdAt: new Date().toISOString()
      };

      // Also append to the refined filesList state
      const extLower = fileExt.toLowerCase();
      const mappedColor = extLower === 'pdf'
        ? 'text-red-500 bg-red-500/10'
        : ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(extLower)
          ? 'text-blue-500 bg-blue-500/10'
          : ['xlsx', 'xls', 'csv'].includes(extLower)
            ? 'text-green-500 bg-green-500/10'
            : 'text-amber-500 bg-[#eab308]/10';

      setFilesList(prev => [
        {
          name: newFileObj.name,
          type: extLower.toUpperCase(),
          size: newFileObj.size,
          date: 'Hoje ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
          iconColor: mappedColor
        },
        ...prev
      ]);

      const updatedFiles = [...(targetOrder.files || []), newFileObj];

      if (db) {
        const updatedOrder = await orderService.addOrderFile(selectedOSIdForUpload, newFileObj);
        setOrders(prev => prev.map(o => o.id === selectedOSIdForUpload ? updatedOrder as any : o));
        triggerToast(`Arquivo "${newFileObj.name}" transmitido e anexado com sucesso à OS #${selectedOSIdForUpload}!`);
      } else {
        setOrders(prev => prev.map(o => {
          if (o.id === selectedOSIdForUpload) {
            return {
              ...o,
              files: updatedFiles,
              lastUpdate: new Date().toISOString()
            };
          }
          return o;
        }) as any);
        triggerToast(`Arquivo "${newFileObj.name}" anexado (localmente) à OS #${selectedOSIdForUpload}!`);
      }

      setFileToUpload(null);
      setCustomFileName('');
      setSelectedOSIdForUpload('');
    } catch (err) {
      console.error("Failed to upload file to OS:", err);
      triggerToast('Erro de transmissão de arquivo.');
    } finally {
      setIsUploadingFile(false);
    }
  };

  const handleAdjustQty = async (item: any, amount: number) => {
    const nextQty = Math.max(0, item.qty + amount);
    if (nextQty === item.qty) return;

    try {
      if (db) {
        await setDoc(doc(db, 'inventory', item.id), {
          ...item,
          qty: nextQty
        }, { merge: true });

        const logId = `log-${Date.now()}`;
        const actionType = amount > 0 ? 'add' : 'remove';
        await setDoc(doc(db, 'inventory_logs', logId), {
          id: logId,
          userName: user?.name || 'Carlos Eduardo (Admin)',
          itemName: item.name,
          actionType,
          difference: Math.abs(amount),
          prevQty: item.qty,
          nextQty,
          timestamp: new Date().toISOString()
        });

        triggerToast(`Estoque de "${item.name}" atualizado para ${nextQty} unidades.`);
      } else {
        setStockItems(prev => prev.map(s => s.id === item.id ? { ...s, qty: nextQty } : s));
        triggerToast(`Estoque de "${item.name}" atualizado (localmente) para ${nextQty} unidades.`);
      }
    } catch (err) {
      console.error("Failed to adjust quantity:", err);
      triggerToast("Erro ao atualizar quantidade no estoque.");
    }
  };

  const handleToggleStatusOverride = async (item: any) => {
    const currentStatus = item.statusOverride || (item.qty < item.minQty ? 'FALTA' : 'FULL');
    const nextStatus = currentStatus === 'FULL' ? 'FALTA' : 'FULL';

    try {
      if (db) {
        await setDoc(doc(db, 'inventory', item.id), {
          ...item,
          statusOverride: nextStatus
        }, { merge: true });

        const logId = `log-${Date.now()}`;
        await setDoc(doc(db, 'inventory_logs', logId), {
          id: logId,
          userName: user?.name || 'Carlos Eduardo (Admin)',
          itemName: item.name,
          actionType: 'update',
          difference: 0,
          prevQty: item.qty,
          nextQty: item.qty,
          timestamp: new Date().toISOString()
        });

        triggerToast(`Status de "${item.name}" alterado para ${nextStatus}.`);
      } else {
        setStockItems(prev => prev.map(s => s.id === item.id ? { ...s, statusOverride: nextStatus } : s));
        triggerToast(`Status de "${item.name}" alterado (localmente) para ${nextStatus}.`);
      }
    } catch (err) {
      console.error("Failed to toggle status override:", err);
      triggerToast("Erro ao alterar status.");
    }
  };

  const handleCreateInventoryItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInventoryItem.name.trim()) {
      triggerToast("Por favor, preencha o nome da peça!");
      return;
    }

    try {
      const newItemId = `st-${Date.now()}`;
      const itemData = {
        id: newItemId,
        name: newInventoryItem.name,
        category: newInventoryItem.category,
        qty: Number(newInventoryItem.qty),
        minQty: Number(newInventoryItem.minQty),
        location: newInventoryItem.location || 'Gave-01',
        price: newInventoryItem.price || 'Sob Consulta'
      };

      if (db) {
        await setDoc(doc(db, 'inventory', newItemId), itemData);

        const logId = `log-${Date.now()}`;
        await setDoc(doc(db, 'inventory_logs', logId), {
          id: logId,
          userName: user?.name || 'Carlos Eduardo (Admin)',
          itemName: itemData.name,
          actionType: 'create',
          difference: itemData.qty,
          prevQty: 0,
          nextQty: itemData.qty,
          timestamp: new Date().toISOString()
        });

        triggerToast(`Nova peça "${itemData.name}" registrada com sucesso!`);
      } else {
        setStockItems(prev => [...prev, itemData]);
        triggerToast(`Nova peça "${itemData.name}" adicionada localmente.`);
      }

      setShowNewInventoryModal(false);
      setNewInventoryItem({
        name: '',
        category: 'Telas',
        qty: 0,
        minQty: 5,
        location: 'Gave-01',
        price: 'Sob Consulta'
      });
    } catch (err) {
      console.error("Failed to create stock item:", err);
      triggerToast("Erro ao registrar nova peça.");
    }
  };

  const handleEditInventoryItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingInventoryItem || !editingInventoryItem.name.trim()) return;

    try {
      if (db) {
        await setDoc(doc(db, 'inventory', editingInventoryItem.id), editingInventoryItem, { merge: true });

        const logId = `log-${Date.now()}`;
        await setDoc(doc(db, 'inventory_logs', logId), {
          id: logId,
          userName: user?.name || 'Carlos Eduardo (Admin)',
          itemName: editingInventoryItem.name,
          actionType: 'update',
          difference: 0,
          prevQty: editingInventoryItem.qty,
          nextQty: editingInventoryItem.qty,
          timestamp: new Date().toISOString()
        });

        triggerToast(`Peça "${editingInventoryItem.name}" atualizada com sucesso!`);
      } else {
        setStockItems(prev => prev.map(s => s.id === editingInventoryItem.id ? editingInventoryItem : s));
        triggerToast(`Peça "${editingInventoryItem.name}" editada localmente.`);
      }
      setShowEditInventoryModal(false);
      setEditingInventoryItem(null);
    } catch (err) {
      console.error("Failed to edit inventory item:", err);
      triggerToast("Erro ao editar peça.");
    }
  };

  const handleDeleteInventoryItem = (itemId: string, itemName: string) => {
    setDeleteTitle("Remover Peça do Estoque");
    setDeleteMessage(`Você está prestes a remover definitivamente a peça "${itemName}" do inventário do estoque. Essa ação removerá o registro e criará uma entrada de auditoria.`);
    setDeleteItemName(itemName);
    setDeleteAction(() => async () => {
      try {
        if (db) {
          await deleteDoc(doc(db, 'inventory', itemId));

          const logId = `log-${Date.now()}`;
          await setDoc(doc(db, 'inventory_logs', logId), {
            id: logId,
            userName: user?.name || 'Carlos Eduardo (Admin)',
            itemName: itemName,
            actionType: 'remove',
            difference: 0,
            prevQty: 0,
            nextQty: 0,
            timestamp: new Date().toISOString()
          });

          triggerToast(`Peça "${itemName}" removida com sucesso do estoque.`);
        } else {
          triggerToast(`Peça "${itemName}" removida localmente.`);
        }
        setStockItems(prev => prev.filter(s => s.id !== itemId));
      } catch (err) {
        console.error("Failed to delete inventory item:", err);
        setStockItems(prev => prev.filter(s => s.id !== itemId));
        triggerToast("Erro ao excluir peça do estoque. Removido localmente.");
      }
    });
    setDeleteModalOpen(true);
  };

  const handleDeleteFile = (fileName: string, orderId?: string) => {
    setDeleteTitle("Remover Arquivo");
    setDeleteMessage(`Você está prestes a remover definitivamente o arquivo "${fileName}" do sistema de mídias e anexos. Essa ação é irreversível.`);
    setDeleteItemName(fileName);
    setDeleteAction(() => async () => {
      try {
        if (orderId && db) {
          const targetOrder = orders.find(o => o.id === orderId);
          if (targetOrder) {
            const updatedFiles = (targetOrder.files || []).filter(f => f.name !== fileName);
            const orderRef = doc(db, 'orders', orderId);
            await updateDoc(orderRef, {
              files: updatedFiles,
              lastUpdate: new Date().toISOString()
            });
            triggerToast(`Arquivo "${fileName}" removido com sucesso da OS #${orderId}.`);
          } else {
            triggerToast(`Ordem de serviço associada não localizada.`);
          }
        } else {
          setFilesList(prev => prev.filter(f => f.name !== fileName));
          triggerToast(`Arquivo "${fileName}" removido localmente.`);
        }
      } catch (err) {
        console.error("Erro ao deletar arquivo:", err);
        triggerToast("Erro ao excluir arquivo. Removido localmente.");
        setFilesList(prev => prev.filter(f => f.name !== fileName));
      }
    });
    setDeleteModalOpen(true);
  };

  const [newOS, setNewOS] = useState({
    client: '',
    equipment: '',
    service: 'Troca de Tela',
    description: '',
    price: '',
    technician: 'Carlos Eduardo',
    status: 'execucao' as ServiceOrder['status']
  });

  const [showNewClientModal, setShowNewClientModal] = useState(false);
  const [newClient, setNewClient] = useState({ name: '', email: '', phone: '', cpf: '' });

  // Parts Stock DB
  const [stockItems, setStockItems] = useState<any[]>([
    { id: 'st-1', name: 'Tela OLED iPhone 14 Pro', category: 'Telas', qty: 15, minQty: 5, location: 'Gave-01', price: 'R$ 180,00' },
    { id: 'st-2', name: 'Bateria iPad 9ª Geração', category: 'Baterias', qty: 3, minQty: 10, location: 'Gave-03', price: 'R$ 70,00' },
    { id: 'st-3', name: 'Conector USB-C Galaxy S23', category: 'Conectores', qty: 42, minQty: 15, location: 'Gave-02', price: 'R$ 12,00' },
    { id: 'st-4', name: 'SSD NVMe 1TB Kingston', category: 'Armazenamento', qty: 2, minQty: 5, location: 'Arm-A', price: 'R$ 310,00' },
    { id: 'st-5', name: 'Pasta Térmica Arctic MX-4 4g', category: 'Insumos', qty: 12, minQty: 3, location: 'Arm-B', price: 'R$ 45,00' },
  ]);

  // Parts Stock DB Filters & Modals
  const [stockSearchQuery, setStockSearchQuery] = useState('');
  const [stockFilterCategory, setStockFilterCategory] = useState('All');
  const [stockFilterStatus, setStockFilterStatus] = useState('All');

  const [showNewInventoryModal, setShowNewInventoryModal] = useState(false);
  const [showEditInventoryModal, setShowEditInventoryModal] = useState(false);

  const [newInventoryItem, setNewInventoryItem] = useState({
    name: '',
    category: 'Telas',
    qty: 0,
    minQty: 5,
    location: 'Gave-01',
    price: 'Sob Consulta'
  });

  const [editingInventoryItem, setEditingInventoryItem] = useState<any | null>(null);
  const [inventoryLogs, setInventoryLogs] = useState<any[]>([]);

  // Blueprints/Files filter
  const [fileSearchQuery, setFileSearchQuery] = useState('');
  const [fileTypeFilter, setFileTypeFilter] = useState('Todos');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [filesList, setFilesList] = useState<{ name: string; type: string; size: string; date: string; iconColor: string }[]>([]);

  // Computed dynamic list combining static/mock files and all files uploaded to OS/Orders
  const allFiles = useMemo(() => {
    const filesMap = new Map<string, any>();

    // 1. Add static/local mock files
    filesList.forEach(f => {
      filesMap.set(f.name, {
        ...f,
        type: (f.type || 'OTHER').toUpperCase()
      });
    });

    // 2. Add real-time files from active Orders/OS
    orders.forEach(order => {
      if (order.files && Array.isArray(order.files)) {
        order.files.forEach(file => {
          const typeUpper = (file.type || 'OTHER').toUpperCase();
          const extLower = typeUpper.toLowerCase();
          const mappedColor = extLower === 'pdf'
            ? 'text-red-500 bg-red-500/10'
            : ['png', 'jpg', 'jpeg', 'webp', 'gif', 'image'].includes(extLower)
              ? 'text-blue-500 bg-blue-500/10'
              : ['xlsx', 'xls', 'csv'].includes(extLower)
                ? 'text-green-500 bg-green-500/10'
                : 'text-amber-500 bg-[#eab308]/10';

          filesMap.set(file.name, {
            name: file.name,
            type: typeUpper,
            size: file.size || 'N/A',
            date: file.date || 'Hoje',
            iconColor: mappedColor,
            orderId: order.id
          });
        });
      }
    });

    return Array.from(filesMap.values());
  }, [filesList, orders]);

  // Settings states
  const [twoFactorAuth, setTwoFactorAuth] = useState(true);
  const [interfaceScaling, setInterfaceScaling] = useState<'compact' | 'standard' | 'enhanced'>('standard');
  const [showApiToken, setShowApiToken] = useState(false);
  const [routingAlerts, setRoutingAlerts] = useState({ critical: true, audit: false, status: true });
  const [telemetryOptIn, setTelemetryOptIn] = useState(true);

  // User Management State for "Usuários" tab
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('Todos');
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [newUser, setNewUser] = useState({ name: '', email: '', role: 'Cliente', avatar: '', status: 'Online', technicalArea: '' });

  const getPortugueseRoleName = (role: string) => {
    switch (String(role).toLowerCase()) {
      case 'admin': return 'Admin';
      case 'manager': return 'Manager';
      case 'technician': return 'Técnico';
      case 'client':
      default:
        return 'Cliente';
    }
  };

  const getEnglishRoleName = (role: string) => {
    switch (String(role).toLowerCase()) {
      case 'admin': return 'admin';
      case 'manager': return 'manager';
      case 'técnico':
      case 'tecnico':
      case 'technician':
        return 'technician';
      case 'cliente':
      case 'client':
      default:
        return 'client';
    }
  };

  const handleUpdateUserRole = async (userId: string, newRole: string, technicalArea?: string) => {
    try {
      const userRef = doc(db, 'users', userId);

      let permissions = {
        dashboard: false,
        clients: false,
        orders: true,
        projects: true,
        files: true,
        reports: false,
        settings: false,
        users: false,
      };

      if (newRole === 'admin') {
        permissions = {
          dashboard: true,
          clients: true,
          orders: true,
          projects: true,
          files: true,
          reports: true,
          settings: true,
          users: true,
        };
      } else if (newRole === 'manager') {
        permissions = {
          dashboard: true,
          clients: true,
          orders: true,
          projects: true,
          files: true,
          reports: true,
          settings: true,
          users: false,
        };
      } else if (newRole === 'technician') {
        permissions = {
          dashboard: true,
          clients: true,
          orders: true,
          projects: true,
          files: true,
          reports: false,
          settings: false,
          users: false,
        };
      }

      const updateData: any = {
        role: newRole,
        permissions
      };

      if (technicalArea !== undefined) {
        updateData.technicalArea = technicalArea;
      }

      await updateDoc(userRef, updateData);
      triggerToast('Permissões e cargo atualizados com sucesso!');
    } catch (err) {
      console.error('Erro ao atualizar usuário:', err);
      triggerToast('Erro ao atualizar cargo do usuário.');
    }
  };

  // Chat/Messaging State Engine (Encrypted Terminal)
  const [activeThreadId, setActiveThreadId] = useState<string>('');
  const [chatInputText, setChatInputText] = useState('');
  const [threads, setThreads] = useState<ChatThread[]>([]);

  // Interactive message transmission
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInputText.trim()) return;

    const textToSend = chatInputText.trim();
    setChatInputText('');

    const newMessageId = `msg-${Date.now()}`;
    const newMessage = {
      id: newMessageId,
      sender: user?.id || 'admin_user_id',
      receiver: activeThreadId,
      message: textToSend,
      createdAt: new Date().toISOString(),
      read: false,
      type: 'text'
    };

    if (db) {
      try {
        await setDoc(doc(db, 'messages', newMessageId), newMessage);
        triggerToast('Message sequence transmitted successfully');

        // Trigger chat email notification (non-blocking)
        emailNotificationService.sendNewChatMessageEmail(user?.id || 'admin_user_id', activeThreadId).catch(err => {
          console.error('Error sending chat email notification:', err);
        });
      } catch (err) {
        console.error("Failed to save message to Firestore:", err);
        triggerToast('Error transmitting message sequence');
      }
    } else {
      // Local fallback
      setThreads(prev => prev.map(t => {
        if (t.id === activeThreadId) {
          const localMsg: ChatMessage = {
            id: newMessageId,
            sender: 'operator',
            text: textToSend,
            time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
          };
          return {
            ...t,
            subtext: textToSend.length > 32 ? textToSend.substring(0, 32) : textToSend,
            messages: [...t.messages, localMsg]
          };
        }
        return t;
      }));
      triggerToast('Message sequence transmitted successfully (local)');
    }
  };

  // --- ADMIN CLIENT REGISTRY HANDLERS ---
  const handleAddClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientInput.name || !newClientInput.email) {
      triggerToast('Nome e Email do cliente são obrigatórios!');
      return;
    }
    try {
      const created = await clientService.createClient({
        name: newClientInput.name,
        companyName: newClientInput.companyName || 'Pessoa Física',
        cnpj: newClientInput.cnpj || 'CPF: Atribuído no cadastro',
        email: newClientInput.email,
        phone: newClientInput.phone || '(11) 99999-0000',
        status: newClientInput.status
      });
      setClientsList(prev => [created, ...prev]);
      setNewClientInput({
        name: '',
        companyName: '',
        cnpj: '',
        email: '',
        phone: '',
        status: 'active'
      });
      setShowAddClientForm(false);
      triggerToast(`Cliente "${created.name}" registrado com sucesso.`);
    } catch (err) {
      console.error('Erro ao salvar cliente no Firestore:', err);
      const fallback: Client = {
        id: `CLI-${Date.now()}`,
        name: newClientInput.name,
        companyName: newClientInput.companyName || 'Pessoa Física',
        cnpj: newClientInput.cnpj || 'CPF: Atribuído no cadastro',
        email: newClientInput.email,
        phone: newClientInput.phone || '(11) 99999-0000',
        status: newClientInput.status,
        projectsCount: 0
      };
      setClientsList(prev => [fallback, ...prev]);
      setShowAddClientForm(false);
      triggerToast('Cliente registrado localmente (Fallback Offline).');
    }
  };

  const handleToggleClientStatus = async (client: Client) => {
    const nextStatus = client.status === 'active' ? 'inactive' : 'active';
    try {
      await clientService.updateClient(client.id, { status: nextStatus });
      setClientsList(prev => prev.map(c => c.id === client.id ? { ...c, status: nextStatus } : c));
      triggerToast(`Status do cliente "${client.name}" atualizado com sucesso.`);
    } catch (err) {
      console.error(err);
      setClientsList(prev => prev.map(c => c.id === client.id ? { ...c, status: nextStatus } : c));
      triggerToast('Status do cliente atualizado localmente.');
    }
  };

  const handleRemoveClient = (id: string, name: string) => {
    setDeleteTitle("Remover Cliente");
    setDeleteMessage(`Você está prestes a excluir definitivamente o cliente "${name}" do sistema. Essa ação removerá o cadastro do banco de dados de forma irreversível.`);
    setDeleteItemName(name);
    setDeleteAction(() => async () => {
      try {
        if (db) {
          await deleteDoc(doc(db, 'clients', id));
          triggerToast('Cliente excluído com sucesso do banco de dados.');
        } else {
          triggerToast('Cliente removido localmente.');
        }
        setClientsList(prev => prev.filter(c => c.id !== id));
      } catch (err) {
        console.error("Erro ao deletar cliente:", err);
        setClientsList(prev => prev.filter(c => c.id !== id));
        triggerToast("Cliente excluído localmente devido a restrições de permissão.");
      }
    });
    setDeleteModalOpen(true);
  };

  const handleRemoveUser = (id: string, name: string) => {
    setDeleteTitle("Remover Usuário");
    setDeleteMessage(`Você está prestes a remover definitivamente o usuário "${name}" do sistema. Essa ação revogará todo o seu acesso e apagará o seu registro de forma irreversível.`);
    setDeleteItemName(name);
    setDeleteAction(() => async () => {
      try {
        if (db) {
          await deleteDoc(doc(db, 'users', id));
          triggerToast(`Usuário ${name} removido com sucesso.`);
        } else {
          triggerToast(`Usuário ${name} removido localmente.`);
        }
        setUsersList(prev => prev.filter(u => u.id !== id));
      } catch (err) {
        console.error('Erro ao remover usuário:', err);
        setUsersList(prev => prev.filter(u => u.id !== id));
        triggerToast(`Usuário ${name} removido localmente devido a restrições de permissão.`);
      }
    });
    setDeleteModalOpen(true);
  };

  // Filtered orders for search matching
  const filteredOrders = orders.filter(os => {
    const matchesFilter = orderFilter === 'all' || os.status === orderFilter;
    const matchesSearch = os.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      os.project.toLowerCase().includes(searchTerm.toLowerCase()) ||
      os.client.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  // Operational metrics
  const totalOSCount = orders.length;
  const inMaintenanceCount = orders.filter(o => o.status === 'execucao').length;
  const readyCount = orders.filter(o => o.status === 'concluido').length;

  // New OS handler integrating Wizard category selection
  const handleCreateOS = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOS.client || !newOS.equipment || !newOS.description) return;

    if (newOS.client.trim().length < 2) {
      triggerToast('O nome do cliente deve possuir pelo menos 2 caracteres.');
      return;
    }

    try {
      const nextId = (Math.max(...orders.map(o => parseInt(o.id) || 120)) + 1).toString().padStart(6, '0');

      // Auto translate wizard selection to service title
      let categoryTitle = "PCB Service";
      if (selectedWizardCategory === 'cad') categoryTitle = "3D CAD Modeling";
      if (selectedWizardCategory === 'auto') categoryTitle = "Industrial Automation";

      // Find or create matching client
      let matchedClient = clientsList.find(c => c.name.toLowerCase() === newOS.client.trim().toLowerCase());
      let clientId = matchedClient ? matchedClient.id : null;

      if (!matchedClient) {
        const emailStr = `${newOS.client.toLowerCase().replace(/\s+/g, '')}@exemplo.com`;
        const savedClient = await clientService.createClient({
          name: newOS.client.trim(),
          companyName: 'Pessoa Física',
          cnpj: 'CPF: Atribuído no cadastro',
          email: emailStr,
          phone: '(11) 99999-0000',
          status: 'active'
        });
        setClientsList(prev => [savedClient, ...prev]);
        clientId = savedClient.id;
      }

      const createdObj: any = {
        project: `${newOS.equipment} - [${categoryTitle}] ${newOS.service}`,
        client: newOS.client.trim(),
        clientId: clientId,
        status: newOS.status,
        limitDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString(),
        startDate: new Date().toISOString(),
        lastUpdate: new Date().toISOString(),
        progress: newOS.status === 'concluido' ? 100 : newOS.status === 'analise' ? 25 : 55,
        description: newOS.description,
        responsible: {
          name: newOS.technician,
          role: newOS.technician === 'Carlos Eduardo' ? 'Técnico Especialista Apple' : 'Especialista em Dispositivos',
          avatar: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E",
          quote: 'Executando reparação avançada com components de alta qualidade.'
        },
        files: [{
          id: generateFileId(),
          name: `Laudo_Entrada_${nextId}.pdf`,
          size: '1.1 MB',
          url: 'https://example.com/mock-file.pdf',
          type: 'pdf',
          extension: 'pdf',
          uploadedBy: newOS.technician,
          createdAt: new Date().toISOString()
        }],
        steps: [
          { label: 'Recebido', date: new Date().toLocaleDateString('pt-BR').substring(0, 5), status: 'completed' },
          { label: 'Em Análise', date: newOS.status === 'analise' ? 'Atual' : new Date().toLocaleDateString('pt-BR').substring(0, 5), status: newOS.status === 'analise' ? 'current' : 'completed' },
          { label: 'Em Manutenção', date: newOS.status === 'execucao' ? 'Atual' : '—', status: newOS.status === 'execucao' ? 'current' : newOS.status === 'concluido' ? 'completed' : 'pending' },
          { label: 'Pronto', date: newOS.status === 'concluido' ? 'Atual' : '—', status: newOS.status === 'concluido' ? 'completed' : 'pending' },
        ],
        timeline: []
      };

      const savedOrder = await orderService.createOrder(createdObj);
      setOrders(prev => [savedOrder as any, ...prev]);

      triggerToast(`Ordem de serviço #${savedOrder.id} cadastrada e sincronizada com sucesso!`);
    } catch (err) {
      console.error('Falha ao registrar nova ordem de serviço no banco de dados:', err);
      triggerToast('Erro ao gravar no banco de dados, utilizando fallback.');
    }

    setNewOS({
      client: '',
      equipment: '',
      service: 'Troca de Tela',
      description: '',
      price: '',
      technician: 'Carlos Eduardo',
      status: 'execucao'
    });

    setShowNewOSModal(false);
    setActiveTab('dashboard');
  };

  // Status modifier function
  const handleOSStatusChange = async (id: string, newStatus: ServiceOrder['status']) => {
    if (newStatus === 'aguardando_pagamento') {
      setBudgetOrderId(id);
      setBudgetDescription('');
      setBudgetItems([]);
      setNewItemDescription('');
      setNewItemPrice('');
      setBudgetPixKey('operacoes@noirson.com');
      setShowBudgetModal(true);
      return;
    }

    try {
      const updatedOrder = await orderService.updateOrderStatus(id, newStatus as any);

      let prog = updatedOrder.progress;
      if (newStatus === 'concluido') prog = 100;
      if (newStatus === 'analise') prog = 25;
      if (newStatus === 'execucao') prog = 65;
      if (newStatus === 'impedido') prog = 40;

      await orderService.updateOrderProgress(id, prog);

      setOrders(prev => prev.map(o => {
        if (o.id === id) {
          return {
            ...o,
            status: newStatus,
            progress: prog,
            lastUpdate: 'Atualizado agora mesmo'
          };
        }
        return o;
      }));
      triggerToast(`Status da OS #${id} alterado para ${newStatus.toUpperCase()}.`);
    } catch (error) {
      console.error('Erro ao atualizar status no Firebase:', error);
      triggerToast('Sincronização de status offline efetuada.');
      setOrders(prev => prev.map(o => {
        if (o.id === id) {
          let prog = o.progress;
          if (newStatus === 'concluido') prog = 100;
          if (newStatus === 'analise') prog = 25;
          if (newStatus === 'execucao') prog = 65;
          if (newStatus === 'impedido') prog = 40;
          return {
            ...o,
            status: newStatus,
            progress: prog,
            lastUpdate: 'Offline fallback'
          };
        }
        return o;
      }));
    }
  };

  const handleConfirmBudget = async () => {
    if (!budgetOrderId) return;
    if (!budgetDescription.trim()) {
      triggerToast('A descrição do orçamento é obrigatória.');
      return;
    }
    if (budgetItems.length === 0) {
      triggerToast('Adicione pelo menos um item ao orçamento.');
      return;
    }

    setIsSubmittingBudget(true);
    try {
      const totalValue = budgetItems.reduce((acc, item) => acc + item.price, 0);
      const generatedPixCopiaCola = `00020126360014BR.GOV.BCB.PIX0114${budgetPixKey}5204000053039865407${totalValue.toFixed(2)}5802BR5911NOIRSON6007SALVADOR62070503***6304`;

      // 1. Update the order in firestore
      await orderService.updateOrderBudget(budgetOrderId, {
        budgetDescription,
        budgetValue: totalValue,
        budgetItems,
        paymentPixKey: generatedPixCopiaCola,
        paymentQrCode: generatedPixCopiaCola
      });

      // Update progress for the order as well
      await orderService.updateOrderProgress(budgetOrderId, 45);

      // Update local state
      setOrders(prev => prev.map(o => {
        if (o.id === budgetOrderId) {
          return {
            ...o,
            status: 'aguardando_pagamento',
            progress: 45,
            lastUpdate: 'Atualizado agora mesmo',
            budgetDescription,
            budgetValue: totalValue,
            budgetItems,
            paymentPixKey: generatedPixCopiaCola,
            paymentQrCode: generatedPixCopiaCola
          };
        }
        return o;
      }));

      // 2. Fetch active order to locate target user ID
      const activeOrder = orders.find(o => o.id === budgetOrderId);

      // Look up target client user ID by finding a user or client matching the client name
      let targetUserId = 'default-user';
      if (activeOrder) {
        const matchedUser = threads.find(t =>
          t.name.toLowerCase() === activeOrder.client.toLowerCase() ||
          t.role.toLowerCase() === activeOrder.client.toLowerCase() ||
          t.id === (activeOrder as any).clientId
        );
        if (matchedUser) {
          targetUserId = matchedUser.id;
        } else {
          const matchedClient = clientsList.find(c =>
            c.name.toLowerCase() === activeOrder.client.toLowerCase() ||
            c.companyName?.toLowerCase() === activeOrder.client.toLowerCase()
          );
          if (matchedClient && matchedClient.id) {
            targetUserId = matchedClient.id;
          }
        }
      }

      // 3. Send clickable notification
      await notificationService.sendNotification({
        userId: targetUserId,
        title: 'Orçamento de Serviço Pronto!',
        message: `Seu orçamento para a ordem #${budgetOrderId} foi gerado no valor de R$ ${totalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}. Clique aqui para conferir os detalhes e efetuar o pagamento.`,
        link: budgetOrderId,
        type: 'info' as any
      });

      triggerToast('Orçamento e solicitação de pagamento gerados com sucesso!');
      setShowBudgetModal(false);
      setBudgetOrderId(null);
    } catch (error) {
      console.error('Erro ao registrar orçamento:', error);
      triggerToast('Erro ao registrar orçamento. Tente novamente.');
    } finally {
      setIsSubmittingBudget(false);
    }
  };

  const handleResponsibleChange = async (orderId: string, techName: string) => {
    try {
      const roleMap: Record<string, string> = {
        'Carlos Eduardo': 'Engenheiro Eletrônico',
        'Elias Vance': 'Gerente de Projetos',
        'Barney Calhoun': 'Operações de Campo',
        'Isaac Kleiner': 'Líder de Automações'
      };
      const avatarMap: Record<string, string> = {
        'Carlos Eduardo': "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%231a1a1a'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E",
        'Elias Vance': "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23818cf8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%231e1b4b'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E",
        'Barney Calhoun': "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%232dd4bf' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%23042f2e'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E",
        'Isaac Kleiner': "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fbbf24' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%23451a03'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E"
      };

      const techRole = roleMap[techName] || 'Especialista Técnico';
      const techAvatar = avatarMap[techName] || '';

      await orderService.updateOrderResponsible(orderId, {
        name: techName,
        role: techRole,
        avatar: techAvatar
      });

      setOrders(prev => prev.map(o => {
        if (o.id === orderId) {
          return {
            ...o,
            responsible: {
              ...o.responsible,
              name: techName,
              role: techRole,
              avatar: techAvatar
            }
          };
        }
        return o;
      }));
      triggerToast(`Responsável pela OS #${orderId} alterado para ${techName}.`);
    } catch (err: any) {
      console.error('Erro ao atualizar responsável:', err);
      triggerToast('Erro ao atualizar responsável da OS.');
    }
  };

  const handleApproveOrder = async (id: string) => {
    try {
      await handleOSStatusChange(id, 'execucao');
      // Set some initial step dates or states if needed
      triggerToast(`Solicitação #${id} aprovada! Ordem em execução.`);
    } catch (err) {
      console.error(err);
      triggerToast('Erro ao aprovar solicitação.');
    }
  };

  const handleRejectOrder = async (id: string) => {
    try {
      await handleOSStatusChange(id, 'impedido');
      triggerToast(`Solicitação #${id} reprovada com sucesso.`);
    } catch (err) {
      console.error(err);
      triggerToast('Erro ao reprovar solicitação.');
    }
  };

  const handleDeleteOrder = (orderId: string) => {
    const order = orders.find(o => o.id === orderId);
    const orderInfo = order ? `${order.project} (${order.client})` : `#${orderId}`;

    setDeleteTitle("Excluir Ordem de Serviço");
    setDeleteMessage(`Você está prestes a excluir permanentemente a Ordem de Serviço #${orderId} do sistema. Esta ação é irreversível e apagará o registro completo, incluindo checklist, arquivos anexos e conversas.`);
    setDeleteItemName(orderInfo);
    setDeleteAction(() => async () => {
      try {
        await orderService.deleteOrder(orderId);
        setOrders(prev => prev.filter(o => o.id !== orderId));
        triggerToast(`OS #${orderId} excluída com sucesso.`);
      } catch (err: any) {
        console.error('Erro ao excluir OS:', err);
        setOrders(prev => prev.filter(o => o.id !== orderId));
        triggerToast('Erro ao excluir ordem de serviço do banco. Removido localmente.');
      }
    });
    setDeleteModalOpen(true);
  };

  const handleToggleFeatured = async (orderId: string) => {
    try {
      const order = orders.find(o => o.id === orderId);
      if (!order) return;

      const newFeatured = !order.featured;
      const metricValue = order.metric || (
        order.project.toLowerCase().includes('subestação') || order.project.toLowerCase().includes('elétr') ? '-40% Gargalos Térmicos' :
          order.project.toLowerCase().includes('médico') || order.project.toLowerCase().includes('eletrôn') ? 'Tolerância 120μm' :
            'Otimização Completa'
      );

      await orderService.updateOrderFeatured(orderId, newFeatured, metricValue);
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, featured: newFeatured, metric: metricValue } : o));
      triggerToast(newFeatured ? `Projeto #${orderId} destacado na Home!` : `Projeto #${orderId} removido dos destaques.`);
    } catch (err: any) {
      console.error('Erro ao alternar destaque do projeto:', err);
      triggerToast('Erro ao atualizar destaque do projeto no Firebase.');
    }
  };

  const activeThread = threads.find(t => t.id === activeThreadId) || threads[0];

  const closeMobileSidebar = () => setMobileSidebarOpen(false);

  const renderSidebarContent = (inDrawer: boolean) => {
    const minimized = !inDrawer && sidebarMinimized;
    return (
      <div className="flex flex-col h-full bg-[#09090b]/95 backdrop-blur-xl">
        <div className={`space-y-6 ${minimized ? 'p-4 flex flex-col items-center' : 'p-6'}`}>

          {/* Logo Header matching Image 4 */}
          <div className={`flex items-center w-full ${minimized ? 'justify-center' : 'justify-between'} pb-2`}>
            {!minimized && (
              <div
                onClick={() => { onViewChange('landing'); if (inDrawer) closeMobileSidebar(); }}
                className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-all duration-200"
              >
                <span className="font-sans text-3xl font-black tracking-widest text-white">
                  Ø
                </span>
              </div>
            )}
            {inDrawer ? (
              <button
                onClick={closeMobileSidebar}
                className="text-neutral-400 hover:text-white p-1 transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            ) : (
              <button
                onClick={() => setSidebarMinimized(!sidebarMinimized)}
                className="text-neutral-400 hover:text-white p-1 transition-colors cursor-pointer"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" x2="20" y1="12" y2="12"></line><line x1="4" x2="20" y1="6" y2="6"></line><line x1="4" x2="20" y1="18" y2="18"></line></svg>
              </button>
            )}
          </div>

          {/* Nav Links in Portuguese exactly as shown in Image 4 */}
          <nav className="flex flex-col gap-1 text-left w-full">

            {/* Dashboard Tab */}
            <button
              onClick={() => { setActiveTab('dashboard'); if (inDrawer) closeMobileSidebar(); }}
              title="Dashboard"
              className={`w-full flex items-center ${minimized ? 'justify-center p-2.5' : 'gap-3 px-4 py-2.5'} rounded-xl font-sans text-xs tracking-wide transition-all cursor-pointer font-medium border ${activeTab === 'dashboard'
                  ? 'bg-neutral-800/40 text-white border-white/5 shadow-inner'
                  : 'text-neutral-400 hover:text-white hover:bg-white/2 border-transparent'
                }`}
            >
              <LayoutDashboard size={14} className="opacity-80" />
              {!minimized && <span>Dashboard</span>}
            </button>

            {/* Clientes Tab */}
            <button
              onClick={() => {
                setActiveTab('clients');
                setAdminSubTab('clients');
                if (inDrawer) closeMobileSidebar();
              }}
              title="Clientes"
              className={`w-full flex items-center ${minimized ? 'justify-center p-2.5' : 'gap-3 px-4 py-2.5'} rounded-xl font-sans text-xs tracking-wide transition-all cursor-pointer font-medium border ${activeTab === 'clients'
                  ? 'bg-neutral-800/40 text-white border-white/5 shadow-inner'
                  : 'text-neutral-400 hover:text-white hover:bg-white/2 border-transparent'
                }`}
            >
              <Users size={14} className="opacity-80" />
              {!minimized && <span>Clientes</span>}
            </button>

            {/* Ordens de Serviço Tab */}
            <button
              onClick={() => { setActiveTab('orders'); if (inDrawer) closeMobileSidebar(); }}
              title="Ordens de Serviço"
              className={`w-full flex items-center ${minimized ? 'justify-center p-2.5' : 'gap-3 px-4 py-2.5'} rounded-xl font-sans text-xs tracking-wide transition-all cursor-pointer font-medium border ${activeTab === 'orders'
                  ? 'bg-neutral-800/40 text-white border-white/5 shadow-inner'
                  : 'text-neutral-400 hover:text-white hover:bg-white/2 border-transparent'
                }`}
            >
              <FileText size={14} className="opacity-80" />
              {!minimized && <span>Ordens de Serviço</span>}
            </button>

            {/* Projetos Tab */}
            <button
              onClick={() => { setActiveTab('projects'); if (inDrawer) closeMobileSidebar(); }}
              title="Projetos"
              className={`w-full flex items-center ${minimized ? 'justify-center p-2.5' : 'gap-3 px-4 py-2.5'} rounded-xl font-sans text-xs tracking-wide transition-all cursor-pointer font-medium border ${activeTab === 'projects'
                  ? 'bg-neutral-800/40 text-white border-white/5 shadow-inner'
                  : 'text-neutral-400 hover:text-white hover:bg-white/2 border-transparent'
                }`}
            >
              <ClipboardList size={14} className="opacity-80" />
              {!minimized && <span>Projetos</span>}
            </button>

            {/* Arquivos Tab */}
            <button
              onClick={() => { setActiveTab('files'); if (inDrawer) closeMobileSidebar(); }}
              title="Arquivos"
              className={`w-full flex items-center ${minimized ? 'justify-center p-2.5' : 'gap-3 px-4 py-2.5'} rounded-xl font-sans text-xs tracking-wide transition-all cursor-pointer font-medium border ${activeTab === 'files'
                  ? 'bg-neutral-800/40 text-white border-white/5 shadow-inner'
                  : 'text-neutral-400 hover:text-white hover:bg-white/2 border-transparent'
                }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-80"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
              {!minimized && <span>Arquivos</span>}
            </button>

            {/* Relatórios Tab */}
            <button
              onClick={() => {
                setActiveTab('reports');
                setAdminSubTab('overview');
                if (inDrawer) closeMobileSidebar();
              }}
              title="Relatórios"
              className={`w-full flex items-center ${minimized ? 'justify-center p-2.5' : 'gap-3 px-4 py-2.5'} rounded-xl font-sans text-xs tracking-wide transition-all cursor-pointer font-medium border ${activeTab === 'reports'
                  ? 'bg-neutral-800/40 text-white border-white/5 shadow-inner'
                  : 'text-neutral-400 hover:text-white hover:bg-white/2 border-transparent'
                }`}
            >
              <BarChart3 size={14} className="opacity-80" />
              {!minimized && <span>Relatórios</span>}
            </button>

            {/* Usuários Tab */}
            <button
              onClick={() => { setActiveTab('users'); if (inDrawer) closeMobileSidebar(); }}
              title="Usuários"
              className={`w-full flex items-center ${minimized ? 'justify-center p-2.5' : 'gap-3 px-4 py-2.5'} rounded-xl font-sans text-xs tracking-wide transition-all cursor-pointer font-medium border ${activeTab === 'users'
                  ? 'bg-neutral-800/40 text-white border-white/5 shadow-inner'
                  : 'text-neutral-400 hover:text-white hover:bg-white/2 border-transparent'
                }`}
            >
              <User size={14} className="opacity-80" />
              {!minimized && <span>Usuários</span>}
            </button>

            {/* Estoque Tab */}
            {(user?.role === 'admin' || user?.role === 'manager' || user?.role === 'technician') && (
              <button
                onClick={() => { setActiveTab('estoque'); if (inDrawer) closeMobileSidebar(); }}
                title="Estoque / Inventário"
                className={`w-full flex items-center ${minimized ? 'justify-center p-2.5' : 'gap-3 px-4 py-2.5'} rounded-xl font-sans text-xs tracking-wide transition-all cursor-pointer font-medium border ${activeTab === 'estoque'
                    ? 'bg-neutral-800/40 text-white border-white/5 shadow-inner'
                    : 'text-neutral-400 hover:text-white hover:bg-white/2 border-transparent'
                  }`}
              >
                <Package size={14} className="opacity-80" />
                {!minimized && <span>Estoque / Inventário</span>}
              </button>
            )}

            {/* Financeiro Tab */}
            {(user?.role === 'admin' || user?.role === 'manager') && (
              <button
                onClick={() => { setActiveTab('financeiro'); if (inDrawer) closeMobileSidebar(); }}
                title="Financeiro"
                className={`w-full flex items-center ${minimized ? 'justify-center p-2.5' : 'gap-3 px-4 py-2.5'} rounded-xl font-sans text-xs tracking-wide transition-all cursor-pointer font-medium border ${activeTab === 'financeiro'
                    ? 'bg-neutral-800/40 text-white border-white/5 shadow-inner'
                    : 'text-neutral-400 hover:text-white hover:bg-white/2 border-transparent'
                  }`}
              >
                <Coins size={14} className="opacity-80" />
                {!minimized && <span>Financeiro</span>}
              </button>
            )}

            {/* Central de Atendimento Tab */}
            <button
              onClick={() => { onViewChange('adminSupport'); if (inDrawer) closeMobileSidebar(); }}
              title="Central de Atendimento"
              className={`w-full flex items-center ${minimized ? 'justify-center p-2.5' : 'gap-3 px-4 py-2.5'} rounded-xl font-sans text-xs tracking-wide transition-all cursor-pointer font-medium border ${currentView === 'adminSupport'
                  ? 'bg-neutral-800/40 text-white border-white/5 shadow-inner'
                  : 'text-neutral-400 hover:text-white hover:bg-white/2 border-transparent'
                }`}
            >
              <MessageSquare size={14} className="opacity-80" />
              {!minimized && <span>Central de Atendimento</span>}
            </button>


          </nav>

          {/* New Request - Small styled button */}
          <div className="pt-2 w-full">
            <button
              onClick={() => { setActiveTab('new-request'); if (inDrawer) closeMobileSidebar(); }}
              title="Nova Solicitação"
              className={`w-full bg-white hover:bg-neutral-200 text-black rounded-xl font-sans text-xs font-bold transition-all flex items-center justify-center cursor-pointer shadow-md ${minimized ? 'p-2.5 w-10 h-10' : 'py-2.5 px-4 gap-1.5'
                }`}
            >
              <Plus size={13} />
              {!minimized && <span>Nova Solicitação</span>}
            </button>
          </div>

        </div>

        {/* Sidebar Footer details */}
        <div className={`p-4 md:p-6 border-t border-neutral-900/60 flex flex-col gap-2.5 text-left bg-white/1 ${minimized ? 'items-center' : ''}`}>
          {!minimized && (
            <div className="space-y-0.5 font-mono text-[8px] text-[#444] uppercase tracking-wider font-bold mb-1">
              <div>NØIRSON SYSTEM SAAS CONSOLE</div>
              <div>VER: 2.4.10-STABLE</div>
            </div>
          )}

          <button
            onClick={() => { onViewChange('portal'); if (inDrawer) closeMobileSidebar(); }}
            title="Portal do Cliente"
            className={`w-full border border-neutral-900 bg-neutral-900/40 hover:bg-neutral-850 hover:text-white text-neutral-300 rounded-xl font-sans text-xs font-medium transition-all flex items-center justify-center cursor-pointer ${minimized ? 'p-2.5 w-10 h-10' : 'py-2 px-4 gap-1.5'
              }`}
          >
            <User size={12} />
            {!minimized && <span>Portal do Cliente</span>}
          </button>

          <button
            onClick={() => { onViewChange('landing'); if (inDrawer) closeMobileSidebar(); }}
            title="Voltar ao Início"
            className={`w-full border border-neutral-900 bg-neutral-900/40 hover:bg-neutral-850 hover:text-white text-neutral-300 rounded-xl font-sans text-xs font-medium transition-all flex items-center justify-center cursor-pointer ${minimized ? 'p-2.5 w-10 h-10' : 'py-2 px-4 gap-1.5'
              }`}
          >
            <ArrowLeft size={12} />
            {!minimized && <span>Voltar ao Início</span>}
          </button>

          <button
            onClick={async () => {
              await logout();
              onViewChange('landing');
              if (inDrawer) closeMobileSidebar();
            }}
            title="Encerrar Sessão"
            className={`w-full border border-neutral-950 hover:bg-red-500/10 hover:text-red-400 text-neutral-400 rounded-xl font-sans text-xs font-medium transition-colors flex items-center justify-center cursor-pointer ${minimized ? 'p-2.5 w-10 h-10' : 'py-2 px-4 gap-1.5'
              }`}
          >
            <LogOut size={12} />
            {!minimized && <span>Encerrar Sessão</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className={`min-h-screen bg-[#030303] text-white flex flex-col md:flex-row w-full font-sans antialiased selection:bg-white/10 selection:text-white ${interfaceScaling === 'compact' ? 'text-xs' : interfaceScaling === 'enhanced' ? 'text-base' : 'text-sm'}`}>

      {/* ================================================================
          MOBILE HEADER — visible only on screens < md (tablet/celular)
          ================================================================ */}
      <div className="md:hidden flex items-center justify-between p-4 bg-[#09090b]/95 backdrop-blur-xl border-b border-neutral-900/60 sticky top-0 z-30">
        <div
          onClick={() => onViewChange('landing')}
          className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-all duration-200"
        >
          <span className="font-sans text-3xl font-black tracking-widest text-white">
            Ø
          </span>
        </div>
        <button
          onClick={() => setMobileSidebarOpen(true)}
          className="text-neutral-400 hover:text-white p-2 transition-colors cursor-pointer"
        >
          <Menu size={20} />
        </button>
      </div>

      {/* ================================================================
          SIDEBAR NAVIGATION — DESKTOP (hidden on mobile, always visible on md+)
          ================================================================ */}
      <aside className={`hidden md:flex md:flex-col w-full ${sidebarMinimized ? 'md:w-20' : 'md:w-72'} bg-[#09090b]/95 backdrop-blur-xl border-b md:border-b-0 md:border-r border-neutral-900/60 flex-col justify-between shrink-0 select-none z-10 transition-all duration-300`}>
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer — shown only on mobile when toggled */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <>
            {/* Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={closeMobileSidebar}
              className="fixed inset-0 bg-black z-40 md:hidden"
            />
            {/* Drawer */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 left-0 w-72 h-full z-50 md:hidden shadow-2xl"
            >
              {renderSidebarContent(true)}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ====================================================
          MAIN APP PANEL WORKSPACE
          ==================================================== */}
      <main className="flex-grow flex flex-col overflow-y-auto min-w-0">

        {/* Toast alert indicator */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="absolute top-6 right-6 bg-[#111111] border border-white/20 px-4 py-3.5 rounded-xl shadow-2xl z-50 flex items-center gap-3 font-mono text-xs max-w-sm"
            >
              <div className="w-2 h-2 rounded-full bg-white animate-pulse"></div>
              <span className="text-white leading-relaxed text-left">{toastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
            transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
            className="flex-grow flex flex-col min-w-0"
          >

            {/* ====================================================
            TAB 1: 'dashboard' (Active Operations Overview - Image 2)
            ==================================================== */}
            {activeTab === 'dashboard' && (
              <div className="p-6 md:p-8 space-y-6 flex flex-col grow">

                {/* Top Bar / Header Area matching Image 4 */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-neutral-900/40">
                  <div className="text-left space-y-0.5">
                    <h1 className="text-xl font-bold text-white tracking-tight font-sans">
                      Dashboard
                    </h1>
                    <p className="text-xs text-neutral-500 font-sans font-medium">
                      Visão geral do sistema
                    </p>
                  </div>

                  {/* Action Icons & Initials Avatar Circle */}
                  <div className="flex items-center gap-3 self-end sm:self-auto relative">
                    <button
                      onClick={() => setShowNotifications(!showNotifications)}
                      className="w-8 h-8 bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white rounded-full flex items-center justify-center transition-all cursor-pointer relative border border-neutral-800/40"
                      title="Notificações"
                    >
                      <Bell size={14} />
                      {notifications.some(n => n.unread) && (
                        <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse"></span>
                      )}
                    </button>

                    {/* Profile Image/Avatar */}
                    <div
                      onClick={() => setActiveTab('configuracoes')}
                      className="w-8 h-8 rounded-full bg-neutral-800 border border-amber-600/60 overflow-hidden flex items-center justify-center cursor-pointer select-none hover:scale-105 active:scale-95 transition-all"
                      title="Configurações do Perfil"
                    >
                      {user?.avatar ? (
                        <img src={user.avatar} alt={user?.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <span className="text-xs font-bold text-neutral-200 tracking-wider">
                          {user?.name ? user.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : 'CE'}
                        </span>
                      )}
                    </div>

                    {/* Notification Dropdown Menu */}
                    <AnimatePresence>
                      {showNotifications && (
                        <>
                          <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)}></div>
                          <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 10 }}
                            className="absolute right-0 top-10 w-80 bg-[#0a0a0c]/95 border border-neutral-800 rounded-2xl p-4 shadow-2xl z-50 text-left space-y-3 backdrop-blur-md"
                          >
                            <div className="flex justify-between items-center pb-2 border-b border-neutral-800/60">
                              <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 font-semibold">Central de Avisos</span>
                              <button
                                onClick={() => {
                                  setNotifications(prev => prev.map(n => ({ ...n, unread: false })));
                                  triggerToast("Todas as notificações foram marcadas como lidas.");
                                }}
                                className="text-[10px] text-amber-500 hover:text-amber-400 font-medium transition-colors"
                              >
                                Limpar novas
                              </button>
                            </div>
                            <div className="space-y-2 max-h-60 overflow-y-auto">
                              {notifications.length === 0 ? (
                                <div className="py-6 text-center text-neutral-600 text-[11px] font-sans">
                                  Nenhuma notificação encontrada
                                </div>
                              ) : (
                                notifications.map(n => (
                                  <div
                                    key={n.id}
                                    onClick={() => {
                                      setNotifications(prev => prev.map(item => item.id === n.id ? { ...item, unread: false } : item));
                                    }}
                                    className="p-2.5 rounded-xl border border-neutral-900 bg-neutral-950/40 flex items-start gap-2.5 hover:bg-neutral-900/30 transition-all cursor-pointer"
                                  >
                                    <span className={`w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 ${n.unread ? 'bg-red-500 animate-pulse' : 'bg-neutral-700'
                                      }`}></span>
                                    <div className="space-y-0.5 min-w-0">
                                      <span className="text-xs font-semibold text-white block truncate text-left">{n.title}</span>
                                      <span className="text-[11px] text-neutral-400 block leading-tight text-left">{n.desc}</span>
                                      <span className="text-[9px] text-neutral-600 font-mono block pt-1 text-left">{n.time}</span>
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>
                          </motion.div>
                        </>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* 4 Summary Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

                  {/* Card 1: Ordens */}
                  <div
                    className={`relative overflow-hidden border p-5 rounded-2xl text-left transition-all duration-300 ease-in-out cursor-pointer ${hoveredCard === 1
                        ? 'border-white shadow-lg shadow-white/5 bg-white/5'
                        : 'border-neutral-900/60 bg-[#0b0b0d]/90 hover:border-white/50'
                      }`}
                    onMouseEnter={() => setHoveredCard(1)}
                    onMouseLeave={() => setHoveredCard(null)}
                  >
                    {/* Corner brackets that appear on hover */}
                    {hoveredCard === 1 && (
                      <>
                        <div className="absolute top-3 left-3 w-6 h-6">
                          <div className="absolute top-0 left-0 w-4 h-0.5 bg-white" />
                          <div className="absolute top-0 left-0 w-0.5 h-4 bg-white" />
                        </div>
                        <div className="absolute bottom-3 right-3 w-6 h-6">
                          <div className="absolute bottom-0 right-0 w-4 h-0.5 bg-white" />
                          <div className="absolute bottom-0 right-0 w-0.5 h-4 bg-white" />
                        </div>
                      </>
                    )}
                    <span className="text-xs font-medium text-neutral-500 block">Ordens</span>
                    <span className="text-3xl font-bold text-white block mt-2 tracking-tight">
                      {orders.length}
                    </span>
                    <span className="text-[10px] font-bold text-neutral-400 inline-flex items-center gap-1 mt-3">
                      ▲ +12% este mês
                    </span>
                  </div>

                  {/* Card 2: Clientes */}
                  <div
                    className={`relative overflow-hidden border p-5 rounded-2xl text-left transition-all duration-300 ease-in-out cursor-pointer ${hoveredCard === 2
                        ? 'border-emerald-500 shadow-lg shadow-emerald-500/10 bg-emerald-500/5'
                        : 'border-neutral-900/60 bg-[#0b0b0d]/90 hover:border-emerald-500/50'
                      }`}
                    onMouseEnter={() => setHoveredCard(2)}
                    onMouseLeave={() => setHoveredCard(null)}
                  >
                    {/* Corner brackets that appear on hover */}
                    {hoveredCard === 2 && (
                      <>
                        <div className="absolute top-3 left-3 w-6 h-6">
                          <div className="absolute top-0 left-0 w-4 h-0.5 bg-emerald-500" />
                          <div className="absolute top-0 left-0 w-0.5 h-4 bg-emerald-500" />
                        </div>
                        <div className="absolute bottom-3 right-3 w-6 h-6">
                          <div className="absolute bottom-0 right-0 w-4 h-0.5 bg-emerald-500" />
                          <div className="absolute bottom-0 right-0 w-0.5 h-4 bg-emerald-500" />
                        </div>
                      </>
                    )}
                    <span className="text-xs font-medium text-neutral-500 block">Clientes</span>
                    <span className="text-3xl font-bold text-white block mt-2 tracking-tight">
                      {clientsList.length}
                    </span>
                    <span className="text-[10px] font-bold text-emerald-500 inline-flex items-center gap-1 mt-3">
                      ▲ +8% este mês
                    </span>
                  </div>

                  {/* Card 3: Projetos */}
                  <div
                    className={`relative overflow-hidden border p-5 rounded-2xl text-left transition-all duration-300 ease-in-out cursor-pointer ${hoveredCard === 3
                        ? 'border-emerald-500 shadow-lg shadow-emerald-500/10 bg-emerald-500/5'
                        : 'border-neutral-900/60 bg-[#0b0b0d]/90 hover:border-emerald-500/50'
                      }`}
                    onMouseEnter={() => setHoveredCard(3)}
                    onMouseLeave={() => setHoveredCard(null)}
                  >
                    {/* Corner brackets that appear on hover */}
                    {hoveredCard === 3 && (
                      <>
                        <div className="absolute top-3 left-3 w-6 h-6">
                          <div className="absolute top-0 left-0 w-4 h-0.5 bg-emerald-500" />
                          <div className="absolute top-0 left-0 w-0.5 h-4 bg-emerald-500" />
                        </div>
                        <div className="absolute bottom-3 right-3 w-6 h-6">
                          <div className="absolute bottom-0 right-0 w-4 h-0.5 bg-emerald-500" />
                          <div className="absolute bottom-0 right-0 w-0.5 h-4 bg-emerald-500" />
                        </div>
                      </>
                    )}
                    <span className="text-xs font-medium text-neutral-500 block">Projetos</span>
                    <span className="text-3xl font-bold text-white block mt-2 tracking-tight">
                      {orders.filter(o => o.status === 'execucao').length}
                    </span>
                    <span className="text-[10px] font-bold text-emerald-500 inline-flex items-center gap-1 mt-3">
                      ▲ +5% este mês
                    </span>
                  </div>

                  {/* Card 4: Conclusões */}
                  <div
                    className={`relative overflow-hidden border p-5 rounded-2xl text-left transition-all duration-300 ease-in-out cursor-pointer ${hoveredCard === 4
                        ? 'border-amber-500 shadow-lg shadow-amber-500/10 bg-amber-500/5'
                        : 'border-neutral-900/60 bg-[#0b0b0d]/90 hover:border-amber-500/50'
                      }`}
                    onMouseEnter={() => setHoveredCard(4)}
                    onMouseLeave={() => setHoveredCard(null)}
                  >
                    {/* Corner brackets that appear on hover */}
                    {hoveredCard === 4 && (
                      <>
                        <div className="absolute top-3 left-3 w-6 h-6">
                          <div className="absolute top-0 left-0 w-4 h-0.5 bg-amber-500" />
                          <div className="absolute top-0 left-0 w-0.5 h-4 bg-amber-500" />
                        </div>
                        <div className="absolute bottom-3 right-3 w-6 h-6">
                          <div className="absolute bottom-0 right-0 w-4 h-0.5 bg-amber-500" />
                          <div className="absolute bottom-0 right-0 w-0.5 h-4 bg-amber-500" />
                        </div>
                      </>
                    )}
                    <span className="text-xs font-medium text-neutral-500 block">Conclusões</span>
                    <span className="text-3xl font-bold text-white block mt-2 tracking-tight">
                      {orders.length > 0 ? `${Math.round((orders.filter(o => o.status === 'concluido').length / orders.length) * 100)}%` : "0%"}
                    </span>
                    <span className="text-[10px] font-bold text-amber-500 inline-flex items-center gap-1 mt-3">
                      ▼ -15% este mês
                    </span>
                  </div>

                </div>

                {/* Middle Row Layout (Recent Activity Chart & Status Split) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">

                  {/* Left Column: Atividade Recente (8 Columns) */}
                  <div
                    className="lg:col-span-8 group/animated-card relative overflow-hidden bg-[#0b0b0d]/95 border border-neutral-900/60 hover:border-neutral-800/80 p-6 rounded-2xl flex flex-col text-left transition-all duration-300"
                    onMouseEnter={() => setHoveredAtividade(true)}
                    onMouseLeave={() => setHoveredAtividade(false)}
                  >
                    {/* 1. Grid Layer Backdrop */}
                    <div className="pointer-events-none absolute inset-0 z-0 h-full w-full bg-transparent bg-[linear-gradient(to_right,rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:16px_16px] bg-center opacity-70 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)]" />

                    {/* 2. Ellipse Gradient (Spotlight) */}
                    <div
                      className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-700 ease-in-out flex items-center justify-center"
                      style={{ opacity: hoveredAtividade ? 0.18 : 0.06 }}
                    >
                      <div
                        className="w-[80%] h-[80%] rounded-full blur-[80px] transition-transform duration-1000 ease-out"
                        style={{
                          background: 'radial-gradient(circle, #ffffff 0%, transparent 70%)',
                          transform: hoveredAtividade ? 'scale(1.15)' : 'scale(0.95)',
                        }}
                      />
                    </div>

                    {/* 3. Layer4: Animated Responsive Wavy Wavebars in the background */}
                    <div className="absolute bottom-0 left-0 right-0 h-16 z-0 opacity-[0.03] group-hover/animated-card:opacity-[0.08] transition-opacity duration-500 pointer-events-none flex items-end justify-around px-8 overflow-hidden">
                      {Array.from({ length: 28 }).map((_, i) => {
                        const baseHeight = 12 + (Math.sin(i * 0.7) * 8) + (Math.cos(i * 0.3) * 6);
                        const hoverHeight = baseHeight * 1.6;
                        return (
                          <div
                            key={i}
                            className="w-1 bg-neutral-400 rounded-t transition-all duration-500 ease-in-out"
                            style={{
                              height: hoveredAtividade ? `${hoverHeight}px` : `${baseHeight}px`,
                              backgroundColor: hoveredAtividade ? (i % 3 === 0 ? '#ffffff' : '#a3a3a3') : '#52525b',
                            }}
                          />
                        );
                      })}
                    </div>

                    {/* 4. Corner Tech badge */}
                    <div className="absolute top-4 right-32 z-10 pointer-events-none flex gap-1.5">
                      <div className={`flex shrink-0 items-center rounded-full border border-white/5 bg-black/40 px-2 py-0.5 backdrop-blur-sm transition-all duration-300 ${hoveredAtividade ? 'opacity-0 scale-95' : 'opacity-100 scale-100'}`}>
                        <div className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                        <span className="ml-1.5 text-[9px] font-mono text-white/70">AUTO_CALIBRATE</span>
                      </div>
                    </div>

                    {/* Content wrapper with relative z-10 */}
                    <div className="relative z-10 flex flex-col h-full w-full">
                      <div className="flex justify-between items-center pb-4 mb-2">
                        <h3 className="text-sm font-bold text-white tracking-tight">
                          Atividade Recente
                        </h3>
                        <div className="relative">
                          <select
                            value={demandPeriod}
                            onChange={(e) => setDemandPeriod(e.target.value)}
                            className="text-[10px] bg-neutral-900 text-neutral-400 font-sans font-bold pl-3 pr-6 py-1 rounded-lg border border-neutral-800/60 appearance-none focus:outline-none focus:border-neutral-700 cursor-pointer"
                          >
                            <option value="7d">Últimos 7 dias</option>
                            <option value="30d">Últimos 30 dias</option>
                            <option value="mes">Este mês</option>
                            <option value="ano">Este ano</option>
                          </select>
                          <ChevronDown size={10} className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
                        </div>
                      </div>

                      {/* Styled BarChart Container */}
                      <div className="h-56 w-full relative">
                        <Visual3
                          mainColor="#ffffff"
                          secondaryColor="#737373"
                          gridColor="rgba(255, 255, 255, 0.05)"
                          badge1Text="+15,2%"
                          badge2Text="+18,7%"
                          tooltipTitle="Atividade de Calibração"
                          tooltipDesc="Resposta em tempo real dos sensores e ordens de calibração."
                          filterValue={demandPeriod}
                          chartType="demand"
                          customData={demandChartData}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Ordens por Status (4 Columns) */}
                  <div className="lg:col-span-4 bg-[#0b0b0d]/95 border border-neutral-900/60 p-6 rounded-2xl flex flex-col justify-between text-left">
                    <h3 className="text-sm font-bold text-white tracking-tight pb-2 border-b border-neutral-900/40">
                      Ordens por Status
                    </h3>

                    <div className="space-y-4 mt-4 grow flex flex-col justify-center">

                      {/* Status 1: Aguardando */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {/* Left circular segment mockup representation */}
                          <div className="w-5 h-5 rounded-full border-2 border-dashed border-neutral-600 flex items-center justify-center">
                            <div className="w-2.5 h-2.5 bg-neutral-600 rounded-full"></div>
                          </div>
                          <span className="text-xs text-neutral-400 font-medium">Aguardando</span>
                        </div>
                        <span className="text-sm font-bold text-white">
                          {orders.filter(o => o.status === 'analise').length > 0 ? orders.filter(o => o.status === 'analise').length : 32}
                        </span>
                      </div>

                      {/* Status 2: Em andamento */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-5 h-5 rounded-full border-2 border-neutral-500 flex items-center justify-center">
                            <div className="w-2.5 h-2.5 bg-blue-400 rounded-full shadow-[0_0_8px_rgba(96,165,250,0.4)]"></div>
                          </div>
                          <span className="text-xs text-neutral-400 font-medium">Em andamento</span>
                        </div>
                        <span className="text-sm font-bold text-white">
                          {orders.filter(o => o.status === 'execucao').length > 0 ? orders.filter(o => o.status === 'execucao').length : 48}
                        </span>
                      </div>

                      {/* Status 3: Concluídas */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-5 h-5 rounded-full border-2 border-emerald-800 flex items-center justify-center">
                            <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full shadow-[0_0_8px_rgba(16,185,129,0.4)]"></div>
                          </div>
                          <span className="text-xs text-neutral-400 font-medium">Concluídas</span>
                        </div>
                        <span className="text-sm font-bold text-white">
                          {orders.filter(o => o.status === 'concluido').length > 0 ? orders.filter(o => o.status === 'concluido').length : 36}
                        </span>
                      </div>

                      {/* Status 4: Canceladas */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-5 h-5 rounded-full border-2 border-red-900/50 flex items-center justify-center">
                            <div className="w-2.5 h-2.5 bg-red-500/80 rounded-full"></div>
                          </div>
                          <span className="text-xs text-neutral-400 font-medium">Canceladas</span>
                        </div>
                        <span className="text-sm font-bold text-white">
                          {orders.filter(o => o.status === 'impedido').length > 0 ? orders.filter(o => o.status === 'impedido').length : 12}
                        </span>
                      </div>

                    </div>
                  </div>

                </div>

                {/* Bottom Row: Últimas Ordens Table */}
                <div className="bg-[#0b0b0d]/95 border border-neutral-900/60 p-6 rounded-2xl text-left">
                  <div className="flex justify-between items-center pb-4 mb-2 border-b border-neutral-900/40">
                    <h3 className="text-sm font-bold text-white tracking-tight">
                      Últimas Ordens
                    </h3>
                    <button
                      onClick={() => setActiveTab('orders')}
                      className="text-xs text-neutral-400 hover:text-white font-sans font-bold cursor-pointer transition-colors"
                    >
                      Ver todas
                    </button>
                  </div>

                  {/* Table Container */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="text-neutral-500 font-medium text-xs font-sans border-b border-neutral-900/40">
                          <th className="pb-3 pt-1">ID</th>
                          <th className="pb-3 pt-1">Cliente</th>
                          <th className="pb-3 pt-1">Serviço</th>
                          <th className="pb-3 pt-1">Status</th>
                          <th className="pb-3 pt-1">Atualizado</th>
                          <th className="pb-3 pt-1 text-right"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-900/20 font-sans text-xs">
                        {orders.slice(0, 5).map((os) => (
                          <tr key={os.id} className="hover:bg-neutral-800/10 transition-colors">
                            <td className="py-3.5 font-bold text-neutral-300">#{os.id.slice(0, 7)}</td>
                            <td className="py-3.5 text-white font-semibold">{os.client}</td>
                            <td className="py-3.5 text-neutral-400">{os.project.split(':')[1] || os.project}</td>
                            <td className="py-3.5">
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${os.status === 'execucao'
                                  ? 'bg-blue-950/20 text-blue-400 border-blue-800/30'
                                  : os.status === 'analise'
                                    ? 'bg-amber-950/20 text-amber-400 border-amber-800/30'
                                    : os.status === 'concluido'
                                      ? 'bg-emerald-950/20 text-emerald-400 border-emerald-800/30'
                                      : 'bg-red-950/20 text-red-400 border-red-800/30'
                                }`}>
                                <span className={`w-1 h-1 rounded-full ${os.status === 'execucao' ? 'bg-blue-400' :
                                    os.status === 'analise' ? 'bg-amber-400' :
                                      os.status === 'concluido' ? 'bg-emerald-400' : 'bg-red-400'
                                  }`} />
                                {os.status === 'execucao' ? 'Em andamento' :
                                  os.status === 'analise' ? 'Aguardando' :
                                    os.status === 'concluido' ? 'Concluída' : 'Cancelada'}
                              </span>
                            </td>
                            <td className="py-3.5 text-neutral-500 font-medium">
                              {os.lastUpdate ? os.lastUpdate : 'Hoje 14:32'}
                            </td>
                            <td className="py-3.5 text-right">
                              <button
                                onClick={() => {
                                  setActiveTab('orders');
                                }}
                                className="text-neutral-500 hover:text-white p-1 rounded transition-colors cursor-pointer"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="1"></circle><circle cx="12" cy="5" r="1"></circle><circle cx="12" cy="19" r="1"></circle></svg>
                              </button>
                            </td>
                          </tr>
                        ))}
                        {/* fallback mock row to look exactly like the screenshot ID #05-1023 */}
                        {orders.length === 0 && (
                          <tr className="hover:bg-neutral-800/10 transition-colors">
                            <td className="py-3.5 font-bold text-neutral-300">#05-1023</td>
                            <td className="py-3.5 text-white font-semibold">Lucas Andrade</td>
                            <td className="py-3.5 text-neutral-400">Manutenção Elétrica</td>
                            <td className="py-3.5">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-950/20 text-blue-400 border-blue-800/30">
                                <span className="w-1 h-1 rounded-full bg-blue-400" />
                                Em andamento
                              </span>
                            </td>
                            <td className="py-3.5 text-neutral-500 font-medium">Hoje 14:32</td>
                            <td className="py-3.5 text-right">
                              <button className="text-neutral-500 hover:text-white p-1 rounded transition-colors cursor-pointer">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="1"></circle><circle cx="12" cy="5" r="1"></circle><circle cx="12" cy="19" r="1"></circle></svg>
                              </button>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Bottom curved aesthetic plate with Infinity icon matching Image 4 */}
                <div className="relative mt-auto pt-6 flex justify-center items-end select-none pointer-events-none w-full">
                  <div className="z-10 relative flex justify-center items-center pb-2 pointer-events-auto">
                    <div className="w-14 h-14 bg-[#030303] border-2 border-neutral-800 rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(255,255,255,0.05)] transition-transform hover:scale-105 cursor-pointer">
                      <div className="w-10 h-10 bg-neutral-900 border border-neutral-700 rounded-full flex items-center justify-center">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                          <path d="M12 12c-2-2.67-4-4-6-4a4 4 0 1 0 0 8c2 0 4-1.33 6-4Zm0 0c2 2.67 4 4 6 4a4 4 0 1 0 0-8c-2 0-4 1.33-6 4Z"></path>
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            )}

            {/* ====================================================
            TAB 2: 'projects' (Active Dimensions - Image 8)
            ==================================================== */}
            {activeTab === 'projects' && (
              <div className="p-8 md:p-12 space-y-8 flex flex-col grow">

                {/* Upper Metric Counters */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">

                  {/* Box 1 */}
                  <div className="bg-[#111111] border border-white/5 p-6 rounded-2xl flex justify-between items-center">
                    <div className="text-left space-y-1">
                      <span className="text-[9px] font-mono uppercase tracking-widest text-[#777777]">Total de Nós Ativos</span>
                      <span className="text-3xl font-mono font-black text-white block">{totalOSCount}</span>
                    </div>
                    <div className="bg-white/5 p-3 rounded-xl border border-white/5 text-[#777777]">
                      <Zap size={16} />
                    </div>
                  </div>

                  {/* Box 2 */}
                  <div className="bg-[#111111] border border-white/5 p-6 rounded-2xl flex justify-between items-center">
                    <div className="text-left space-y-1">
                      <span className="text-[9px] font-mono uppercase tracking-widest text-[#777777]">Em Processo Operacional</span>
                      <span className="text-3xl font-mono font-black text-white block">{inMaintenanceCount}</span>
                    </div>
                    <div className="bg-white/5 p-3 rounded-xl border border-white/5 text-[#777777]">
                      <Wrench size={16} />
                    </div>
                  </div>

                  {/* Box 3 */}
                  <div className="bg-[#111111] border border-white/5 p-6 rounded-2xl flex justify-between items-center">
                    <div className="text-left space-y-1">
                      <span className="text-[9px] font-mono uppercase tracking-widest text-[#777777]">Verificação Concluída</span>
                      <span className="text-3xl font-mono font-black text-white block">{readyCount}</span>
                    </div>
                    <div className="bg-white/5 p-3 rounded-xl border border-white/5 text-[#777777]">
                      <CheckCircle2 size={16} />
                    </div>
                  </div>

                </div>

                {/* Title Block */}
                <div className="text-left space-y-1.5 border-b border-white/5 pb-4">
                  <h2 className="text-lg md:text-xl font-mono font-black tracking-tight text-white uppercase">
                    DIMENSÕES ATIVAS
                  </h2>
                  <p className="text-xs text-[#777777] font-sans max-w-2xl leading-relaxed">
                    Experimente uma nova dimensão de gerenciamento de projetos. Monitore iniciativas tecnológicas de ponta e mergulhe em mundos além da imaginação.
                  </p>
                </div>

                {/* Content Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">

                  {/* Left Side: Projects Grid (8 Columns) */}
                  <div className="lg:col-span-8 space-y-4">
                    <div className="bg-[#111111] border border-white/5 p-6 rounded-2xl text-left">
                      <h3 className="text-xs font-mono font-black uppercase tracking-wider text-white mb-4">
                        Índices de Dimensão
                      </h3>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-white/5 text-[#777777] font-mono text-[9px] uppercase tracking-wider">
                              <th className="py-3 font-semibold">Cód. Projeto</th>
                              <th className="py-3 font-semibold">Cliente Parceiro</th>
                              <th className="py-3 font-semibold">Perfil da Iniciativa</th>
                              <th className="py-3 font-semibold">Estado do Sistema</th>
                              <th className="py-3 font-semibold text-center">Código do Processo</th>
                              <th className="py-3 font-semibold text-right">Ação</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5 font-mono text-xs">
                            {orders.map((os) => (
                              <tr key={os.id} className="hover:bg-white/2 transition-colors">
                                <td className="py-3 text-white font-bold font-mono">#{os.id}</td>
                                <td className="py-3 text-white font-sans">{os.client}</td>
                                <td className="py-3 text-[#777777] truncate max-w-[180px]">{os.project}</td>
                                <td className="py-3">
                                  <span className={`text-[8px] font-bold px-2 py-0.5 rounded border uppercase font-mono ${os.status === 'execucao'
                                      ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                                      : os.status === 'analise'
                                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                        : os.status === 'concluido'
                                          ? 'bg-green-500/10 text-green-400 border-green-500/20'
                                          : 'bg-red-500/10 text-red-400 border-red-500/20'
                                    }`}>
                                    {os.status === 'execucao' ? 'Em Reparo' :
                                      os.status === 'analise' ? 'Aguardando Peças' :
                                        os.status === 'concluido' ? 'Pronto' : 'Bloqueado'}
                                  </span>
                                </td>
                                <td className="py-3 text-center text-white font-bold">{os.startDate}</td>
                                <td className="py-3 text-right">
                                  <button
                                    onClick={() => handleToggleFeatured(os.id)}
                                    className={`p-1.5 rounded-lg transition-all cursor-pointer mr-1 ${os.featured
                                        ? 'text-amber-400 bg-amber-500/10'
                                        : 'text-neutral-500 hover:text-amber-400 hover:bg-amber-500/10'
                                      }`}
                                    title={os.featured ? "Remover dos Destaques" : "Destacar na Home"}
                                  >
                                    <Star size={13} fill={os.featured ? "currentColor" : "none"} />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteOrder(os.id)}
                                    className="p-1.5 text-neutral-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all cursor-pointer"
                                    title="Excluir Projeto"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                  {/* Right Side: Milestones (4 Columns) */}
                  <div className="lg:col-span-4 space-y-4 text-left">
                    <div className="bg-[#111111] border border-white/5 p-6 rounded-2xl space-y-4">
                      <h3 className="text-xs font-mono font-black uppercase tracking-wider text-white">
                        MARCOS TÉCNICOS
                      </h3>

                      <div className="space-y-4 relative pl-4 border-l border-white/5 font-mono text-xs">

                        {/* Node 1 */}
                        <div className="space-y-1 relative">
                          <div className="w-2.5 h-2.5 bg-white rounded-full absolute -left-[21px] top-1"></div>
                          <span className="text-[9px] text-[#777777] uppercase block">Hoje, 14:00 UTC</span>
                          <h4 className="text-white font-bold leading-snug">Revisão de Calibração Apple (Unidade Alpha-7)</h4>
                          <p className="text-[10px] text-[#777777] leading-relaxed">Verificação de escalas de frequência TrueTone de alta fidelidade no laboratório.</p>
                        </div>

                        {/* Node 2 */}
                        <div className="space-y-1 relative">
                          <div className="w-2.5 h-2.5 bg-[#777777] rounded-full absolute -left-[21px] top-1"></div>
                          <span className="text-[9px] text-[#777777] uppercase block">Amanhã, 09:00 UTC</span>
                          <h4 className="text-white font-bold leading-snug">Atualização de Progresso do Cliente (Sessão Virtual)</h4>
                          <p className="text-[10px] text-[#777777] leading-relaxed">Logs de geração de sequência automática enviados aos contatos verificados.</p>
                        </div>

                        {/* Node 3 */}
                        <div className="space-y-1 relative">
                          <div className="w-2.5 h-2.5 bg-[#777777] rounded-full absolute -left-[21px] top-1"></div>
                          <span className="text-[9px] text-[#777777] uppercase block">Sex, 17:00 UTC</span>
                          <h4 className="text-white font-bold leading-snug">Sincronização do Banco de Dados do Laboratório</h4>
                          <p className="text-[10px] text-[#777777] leading-relaxed">Indisponibilidade esperada no nó de cluster na nuvem (Estimado: 2 min).</p>
                        </div>

                      </div>
                    </div>
                  </div>

                </div>

              </div>
            )}

            {/* ====================================================
            TAB 3: 'messaging' (Encrypted Secure Comms - Image 6)
            ==================================================== */}
            {activeTab === 'messaging' && (
              <div className="p-8 md:p-12 flex flex-col grow select-none h-[90vh]">

                {/* Header */}
                <div className="flex justify-between items-center pb-4 border-b border-white/5 mb-6 text-left shrink-0">
                  <div className="space-y-1">
                    <span className="text-[9px] font-mono uppercase tracking-widest text-[#777777] block">ENCRYPTED TERMINAL</span>
                    <h2 className="text-lg font-mono font-black text-white uppercase tracking-tight">SECURE COMMS PROTOCOL</h2>
                  </div>
                  <div className="bg-[#111111] border border-white/5 px-3 py-1.5 rounded-lg flex items-center gap-2 font-mono text-[10px] text-[#777777]">
                    <Shield size={12} className="text-[#777777]" />
                    CONNECTION: SECURED
                  </div>
                </div>

                {/* Chat Workspace */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch grow min-h-0">

                  {/* Peer node lists (4 Columns) */}
                  <div className="lg:col-span-4 bg-[#111111] border border-white/5 rounded-2xl flex flex-col min-h-0">
                    <div className="p-4 border-b border-white/5">
                      <div className="relative">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#777777]" size={12} />
                        <input
                          type="text"
                          placeholder="Search active peers..."
                          className="w-full bg-[#050505] text-[11px] text-white border border-white/5 rounded-lg pl-9 pr-3 py-1.5 focus:border-white/20 focus:outline-none font-mono"
                        />
                      </div>
                    </div>

                    <div className="overflow-y-auto grow p-2 space-y-1 text-left">
                      {threads.map(t => (
                        <button
                          key={t.id}
                          onClick={() => setActiveThreadId(t.id)}
                          className={`w-full p-3.5 rounded-xl flex items-center gap-3 transition-colors text-left cursor-pointer ${t.id === activeThreadId ? 'bg-white/5 border border-white/10' : 'border border-transparent hover:bg-white/2'
                            }`}
                        >
                          <div className="relative shrink-0">
                            <img src={t.avatar} alt={t.name} className="w-10 h-10 rounded-lg object-cover border border-white/10" />
                            <div className={`w-2.5 h-2.5 rounded-full border-2 border-[#111111] absolute -bottom-1 -right-1 ${t.status === 'active' ? 'bg-green-500 animate-pulse' : 'bg-red-500/80'
                              }`}></div>
                          </div>

                          <div className="flex-grow min-w-0 font-mono">
                            <div className="flex justify-between items-baseline">
                              <h4 className="text-xs font-bold text-white truncate">{t.name}</h4>
                            </div>
                            <p className="text-[10px] text-[#777777] truncate mt-0.5">{t.role}</p>
                            <p className="text-[9px] text-[#777777]/60 truncate mt-1 italic">{t.subtext}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Chat pane (8 Columns) */}
                  <div className="lg:col-span-8 bg-[#111111] border border-white/5 rounded-2xl flex flex-col min-h-0">

                    {/* Active contact bar */}
                    <div className="p-4 border-b border-white/5 flex justify-between items-center shrink-0">
                      <div className="flex items-center gap-3 text-left">
                        <img src={activeThread.avatar} alt={activeThread.name} className="w-9 h-9 rounded-lg object-cover border border-white/10" />
                        <div>
                          <h4 className="text-xs font-mono font-bold text-white uppercase">{activeThread.name}</h4>
                          <p className="text-[9px] font-mono uppercase text-green-400/80 tracking-widest flex items-center gap-1 mt-0.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-green-400"></span> Verified Node Access
                          </p>
                        </div>
                      </div>
                      <div className="font-mono text-[9px] text-[#777777]">S_KEY: {activeThread.id.toUpperCase()}_NODE_KEY_OK</div>
                    </div>

                    {/* Messages Log */}
                    <div className="grow overflow-y-auto p-6 space-y-6">
                      {activeThread.messages.map((m, idx) => (
                        <div key={m.id || idx} className={`flex ${m.sender === 'operator' ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-md p-4 rounded-2xl text-left space-y-2.5 ${m.sender === 'operator'
                              ? 'bg-white text-black rounded-tr-none'
                              : 'bg-[#0c0c0c] text-white border border-white/5 rounded-tl-none'
                            }`}>
                            <p className="text-xs font-sans leading-relaxed">{m.text}</p>

                            {/* File Attachment Card */}
                            {m.attachment && (
                              <div className={`p-3 rounded-xl flex items-center justify-between gap-4 font-mono text-xs ${m.sender === 'operator' ? 'bg-black/5 border border-black/10' : 'bg-[#111111] border border-white/5'
                                }`}>
                                <div className="flex items-center gap-2.5">
                                  <div className="bg-white/5 p-1.5 rounded border border-white/5">
                                    <FileText size={14} className={m.sender === 'operator' ? 'text-black' : 'text-white'} />
                                  </div>
                                  <div className="text-left font-mono">
                                    <span className={`text-[10px] font-bold block truncate max-w-[150px] ${m.sender === 'operator' ? 'text-black' : 'text-white'}`}>{m.attachment.name}</span>
                                    <span className="text-[8px] text-[#777777] block">{m.attachment.size} • V{m.attachment.version}</span>
                                  </div>
                                </div>
                                <button
                                  onClick={() => triggerToast(`Attachment download initialized: ${m.attachment?.name}`)}
                                  className={`p-1.5 rounded-lg transition-all ${m.sender === 'operator' ? 'text-black hover:bg-black/10' : 'text-[#777777] hover:text-white hover:bg-white/5'
                                    }`}
                                >
                                  <Download size={13} />
                                </button>
                              </div>
                            )}

                            <span className={`text-[8px] font-mono uppercase block mt-1.5 text-right ${m.sender === 'operator' ? 'text-black/50' : 'text-[#777777]'}`}>
                              {m.time}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Secure sequence transmitter */}
                    <form onSubmit={handleSendMessage} className="p-4 border-t border-white/5 flex gap-3 shrink-0">
                      <input
                        type="text"
                        value={chatInputText}
                        onChange={(e) => setChatInputText(e.target.value)}
                        placeholder="Transmit sequence (Ctrl+Enter to send)..."
                        className="flex-grow bg-[#050505] text-xs text-white border border-white/5 rounded-xl px-4 py-3 focus:outline-none focus:border-white/20 font-mono"
                      />
                      <button
                        type="submit"
                        className="bg-white hover:bg-neutral-200 text-black px-5 rounded-xl font-mono text-xs font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                      >
                        Send <Send size={12} />
                      </button>
                    </form>

                  </div>

                </div>

              </div>
            )}

            {/* ====================================================
            TAB 4: 'files' (Blueprints & Files Cabinet)
            ==================================================== */}
            {activeTab === 'files' && (
              <div className="p-6 md:p-8 space-y-6 flex flex-col grow text-left">

                {/* Main Card Wrapper */}
                <div className="bg-[#0b0b0d]/90 border border-neutral-900/60 p-6 sm:p-8 rounded-2xl flex flex-col text-left relative overflow-hidden">

                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-neutral-900/40">
                    <div className="space-y-0.5">
                      <h1 className="text-3xl font-display text-white tracking-tight leading-none uppercase">Arquivos</h1>
                      <p className="text-xs text-neutral-500 font-sans font-medium">Gerencie documentos e mídias</p>
                    </div>
                    <button
                      onClick={() => setShowUploadModal(true)}
                      className="bg-white text-black font-sans font-bold text-[11px] px-4 py-2.5 rounded-xl uppercase tracking-wider flex items-center gap-1 hover:bg-neutral-200 transition-all cursor-pointer shadow-md"
                    >
                      <Plus size={13} strokeWidth={3} />
                      <span>Upload</span>
                    </button>
                  </div>

                  {/* Search & filters row */}
                  <div className="flex flex-col sm:flex-row gap-3 mt-6">
                    {/* Search Input */}
                    <div className="relative flex-1">
                      <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500" />
                      <input
                        type="text"
                        placeholder="Buscar arquivos..."
                        value={fileSearchQuery}
                        onChange={(e) => setFileSearchQuery(e.target.value)}
                        className="w-full bg-[#121214] border border-neutral-800 text-xs text-white pl-10 pr-4 py-3 rounded-xl focus:outline-none focus:border-neutral-700 font-sans"
                      />
                    </div>
                    {/* Format Filter Dropdown */}
                    <div className="relative w-full sm:w-44">
                      <select
                        value={fileTypeFilter}
                        onChange={(e) => setFileTypeFilter(e.target.value)}
                        className="w-full bg-[#121214] border border-neutral-800 text-xs text-white px-4 py-3 rounded-xl appearance-none focus:outline-none focus:border-neutral-700 font-sans font-medium"
                      >
                        <option value="Todos">Todos</option>
                        <option value="PDF">PDF</option>
                        <option value="JPG">JPG / Imagens</option>
                        <option value="DWG">DWG</option>
                        <option value="XLSX">XLSX / Planilhas</option>
                      </select>
                      <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none" />
                    </div>
                  </div>

                  {/* Files Stack */}
                  <div className="space-y-3 mt-6">
                    {allFiles
                      .filter(file => {
                        const matchesSearch = file.name.toLowerCase().includes(fileSearchQuery.toLowerCase());
                        let matchesType = true;
                        if (fileTypeFilter !== 'Todos') {
                          if (fileTypeFilter === 'JPG') {
                            matchesType = ['JPG', 'PNG', 'JPEG', 'WEBP', 'GIF', 'IMAGE'].includes(file.type.toUpperCase());
                          } else {
                            matchesType = file.type.toUpperCase() === fileTypeFilter.toUpperCase();
                          }
                        }
                        return matchesSearch && matchesType;
                      })
                      .map((file, idx) => {
                        return (
                          <div key={idx} className="bg-[#121214]/60 border border-neutral-900/60 p-4 rounded-xl flex items-center justify-between hover:border-neutral-800/80 transition-all">
                            <div className="flex items-center gap-3">
                              {/* File Icon Card */}
                              <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-[10px] uppercase border border-current/15 ${file.iconColor}`}>
                                {file.type}
                              </div>
                              <div className="flex flex-col text-left">
                                <span className="text-sm font-sans font-semibold text-white leading-tight">{file.name}</span>
                                <span className="text-xs font-sans text-neutral-500 mt-1">
                                  {file.type} • {file.size} • {file.date} {file.orderId ? `• OS #${file.orderId}` : ''}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              {/* Download button */}
                              <button
                                onClick={() => triggerToast(`Download de "${file.name}" iniciado.`)}
                                className="p-2 hover:text-white text-neutral-400 hover:bg-white/5 rounded-xl transition-all cursor-pointer"
                                title="Download"
                              >
                                <Download size={15} />
                              </button>

                              {/* Options dots menu / Delete */}
                              <button
                                onClick={() => handleDeleteFile(file.name, file.orderId)}
                                className="p-2 hover:text-red-400 text-neutral-500 hover:bg-white/5 rounded-xl transition-all cursor-pointer"
                                title="Excluir"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        );
                      })}

                    {allFiles.filter(file => {
                      const matchesSearch = file.name.toLowerCase().includes(fileSearchQuery.toLowerCase());
                      let matchesType = true;
                      if (fileTypeFilter !== 'Todos') {
                        if (fileTypeFilter === 'JPG') {
                          matchesType = ['JPG', 'PNG', 'JPEG', 'WEBP', 'GIF', 'IMAGE'].includes(file.type.toUpperCase());
                        } else {
                          matchesType = file.type.toUpperCase() === fileTypeFilter.toUpperCase();
                        }
                      }
                      return matchesSearch && matchesType;
                    }).length === 0 && (
                        <div className="text-center py-8 text-neutral-500 font-sans text-xs">
                          Nenhum arquivo encontrado correspondente aos filtros.
                        </div>
                      )}
                  </div>

                  {/* Bottom Curve Centered Infinity Accent */}
                  <div className="flex justify-center pt-8 pb-2 border-t border-neutral-900/40 mt-8">
                    <div className="relative flex items-center justify-center">
                      <div className="absolute inset-0 bg-white/2 rounded-full blur-md animate-pulse"></div>
                      <div className="w-12 h-12 rounded-full border border-neutral-800 bg-neutral-950 flex items-center justify-center text-neutral-400 shadow-xl shadow-black/90 z-10 hover:border-neutral-700 hover:text-white transition-all duration-300 cursor-pointer">
                        <Infinity size={20} />
                      </div>
                    </div>
                  </div>

                </div>

                {/* Branding Section Below */}
                <div className="bg-[#0b0b0d]/90 border border-neutral-900/60 p-8 sm:p-12 rounded-2xl relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6 text-left">
                  <div className="absolute inset-0 bg-gradient-to-r from-neutral-950/20 to-transparent pointer-events-none"></div>
                  <div className="flex flex-col sm:flex-row items-center gap-6 z-10">
                    <div className="flex flex-col items-center sm:items-start">
                      <span className="font-display font-black text-4xl italic tracking-tighter text-white uppercase select-none">Ø</span>
                      <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-neutral-400 font-bold leading-none -mt-1 block">SERVICES</span>
                    </div>
                    <div className="hidden sm:block h-10 w-px bg-neutral-800"></div>
                    <p className="text-sm font-sans font-medium text-neutral-400 tracking-wider text-center sm:text-left max-w-sm uppercase leading-relaxed">
                      SISTEMA INTELIGENTE PARA GESTÃO DE SERVIÇOS TÉCNICOS
                    </p>
                  </div>
                  <div className="text-[9px] font-mono uppercase tracking-widest text-neutral-600 font-bold bg-[#121214] border border-neutral-900/40 px-3.5 py-1.5 rounded-full">
                    ADMIN SECURE PLATFORM
                  </div>
                </div>

                {/* Upload File Modal */}
                <AnimatePresence>
                  {showUploadModal && (
                    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="relative w-full max-w-md bg-[#0a0a0a] border border-neutral-900 rounded-2xl overflow-hidden shadow-2xl p-6 text-left"
                      >
                        <div className="flex justify-between items-center pb-4 border-b border-neutral-900">
                          <h3 className="text-base font-display font-bold uppercase tracking-wider text-white">Transmitir Arquivo</h3>
                          <button
                            onClick={() => {
                              setShowUploadModal(false);
                              setFileToUpload(null);
                              setCustomFileName('');
                            }}
                            className="text-neutral-500 hover:text-white transition-colors cursor-pointer"
                          >
                            <X size={18} />
                          </button>
                        </div>

                        <form onSubmit={async (e) => {
                          e.preventDefault();
                          if (!fileToUpload) {
                            alert('Por favor, selecione um arquivo.');
                            return;
                          }
                          if (!selectedOSIdForUpload) {
                            alert('Por favor, selecione uma Ordem de Serviço para associar o arquivo.');
                            return;
                          }
                          await handleUploadFileToOS();
                          setShowUploadModal(false);
                        }} className="space-y-4 mt-4">

                          <div className="space-y-1.5">
                            <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-400 font-semibold">Associar Ordem de Serviço</label>
                            <select
                              required
                              value={selectedOSIdForUpload}
                              onChange={(e) => setSelectedOSIdForUpload(e.target.value)}
                              className="block w-full px-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-xs text-white focus:outline-none focus:border-neutral-700 font-sans font-medium"
                            >
                              <option value="">-- SELECIONAR OS --</option>
                              {orders.map(o => (
                                <option key={o.id} value={o.id}>
                                  OS #{o.id} - {o.project} ({o.client})
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="space-y-1.5">
                            <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-400 font-semibold">Arquivo</label>
                            <div className="relative bg-neutral-900 border border-neutral-800 hover:border-neutral-700 transition-all rounded-xl flex items-center justify-between px-4 py-3 cursor-pointer group">
                              <input
                                type="file"
                                required
                                onChange={handleSelectFileToUpload}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                              />
                              <span className="text-xs text-neutral-400 font-sans truncate max-w-[240px]">
                                {fileToUpload ? fileToUpload.name : 'Escolher arquivo...'}
                              </span>
                              <FileText size={16} className="text-neutral-500 group-hover:text-white transition-colors" />
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-400 font-semibold">Nome Personalizado (Opcional)</label>
                            <input
                              type="text"
                              value={customFileName}
                              onChange={(e) => setCustomFileName(e.target.value)}
                              className="block w-full px-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-xs text-white placeholder-white/20 focus:outline-none focus:border-neutral-700 font-sans"
                              placeholder="Ex: Manual Inversor 5kW.pdf"
                            />
                          </div>

                          <div className="flex gap-3 pt-4 border-t border-neutral-900">
                            <button
                              type="button"
                              onClick={() => {
                                setShowUploadModal(false);
                                setFileToUpload(null);
                                setCustomFileName('');
                              }}
                              className="flex-1 bg-neutral-900 hover:bg-neutral-800 text-white transition-all py-3 rounded-xl text-xs font-mono font-semibold uppercase tracking-wider cursor-pointer text-center"
                            >
                              Cancelar
                            </button>
                            <button
                              type="submit"
                              disabled={isUploadingFile || !fileToUpload || !selectedOSIdForUpload}
                              className="flex-1 bg-white text-black hover:bg-neutral-200 disabled:opacity-30 transition-all py-3 rounded-xl text-xs font-mono font-black uppercase tracking-widest cursor-pointer text-center"
                            >
                              {isUploadingFile ? 'Transmitindo...' : 'Transmitir'}
                            </button>
                          </div>
                        </form>
                      </motion.div>
                    </div>
                  )}
                </AnimatePresence>

              </div>
            )}

            {/* ====================================================
            TAB 5: 'estoque' (Inventory & Spare Parts)
            ==================================================== */}
            {activeTab === 'estoque' && (
              <div className="p-8 md:p-12 space-y-8 flex flex-col grow text-left">

                <div className="flex justify-between items-center border-b border-white/5 pb-4">
                  <div className="space-y-1">
                    <span className="text-[9px] font-mono uppercase tracking-widest text-[#777777] block">ÍNDICE DO ALMOXARIFADO</span>
                    <h2 className="text-lg md:text-xl font-mono font-black text-white uppercase tracking-tight">Peças de Reposição & Inventário</h2>
                  </div>
                  <button
                    onClick={() => {
                      setNewInventoryItem({
                        name: '',
                        category: 'Telas',
                        qty: 0,
                        minQty: 5,
                        location: 'Gave-01',
                        price: 'Sob Consulta'
                      });
                      setShowNewInventoryModal(true);
                    }}
                    className="bg-white text-black hover:bg-neutral-200 font-mono text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus size={14} /> Adicionar Item
                  </button>
                </div>

                <div className="bg-[#111111] border border-white/5 p-6 rounded-2xl text-left space-y-4">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-white/5 text-[#777777] font-mono text-[9px] uppercase tracking-wider">
                          <th className="py-3 font-semibold">Cód. Peça</th>
                          <th className="py-3 font-semibold">Designação do Componente</th>
                          <th className="py-3 font-semibold">Categoria</th>
                          <th className="py-3 font-semibold text-center">Em Estoque</th>
                          <th className="py-3 font-semibold text-center">Alerta Mín.</th>
                          <th className="py-3 font-semibold">Localização / Baia</th>
                          <th className="py-3 font-semibold text-right">Status</th>
                          <th className="py-3 font-semibold text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 font-mono text-xs">
                        {stockItems.map((item) => {
                          const statusText = item.statusOverride || (item.qty < item.minQty ? 'FALTA' : 'FULL');
                          const isLow = statusText === 'FALTA';
                          return (
                            <tr key={item.id} className="hover:bg-white/2 transition-colors">
                              <td className="py-4 text-[#777777]">#{item.id}</td>
                              <td className="py-4 text-white font-sans font-bold">{item.name}</td>
                              <td className="py-4 text-[#777777]">{item.category}</td>

                              {/* In Stock Qty with rapid adjust controls */}
                              <td className="py-4 text-center text-white font-bold">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    onClick={() => handleAdjustQty(item, -1)}
                                    className="p-1 bg-[#161618] border border-neutral-800 hover:bg-neutral-800 text-neutral-400 hover:text-white rounded transition-colors cursor-pointer"
                                    title="Retirar 1 do estoque"
                                  >
                                    <Minus size={10} />
                                  </button>
                                  <span className="min-w-[40px] text-center text-white font-bold">{item.qty} un</span>
                                  <button
                                    onClick={() => handleAdjustQty(item, 1)}
                                    className="p-1 bg-[#161618] border border-neutral-800 hover:bg-neutral-800 text-neutral-400 hover:text-white rounded transition-colors cursor-pointer"
                                    title="Adicionar 1 ao estoque"
                                  >
                                    <Plus size={10} />
                                  </button>
                                </div>
                              </td>

                              <td className="py-4 text-center text-[#777777]">{item.minQty} un</td>
                              <td className="py-4 text-[#777777]">{item.location}</td>
                              <td className="py-4 text-right">
                                <button
                                  onClick={() => handleToggleStatusOverride(item)}
                                  title="Clique para alternar status (FULL / FALTA)"
                                  className={`text-[8px] font-bold px-2 py-0.5 rounded border font-mono select-none transition-all duration-200 cursor-pointer hover:scale-[1.05] active:scale-[0.95] ${isLow
                                      ? 'bg-red-500/10 text-red-400 border-red-500/20 hover:bg-red-500/20'
                                      : 'bg-green-500/10 text-green-400 border-green-500/20 hover:bg-green-500/20'
                                    }`}
                                >
                                  {statusText}
                                </button>
                              </td>

                              {/* Ações Column */}
                              <td className="py-4 text-right">
                                <div className="flex items-center justify-end gap-1.5 font-sans">
                                  <button
                                    onClick={() => {
                                      setEditingInventoryItem(item);
                                      setShowEditInventoryModal(true);
                                    }}
                                    className="p-1.5 bg-[#161618] border border-neutral-850 hover:bg-neutral-800 text-neutral-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                                    title="Editar item"
                                  >
                                    <Edit size={11} />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteInventoryItem(item.id, item.name)}
                                    className="p-1.5 bg-rose-950/20 border border-rose-900/30 hover:bg-rose-500 hover:text-white rounded-lg transition-colors cursor-pointer"
                                    title="Excluir item"
                                  >
                                    <Trash2 size={11} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            )}

            {/* ====================================================
            TAB 6: 'financeiro' (Financial summary)
            ==================================================== */}
            {activeTab === 'financeiro' && (
              <div className="p-8 md:p-12 space-y-8 flex flex-col grow text-left">

                <div className="border-b border-white/5 pb-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <span className="text-[9px] font-mono uppercase tracking-widest text-[#777777] block">COMPLIANCE REVIEW</span>
                    <h2 className="text-lg md:text-xl font-mono font-black text-white uppercase tracking-tight">Financial Audit & Accounting</h2>
                  </div>
                </div>

                {/* Sub-tab Navigation */}
                <div className="flex gap-6 border-b border-white/5 pb-2">
                  <button
                    type="button"
                    onClick={() => setFinanceSubTab('geral')}
                    className={`pb-2 px-1 text-xs font-mono uppercase tracking-wider font-bold border-b-2 transition-all cursor-pointer ${financeSubTab === 'geral'
                        ? 'border-purple-500 text-white'
                        : 'border-transparent text-neutral-500 hover:text-neutral-300'
                      }`}
                  >
                    Auditoria Geral
                  </button>
                  <button
                    type="button"
                    onClick={() => setFinanceSubTab('local')}
                    className={`pb-2 px-1 text-xs font-mono uppercase tracking-wider font-bold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${financeSubTab === 'local'
                        ? 'border-purple-500 text-white'
                        : 'border-transparent text-neutral-500 hover:text-neutral-300'
                      }`}
                  >
                    Pagamentos Locais
                    {orders.filter(o => o.paymentMethod === 'local' && o.localPaymentStatus !== 'completed').length > 0 && (
                      <span className="bg-amber-500 text-black text-[9px] font-sans font-black px-1.5 py-0.5 rounded-full">
                        {orders.filter(o => o.paymentMethod === 'local' && o.localPaymentStatus !== 'completed').length}
                      </span>
                    )}
                  </button>
                </div>

                {financeSubTab === 'geral' ? (() => {
                  const totalApprovedBudgets = orders.reduce((acc, o) => acc + (Number(o.budgetValue) || 0), 0);
                  const dynamicRevenue = totalApprovedBudgets;
                  const precisionServices = Math.round(dynamicRevenue * 0.79);
                  const partsDistribution = Math.round(dynamicRevenue * 0.17);
                  const ancillaryLogistics = dynamicRevenue - precisionServices - partsDistribution;

                  const dynamicExpenditure = Math.round(dynamicRevenue * 0.346);
                  const componentAcquisition = Math.round(dynamicExpenditure * 0.573);
                  const nodeInfrastructure = Math.round(dynamicExpenditure * 0.203);
                  const specialistPayroll = dynamicExpenditure - componentAcquisition - nodeInfrastructure;

                  return (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                      {/* Receipts Card */}
                      <div className="bg-[#111111] border border-white/5 p-6 rounded-2xl flex flex-col justify-between space-y-6">
                        <div className="space-y-1">
                          <h3 className="text-xs font-mono font-bold uppercase text-white">REVENUE INVOICES</h3>
                          <div className="h-px bg-white/10 w-full mt-2"></div>
                        </div>
                        <div className="space-y-3 font-mono text-xs">
                          <div className="flex justify-between items-center text-[#777777]">
                            <span>Precision Services</span>
                            <span className="text-white">R$ {precisionServices.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                          </div>
                          <div className="flex justify-between items-center text-[#777777]">
                            <span>Parts Distribution</span>
                            <span className="text-white">R$ {partsDistribution.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                          </div>
                          <div className="flex justify-between items-center text-[#777777]">
                            <span>Ancillary Logistics</span>
                            <span className="text-white">R$ {ancillaryLogistics.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                          </div>
                        </div>
                        <div className="flex justify-between items-baseline pt-4 border-t border-white/5 font-mono">
                          <span className="text-[10px] text-[#777777] uppercase">TOTAL ACCOUNT</span>
                          <span className="text-xl font-black text-white">R$ {dynamicRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                        </div>
                      </div>

                      {/* Expenditure Card */}
                      <div className="bg-[#111111] border border-white/5 p-6 rounded-2xl flex flex-col justify-between space-y-6">
                        <div className="space-y-1">
                          <h3 className="text-xs font-mono font-bold uppercase text-white">OPERATING COSTS</h3>
                          <div className="h-px bg-white/10 w-full mt-2"></div>
                        </div>
                        <div className="space-y-3 font-mono text-xs">
                          <div className="flex justify-between items-center text-[#777777]">
                            <span>Component Acquisition</span>
                            <span className="text-white">R$ {componentAcquisition.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                          </div>
                          <div className="flex justify-between items-center text-[#777777]">
                            <span>Node Infrastructure</span>
                            <span className="text-white">R$ {nodeInfrastructure.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                          </div>
                          <div className="flex justify-between items-center text-[#777777]">
                            <span>Specialist Payroll</span>
                            <span className="text-white">R$ {specialistPayroll.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                          </div>
                        </div>
                        <div className="flex justify-between items-baseline pt-4 border-t border-white/5 font-mono">
                          <span className="text-[10px] text-[#777777] uppercase">TOTAL EXPENDITURE</span>
                          <span className="text-xl font-black text-white">R$ {dynamicExpenditure.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                        </div>
                      </div>

                    </div>
                  );
                })() : (
                  <LocalPaymentsDashboard orders={orders} />
                )}

              </div>
            )}

            {/* ====================================================
            TAB 7: 'configuracoes' (System Profile Options - Image 9)
            ==================================================== */}
            {activeTab === 'configuracoes' && (
              <div className="p-8 md:p-12 space-y-8 flex flex-col grow">

                {/* Title */}
                <div className="text-left space-y-1 border-b border-white/5 pb-4">
                  <span className="text-[9px] font-mono uppercase tracking-widest text-[#777777] block">ARQUITETURA DE IDENTIDADE</span>
                  <h2 className="text-lg md:text-xl font-mono font-black tracking-tight text-white uppercase">
                    PERFIL DO SISTEMA
                  </h2>
                  <p className="text-xs text-[#777777] font-sans">
                    Gerencie os detalhes técnicos da conta, protocolos de segurança e preferências gerais para o seu ambiente operacional.
                  </p>
                </div>

                {/* Profile Overview (OP-774A) */}
                <div className="bg-[#111111] border border-white/5 p-6 rounded-2xl flex flex-col md:flex-row justify-between gap-6 text-left">
                  <div className="flex items-start gap-4">
                    <img
                      src={user?.avatar || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E"}
                      alt={user?.name || "OP-774A"}
                      className="w-14 h-14 rounded-xl border border-white/10 object-cover"
                    />
                    <div className="space-y-1 font-mono">
                      <h3 className="text-white font-black uppercase text-sm">{user?.name || 'OP-774A'} [Verificado]</h3>
                      <p className="text-xs text-[#777777]">Liberação de Função: ACESSO DE SEGURANÇA NÍVEL 4</p>
                      <p className="text-[10px] text-[#777777]/80">Arquitetura do Nó Primário: NOIRSON-N-EAST-01</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 font-mono text-xs border-t md:border-t-0 md:border-l border-white/5 pt-4 md:pt-0 md:pl-6">
                    <div>
                      <span className="text-[#777777] block uppercase text-[9px]">STATUS DO SLA</span>
                      <span className="text-white font-bold block mt-0.5">NOMINAL (99.99%)</span>
                    </div>
                    <div>
                      <span className="text-[#777777] block uppercase text-[9px]">ÚLTIMO DISPACHO</span>
                      <span className="text-white font-bold block mt-0.5">HÁ 38 MINUTOS</span>
                    </div>
                  </div>
                </div>

                {/* Premium Interactive Bento Dashboard Showcase */}
                <div className="w-full">
                  <div className="text-left mb-4 space-y-1">
                    <span className="text-[9px] font-mono uppercase tracking-widest text-neutral-500 block">PRÉ-VISUALIZAÇÃO EXCLUSIVA DA INTERFACE</span>
                    <h3 className="text-xs font-mono font-black uppercase text-white tracking-wider">
                      Painel Bento Interativo
                    </h3>
                    <p className="text-[10px] text-neutral-500 font-sans">
                      Interaja com o novo componente premium de grade projetado para rastreamento técnico avançado e sincronização da equipe.
                    </p>
                  </div>
                  <BentoCard />
                </div>

                {/* Config Panels Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">

                  {/* Security & Token */}
                  <div className="space-y-6">

                    {/* Security Box */}
                    <div className="bg-[#111111] border border-white/5 p-6 rounded-2xl space-y-4">
                      <h3 className="text-xs font-mono font-black uppercase text-white tracking-wider border-b border-white/5 pb-2">
                        Protocolos de Segurança
                      </h3>

                      <div className="space-y-4 font-mono text-xs">

                        {/* Toggle MFA */}
                        <div className="flex justify-between items-center">
                          <div className="text-left">
                            <span className="text-white font-bold block">Autenticação de Dois Fatores</span>
                            <span className="text-[9px] text-[#777777] block mt-0.5">Exige token de segurança ao fazer login.</span>
                          </div>
                          <button
                            onClick={() => {
                              setTwoFactorAuth(!twoFactorAuth);
                              triggerToast(`Protocolo MFA ${!twoFactorAuth ? 'Ativado' : 'Suspenso'}`);
                            }}
                            className={`text-[9px] uppercase px-3 py-1.5 rounded-lg border font-bold ${twoFactorAuth ? 'bg-white text-black border-white' : 'border-white/10 text-[#777777] hover:text-white'
                              }`}
                          >
                            {twoFactorAuth ? 'Ativado' : 'Desativado'}
                          </button>
                        </div>

                        {/* Manage Keys */}
                        <div className="flex justify-between items-center border-t border-white/5 pt-3">
                          <div className="text-left">
                            <span className="text-white font-bold block">Chaves PGP/RSA</span>
                            <span className="text-[9px] text-[#777777] block mt-0.5">Gerencie os registros de chaves públicas do nó.</span>
                          </div>
                          <button
                            onClick={() => triggerToast('Rotacionando chaves PGP/RSA. Sincronizando cluster.')}
                            className="text-[9px] uppercase px-3 py-1.5 rounded-lg border border-white/10 text-[#777777] hover:text-white hover:bg-white/5"
                          >
                            Gerenciar Chaves
                          </button>
                        </div>

                        {/* Active Session revoke */}
                        <div className="flex justify-between items-center border-t border-white/5 pt-3">
                          <div className="text-left">
                            <span className="text-white font-bold block">Sessões Ativas</span>
                            <span className="text-[9px] text-[#777777] block mt-0.5">Gerencie as sessões ativas do navegador.</span>
                          </div>
                          <button
                            onClick={() => triggerToast('Todas as outras sessões foram revogadas.')}
                            className="text-[9px] uppercase px-3 py-1.5 rounded-lg border border-red-500/20 text-red-400 hover:bg-red-500/10 font-bold"
                          >
                            Revogar Todas
                          </button>
                        </div>

                      </div>
                    </div>

                    {/* API Token Box */}
                    <div className="bg-[#111111] border border-white/5 p-6 rounded-2xl space-y-4 font-mono text-xs">
                      <h3 className="text-xs font-black uppercase text-white tracking-wider border-b border-white/5 pb-2">
                        Integrações & Tokens de API
                      </h3>

                      <div className="space-y-4">
                        <div className="text-left">
                          <span className="text-[#777777] text-[10px] block uppercase">Token de Produção Ativo</span>
                          <div className="flex gap-2 items-center mt-1.5">
                            <input
                              type={showApiToken ? "text" : "password"}
                              value="gx_live_tok_99182x7a99a"
                              readOnly
                              className="flex-grow bg-[#050505] border border-white/10 rounded-lg px-3 py-2 text-white font-mono text-[11px]"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText('gx_live_tok_99182x7a99a');
                                triggerToast('Token de API de Produção copiado para a área de transferência.');
                              }}
                              className="bg-white text-black text-[10px] px-3 py-2 rounded-lg font-bold uppercase"
                            >
                              Copiar
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowApiToken(!showApiToken)}
                              className="border border-white/10 hover:bg-white/5 text-white text-[10px] px-2.5 py-2 rounded-lg"
                            >
                              {showApiToken ? 'Ocultar' : 'Exibir'}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                  </div>

                  {/* Preferences & Telemetry */}
                  <div className="space-y-6">

                    {/* Settings Card */}
                    <div className="bg-[#111111] border border-white/5 p-6 rounded-2xl space-y-5">
                      <h3 className="text-xs font-mono font-black uppercase text-white tracking-wider border-b border-white/5 pb-2">
                        Preferências do Sistema
                      </h3>

                      {/* Scaling */}
                      <div className="space-y-2">
                        <span className="text-white font-mono font-bold text-xs block">Dimensionamento da Interface</span>
                        <div className="grid grid-cols-3 gap-2.5 font-mono text-[10px]">
                          {['compacto', 'padrão', 'avançado'].map((scale) => (
                            <button
                              key={scale}
                              type="button"
                              onClick={() => {
                                const scaleKey = scale === 'compacto' ? 'compact' : scale === 'padrão' ? 'standard' : 'enhanced';
                                setInterfaceScaling(scaleKey as any);
                                triggerToast(`Dimensionamento da interface ajustado para ${scale.toUpperCase()}`);
                              }}
                              className={`py-2 rounded-lg uppercase border text-center font-bold cursor-pointer ${(interfaceScaling === 'compact' && scale === 'compacto') ||
                                  (interfaceScaling === 'standard' && scale === 'padrão') ||
                                  (interfaceScaling === 'enhanced' && scale === 'avançado')
                                  ? 'bg-white text-black border-white'
                                  : 'border-white/10 text-[#777777] hover:text-white hover:bg-white/5'
                                }`}
                            >
                              {scale}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Logging options */}
                      <div className="space-y-2 border-t border-white/5 pt-4">
                        <span className="text-white font-mono font-bold text-xs block">Roteamento de Alertas Técnicos</span>
                        <div className="space-y-2.5 font-mono text-xs">

                          <label className="flex items-center gap-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={routingAlerts.critical}
                              onChange={(e) => setRoutingAlerts({ ...routingAlerts, critical: e.target.checked })}
                              className="rounded border-white/10 bg-[#050505] text-white focus:ring-0"
                            />
                            <span className={routingAlerts.critical ? 'text-white' : 'text-[#777777]'}>Apenas Alertas Críticos do Sistema</span>
                          </label>

                          <label className="flex items-center gap-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={routingAlerts.status}
                              onChange={(e) => setRoutingAlerts({ ...routingAlerts, status: e.target.checked })}
                              className="rounded border-white/10 bg-[#050505] text-white focus:ring-0"
                            />
                            <span className={routingAlerts.status ? 'text-white' : 'text-[#777777]'}>Status de Implantação de Projetos</span>
                          </label>

                          <label className="flex items-center gap-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={routingAlerts.audit}
                              onChange={(e) => setRoutingAlerts({ ...routingAlerts, audit: e.target.checked })}
                              className="rounded border-white/10 bg-[#050505] text-white focus:ring-0"
                            />
                            <span className={routingAlerts.audit ? 'text-white' : 'text-[#777777]'}>Logs de Auditoria de Rotina</span>
                          </label>

                        </div>
                      </div>

                      {/* Telemetry */}
                      <div className="space-y-2 border-t border-white/5 pt-4 font-mono text-xs text-left">
                        <span className="text-white font-bold block">Parâmetros de Telemetria</span>
                        <p className="text-[10px] text-[#777777] leading-relaxed">
                          Compartilhe logs de erro operacionais anônimos para otimizar as taxas de desempenho do compilador em nosso cluster principal.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setTelemetryOptIn(!telemetryOptIn);
                            triggerToast(`Logs de telemetria anônimos ${!telemetryOptIn ? 'ativados' : 'desativados'}`);
                          }}
                          className={`px-4 py-2 mt-2 rounded-lg border font-bold uppercase text-[10px] ${telemetryOptIn ? 'border-red-500/20 text-red-400 hover:bg-red-500/5' : 'bg-white text-black border-white'
                            }`}
                        >
                          {telemetryOptIn ? 'Desativar Telemetria' : 'Ativar Telemetria'}
                        </button>
                      </div>

                    </div>
                  </div>

                </div>

                {/* Institutional Content Manager */}
                <div className="w-full">
                  <div className="text-left space-y-1 mb-4">
                    <span className="text-[9px] font-mono uppercase tracking-widest text-neutral-500 block">GERENCIAMENTO DE MÍDIA</span>
                    <h3 className="text-xs font-mono font-black uppercase text-white tracking-wider">
                      Conteúdo Institucional
                    </h3>
                    <p className="text-[10px] text-neutral-500 font-sans">
                      Gerencie as imagens institucionais exibidas nas páginas públicas do sistema.
                    </p>
                  </div>
                  <InstitutionalContentSettings />
                </div>

              </div>
            )}

            {/* ====================================================
            TAB 10: 'clients' (Clientes)
            ==================================================== */}
            {activeTab === 'clients' && (
              <div className="p-6 md:p-8 space-y-6 flex flex-col grow text-left">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-neutral-900/40">
                  <div className="space-y-0.5">
                    <h1 className="text-xl font-bold text-white tracking-tight font-sans">Clientes</h1>
                    <p className="text-xs text-neutral-500 font-sans font-medium">Controle de parceiros e carteira de clientes</p>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-auto">
                    <div className="relative w-64">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" size={13} />
                      <input
                        type="text"
                        value={clientSearchTerm}
                        onChange={(e) => setClientSearchTerm(e.target.value)}
                        placeholder="Buscar clientes..."
                        className="w-full bg-[#0b0b0d] text-xs text-white border border-neutral-800/40 rounded-xl pl-9 pr-3 py-2 focus:border-neutral-700 focus:outline-none"
                      />
                    </div>
                    <button
                      onClick={() => setShowAddClientForm(!showAddClientForm)}
                      className="bg-white hover:bg-neutral-200 text-black px-4 py-2 rounded-xl font-sans text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md"
                    >
                      <Plus size={13} /> Novo Cliente
                    </button>
                  </div>
                </div>

                {/* Add Client Form */}
                <AnimatePresence>
                  {showAddClientForm && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="bg-[#0b0b0d]/95 border border-neutral-900/60 p-6 rounded-2xl animate-fade-in"
                    >
                      <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-4">Adicionar Novo Perfil de Cliente</h3>
                      <form onSubmit={handleAddClient} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="text-[10px] uppercase font-sans text-neutral-500 block mb-1">Nome Completo / Razão Social</label>
                          <input
                            type="text" required
                            value={newClientInput.name}
                            onChange={(e) => setNewClientInput({ ...newClientInput, name: e.target.value })}
                            placeholder="Ex: Lucas Andrade"
                            className="w-full bg-[#030303] text-xs text-white border border-neutral-800/60 rounded-xl px-3 py-2 focus:outline-none focus:border-neutral-700"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] uppercase font-sans text-neutral-500 block mb-1">Nome Fantasia</label>
                          <input
                            type="text"
                            value={newClientInput.companyName}
                            onChange={(e) => setNewClientInput({ ...newClientInput, companyName: e.target.value })}
                            placeholder="Ex: Andrade Corp"
                            className="w-full bg-[#030303] text-xs text-white border border-neutral-800/60 rounded-xl px-3 py-2 focus:outline-none focus:border-neutral-700"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] uppercase font-sans text-neutral-500 block mb-1">CNPJ / CPF</label>
                          <input
                            type="text"
                            value={newClientInput.cnpj}
                            onChange={(e) => setNewClientInput({ ...newClientInput, cnpj: e.target.value })}
                            placeholder="Ex: 33.000.167/0001-01"
                            className="w-full bg-[#030303] text-xs text-white border border-neutral-800/60 rounded-xl px-3 py-2 focus:outline-none focus:border-neutral-700"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] uppercase font-sans text-neutral-500 block mb-1">Email</label>
                          <input
                            type="email" required
                            value={newClientInput.email}
                            onChange={(e) => setNewClientInput({ ...newClientInput, email: e.target.value })}
                            placeholder="Ex: lucas@andrade.com"
                            className="w-full bg-[#030303] text-xs text-white border border-neutral-800/60 rounded-xl px-3 py-2 focus:outline-none focus:border-neutral-700"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] uppercase font-sans text-neutral-500 block mb-1">Telefone</label>
                          <input
                            type="text"
                            value={newClientInput.phone}
                            onChange={(e) => setNewClientInput({ ...newClientInput, phone: e.target.value })}
                            placeholder="Ex: (11) 99999-9999"
                            className="w-full bg-[#030303] text-xs text-white border border-neutral-800/60 rounded-xl px-3 py-2 focus:outline-none focus:border-neutral-700"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] uppercase font-sans text-neutral-500 block mb-1">Status Inicial</label>
                          <select
                            value={newClientInput.status}
                            onChange={(e) => setNewClientInput({ ...newClientInput, status: e.target.value as any })}
                            className="w-full bg-[#030303] text-xs text-white border border-neutral-800/60 rounded-xl px-3 py-2 focus:outline-none focus:border-neutral-700"
                          >
                            <option value="active">Ativo</option>
                            <option value="inactive">Inativo</option>
                          </select>
                        </div>
                        <div className="md:col-span-3 flex justify-end gap-3 pt-2">
                          <button
                            type="button"
                            onClick={() => setShowAddClientForm(false)}
                            className="border border-neutral-800/80 hover:bg-neutral-800/40 text-neutral-400 hover:text-white px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            type="submit"
                            className="bg-white hover:bg-neutral-200 text-black font-semibold px-5 py-2 rounded-xl text-xs cursor-pointer shadow"
                          >
                            Salvar Cliente
                          </button>
                        </div>
                      </form>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Clients Grid */}
                <div className="bg-[#0b0b0d]/95 border border-neutral-900/60 rounded-2xl p-6">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-neutral-900/40 text-neutral-500 font-sans text-xs pb-3">
                          <th className="pb-3 pt-1">Cliente</th>
                          <th className="pb-3 pt-1">Razão Social</th>
                          <th className="pb-3 pt-1">Documento</th>
                          <th className="pb-3 pt-1">Contato</th>
                          <th className="pb-3 pt-1 text-center">Ordens Ativas</th>
                          <th className="pb-3 pt-1 text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-900/20 font-sans text-xs">
                        {clientsList.filter(c => {
                          const matchesSearch = c.name.toLowerCase().includes(clientSearchTerm.toLowerCase()) ||
                            c.email.toLowerCase().includes(clientSearchTerm.toLowerCase()) ||
                            c.cnpj.toLowerCase().includes(clientSearchTerm.toLowerCase()) ||
                            c.id.toLowerCase().includes(clientSearchTerm.toLowerCase());
                          return matchesSearch;
                        }).map((c) => (
                          <tr key={c.id} className="hover:bg-neutral-800/10 transition-colors">
                            <td className="py-4">
                              <span className="text-white font-semibold block">{c.name}</span>
                              <span className="text-[10px] text-neutral-500 block">ID: #{c.id.slice(0, 8)}</span>
                            </td>
                            <td className="py-4 text-neutral-300">{c.companyName || 'Pessoa Física'}</td>
                            <td className="py-4 text-neutral-400 font-mono text-[11px]">{c.cnpj || '---'}</td>
                            <td className="py-4">
                              <span className="text-white block">{c.email}</span>
                              <span className="text-[10px] text-neutral-500 block">{c.phone || '---'}</span>
                            </td>
                            <td className="py-4 text-center">
                              <span className="bg-neutral-900 border border-neutral-800/60 text-white font-mono font-bold text-[10px] px-2.5 py-0.5 rounded-full">
                                {orders.filter(o => o.client.toLowerCase() === c.name.toLowerCase()).length} OS
                              </span>
                            </td>
                            <td className="py-4 text-right">
                              <div className="flex justify-end items-center gap-2">
                                <button
                                  onClick={() => handleToggleClientStatus(c)}
                                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border transition-all cursor-pointer ${c.status === 'active'
                                      ? 'bg-emerald-950/20 text-emerald-400 border-emerald-800/30 hover:bg-emerald-900/10'
                                      : 'bg-red-950/20 text-red-400 border-red-800/30 hover:bg-red-900/10'
                                    }`}
                                >
                                  {c.status === 'active' ? 'Ativo' : 'Inativo'}
                                </button>
                                <button
                                  onClick={() => handleRemoveClient(c.id, c.name)}
                                  className="p-1.5 text-neutral-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all cursor-pointer"
                                  title="Arquivar Cliente"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ====================================================
            TAB 11: 'orders' (Ordens de Serviço - Admin Dashboard Component)
            ==================================================== */}
            {activeTab === 'orders' && (
              selectedAdminOSId ? (
                <div className="max-w-4xl mx-auto space-y-6 pt-4 w-full">
                  {(() => {
                    const selectedOS = orders.find(os => os.id === selectedAdminOSId);
                    if (!selectedOS) return null;
                    return (
                      <PortalOrderDetail
                        order={selectedOS as any}
                        onBack={() => setSelectedAdminOSId(null)}
                      />
                    );
                  })()}
                </div>
              ) : (
                <div className="max-w-4xl mx-auto space-y-6 pt-4 w-full">
                  {/* Tiny structural top label */}
                  <div className="text-[10px] font-mono tracking-widest text-neutral-500 uppercase">
                    06 • ORDENS DE SERVIÇO
                  </div>

                  {/* Main Glassmorphic Panel */}
                  <div className="bg-[#0a0a0c] border border-neutral-900/60 rounded-[28px] p-6 md:p-8 shadow-2xl relative overflow-hidden">

                    {/* Header block with Title, Subtitle and New Order Button */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                      <div className="text-left">
                        <h1 className="text-2xl font-extrabold text-white tracking-tight font-sans">
                          Ordens de Serviço
                        </h1>
                        <p className="text-xs text-neutral-500 font-sans mt-1">
                          Gerencie todas as ordens cadastradas
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        {/* Search box inside header */}
                        <div className="relative w-44">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" size={12} />
                          <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Buscar OS..."
                            className="w-full bg-[#030303]/40 text-[10px] text-white border border-neutral-900 rounded-xl pl-8 pr-2 py-2.5 focus:border-neutral-700 focus:outline-none"
                          />
                        </div>

                        {/* Priority selector */}
                        <select
                          value={orderPriorityFilter}
                          onChange={(e) => setOrderPriorityFilter(e.target.value as any)}
                          className="bg-[#030303]/40 text-[10px] text-neutral-400 hover:text-white border border-neutral-900 rounded-xl px-2.5 py-2.5 focus:outline-none font-sans font-semibold uppercase cursor-pointer"
                        >
                          <option value="all">Todas Prioridades</option>
                          <option value="high">Alta</option>
                          <option value="medium">Média</option>
                          <option value="low">Baixa</option>
                        </select>

                        {/* White pill button "+ Nova Ordem" */}
                        <button
                          onClick={() => {
                            setNewOS({
                              client: '',
                              equipment: '',
                              service: 'Manutenção Preventiva',
                              description: '',
                              price: '',
                              technician: 'Carlos Eduardo',
                              status: 'analise'
                            });
                            setShowNewOSModal(true);
                          }}
                          className="bg-white hover:bg-neutral-200 text-black px-4 py-2.5 rounded-full font-sans text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md"
                        >
                          <Plus size={13} /> Nova Ordem
                        </button>
                      </div>
                    </div>

                    {/* Quick Status Tab Filters matching the image */}
                    <div className="flex gap-2 border-b border-neutral-900/60 pb-5 mb-6 overflow-x-auto scrollbar-none">
                      {[
                        { id: 'all', label: 'Todas' },
                        { id: 'analise', label: 'Aguardando' },
                        { id: 'aguardando_pagamento', label: 'Pagamento' },
                        { id: 'execucao', label: 'Em andamento' },
                        { id: 'concluido', label: 'Concluídas' },
                        { id: 'impedido', label: 'Canceladas' },
                      ].map((tab) => {
                        const isActive = orderFilter === tab.id;
                        return (
                          <button
                            key={tab.id}
                            onClick={() => {
                              setOrderFilter(tab.id as any);
                              setVisibleOrdersCount(6);
                            }}
                            className={`px-4 py-2 rounded-full text-xs transition-all duration-200 cursor-pointer whitespace-nowrap ${isActive
                                ? 'bg-neutral-800 text-white font-semibold shadow-sm'
                                : 'text-neutral-500 hover:text-neutral-300'
                              }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Cards List */}
                    <div className="space-y-3 text-left">
                      {orders.filter(os => {
                        const matchesFilter = orderFilter === 'all' || os.status === orderFilter;
                        const matchesPriority = orderPriorityFilter === 'all' || (os.priority && os.priority.toLowerCase() === orderPriorityFilter);
                        const matchesSearch = os.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          os.project.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          os.client.toLowerCase().includes(searchTerm.toLowerCase());
                        return matchesFilter && matchesPriority && matchesSearch;
                      }).length === 0 ? (
                        <div className="text-center py-16 border border-dashed border-neutral-900 rounded-2xl">
                          <Wrench size={28} className="mx-auto text-neutral-700 mb-3" />
                          <p className="text-xs font-mono text-neutral-500 uppercase tracking-wider">
                            Nenhuma ordem de serviço registrada
                          </p>
                        </div>
                      ) : (
                        orders.filter(os => {
                          const matchesFilter = orderFilter === 'all' || os.status === orderFilter;
                          const matchesPriority = orderPriorityFilter === 'all' || (os.priority && os.priority.toLowerCase() === orderPriorityFilter);
                          const matchesSearch = os.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            os.project.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            os.client.toLowerCase().includes(searchTerm.toLowerCase());
                          return matchesFilter && matchesPriority && matchesSearch;
                        }).slice(0, visibleOrdersCount).map((os, idx) => {
                          // Map statuses for visual detail matching image
                          const getOSBadgeDetails = (status: string) => {
                            switch (status) {
                              case 'execucao':
                                return { label: 'Em andamento', dotColor: 'bg-white', textColor: 'text-neutral-300', badgeBg: 'bg-neutral-900/60 border-neutral-800/40' };
                              case 'analise':
                                return { label: 'Aguardando', dotColor: 'bg-[#60a5fa]', textColor: 'text-[#93c5fd]', badgeBg: 'bg-blue-950/20 border-blue-900/20' };
                              case 'aguardando_pagamento':
                                return { label: 'Aguardando Pagamento', dotColor: 'bg-purple-500', textColor: 'text-purple-400', badgeBg: 'bg-purple-950/20 border-purple-900/20' };
                              case 'concluido':
                                return { label: 'Concluída', dotColor: 'bg-[#4ade80]', textColor: 'text-[#86efac]', badgeBg: 'bg-emerald-950/20 border-emerald-900/20' };
                              case 'impedido':
                                return { label: 'Cancelada', dotColor: 'bg-[#f87171]', textColor: 'text-[#fca5a5]', badgeBg: 'bg-rose-950/20 border-rose-900/20' };
                              default:
                                return { label: status, dotColor: 'bg-neutral-500', textColor: 'text-neutral-400', badgeBg: 'bg-neutral-900/60 border-neutral-800/40' };
                            }
                          };

                          const getOSServiceIcon = (project: string, status: string) => {
                            const title = project.toLowerCase();
                            if (status === 'aguardando_pagamento') return <CreditCard size={18} className="text-purple-400 animate-pulse" />;
                            if (title.includes('inversor')) return <Activity size={18} className="text-emerald-400" />;
                            if (title.includes('instalação') || title.includes('elétrica')) return <Wrench size={18} className="text-amber-400" />;
                            if (title.includes('limpeza') || title.includes('placa')) return <CheckCircle2 size={18} className="text-sky-400" />;
                            if (status === 'concluido') return <CheckCircle2 size={18} className="text-emerald-400" />;
                            if (status === 'impedido') return <XCircle size={18} className="text-rose-400" />;
                            return <Settings size={18} className="text-neutral-400" />;
                          };

                          const formatFriendlyTimeStr = (dateStr: string | Date) => {
                            if (!dateStr) return 'Hoje 14:32';
                            try {
                              const d = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
                              if (isNaN(d.getTime())) return String(dateStr);
                              const now = new Date();
                              const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                              const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
                              const compareDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());
                              const timeStr = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                              if (compareDate.getTime() === today.getTime()) return `Hoje ${timeStr}`;
                              if (compareDate.getTime() === yesterday.getTime()) return `Ontem ${timeStr}`;
                              return `${d.toLocaleDateString('pt-BR')} ${timeStr}`;
                            } catch {
                              return String(dateStr);
                            }
                          };

                          const badge = getOSBadgeDetails(os.status);
                          const isExpanded = expandedOSId === os.id;

                          return (
                            <motion.div
                              key={os.id}
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: Math.min(idx * 0.03, 0.3) }}
                              className="bg-[#0b0b0d]/90 border border-neutral-900/40 hover:border-neutral-800 rounded-2xl p-5 flex flex-col transition-all duration-300"
                            >
                              {/* Interactive Main Row click to toggle Admin controls */}
                              <div
                                onClick={() => {
                                  if (user?.role === 'admin' || user?.role === 'manager' || user?.role === 'technician') {
                                    setExpandedOSId(expandedOSId === os.id ? null : os.id);
                                  } else {
                                    setSelectedAdminOSId(os.id);
                                  }
                                }}
                                className="flex items-center justify-between gap-4 cursor-pointer"
                              >
                                <div className="flex items-center gap-4 min-w-0">
                                  {/* Left circle avatar */}
                                  <div className="w-11 h-11 rounded-full bg-neutral-950 border border-neutral-900 flex items-center justify-center flex-shrink-0">
                                    {getOSServiceIcon(os.project, os.status)}
                                  </div>

                                  <div className="min-w-0 space-y-1">
                                    <h4 className="text-sm font-bold text-white tracking-tight font-sans">
                                      {formatOrderId(os.id)}
                                    </h4>
                                    <p className="text-xs text-neutral-400 font-sans truncate">
                                      <span className="text-neutral-500">Cliente:</span> {os.client}
                                    </p>
                                    <p className="text-xs text-neutral-400 font-sans truncate">
                                      <span className="text-neutral-500">Serviço:</span> {os.project}
                                    </p>
                                  </div>
                                </div>

                                {/* Right elements: status, date, chevron */}
                                <div className="flex items-center gap-4 flex-shrink-0">
                                  <div className="text-right flex flex-col items-end gap-2">
                                    <div className={`${badge.badgeBg} border px-3 py-1 rounded-full flex items-center gap-2`}>
                                      <span className={`w-1.5 h-1.5 rounded-full ${badge.dotColor}`} />
                                      <span className={`text-[10px] font-semibold ${badge.textColor}`}>
                                        {badge.label}
                                      </span>
                                    </div>
                                    <span className="text-[10px] font-mono text-neutral-500">
                                      {formatFriendlyTimeStr(os.lastUpdate || os.startDate)}
                                    </span>
                                  </div>

                                  {/* Detalhes button */}
                                  <div className="flex items-center gap-2">
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedAdminOSId(os.id);
                                      }}
                                      className="px-3 py-1.5 rounded-xl text-[10px] bg-[#121214] border border-neutral-800 hover:bg-neutral-800 text-neutral-300 hover:text-white font-mono uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer shadow-sm"
                                    >
                                      Detalhes <ChevronRight size={12} />
                                    </button>
                                  </div>
                                </div>
                              </div>

                              {/* Collapsible Admin Controls Area */}
                              {isExpanded && (
                                <div className="border-t border-neutral-900/60 mt-4 pt-4 space-y-4">
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-sans">
                                    {/* Technician Selector */}
                                    <div className="space-y-1">
                                      <label className="text-[10px] text-neutral-500 font-mono uppercase tracking-wider block">Técnico Responsável</label>
                                      <select
                                        value={os.responsible?.name || 'Carlos Eduardo'}
                                        onChange={(e) => handleResponsibleChange(os.id, e.target.value)}
                                        className="w-full bg-[#030303] text-xs text-white border border-neutral-850 rounded-xl px-3 py-2.5 focus:outline-none focus:border-neutral-700 font-sans cursor-pointer font-semibold"
                                      >
                                        <option value="Carlos Eduardo">Carlos Eduardo</option>
                                        <option value="Elias Vance">Elias Vance</option>
                                        <option value="Barney Calhoun">Barney Calhoun</option>
                                        <option value="Isaac Kleiner">Isaac Kleiner</option>
                                      </select>
                                    </div>

                                    {/* Status Selector */}
                                    <div className="space-y-1">
                                      <label className="text-[10px] text-neutral-500 font-mono uppercase tracking-wider block">Status Operacional</label>
                                      <select
                                        value={os.status}
                                        onChange={(e) => handleOSStatusChange(os.id, e.target.value as any)}
                                        className="w-full bg-[#030303] text-xs text-white border border-neutral-850 rounded-xl px-3 py-2.5 focus:outline-none focus:border-neutral-700 font-sans cursor-pointer font-semibold"
                                      >
                                        <option value="analise">Em análise</option>
                                        <option value="execucao">Em execução</option>
                                        <option value="aguardando_pagamento">Aguardando Pagamento</option>
                                        <option value="concluido">Concluído</option>
                                        <option value="impedido">Cancelada / Impedida</option>
                                      </select>
                                    </div>

                                    {/* Progress bar and control */}
                                    <div className="space-y-1">
                                      <label className="text-[10px] text-neutral-500 font-mono uppercase tracking-wider block">Progresso: {os.progress || 0}%</label>
                                      <div className="flex items-center gap-3 pt-2">
                                        <button
                                          onClick={() => {
                                            const prevProg = os.progress || 0;
                                            const nextProg = Math.max(0, prevProg - 10);
                                            setOrders(prev => prev.map(o => o.id === os.id ? { ...o, progress: nextProg } : o));
                                            orderService.updateOrderProgress(os.id, nextProg)
                                              .then(() => {
                                                triggerToast(`Progresso atualizado para ${nextProg}% com sucesso.`);
                                              })
                                              .catch(err => {
                                                console.error('Erro ao atualizar progresso:', err);
                                                triggerToast('Erro ao atualizar progresso. Revertendo...');
                                                setOrders(prev => prev.map(o => o.id === os.id ? { ...o, progress: prevProg } : o));
                                              });
                                          }}
                                          className="p-1.5 bg-neutral-900 border border-neutral-850 hover:bg-neutral-850 text-neutral-400 hover:text-white rounded-lg cursor-pointer"
                                        >
                                          <Minus size={12} />
                                        </button>

                                        <div className="flex-grow bg-neutral-950 h-2 rounded-full overflow-hidden border border-neutral-900">
                                          <div className="bg-white h-full transition-all duration-300" style={{ width: `${os.progress || 0}%` }}></div>
                                        </div>

                                        <button
                                          onClick={() => {
                                            const prevProg = os.progress || 0;
                                            const nextProg = Math.min(100, prevProg + 10);
                                            setOrders(prev => prev.map(o => o.id === os.id ? { ...o, progress: nextProg } : o));
                                            orderService.updateOrderProgress(os.id, nextProg)
                                              .then(() => {
                                                triggerToast(`Progresso atualizado para ${nextProg}% com sucesso.`);
                                              })
                                              .catch(err => {
                                                console.error('Erro ao atualizar progresso:', err);
                                                triggerToast('Erro ao atualizar progresso. Revertendo...');
                                                setOrders(prev => prev.map(o => o.id === os.id ? { ...o, progress: prevProg } : o));
                                              });
                                          }}
                                          className="p-1.5 bg-neutral-900 border border-neutral-850 hover:bg-neutral-850 text-neutral-400 hover:text-white rounded-lg cursor-pointer"
                                        >
                                          <Plus size={12} />
                                        </button>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Administrative Quick Actions Row */}
                                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-neutral-900/40">
                                    <div className="flex items-center gap-2">
                                      <button
                                        onClick={() => handleApproveOrder(os.id)}
                                        disabled={os.status === 'execucao'}
                                        className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${os.status === 'execucao'
                                            ? 'bg-neutral-950 text-neutral-600 border-neutral-900 cursor-not-allowed'
                                            : 'bg-emerald-950/40 text-emerald-400 border-emerald-900/30 hover:bg-emerald-500 hover:text-black hover:border-emerald-500 shadow-sm'
                                          }`}
                                      >
                                        Aprovar OS
                                      </button>
                                      <button
                                        onClick={() => handleRejectOrder(os.id)}
                                        disabled={os.status === 'impedido'}
                                        className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${os.status === 'impedido'
                                            ? 'bg-neutral-950 text-neutral-600 border-neutral-900 cursor-not-allowed'
                                            : 'bg-red-950/40 text-red-400 border-red-900/30 hover:bg-red-500 hover:text-white hover:border-red-500 shadow-sm'
                                          }`}
                                      >
                                        Reprovar OS
                                      </button>
                                    </div>

                                    <button
                                      onClick={() => handleDeleteOrder(os.id)}
                                      className="flex items-center gap-1 px-3 py-2 bg-rose-950/20 text-rose-400 border border-rose-900/30 hover:bg-rose-500 hover:text-white hover:border-rose-500 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm"
                                      title="Deletar permanentemente"
                                    >
                                      <Trash2 size={13} /> Excluir OS
                                    </button>
                                  </div>
                                </div>
                              )}
                            </motion.div>
                          );
                        })
                      )}
                    </div>

                    {/* Load More Button */}
                    {orders.filter(os => {
                      const matchesFilter = orderFilter === 'all' || os.status === orderFilter;
                      const matchesPriority = orderPriorityFilter === 'all' || (os.priority && os.priority.toLowerCase() === orderPriorityFilter);
                      const matchesSearch = os.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        os.project.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        os.client.toLowerCase().includes(searchTerm.toLowerCase());
                      return matchesFilter && matchesPriority && matchesSearch;
                    }).length > visibleOrdersCount && (
                        <div className="mt-5">
                          <button
                            onClick={() => setVisibleOrdersCount(prev => prev + 6)}
                            className="w-full bg-[#0b0b0d] hover:bg-[#0e0e11] border border-neutral-900 hover:border-neutral-800 text-xs font-semibold py-4 rounded-xl text-neutral-400 hover:text-white transition-all cursor-pointer text-center"
                          >
                            Carregar mais
                          </button>
                        </div>
                      )}

                    {/* Custom floating design accent matching provided image bottom */}
                    <div className="flex justify-center pt-8 pb-2 border-t border-neutral-950 mt-8">
                      <div className="relative flex items-center justify-center">
                        <div className="absolute inset-0 bg-white/2 rounded-full blur-md animate-pulse"></div>
                        <div className="w-12 h-12 rounded-full border border-neutral-800 bg-neutral-950 flex items-center justify-center text-neutral-400 shadow-xl shadow-black/90 z-10 hover:border-neutral-700 hover:text-white transition-all duration-300">
                          <Infinity size={20} />
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              ))}

            {/* ====================================================
            TAB 12: 'reports' (Relatórios)
            ==================================================== */}
            {activeTab === 'reports' && (
              <div className="p-6 md:p-8 space-y-6 flex flex-col grow text-left">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-neutral-900/40">
                  <div className="space-y-0.5">
                    <h1 className="text-3xl font-display text-white tracking-tight leading-none uppercase">Relatórios</h1>
                    <p className="text-xs text-neutral-500 font-sans font-medium">Gere insights do seu negócio</p>
                  </div>
                  <button className="border border-neutral-800 bg-neutral-950/40 hover:bg-neutral-900 text-white font-mono text-[10px] uppercase tracking-[0.18em] px-4 py-2.5 rounded-xl flex items-center gap-2 transition-all cursor-pointer">
                    <Download size={13} className="text-neutral-400" />
                    <span>Exportar</span>
                  </button>
                </div>

                {/* Filter Panel */}
                <div className="bg-[#0b0b0d]/90 border border-neutral-900/60 p-5 rounded-2xl">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 font-bold block">Periodo</label>
                      <div className="relative">
                        <select
                          value={reportsPeriod}
                          onChange={(e) => setReportsPeriod(e.target.value)}
                          className="w-full bg-[#121214] border border-neutral-800 text-xs text-white px-4 py-3 rounded-xl appearance-none focus:outline-none focus:border-neutral-700 font-sans font-medium cursor-pointer"
                        >
                          <option value="30d">Últimos 30 dias</option>
                          <option value="7d">Últimos 7 dias</option>
                          <option value="mes">Este mês</option>
                          <option value="ano">Este ano</option>
                        </select>
                        <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none" />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 font-bold block">Buscar / Filtro</label>
                      <div className="relative">
                        <select className="w-full bg-[#121214] border border-neutral-800 text-xs text-white px-4 py-3 rounded-xl appearance-none focus:outline-none focus:border-neutral-700 font-sans font-medium">
                          <option>Todos os Especialistas</option>
                          <option>Carlos E.</option>
                          <option>Elias V.</option>
                          <option>Barney C.</option>
                          <option>Isaac K.</option>
                        </select>
                        <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Grid Row: 2 Metrics Cards & Contato Card */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* Left Side Metrics - 8 cols */}
                  <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Card 1: Ganhos/Faturamento */}
                    <div className="bg-[#0b0b0d]/90 border border-neutral-900/60 p-6 rounded-2xl flex flex-col justify-between relative overflow-hidden group">
                      <div className="flex justify-between items-start">
                        <span className="text-[11px] font-mono uppercase tracking-[0.15em] text-neutral-500 font-bold">Faturamento Total</span>
                        <div className="w-9 h-9 rounded-full bg-[#121214] border border-neutral-800 flex items-center justify-center text-neutral-400">
                          <Coins size={16} />
                        </div>
                      </div>
                      <div className="mt-4">
                        <span className="text-3xl font-display font-black text-white tracking-tight">
                          R$ {orders.reduce((acc, o) => acc + (Number(o.budgetValue) || 0), 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                        <span className="text-xs font-semibold text-emerald-500 block mt-2 flex items-center gap-1">
                          <TrendingUp size={12} />
                          <span>Dados reais em tempo real</span>
                        </span>
                      </div>
                    </div>

                    {/* Card 2: Ordens Concluídas */}
                    <div className="bg-[#0b0b0d]/90 border border-neutral-900/60 p-6 rounded-2xl flex flex-col justify-between relative overflow-hidden group">
                      <div className="flex justify-between items-start">
                        <span className="text-[11px] font-mono uppercase tracking-[0.15em] text-neutral-500 font-bold">Ordens Concluídas</span>
                        <div className="w-9 h-9 rounded-full bg-[#121214] border border-neutral-800 flex items-center justify-center text-neutral-400">
                          <CheckCircle2 size={16} />
                        </div>
                      </div>
                      <div className="mt-4">
                        <span className="text-3xl font-display font-black text-white tracking-tight">
                          {orders.filter(o => o.status === 'concluido').length}
                        </span>
                        <span className="text-xs font-semibold text-emerald-500 block mt-2 flex items-center gap-1">
                          <TrendingUp size={12} />
                          <span>Sincronizado com o banco</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right Side: Contato - 4 cols */}
                  <div className="lg:col-span-4 bg-[#0b0b0d]/90 border border-neutral-900/60 p-6 rounded-2xl flex flex-col justify-between h-full">
                    <div>
                      <span className="text-[11px] font-mono uppercase tracking-[0.15em] text-neutral-500 font-bold block mb-4">Contato</span>
                      <div className="space-y-3.5">
                        <div className="flex items-center gap-3 text-neutral-300">
                          <div className="w-8 h-8 rounded-full bg-[#121214] border border-neutral-800 flex items-center justify-center text-neutral-400 shrink-0">
                            <Mail size={14} />
                          </div>
                          <span className="text-xs font-sans font-medium text-neutral-400 truncate">contato@noirson.com</span>
                        </div>
                        <div className="flex items-center gap-3 text-neutral-300">
                          <div className="w-8 h-8 rounded-full bg-[#121214] border border-neutral-800 flex items-center justify-center text-neutral-400 shrink-0">
                            <Phone size={14} />
                          </div>
                          <span className="text-xs font-sans font-medium text-neutral-400 truncate">(84) 98812-6175</span>
                        </div>
                        <div className="flex items-center gap-3 text-neutral-300">
                          <div className="w-8 h-8 rounded-full bg-[#121214] border border-neutral-800 flex items-center justify-center text-neutral-400 shrink-0">
                            <MapPin size={14} />
                          </div>
                          <span className="text-xs font-sans font-medium text-neutral-400 truncate">Belo Horizonte, MG</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Line Chart Card */}
                <div
                  className="group/animated-card relative overflow-hidden bg-[#0b0b0d]/95 border border-neutral-900/60 hover:border-neutral-800/80 p-6 rounded-2xl flex flex-col text-left transition-all duration-300"
                  onMouseEnter={() => setHoveredDesempenho(true)}
                  onMouseLeave={() => setHoveredDesempenho(false)}
                >
                  {/* 1. Grid Layer Backdrop */}
                  <div className="pointer-events-none absolute inset-0 z-0 h-full w-full bg-transparent bg-[linear-gradient(to_right,rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:16px_16px] bg-center opacity-70 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)]" />

                  {/* 2. Ellipse Gradient (Spotlight) */}
                  <div
                    className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-700 ease-in-out flex items-center justify-center"
                    style={{ opacity: hoveredDesempenho ? 0.18 : 0.06 }}
                  >
                    <div
                      className="w-[80%] h-[80%] rounded-full blur-[80px] transition-transform duration-1000 ease-out"
                      style={{
                        background: 'radial-gradient(circle, #ffffff 0%, transparent 70%)',
                        transform: hoveredDesempenho ? 'scale(1.15)' : 'scale(0.95)',
                      }}
                    />
                  </div>

                  {/* 3. Layer4: Animated Responsive Wavy Wavebars in the background */}
                  <div className="absolute bottom-0 left-0 right-0 h-16 z-0 opacity-[0.03] group-hover/animated-card:opacity-[0.08] transition-opacity duration-500 pointer-events-none flex items-end justify-around px-8 overflow-hidden">
                    {Array.from({ length: 28 }).map((_, i) => {
                      const baseHeight = 15 + (Math.sin(i * 0.9) * 10) + (Math.cos(i * 0.4) * 6);
                      const hoverHeight = baseHeight * 1.5;
                      return (
                        <div
                          key={i}
                          className="w-1 bg-neutral-400 rounded-t transition-all duration-500 ease-in-out"
                          style={{
                            height: hoveredDesempenho ? `${hoverHeight}px` : `${baseHeight}px`,
                            backgroundColor: hoveredDesempenho ? (i % 2 === 0 ? '#ffffff' : '#a3a3a3') : '#52525b',
                          }}
                        />
                      );
                    })}
                  </div>

                  {/* 4. Corner Tech badge */}
                  <div className="absolute top-4 right-32 z-10 pointer-events-none flex gap-1.5">
                    <div className={`flex shrink-0 items-center rounded-full border border-white/5 bg-black/40 px-2 py-0.5 backdrop-blur-sm transition-all duration-300 ${hoveredDesempenho ? 'opacity-0 scale-95' : 'opacity-100 scale-100'}`}>
                      <div className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                      <span className="ml-1.5 text-[9px] font-mono text-white/70">ANALYTICS_CORE</span>
                    </div>
                  </div>

                  {/* Content wrapper with relative z-10 */}
                  <div className="relative z-10 flex flex-col h-full w-full">
                    <h3 className="text-sm font-display uppercase tracking-wider text-white mb-6">Desempenho</h3>
                    <div className="h-60 w-full relative">
                      <Visual3
                        mainColor="#ffffff"
                        secondaryColor="#737373"
                        gridColor="rgba(255, 255, 255, 0.05)"
                        badge1Text="+18,4%"
                        badge2Text="+22,3%"
                        tooltipTitle="Desempenho Operacional"
                        tooltipDesc="Controle de resposta em tempo real e rendimento ativo."
                        filterValue={reportsPeriod}
                        chartType="performance"
                        customData={performanceChartData}
                      />
                    </div>
                  </div>

                  {/* Swooping infinity footer accent inside the report card to match the visual flow */}
                  <div className="flex justify-center pt-8 pb-2 border-t border-neutral-900/40 mt-8">
                    <div className="relative flex items-center justify-center">
                      <div className="absolute inset-0 bg-white/2 rounded-full blur-md animate-pulse"></div>
                      <div className="w-12 h-12 rounded-full border border-neutral-800 bg-neutral-950 flex items-center justify-center text-neutral-400 shadow-xl shadow-black/90 z-10 hover:border-neutral-700 hover:text-white transition-all duration-300 cursor-pointer">
                        <Infinity size={20} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ====================================================
            TAB 13: 'users' (Membros da Equipe / Usuários)
            ==================================================== */}
            {activeTab === 'users' && (
              <div className="p-6 md:p-8 space-y-6 flex flex-col grow text-left">

                {/* Main Card Wrapper */}
                <div className="bg-[#0b0b0d]/90 border border-neutral-900/60 p-6 sm:p-8 rounded-2xl flex flex-col text-left relative overflow-hidden">

                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-neutral-900/40">
                    <div className="space-y-0.5">
                      <h1 className="text-3xl font-display text-white tracking-tight leading-none uppercase">Usuários</h1>
                      <p className="text-xs text-neutral-500 font-sans font-medium">Gerencie acessos do sistema</p>
                    </div>
                    <button
                      onClick={() => setShowAddUserModal(true)}
                      className="bg-white text-black font-sans font-bold text-[11px] px-4 py-2.5 rounded-xl uppercase tracking-wider flex items-center gap-1 hover:bg-neutral-200 transition-all cursor-pointer shadow-md"
                    >
                      <Plus size={13} strokeWidth={3} />
                      <span>Novo Usuário</span>
                    </button>
                  </div>

                  {/* Search & filters row */}
                  <div className="flex flex-col sm:flex-row gap-3 mt-6">
                    {/* Search Input */}
                    <div className="relative flex-1">
                      <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500" />
                      <input
                        type="text"
                        placeholder="Buscar usuários..."
                        value={userSearchQuery}
                        onChange={(e) => setUserSearchQuery(e.target.value)}
                        className="w-full bg-[#121214] border border-neutral-800 text-xs text-white pl-10 pr-4 py-3 rounded-xl focus:outline-none focus:border-neutral-700 font-sans"
                      />
                    </div>
                    {/* Role Select Dropdown */}
                    <div className="relative w-full sm:w-44">
                      <select
                        value={userRoleFilter}
                        onChange={(e) => setUserRoleFilter(e.target.value)}
                        className="w-full bg-[#121214] border border-neutral-800 text-xs text-white px-4 py-3 rounded-xl appearance-none focus:outline-none focus:border-neutral-700 font-sans font-medium"
                      >
                        <option value="Todos">Todos</option>
                        <option value="Admin">Admin</option>
                        <option value="Técnico">Técnico</option>
                        <option value="Manager">Manager</option>
                        <option value="Cliente">Cliente</option>
                      </select>
                      <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none" />
                    </div>
                  </div>

                  {/* User List Stack */}
                  <div className="space-y-3 mt-6">
                    {usersList
                      .filter(user => {
                        const matchesSearch = user.name.toLowerCase().includes(userSearchQuery.toLowerCase()) ||
                          user.email.toLowerCase().includes(userSearchQuery.toLowerCase());
                        const matchesRole = userRoleFilter === 'Todos' ||
                          (userRoleFilter === 'Admin' && user.role === 'admin') ||
                          (userRoleFilter === 'Técnico' && user.role === 'technician') ||
                          (userRoleFilter === 'Manager' && user.role === 'manager') ||
                          (userRoleFilter === 'Cliente' && user.role === 'client');
                        return matchesSearch && matchesRole;
                      })
                      .map((user, idx) => {
                        // Badge styling depending on role
                        let badgeBg = '';
                        let dotBg = '';
                        let badgeText = '';

                        if (user.role === 'admin') {
                          badgeBg = 'bg-emerald-500/10 border-emerald-500/20';
                          dotBg = 'bg-emerald-500';
                          badgeText = 'text-emerald-400';
                        } else if (user.role === 'technician') {
                          badgeBg = 'bg-blue-500/10 border-blue-500/20';
                          dotBg = 'bg-blue-500';
                          badgeText = 'text-blue-400';
                        } else if (user.role === 'manager') {
                          badgeBg = 'bg-purple-500/10 border-purple-500/20';
                          dotBg = 'bg-purple-500';
                          badgeText = 'text-purple-400';
                        } else {
                          badgeBg = 'bg-amber-500/10 border-amber-500/20';
                          dotBg = 'bg-amber-500';
                          badgeText = 'text-amber-400';
                        }

                        return (
                          <div key={idx} className="bg-[#121214]/60 border border-neutral-900/60 p-4 rounded-xl flex items-center justify-between hover:border-neutral-800/80 transition-all flex-wrap sm:flex-nowrap gap-3">
                            <div className="flex items-center gap-3">
                              <div className="relative">
                                <img src={user.avatar} alt={user.name} className="w-11 h-11 rounded-full border border-neutral-800 object-cover" />
                                <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border border-black ${user.status === 'Online' ? 'bg-emerald-500' : 'bg-neutral-500'}`}></span>
                              </div>
                              <div className="flex flex-col text-left">
                                <span className="text-sm font-sans font-semibold text-white leading-tight">{user.name}</span>
                                <span className="text-xs font-sans text-neutral-500 mt-0.5">{user.email}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
                              {/* Specialty/Technical Area for Technician */}
                              {user.role === 'technician' && (
                                <div className="flex items-center gap-1.5 bg-[#121214] border border-neutral-800 rounded-xl px-3 py-1.5">
                                  <span className="text-[10px] font-mono text-neutral-500 uppercase font-semibold">Área:</span>
                                  <input
                                    type="text"
                                    placeholder="ex: Elétrica"
                                    value={user.technicalArea || ''}
                                    onChange={(e) => {
                                      setUsersList(prev => prev.map(u => u.id === user.id ? { ...u, technicalArea: e.target.value } : u));
                                    }}
                                    onBlur={async (e) => {
                                      await handleUpdateUserRole(user.id, 'technician', e.target.value);
                                    }}
                                    onKeyDown={async (e) => {
                                      if (e.key === 'Enter') {
                                        (e.target as HTMLInputElement).blur();
                                      }
                                    }}
                                    className="bg-transparent border-none text-[11px] text-white focus:outline-none w-24 font-sans font-medium"
                                  />
                                </div>
                              )}

                              {/* Interactive Role Dropdown */}
                              <div className="relative">
                                <select
                                  value={user.role}
                                  disabled={user.email === 'makeriadeal06@gmail.com'}
                                  onChange={async (e) => {
                                    const val = e.target.value;
                                    await handleUpdateUserRole(user.id, val, user.technicalArea);
                                  }}
                                  className={`bg-[#121214] border ${badgeBg} ${badgeText} text-[10px] font-mono uppercase tracking-wider font-bold pl-3.5 pr-8 py-2 rounded-full cursor-pointer focus:outline-none focus:border-neutral-700 appearance-none transition-all`}
                                >
                                  <option value="client" className="bg-[#0b0b0d] text-amber-400">Cliente</option>
                                  <option value="technician" className="bg-[#0b0b0d] text-blue-400">Técnico</option>
                                  <option value="manager" className="bg-[#0b0b0d] text-purple-400">Manager</option>
                                  <option value="admin" className="bg-[#0b0b0d] text-emerald-400">Admin</option>
                                </select>
                                {user.email !== 'makeriadeal06@gmail.com' && (
                                  <ChevronDown size={11} className={`absolute right-3 top-1/2 -translate-y-1/2 ${badgeText} pointer-events-none`} />
                                )}
                              </div>

                              {/* Quick remove action */}
                              <div className="flex items-center gap-1 text-neutral-600">
                                {user.email !== 'makeriadeal06@gmail.com' && (
                                  <button
                                    onClick={() => handleRemoveUser(user.id, user.name)}
                                    className="p-1 hover:text-red-400 hover:bg-white/5 rounded transition-all cursor-pointer"
                                    title="Remover"
                                  >
                                    <Minus size={14} />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}

                    {usersList.filter(user => {
                      const matchesSearch = user.name.toLowerCase().includes(userSearchQuery.toLowerCase()) ||
                        user.email.toLowerCase().includes(userSearchQuery.toLowerCase());
                      const matchesRole = userRoleFilter === 'Todos' ||
                        (userRoleFilter === 'Admin' && user.role === 'admin') ||
                        (userRoleFilter === 'Técnico' && user.role === 'technician') ||
                        (userRoleFilter === 'Manager' && user.role === 'manager') ||
                        (userRoleFilter === 'Cliente' && user.role === 'client');
                      return matchesSearch && matchesRole;
                    }).length === 0 && (
                        <div className="text-center py-8 text-neutral-500 font-sans text-xs">
                          Nenhum usuário encontrado correspondente aos filtros.
                        </div>
                      )}
                  </div>

                  {/* Bottom Curve Centered Infinity Accent */}
                  <div className="flex justify-center pt-8 pb-2 border-t border-neutral-900/40 mt-8">
                    <div className="relative flex items-center justify-center">
                      <div className="absolute inset-0 bg-white/2 rounded-full blur-md animate-pulse"></div>
                      <div className="w-12 h-12 rounded-full border border-neutral-800 bg-neutral-950 flex items-center justify-center text-neutral-400 shadow-xl shadow-black/90 z-10 hover:border-neutral-700 hover:text-white transition-all duration-300 cursor-pointer">
                        <Infinity size={20} />
                      </div>
                    </div>
                  </div>

                </div>

                <div className="bg-[#0b0b0d]/90 border border-neutral-900/60 p-8 sm:p-12 rounded-2xl relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6 text-left">
                  <div className="absolute inset-0 bg-gradient-to-r from-neutral-950/20 to-transparent pointer-events-none"></div>
                  <div className="flex flex-col sm:flex-row items-center gap-6 z-10">
                    <div className="flex flex-col items-center sm:items-start">
                      <span className="font-display font-black text-4xl italic tracking-tighter text-white uppercase select-none">Ø</span>
                      <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-neutral-400 font-bold leading-none -mt-1 block">SERVICES</span>
                    </div>
                    <div className="hidden sm:block h-10 w-px bg-neutral-800"></div>
                    <p className="text-sm font-sans font-medium text-neutral-400 tracking-wider text-center sm:text-left max-w-sm uppercase leading-relaxed">
                      SISTEMA INTELIGENTE PARA GESTÃO DE SERVIÇOS TÉCNICOS
                    </p>
                  </div>
                  <div className="text-[9px] font-mono uppercase tracking-widest text-neutral-600 font-bold bg-[#121214] border border-neutral-900/40 px-3.5 py-1.5 rounded-full">
                    ADMIN SECURE PLATFORM
                  </div>
                </div>

                {/* Add User Modal */}
                <AnimatePresence>
                  {showAddUserModal && (
                    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="relative w-full max-w-md bg-[#0a0a0a] border border-neutral-900 rounded-2xl overflow-hidden shadow-2xl p-6 text-left"
                      >
                        <div className="flex justify-between items-center pb-4 border-b border-neutral-900">
                          <h3 className="text-base font-display font-bold uppercase tracking-wider text-white">Novo Usuário</h3>
                          <button
                            onClick={() => setShowAddUserModal(false)}
                            className="text-neutral-500 hover:text-white transition-colors cursor-pointer"
                          >
                            <X size={18} />
                          </button>
                        </div>

                        <form onSubmit={async (e) => {
                          e.preventDefault();
                          if (!newUser.name || !newUser.email) {
                            alert('Por favor, preencha todos os campos obrigatórios.');
                            return;
                          }
                          const defaultAvatar = newUser.role === 'Manager'
                            ? "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%231a1a1a'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E"
                            : newUser.role === 'Admin'
                              ? "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23818cf8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%231e1b4b'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E"
                              : newUser.role === 'Técnico'
                                ? "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%232dd4bf' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%23042f2e'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E"
                                : "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fbbf24' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%23451a03'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E";

                          const mappedRole = getEnglishRoleName(newUser.role);
                          const cleanEmail = newUser.email.trim().toLowerCase();

                          try {
                            const userColRef = collection(db, 'users');
                            const newDocRef = doc(userColRef);

                            let permissions = {
                              dashboard: false,
                              clients: false,
                              orders: true,
                              projects: true,
                              files: true,
                              reports: false,
                              settings: false,
                              users: false,
                            };

                            if (mappedRole === 'admin') {
                              permissions = {
                                dashboard: true,
                                clients: true,
                                orders: true,
                                projects: true,
                                files: true,
                                reports: true,
                                settings: true,
                                users: true,
                              };
                            } else if (mappedRole === 'manager') {
                              permissions = {
                                dashboard: true,
                                clients: true,
                                orders: true,
                                projects: true,
                                files: true,
                                reports: true,
                                settings: true,
                                users: false,
                              };
                            } else if (mappedRole === 'technician') {
                              permissions = {
                                dashboard: true,
                                clients: true,
                                orders: true,
                                projects: true,
                                files: true,
                                reports: false,
                                settings: false,
                                users: false,
                              };
                            }

                            await setDoc(newDocRef, {
                              uid: newDocRef.id,
                              name: newUser.name,
                              email: cleanEmail,
                              role: mappedRole,
                              active: true,
                              photoURL: newUser.avatar || defaultAvatar,
                              phone: '',
                              company: mappedRole === 'client' ? 'Cliente' : 'Equipe NØIRSON',
                              createdAt: new Date().toISOString(),
                              lastLogin: new Date().toISOString(),
                              permissions,
                              technicalArea: mappedRole === 'technician' ? (newUser.technicalArea || '') : ''
                            });

                            triggerToast(`Usuário ${newUser.name} pré-cadastrado com sucesso!`);
                          } catch (err) {
                            console.error('Erro ao pré-cadastrar usuário:', err);
                            triggerToast('Erro ao criar usuário no banco de dados.');
                          }

                          setNewUser({ name: '', email: '', role: 'Cliente', avatar: '', status: 'Online', technicalArea: '' });
                          setShowAddUserModal(false);
                        }} className="space-y-4 mt-4">
                          <div className="space-y-1.5">
                            <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-400 font-semibold">Nome Completo</label>
                            <input
                              type="text"
                              required
                              value={newUser.name}
                              onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                              className="block w-full px-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-xs text-white placeholder-white/20 focus:outline-none focus:border-neutral-700 font-sans"
                              placeholder="Ex: Pedro Lucas"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-400 font-semibold">E-mail</label>
                            <input
                              type="email"
                              required
                              value={newUser.email}
                              onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                              className="block w-full px-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-xs text-white placeholder-white/20 focus:outline-none focus:border-neutral-700 font-sans"
                              placeholder="Ex: pedro@noirson.com"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-400 font-semibold">Função / Cargo</label>
                            <select
                              value={newUser.role}
                              onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                              className="block w-full px-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-xs text-white focus:outline-none focus:border-neutral-700 font-sans font-medium"
                            >
                              <option value="Admin">Admin</option>
                              <option value="Técnico">Técnico</option>
                              <option value="Manager">Manager</option>
                              <option value="Cliente">Cliente</option>
                            </select>
                          </div>

                          {newUser.role === 'Técnico' && (
                            <div className="space-y-1.5">
                              <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-400 font-semibold">Área Técnica / Especialidade</label>
                              <input
                                type="text"
                                value={newUser.technicalArea || ''}
                                onChange={(e) => setNewUser({ ...newUser, technicalArea: e.target.value })}
                                className="block w-full px-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-xs text-white placeholder-white/20 focus:outline-none focus:border-neutral-700 font-sans"
                                placeholder="Ex: Elétrica, Automação, Mecânica"
                              />
                            </div>
                          )}

                          <div className="space-y-1.5">
                            <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-400 font-semibold">Link do Avatar (Opcional)</label>
                            <input
                              type="text"
                              value={newUser.avatar}
                              onChange={(e) => setNewUser({ ...newUser, avatar: e.target.value })}
                              className="block w-full px-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-xs text-white placeholder-white/20 focus:outline-none focus:border-neutral-700 font-sans"
                              placeholder="https://example.com/seu-avatar.png"
                            />
                          </div>

                          <div className="flex gap-3 pt-4 border-t border-neutral-900">
                            <button
                              type="button"
                              onClick={() => setShowAddUserModal(false)}
                              className="flex-1 bg-neutral-900 hover:bg-neutral-800 text-white transition-all py-3 rounded-xl text-xs font-mono font-semibold uppercase tracking-wider cursor-pointer text-center"
                            >
                              Cancelar
                            </button>
                            <button
                              type="submit"
                              className="flex-1 bg-white text-black hover:bg-neutral-200 transition-all py-3 rounded-xl text-xs font-mono font-black uppercase tracking-widest cursor-pointer text-center"
                            >
                              Adicionar
                            </button>
                          </div>
                        </form>
                      </motion.div>
                    </div>
                  )}
                </AnimatePresence>

              </div>
            )}

            {/* ====================================================
            OLD ANALYTICS FALLBACK (DISABLED)
            ==================================================== */}
            {false && activeTab === 'analytics' && (
              <div className="p-8 md:p-12 space-y-8 flex flex-col grow text-left">

                {/* Header / Telemetry Row */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-white/5">
                  <div className="space-y-1">
                    <span className="text-[9px] font-mono uppercase tracking-widest text-white/50 block">NØIRSON SYSTEM ADMINISTRATIVE PORTAL</span>
                    <h1 className="text-lg md:text-xl font-mono font-black text-white tracking-tight uppercase">
                      CONTROL CENTER & METRICS
                    </h1>
                    <p className="text-xs text-[#777777] font-sans leading-relaxed max-w-xl">
                      Real-time operational ledger and client peer registry. Manage system scaling, metrics, and core Firestore resources.
                    </p>
                  </div>

                  {/* Sub-nav tabs */}
                  <div className="bg-[#111111] border border-white/5 p-1 rounded-xl flex gap-1 font-mono text-[10px] uppercase">
                    <button
                      type="button"
                      onClick={() => setAdminSubTab('overview')}
                      className={`px-4 py-2 rounded-lg transition-all cursor-pointer ${adminSubTab === 'overview' ? 'bg-white text-black font-bold' : 'text-[#777777] hover:text-white'
                        }`}
                    >
                      Overview & Charts
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdminSubTab('clients')}
                      className={`px-4 py-2 rounded-lg transition-all cursor-pointer ${adminSubTab === 'clients' ? 'bg-white text-black font-bold' : 'text-[#777777] hover:text-white'
                        }`}
                    >
                      Clients ({clientsList.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdminSubTab('ledger')}
                      className={`px-4 py-2 rounded-lg transition-all cursor-pointer ${adminSubTab === 'ledger' ? 'bg-white text-black font-bold' : 'text-[#777777] hover:text-white'
                        }`}
                    >
                      Orders Ledger ({orders.length})
                    </button>
                  </div>
                </div>

                {/* ==================== SUB-TAB: OVERVIEW ==================== */}
                {adminSubTab === 'overview' && (
                  <div className="space-y-8">

                    {/* Bento Grid KPIs */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">

                      {/* KPI 1 */}
                      <div className="bg-[#111111] border border-white/5 p-6 rounded-2xl flex justify-between items-center relative overflow-hidden group">
                        <div className="text-left space-y-1 z-10">
                          <span className="text-[9px] font-mono uppercase tracking-widest text-[#777777]">ACTIVE PIPELINES</span>
                          <span className="text-3xl font-mono font-black text-white block">
                            {orders.filter(o => o.status !== 'concluido').length}
                          </span>
                          <span className="text-[9px] font-mono text-green-400 block">+{orders.filter(o => o.status === 'execucao').length} IN REPAIR</span>
                        </div>
                        <div className="bg-white/5 p-3 rounded-xl border border-white/5 text-white/50 group-hover:text-white transition-colors">
                          <Wrench size={18} />
                        </div>
                      </div>

                      {/* KPI 2 */}
                      <div className="bg-[#111111] border border-white/5 p-6 rounded-2xl flex justify-between items-center relative overflow-hidden group">
                        <div className="text-left space-y-1 z-10">
                          <span className="text-[9px] font-mono uppercase tracking-widest text-[#777777]">CLIENT PEERS</span>
                          <span className="text-3xl font-mono font-black text-white block">{clientsList.length}</span>
                          <span className="text-[9px] font-mono text-green-400 block">100% FIRESTORE SYNC</span>
                        </div>
                        <div className="bg-white/5 p-3 rounded-xl border border-white/5 text-white/50 group-hover:text-white transition-colors">
                          <Users size={18} />
                        </div>
                      </div>

                      {/* KPI 3 */}
                      <div className="bg-[#111111] border border-white/5 p-6 rounded-2xl flex justify-between items-center relative overflow-hidden group">
                        <div className="text-left space-y-1 z-10">
                          <span className="text-[9px] font-mono uppercase tracking-widest text-[#777777]">OPERATIONAL ACCURACY</span>
                          <span className="text-3xl font-mono font-black text-white block">
                            {orders.length > 0 ? Math.round((orders.filter(o => o.status === 'concluido').length / orders.length) * 100) : 100}%
                          </span>
                          <span className="text-[9px] font-mono text-green-400 block">SLA ACCURACY RATING</span>
                        </div>
                        <div className="bg-white/5 p-3 rounded-xl border border-white/5 text-white/50 group-hover:text-white transition-colors">
                          <CheckCircle2 size={18} />
                        </div>
                      </div>

                      {/* KPI 4 */}
                      <div className="bg-[#111111] border border-white/5 p-6 rounded-2xl flex justify-between items-center relative overflow-hidden group">
                        <div className="text-left space-y-1 z-10">
                          <span className="text-[9px] font-mono uppercase tracking-widest text-[#777777]">PENDING VALUE</span>
                          <span className="text-3xl font-mono font-black text-white block">
                            R$ {(orders.filter(o => o.status !== 'concluido').length * 1450).toLocaleString('pt-BR')}
                          </span>
                          <span className="text-[9px] font-mono text-amber-400 block">ESTIMATED WORK VALUES</span>
                        </div>
                        <div className="bg-white/5 p-3 rounded-xl border border-white/5 text-white/50 group-hover:text-white transition-colors">
                          <Coins size={18} />
                        </div>
                      </div>

                    </div>

                    {/* Recharts Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

                      {/* Chart 1: Revenue & Projections */}
                      <div className="bg-[#111111] border border-white/5 p-6 rounded-2xl space-y-4">
                        <div className="text-left">
                          <h3 className="text-xs font-mono font-black uppercase tracking-wider text-white">
                            Revenue Growth & Margin Projections
                          </h3>
                          <p className="text-[10px] text-[#777777] font-mono">Bimonthly financial scaling metrics</p>
                        </div>

                        <div className="h-64 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart
                              data={getChartsData}
                              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                            >
                              <defs>
                                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#ffffff" stopOpacity={0.15} />
                                  <stop offset="95%" stopColor="#ffffff" stopOpacity={0} />
                                </linearGradient>
                                <linearGradient id="colorMargin" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.15} />
                                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" stroke="#222222" />
                              <XAxis dataKey="month" stroke="#777777" style={{ fontSize: '10px', fontFamily: 'monospace' }} />
                              <YAxis stroke="#777777" style={{ fontSize: '10px', fontFamily: 'monospace' }} />
                              <Tooltip
                                contentStyle={{ backgroundColor: '#0c0c0c', borderColor: '#222222', color: '#fff', fontSize: '11px', fontFamily: 'monospace' }}
                              />
                              <Legend wrapperStyle={{ fontSize: '10px', fontFamily: 'monospace', paddingTop: '10px' }} />
                              <Area type="monotone" dataKey="revenue" name="Receita Bruta" stroke="#ffffff" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" />
                              <Area type="monotone" dataKey="margin" name="Margem de Lucro" stroke="#22c55e" strokeWidth={1.5} fillOpacity={1} fill="url(#colorMargin)" />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      {/* Chart 2: Services by Category */}
                      <div className="bg-[#111111] border border-white/5 p-6 rounded-2xl space-y-4">
                        <div className="text-left">
                          <h3 className="text-xs font-mono font-black uppercase tracking-wider text-white">
                            Operational Capacity by Engineering Domain
                          </h3>
                          <p className="text-[10px] text-[#777777] font-mono">Live pipelines mapped by technical specialty</p>
                        </div>

                        <div className="h-64 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                              data={servicesByCategoryData}
                              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                            >
                              <CartesianGrid strokeDasharray="3 3" stroke="#222222" />
                              <XAxis dataKey="name" stroke="#777777" style={{ fontSize: '10px', fontFamily: 'monospace' }} />
                              <YAxis stroke="#777777" style={{ fontSize: '10px', fontFamily: 'monospace' }} allowDecimals={false} />
                              <Tooltip
                                contentStyle={{ backgroundColor: '#0c0c0c', borderColor: '#222222', color: '#fff', fontSize: '11px', fontFamily: 'monospace' }}
                              />
                              <Bar dataKey="value" name="Atendimentos Ativos" fill="#ffffff" radius={[4, 4, 0, 0]}>
                                {servicesByCategoryData.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#ffffff' : '#777777'} />
                                ))}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                    </div>

                    {/* Interactive Telemetry Grid */}
                    <div className="space-y-4">
                      <div className="text-left">
                        <h3 className="text-xs font-mono font-black uppercase tracking-wider text-white flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                          Sinais de Telemetria Interativa
                        </h3>
                        <p className="text-[10px] text-[#777777] font-mono">Passe o mouse sobre os painéis para obter feedback e varredura analítica ativa</p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <AnimatedCard>
                          <CardVisual>
                            <Visual3
                              mainColor="#ffffff"
                              secondaryColor="#a3a3a3"
                              badge1Text="+15.2% Estabilidade"
                              badge2Text="99.8% Precisão"
                              tooltipTitle="Osciloscópio & Calibrador"
                              tooltipDesc="Monitoramento em tempo real de flutuações de sinal micro-eletrônico."
                            />
                          </CardVisual>
                          <CardBody>
                            <CardTitle>Calibração Eletrônica</CardTitle>
                            <CardDescription>Rastreabilidade Inmetro em RF, tensão e capacitância</CardDescription>
                          </CardBody>
                        </AnimatedCard>

                        <AnimatedCard>
                          <CardVisual>
                            <Visual3
                              mainColor="#e5e5e5"
                              secondaryColor="#737373"
                              badge1Text="+18.7% Rigidez"
                              badge2Text="0.01mm Tolerância"
                              tooltipTitle="Geometria CAD 3D"
                              tooltipDesc="Varredura poligonal e modelagem de peças complexas CAD."
                            />
                          </CardVisual>
                          <CardBody>
                            <CardTitle>Modelagem & Impressão 3D</CardTitle>
                            <CardDescription>Prototipagem de alta fidelidade em resina e PLA</CardDescription>
                          </CardBody>
                        </AnimatedCard>

                        <AnimatedCard>
                          <CardVisual>
                            <Visual3
                              mainColor="#d4d4d8"
                              secondaryColor="#52525b"
                              badge1Text="-45ms Latência"
                              badge2Text="100% SLA"
                              tooltipTitle="Sincronização PLC"
                              tooltipDesc="Análise de barramento e barreiras de segurança de rede."
                            />
                          </CardVisual>
                          <CardBody>
                            <CardTitle>Automação Industrial</CardTitle>
                            <CardDescription>Integração de hardware, PLC e instrumentação robusta</CardDescription>
                          </CardBody>
                        </AnimatedCard>
                      </div>
                    </div>

                    {/* Sub-Telemetry Health */}
                    <div className="bg-[#111111] border border-white/5 p-6 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div className="space-y-1">
                        <span className="text-[10px] font-mono text-green-400 font-bold uppercase flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                          INTELLIGENT TELEMETRY SYSTEM ACTIVE
                        </span>
                        <p className="text-xs text-[#777777] font-sans">
                          All systems operating within acceptable temperature profiles. Automated calibration sweeps completed.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => triggerToast('Automated system recalibration triggered on cluster.')}
                        className="border border-white/10 hover:bg-white/5 text-white font-mono text-[10px] font-bold uppercase px-4 py-2.5 rounded-xl transition-all cursor-pointer"
                      >
                        Recalibrate Channels
                      </button>
                    </div>

                  </div>
                )}

                {/* ==================== SUB-TAB: CLIENTS ==================== */}
                {adminSubTab === 'clients' && (
                  <div className="space-y-6">

                    {/* Search & Action bar */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">

                      {/* Left: search filters */}
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="relative w-64">
                          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#777777]" size={12} />
                          <input
                            type="text"
                            value={clientSearchTerm}
                            onChange={(e) => setClientSearchTerm(e.target.value)}
                            placeholder="Search clients..."
                            className="w-full bg-[#111111] text-xs text-white border border-white/5 rounded-xl pl-9 pr-3 py-2 focus:border-white/20 focus:outline-none font-mono"
                          />
                        </div>

                        <select
                          value={clientStatusFilter}
                          onChange={(e) => setClientStatusFilter(e.target.value as any)}
                          className="bg-[#111111] text-[10px] text-[#777777] focus:text-white border border-white/5 rounded-xl px-3 py-2 focus:outline-none font-mono uppercase cursor-pointer"
                        >
                          <option value="all">All States</option>
                          <option value="active">Active</option>
                          <option value="inactive">Inactive</option>
                        </select>
                      </div>

                      {/* Right: Add client toggle */}
                      <button
                        type="button"
                        onClick={() => setShowAddClientForm(!showAddClientForm)}
                        className="bg-white hover:bg-neutral-200 text-black px-4 py-2 rounded-xl font-mono text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-lg"
                      >
                        {showAddClientForm ? <X size={13} /> : <Plus size={13} />}
                        {showAddClientForm ? 'Close Register' : 'Register Client'}
                      </button>

                    </div>

                    {/* Client Addition Form */}
                    <AnimatePresence>
                      {showAddClientForm && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="bg-[#111111] border border-white/10 rounded-2xl p-6 overflow-hidden text-xs"
                        >
                          <h3 className="font-mono text-xs font-black uppercase text-white mb-4 border-b border-white/5 pb-2">
                            Register Client Peer (Firestore Connection)
                          </h3>

                          <form onSubmit={handleAddClient} className="grid grid-cols-1 md:grid-cols-3 gap-4">

                            <div>
                              <label className="text-[9px] uppercase font-mono text-[#777777] block mb-1">Full Name / Alias</label>
                              <input
                                type="text"
                                required
                                value={newClientInput.name}
                                onChange={(e) => setNewClientInput({ ...newClientInput, name: e.target.value })}
                                placeholder="Ex: Petrobras"
                                className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-3 py-2.5 focus:outline-none focus:border-white/35 font-sans"
                              />
                            </div>

                            <div>
                              <label className="text-[9px] uppercase font-mono text-[#777777] block mb-1">Company Name</label>
                              <input
                                type="text"
                                value={newClientInput.companyName}
                                onChange={(e) => setNewClientInput({ ...newClientInput, companyName: e.target.value })}
                                placeholder="Ex: Petróleo Brasileiro S.A."
                                className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-3 py-2.5 focus:outline-none focus:border-white/35 font-sans"
                              />
                            </div>

                            <div>
                              <label className="text-[9px] uppercase font-mono text-[#777777] block mb-1">CNPJ / CPF</label>
                              <input
                                type="text"
                                value={newClientInput.cnpj}
                                onChange={(e) => setNewClientInput({ ...newClientInput, cnpj: e.target.value })}
                                placeholder="Ex: 33.000.167/0001-01"
                                className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-3 py-2.5 focus:outline-none focus:border-white/35 font-sans"
                              />
                            </div>

                            <div>
                              <label className="text-[9px] uppercase font-mono text-[#777777] block mb-1">Email Address</label>
                              <input
                                type="email"
                                required
                                value={newClientInput.email}
                                onChange={(e) => setNewClientInput({ ...newClientInput, email: e.target.value })}
                                placeholder="Ex: admin@empresa.com"
                                className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-3 py-2.5 focus:outline-none focus:border-white/35 font-sans"
                              />
                            </div>

                            <div>
                              <label className="text-[9px] uppercase font-mono text-[#777777] block mb-1">Phone Contact</label>
                              <input
                                type="text"
                                value={newClientInput.phone}
                                onChange={(e) => setNewClientInput({ ...newClientInput, phone: e.target.value })}
                                placeholder="Ex: (21) 3224-4400"
                                className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-3 py-2.5 focus:outline-none focus:border-white/35 font-sans"
                              />
                            </div>

                            <div>
                              <label className="text-[9px] uppercase font-mono text-[#777777] block mb-1">System State</label>
                              <select
                                value={newClientInput.status}
                                onChange={(e) => setNewClientInput({ ...newClientInput, status: e.target.value as any })}
                                className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-3 py-2.5 focus:outline-none focus:border-white/35 font-mono uppercase cursor-pointer"
                              >
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                              </select>
                            </div>

                            <div className="md:col-span-3 flex justify-end gap-3 pt-2">
                              <button
                                type="button"
                                onClick={() => setShowAddClientForm(false)}
                                className="border border-white/10 hover:bg-white/5 text-[#777777] hover:text-white px-4 py-2.5 rounded-xl font-mono uppercase text-[10px] cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                className="bg-white hover:bg-neutral-200 text-black font-bold px-5 py-2.5 rounded-xl font-mono uppercase text-[10px] cursor-pointer"
                              >
                                Submit Client Profile
                              </button>
                            </div>

                          </form>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Clients Directory Table */}
                    <div className="bg-[#111111] border border-white/5 p-6 rounded-2xl">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-white/5 text-[#777777] font-mono text-[9px] uppercase tracking-wider">
                              <th className="py-3 font-semibold">Cód. Client</th>
                              <th className="py-3 font-semibold">Client Name</th>
                              <th className="py-3 font-semibold">CNPJ/CPF</th>
                              <th className="py-3 font-semibold">Email & Phone</th>
                              <th className="py-3 font-semibold text-center">Active Pipelines</th>
                              <th className="py-3 font-semibold text-right">State</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5 font-mono text-xs">
                            {clientsList.filter(c => {
                              const matchesSearch = c.name.toLowerCase().includes(clientSearchTerm.toLowerCase()) ||
                                c.email.toLowerCase().includes(clientSearchTerm.toLowerCase()) ||
                                c.cnpj.toLowerCase().includes(clientSearchTerm.toLowerCase()) ||
                                c.id.toLowerCase().includes(clientSearchTerm.toLowerCase());
                              const matchesStatus = clientStatusFilter === 'all' || c.status === clientStatusFilter;
                              return matchesSearch && matchesStatus;
                            }).map((c) => (
                              <tr key={c.id} className="hover:bg-white/2 transition-colors">
                                <td className="py-4 text-[#777777]">#{c.id.substring(0, 12)}</td>
                                <td className="py-4 font-sans">
                                  <span className="text-white font-bold block">{c.name}</span>
                                  <span className="text-[10px] text-[#777777] block">{c.companyName}</span>
                                </td>
                                <td className="py-4 text-[#777777]">{c.cnpj}</td>
                                <td className="py-4 font-sans text-[#777777]">
                                  <span className="block text-white/95 text-[11px]">{c.email}</span>
                                  <span className="block text-[10px]">{c.phone}</span>
                                </td>
                                <td className="py-4 text-center">
                                  <span className="bg-white/5 border border-white/10 text-white font-mono font-bold text-[10px] px-2 py-1 rounded">
                                    {orders.filter(o => o.client.toLowerCase() === c.name.toLowerCase()).length || c.projectsCount || 0} OS
                                  </span>
                                </td>
                                <td className="py-4 text-right">
                                  <div className="flex justify-end items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleToggleClientStatus(c)}
                                      className={`text-[8px] font-bold px-2 py-1 rounded border font-mono uppercase cursor-pointer ${c.status === 'active'
                                          ? 'bg-green-500/10 text-green-400 border-green-500/20 hover:bg-green-500/20'
                                          : 'bg-red-500/10 text-red-400 border-red-500/20 hover:bg-red-500/20'
                                        }`}
                                    >
                                      {c.status === 'active' ? 'ACTIVE' : 'INACTIVE'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveClient(c.id, c.name)}
                                      className="p-1.5 text-[#777777] hover:text-red-400 hover:bg-white/5 rounded-lg transition-all cursor-pointer"
                                      title="Archive Client"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                  </div>
                )}

                {/* ==================== SUB-TAB: LEDGER ==================== */}
                {adminSubTab === 'ledger' && (
                  <div className="space-y-6">

                    {/* Search & Filter console */}
                    <div className="bg-[#111111] border border-white/5 p-6 rounded-2xl flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="relative w-64">
                          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#777777]" size={12} />
                          <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Search service orders..."
                            className="w-full bg-[#050505] text-xs text-white border border-white/5 rounded-xl pl-9 pr-3 py-2 focus:border-white/20 focus:outline-none font-mono"
                          />
                        </div>

                        <select
                          value={orderFilter}
                          onChange={(e) => setOrderFilter(e.target.value as any)}
                          className="bg-[#050505] text-[10px] text-[#777777] focus:text-white border border-white/5 rounded-xl px-3 py-2 focus:outline-none font-mono uppercase cursor-pointer"
                        >
                          <option value="all">All States</option>
                          <option value="execucao">In Repair</option>
                          <option value="analise">Analysis</option>
                          <option value="concluido">Ready</option>
                          <option value="impedido">Blocked</option>
                        </select>

                        <select
                          value={orderPriorityFilter}
                          onChange={(e) => setOrderPriorityFilter(e.target.value as any)}
                          className="bg-[#050505] text-[10px] text-[#777777] focus:text-white border border-white/5 rounded-xl px-3 py-2 focus:outline-none font-mono uppercase cursor-pointer"
                        >
                          <option value="all">All Priorities</option>
                          <option value="high">High Priority</option>
                          <option value="medium">Medium Priority</option>
                          <option value="low">Low Priority</option>
                        </select>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setNewOS({
                            client: '',
                            equipment: '',
                            service: 'Troca de Tela',
                            description: '',
                            price: '',
                            technician: 'Carlos Eduardo',
                            status: 'execucao'
                          });
                          setShowNewOSModal(true);
                        }}
                        className="bg-white hover:bg-neutral-200 text-black px-4 py-2 rounded-xl font-mono text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-lg"
                      >
                        <Plus size={13} /> Create Order
                      </button>
                    </div>

                    {/* Ledger table */}
                    <div className="bg-[#111111] border border-white/5 p-6 rounded-2xl">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-white/5 text-[#777777] font-mono text-[9px] uppercase tracking-wider">
                              <th className="py-3 font-semibold">OS ID</th>
                              <th className="py-3 font-semibold">Client / Equipment</th>
                              <th className="py-3 font-semibold">Project / Service</th>
                              <th className="py-3 font-semibold text-center">Process Code</th>
                              <th className="py-3 font-semibold">Priority</th>
                              <th className="py-3 font-semibold">Progress</th>
                              <th className="py-3 font-semibold">Responsible (Tech)</th>
                              <th className="py-3 font-semibold">Operational Status</th>
                              <th className="py-3 font-semibold text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5 font-mono text-xs">
                            {orders.filter(os => {
                              const matchesFilter = orderFilter === 'all' || os.status === orderFilter;
                              const matchesPriority = orderPriorityFilter === 'all' || (os.priority && os.priority.toLowerCase() === orderPriorityFilter);
                              const matchesSearch = os.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                os.project.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                os.client.toLowerCase().includes(searchTerm.toLowerCase());
                              return matchesFilter && matchesPriority && matchesSearch;
                            }).map((os) => (
                              <tr key={os.id} className="hover:bg-white/2 transition-colors">
                                <td className="py-4 font-bold text-white">#{os.id}</td>
                                <td className="py-4 font-sans">
                                  <span className="text-white font-bold block">{os.client}</span>
                                  <span className="text-[10px] text-[#777777] block">{os.description.split('.')[0]}</span>
                                </td>
                                <td className="py-4 font-sans text-white/90">
                                  <span className="font-bold block">{os.project}</span>
                                </td>
                                <td className="py-4 text-center text-[#777777]">{os.startDate}</td>
                                <td className="py-4">
                                  <span className={`text-[8px] font-bold px-2 py-0.5 rounded border uppercase ${String(os.priority).toLowerCase() === 'high' || os.id === '1249'
                                      ? 'bg-red-500/10 text-red-400 border-red-500/20'
                                      : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                                    }`}>
                                    {os.priority || 'MEDIUM'}
                                  </span>
                                </td>
                                <td className="py-4">
                                  <div className="flex items-center gap-2.5 w-24">
                                    <div className="w-full bg-black h-1.5 rounded-full overflow-hidden border border-white/5">
                                      <div className="bg-white h-full" style={{ width: `${os.progress}%` }}></div>
                                    </div>
                                    <span className="text-[10px] text-white/95">{os.progress}%</span>
                                  </div>
                                </td>
                                <td className="py-4">
                                  <select
                                    value={os.responsible?.name || 'Carlos Eduardo'}
                                    onChange={(e) => handleResponsibleChange(os.id, e.target.value)}
                                    className="bg-[#050505] text-[10px] text-white border border-white/10 rounded-lg px-2 py-1 focus:outline-none focus:border-white/20 font-mono uppercase cursor-pointer"
                                  >
                                    <option value="Carlos Eduardo">Carlos Eduardo</option>
                                    <option value="Elias Vance">Elias Vance</option>
                                    <option value="Barney Calhoun">Barney Calhoun</option>
                                    <option value="Isaac Kleiner">Isaac Kleiner</option>
                                  </select>
                                </td>
                                <td className="py-4">
                                  <select
                                    value={os.status}
                                    onChange={(e) => handleOSStatusChange(os.id, e.target.value as any)}
                                    className="bg-[#050505] text-[9px] text-white border border-white/10 rounded-lg px-2 py-1 focus:outline-none focus:border-white/20 font-mono uppercase cursor-pointer"
                                  >
                                    <option value="analise">Em análise</option>
                                    <option value="execucao">Em execução</option>
                                    <option value="aguardando_pagamento">Aguardando Pagamento</option>
                                    <option value="concluido">Concluído</option>
                                    <option value="impedido">Cancelada / Impedida</option>
                                  </select>
                                </td>
                                <td className="py-4 text-right">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteOrder(os.id)}
                                    className="p-1.5 text-[#777777] hover:text-red-400 hover:bg-white/5 rounded-lg transition-all cursor-pointer"
                                    title="Excluir Ordem de Serviço"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                  </div>
                )}

              </div>
            )}

            {/* ====================================================
            TAB 8: 'new-request' (Engineering Wizard - Image 10)
            ==================================================== */}
            {activeTab === 'new-request' && (
              <div className="p-8 md:p-12 space-y-8 flex flex-col grow justify-between">

                {/* Header */}
                <div className="text-left space-y-1">
                  <span className="text-[9px] font-mono uppercase tracking-widest text-[#777777] block">Step 01 // Service Selection</span>
                  <h2 className="text-lg md:text-xl font-mono font-black text-white uppercase tracking-tight">
                    ENGINEERING CATEGORY
                  </h2>
                  <p className="text-xs text-[#777777] font-sans">
                    Identify the primary domain for your request. This ensures precision routing to the correct specialized technical team within the NØIRSON ecosystem.
                  </p>
                </div>

                {/* Selection Grid (3 Columns) */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch my-6">

                  {/* Category 1: Electronic (CAT-A1) */}
                  <button
                    type="button"
                    onClick={() => setSelectedWizardCategory('pcb')}
                    className={`p-8 rounded-2xl border text-left flex flex-col justify-between h-80 transition-all ${selectedWizardCategory === 'pcb'
                        ? 'bg-white text-black border-white shadow-xl'
                        : 'bg-[#111111] text-[#777777] border-white/5 hover:border-white/10 hover:text-white'
                      }`}
                  >
                    <div className="space-y-4">
                      <div className={`p-3 rounded-xl border w-fit ${selectedWizardCategory === 'pcb' ? 'bg-black/5 border-black/10 text-black' : 'bg-white/5 border-white/5 text-[#777777]'
                        }`}>
                        <Cpu size={20} />
                      </div>

                      <div className="space-y-1">
                        <span className="text-[10px] font-mono uppercase block tracking-widest opacity-80">MODULE_01</span>
                        <h3 className={`text-sm font-mono font-black uppercase tracking-tight ${selectedWizardCategory === 'pcb' ? 'text-black' : 'text-white'
                          }`}>Electronic Repair (CAT-A1)</h3>
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed font-sans mt-4">
                      PCB diagnostics, component-level soldering, firmware flashing, and micro-controller troubleshooting.
                    </p>
                  </button>

                  {/* Category 2: 3D CAD (CAT-M3) */}
                  <button
                    type="button"
                    onClick={() => setSelectedWizardCategory('cad')}
                    className={`p-8 rounded-2xl border text-left flex flex-col justify-between h-80 transition-all ${selectedWizardCategory === 'cad'
                        ? 'bg-white text-black border-white shadow-xl'
                        : 'bg-[#111111] text-[#777777] border-white/5 hover:border-white/10 hover:text-white'
                      }`}
                  >
                    <div className="space-y-4">
                      <div className={`p-3 rounded-xl border w-fit ${selectedWizardCategory === 'cad' ? 'bg-black/5 border-black/10 text-black' : 'bg-white/5 border-white/5 text-[#777777]'
                        }`}>
                        <Laptop size={20} />
                      </div>

                      <div className="space-y-1">
                        <span className="text-[10px] font-mono uppercase block tracking-widest opacity-80">MODULE_02</span>
                        <h3 className={`text-sm font-mono font-black uppercase tracking-tight ${selectedWizardCategory === 'cad' ? 'text-black' : 'text-white'
                          }`}>3D Modeling (CAT-M3)</h3>
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed font-sans mt-4">
                      Parametric CAD design, rapid prototyping prep, structural analysis, and reverse engineering.
                    </p>
                  </button>

                  {/* Category 3: Automation (CAT-R9) */}
                  <button
                    type="button"
                    onClick={() => setSelectedWizardCategory('auto')}
                    className={`p-8 rounded-2xl border text-left flex flex-col justify-between h-80 transition-all ${selectedWizardCategory === 'auto'
                        ? 'bg-white text-black border-white shadow-xl'
                        : 'bg-[#111111] text-[#777777] border-white/5 hover:border-white/10 hover:text-white'
                      }`}
                  >
                    <div className="space-y-4">
                      <div className={`p-3 rounded-xl border w-fit ${selectedWizardCategory === 'auto' ? 'bg-black/5 border-black/10 text-black' : 'bg-white/5 border-white/5 text-[#777777]'
                        }`}>
                        <Terminal size={20} />
                      </div>

                      <div className="space-y-1">
                        <span className="text-[10px] font-mono uppercase block tracking-widest opacity-80">MODULE_03</span>
                        <h3 className={`text-sm font-mono font-black uppercase tracking-tight ${selectedWizardCategory === 'auto' ? 'text-black' : 'text-white'
                          }`}>Automation (CAT-R9)</h3>
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed font-sans mt-4">
                      PLC programming, robotic arm calibration, sensor integration arrays, and industrial IoT.
                    </p>
                  </button>

                </div>

                {/* Bottom Bar Controls */}
                <div className="bg-[#111111] border border-white/5 p-5 rounded-2xl flex flex-col sm:flex-row justify-between items-center gap-4 text-xs font-mono">
                  <div className="flex gap-4 text-[#777777] uppercase text-[10px]">
                    <span>Data_node: Established</span>
                    <span>Latency: 12ms</span>
                  </div>
                  <button
                    onClick={() => {
                      // Set initial preset equipment based on category
                      let eq = 'Mainboard Alpha-1';
                      if (selectedWizardCategory === 'cad') eq = 'Cylinder manifold assembly';
                      if (selectedWizardCategory === 'auto') eq = 'Robotic actuator arm';

                      setNewOS(prev => ({
                        ...prev,
                        equipment: eq,
                        service: selectedWizardCategory === 'pcb' ? 'Troca de Tela' : 'Limpeza Interna'
                      }));
                      setShowNewOSModal(true);
                    }}
                    className="bg-white hover:bg-neutral-200 text-black px-6 py-3 rounded-lg font-bold uppercase cursor-pointer flex items-center gap-1.5"
                  >
                    INITIATE SPECS <ArrowRight size={13} />
                  </button>
                </div>

              </div>
            )}

          </motion.div>
        </AnimatePresence>

      </main>

      {/* ====================================================
          MODAL: NEW SERVICE ORDER FORM (INTEGRATES AUTOMATED CREATION)
          ==================================================== */}
      <AnimatePresence>
        {showNewOSModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => setShowNewOSModal(false)} />

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#111111] border border-white/10 rounded-2xl max-w-lg w-full p-8 space-y-6 relative z-10 shadow-2xl text-left"
            >
              <div className="flex justify-between items-center border-b border-white/5 pb-4">
                <div className="space-y-1">
                  <h3 className="font-mono text-sm font-black uppercase text-white">Criar Nova Ordem de Serviço</h3>
                  <p className="text-[9px] font-mono uppercase tracking-widest text-[#777777]">Atendimento de Entrada</p>
                </div>
                <button
                  onClick={() => setShowNewOSModal(false)}
                  className="text-[#777777] hover:text-white p-1 rounded-lg hover:bg-white/5 transition-all"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleCreateOS} className="space-y-4 text-xs font-sans">

                {/* Client Name */}
                <div>
                  <label className="text-[10px] uppercase font-mono text-[#777777] block mb-1.5">Nome do Cliente</label>
                  <input
                    type="text"
                    required
                    value={newOS.client}
                    onChange={(e) => setNewOS({ ...newOS, client: e.target.value })}
                    placeholder="Ex: João da Silva"
                    className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/35 font-sans"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {/* Equipment */}
                  <div>
                    <label className="text-[10px] uppercase font-mono text-[#777777] block mb-1.5">Equipamento</label>
                    <input
                      type="text"
                      required
                      value={newOS.equipment}
                      onChange={(e) => setNewOS({ ...newOS, equipment: e.target.value })}
                      placeholder="Ex: iPhone 14 Pro"
                      className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/35 font-sans"
                    />
                  </div>

                  {/* Service Category */}
                  <div>
                    <label className="text-[10px] uppercase font-mono text-[#777777] block mb-1.5">Serviço Pretendido</label>
                    <select
                      value={newOS.service}
                      onChange={(e) => setNewOS({ ...newOS, service: e.target.value })}
                      className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/35 font-mono uppercase cursor-pointer"
                    >
                      <option value="Troca de Tela">Troca de Tela</option>
                      <option value="Troca de Bateria">Troca de Bateria</option>
                      <option value="Conector de Carga">Conector de Carga</option>
                      <option value="Limpeza Interna">Limpeza Interna</option>
                      <option value="Software">Software / Calibração</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {/* Responsible Technician */}
                  <div>
                    <label className="text-[10px] uppercase font-mono text-[#777777] block mb-1.5">Técnico Responsável</label>
                    <select
                      value={newOS.technician}
                      onChange={(e) => setNewOS({ ...newOS, technician: e.target.value })}
                      className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/35 font-sans cursor-pointer"
                    >
                      <option value="Carlos Eduardo">Carlos Eduardo (Apple)</option>
                      <option value="Roberto Mendes">Roberto Mendes (Notebooks)</option>
                      <option value="Amanda Costa">Amanda Costa (Micro Solda)</option>
                      <option value="Lucas Lima">Lucas Lima (Apple)</option>
                    </select>
                  </div>

                  {/* Initial Operational Status */}
                  <div>
                    <label className="text-[10px] uppercase font-mono text-[#777777] block mb-1.5">Status Inicial</label>
                    <select
                      value={newOS.status}
                      onChange={(e) => setNewOS({ ...newOS, status: e.target.value as any })}
                      className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/35 font-mono uppercase cursor-pointer"
                    >
                      <option value="execucao">Em Manutenção</option>
                      <option value="analise">Aguardando Peças</option>
                      <option value="concluido">Pronta para Entrega</option>
                    </select>
                  </div>
                </div>

                {/* Problem Description */}
                <div>
                  <label className="text-[10px] uppercase font-mono text-[#777777] block mb-1.5">Relato do Problema / Observações</label>
                  <textarea
                    required
                    rows={3}
                    value={newOS.description}
                    onChange={(e) => setNewOS({ ...newOS, description: e.target.value })}
                    placeholder="Descreva detalhadamente o estado do aparelho e o reparo solicitado..."
                    className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/35 font-sans resize-none"
                  />
                </div>

                {/* Action buttons */}
                <div className="pt-4 border-t border-white/5 flex justify-end gap-3 font-mono text-xs uppercase">
                  <button
                    type="button"
                    onClick={() => setShowNewOSModal(false)}
                    className="border border-white/10 hover:bg-white/5 text-[#777777] hover:text-white px-5 py-3 rounded-xl transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="bg-white text-black hover:bg-neutral-200 font-bold px-5 py-3 rounded-xl cursor-pointer"
                  >
                    Salvar e Registrar OS
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================
          MODAL: GENERATE BUDGET & PIX (INTEGRATES ORÇAMENTO CRIAÇÃO)
          ==================================================== */}
      <AnimatePresence>
        {showBudgetModal && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => { setShowBudgetModal(false); setBudgetOrderId(null); }} />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-[#0a0a0c] border border-neutral-800 rounded-2xl max-w-lg w-full p-6 md:p-8 space-y-6 relative z-10 shadow-2xl text-left"
            >
              {/* Top accent line */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-neutral-800 via-neutral-200 to-neutral-800 rounded-t-2xl" />

              <div className="flex justify-between items-center border-b border-white/5 pb-4">
                <div className="space-y-1">
                  <h3 className="font-mono text-sm font-black uppercase text-white flex items-center gap-2">
                    <DollarSign size={16} className="text-white animate-pulse" />
                    Gerar Orçamento Técnico
                  </h3>
                  <p className="text-[9px] font-mono uppercase tracking-widest text-neutral-400">
                    S.O. Referência: {budgetOrderId ? formatOrderId(budgetOrderId) : ''}
                  </p>
                </div>
                <button
                  onClick={() => { setShowBudgetModal(false); setBudgetOrderId(null); }}
                  className="text-neutral-500 hover:text-white p-1 rounded-lg hover:bg-white/5 transition-all"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-4 text-xs font-sans">
                {/* Budget Description */}
                <div>
                  <label className="text-[10px] uppercase font-mono text-[#777777] block mb-1.5">
                    Descrição do Serviço & Justificativa de Valor
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={budgetDescription}
                    onChange={(e) => setBudgetDescription(e.target.value)}
                    placeholder="Indique o que será feito no dispositivo e o motivo de cada valor para acompanhamento do cliente..."
                    className="w-full bg-[#050505] text-xs text-white border border-neutral-850 rounded-xl px-4 py-3 focus:outline-none focus:border-neutral-500 font-sans resize-none"
                  />
                </div>

                {/* Pix Key Config */}
                <div>
                  <label className="text-[10px] uppercase font-mono text-[#777777] block mb-1.5">
                    Chave Pix (Destinatário Gateway)
                  </label>
                  <input
                    type="text"
                    required
                    value={budgetPixKey}
                    onChange={(e) => setBudgetPixKey(e.target.value)}
                    placeholder="Ex: operacoes@noirson.com"
                    className="w-full bg-[#050505] text-xs text-white border border-neutral-850 rounded-xl px-4 py-3 focus:outline-none focus:border-neutral-500 font-mono"
                  />
                </div>

                {/* Itemizer Add Form */}
                <div className="bg-[#111111]/40 border border-neutral-800/60 rounded-xl p-4 space-y-3">
                  <span className="text-[10px] font-mono text-neutral-300 uppercase tracking-widest block font-bold">
                    Adicionar Peças & Serviços Técnicos
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <div className="sm:col-span-8">
                      <input
                        type="text"
                        value={newItemDescription}
                        onChange={(e) => setNewItemDescription(e.target.value)}
                        placeholder="Ex: Conector USB-C S23 Original"
                        className="w-full bg-[#050505] text-xs text-white border border-neutral-850 rounded-xl px-3 py-2.5 focus:outline-none focus:border-neutral-500 font-sans"
                      />
                    </div>
                    <div className="sm:col-span-4 flex gap-1.5">
                      <input
                        type="number"
                        value={newItemPrice}
                        onChange={(e) => setNewItemPrice(e.target.value === '' ? '' : Number(e.target.value))}
                        placeholder="R$ Valor"
                        className="w-full bg-[#050505] text-xs text-white border border-neutral-850 rounded-xl px-3 py-2.5 focus:outline-none focus:border-neutral-500 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newItemDescription.trim() || newItemPrice === '') {
                            triggerToast('Preencha a descrição e o preço da peça/serviço.');
                            return;
                          }
                          setBudgetItems(prev => [...prev, { description: newItemDescription.trim(), price: Number(newItemPrice) }]);
                          setNewItemDescription('');
                          setNewItemPrice('');
                        }}
                        className="bg-white hover:bg-neutral-200 text-black px-3 rounded-xl font-bold flex items-center justify-center shrink-0 cursor-pointer"
                        title="Adicionar item"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* List of currently added items */}
                  {budgetItems.length > 0 ? (
                    <div className="border-t border-neutral-800/40 pt-3 space-y-2 max-h-36 overflow-y-auto">
                      {budgetItems.map((item, idx) => (
                        <div key={idx} className="flex justify-between items-center bg-[#050505]/40 border border-neutral-900 rounded-lg px-3 py-2 text-[11px]">
                          <span className="text-neutral-300 font-sans">{item.description}</span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-white">
                              R$ {item.price.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                            <button
                              type="button"
                              onClick={() => setBudgetItems(prev => prev.filter((_, i) => i !== idx))}
                              className="text-red-500 hover:text-red-400 font-mono text-[10px] uppercase font-bold"
                            >
                              Remover
                            </button>
                          </div>
                        </div>
                      ))}

                      <div className="flex justify-between items-center pt-2 font-mono font-bold text-xs text-white">
                        <span>VALOR TOTAL CUMULATIVO:</span>
                        <span className="text-white">
                          R$ {budgetItems.reduce((acc, i) => acc + i.price, 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-[10px] text-neutral-500 font-sans italic text-center py-2">
                      Nenhum item adicionado a esta fatura ainda.
                    </p>
                  )}
                </div>

                {/* Confirm Action Button */}
                <div className="pt-4 border-t border-white/5 flex justify-end gap-3 font-mono text-xs uppercase">
                  <button
                    type="button"
                    onClick={() => { setShowBudgetModal(false); setBudgetOrderId(null); }}
                    className="border border-white/10 hover:bg-white/5 text-[#777777] hover:text-white px-5 py-3 rounded-xl transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={isSubmittingBudget}
                    onClick={handleConfirmBudget}
                    className="bg-white hover:bg-neutral-200 text-black font-bold px-5 py-3 rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    {isSubmittingBudget ? 'Gerando...' : 'Aprovar e Solicitar Pagamento'}
                  </button>
                </div>

                </div>

              </motion.div>
            </div>
          )}
      </AnimatePresence>

      {/* ====================================================
          MODAL: NEW INVENTORY ITEM (ADICIONAR ITEM AO ESTOQUE)
          ==================================================== */}
      <AnimatePresence>
        {showNewInventoryModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => setShowNewInventoryModal(false)} />

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#111111] border border-white/10 rounded-2xl max-w-lg w-full p-8 space-y-6 relative z-10 shadow-2xl text-left"
            >
              <div className="flex justify-between items-center border-b border-white/5 pb-4">
                <div className="space-y-1">
                  <h3 className="font-mono text-sm font-black uppercase text-white">Adicionar Peça ao Estoque</h3>
                  <p className="text-[9px] font-mono uppercase tracking-widest text-[#777777]">Cadastro de Almoxarifado</p>
                </div>
                <button
                  onClick={() => setShowNewInventoryModal(false)}
                  className="text-[#777777] hover:text-white p-1 rounded-lg hover:bg-white/5 transition-all"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleCreateInventoryItem} className="space-y-4 text-xs font-sans">
                {/* Item Name */}
                <div>
                  <label className="text-[10px] uppercase font-mono text-[#777777] block mb-1.5">Designação do Componente / Nome</label>
                  <input
                    type="text"
                    required
                    value={newInventoryItem.name}
                    onChange={(e) => setNewInventoryItem({ ...newInventoryItem, name: e.target.value })}
                    placeholder="Ex: Inversor de Frequência WEG 5kW"
                    className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/35 font-sans font-semibold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {/* Category */}
                  <div>
                    <label className="text-[10px] uppercase font-mono text-[#777777] block mb-1.5">Categoria</label>
                    <select
                      value={newInventoryItem.category}
                      onChange={(e) => setNewInventoryItem({ ...newInventoryItem, category: e.target.value })}
                      className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/35 font-sans font-semibold cursor-pointer"
                    >
                      <option value="Telas">Telas</option>
                      <option value="Inversores">Inversores</option>
                      <option value="Placas Solares">Placas Solares</option>
                      <option value="Cabeamento">Cabeamento</option>
                      <option value="Conectores">Conectores</option>
                      <option value="Baterias">Baterias</option>
                      <option value="Outros">Outros</option>
                    </select>
                  </div>

                  {/* Price */}
                  <div>
                    <label className="text-[10px] uppercase font-mono text-[#777777] block mb-1.5">Preço Unitário</label>
                    <input
                      type="text"
                      value={newInventoryItem.price}
                      onChange={(e) => setNewInventoryItem({ ...newInventoryItem, price: e.target.value })}
                      placeholder="Ex: R$ 1.250,00 ou Sob Consulta"
                      className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/35 font-sans font-semibold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  {/* Qty */}
                  <div>
                    <label className="text-[10px] uppercase font-mono text-[#777777] block mb-1.5">Quant. Inicial</label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={newInventoryItem.qty}
                      onChange={(e) => setNewInventoryItem({ ...newInventoryItem, qty: Number(e.target.value) })}
                      className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/35 font-sans font-semibold"
                    />
                  </div>

                  {/* MinQty */}
                  <div>
                    <label className="text-[10px] uppercase font-mono text-[#777777] block mb-1.5">Alerta Mínimo</label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={newInventoryItem.minQty}
                      onChange={(e) => setNewInventoryItem({ ...newInventoryItem, minQty: Number(e.target.value) })}
                      className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/35 font-sans font-semibold"
                    />
                  </div>

                  {/* Location */}
                  <div>
                    <label className="text-[10px] uppercase font-mono text-[#777777] block mb-1.5">Prateleira/Gave</label>
                    <input
                      type="text"
                      required
                      value={newInventoryItem.location}
                      onChange={(e) => setNewInventoryItem({ ...newInventoryItem, location: e.target.value })}
                      placeholder="Ex: Gave-02"
                      className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/35 font-sans font-semibold"
                    />
                  </div>
                </div>

                {/* Action buttons */}
                <div className="pt-4 border-t border-white/5 flex justify-end gap-3 font-mono text-xs uppercase">
                  <button
                    type="button"
                    onClick={() => setShowNewInventoryModal(false)}
                    className="border border-white/10 hover:bg-white/5 text-[#777777] hover:text-white px-5 py-3 rounded-xl transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="bg-white text-black hover:bg-neutral-200 font-bold px-5 py-3 rounded-xl cursor-pointer"
                  >
                    Adicionar Item
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================
          MODAL: EDIT INVENTORY ITEM (EDITAR ITEM EM ESTOQUE)
          ==================================================== */}
      <AnimatePresence>
        {showEditInventoryModal && editingInventoryItem && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => { setShowEditInventoryModal(false); setEditingInventoryItem(null); }} />

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#111111] border border-white/10 rounded-2xl max-w-lg w-full p-8 space-y-6 relative z-10 shadow-2xl text-left"
            >
              <div className="flex justify-between items-center border-b border-white/5 pb-4">
                <div className="space-y-1">
                  <h3 className="font-mono text-sm font-black uppercase text-white">Editar Item do Estoque</h3>
                  <p className="text-[9px] font-mono uppercase tracking-widest text-[#777777]">Referência: #{editingInventoryItem.id}</p>
                </div>
                <button
                  onClick={() => { setShowEditInventoryModal(false); setEditingInventoryItem(null); }}
                  className="text-[#777777] hover:text-white p-1 rounded-lg hover:bg-white/5 transition-all"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleEditInventoryItem} className="space-y-4 text-xs font-sans">
                {/* Item Name */}
                <div>
                  <label className="text-[10px] uppercase font-mono text-[#777777] block mb-1.5">Designação do Componente / Nome</label>
                  <input
                    type="text"
                    required
                    value={editingInventoryItem.name}
                    onChange={(e) => setEditingInventoryItem({ ...editingInventoryItem, name: e.target.value })}
                    className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/35 font-sans font-semibold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {/* Category */}
                  <div>
                    <label className="text-[10px] uppercase font-mono text-[#777777] block mb-1.5">Categoria</label>
                    <select
                      value={editingInventoryItem.category}
                      onChange={(e) => setEditingInventoryItem({ ...editingInventoryItem, category: e.target.value })}
                      className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/35 font-sans font-semibold cursor-pointer"
                    >
                      <option value="Telas">Telas</option>
                      <option value="Inversores">Inversores</option>
                      <option value="Placas Solares">Placas Solares</option>
                      <option value="Cabeamento">Cabeamento</option>
                      <option value="Conectores">Conectores</option>
                      <option value="Baterias">Baterias</option>
                      <option value="Outros">Outros</option>
                    </select>
                  </div>

                  {/* Price */}
                  <div>
                    <label className="text-[10px] uppercase font-mono text-[#777777] block mb-1.5">Preço Unitário</label>
                    <input
                      type="text"
                      value={editingInventoryItem.price}
                      onChange={(e) => setEditingInventoryItem({ ...editingInventoryItem, price: e.target.value })}
                      className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/35 font-sans font-semibold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  {/* Qty */}
                  <div>
                    <label className="text-[10px] uppercase font-mono text-[#777777] block mb-1.5">Quantidade em Estoque</label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={editingInventoryItem.qty}
                      onChange={(e) => setEditingInventoryItem({ ...editingInventoryItem, qty: Number(e.target.value) })}
                      className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/35 font-sans font-semibold"
                    />
                  </div>

                  {/* MinQty */}
                  <div>
                    <label className="text-[10px] uppercase font-mono text-[#777777] block mb-1.5">Alerta Mínimo</label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={editingInventoryItem.minQty}
                      onChange={(e) => setEditingInventoryItem({ ...editingInventoryItem, minQty: Number(e.target.value) })}
                      className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/35 font-sans font-semibold"
                    />
                  </div>

                  {/* Location */}
                  <div>
                    <label className="text-[10px] uppercase font-mono text-[#777777] block mb-1.5">Prateleira/Gave</label>
                    <input
                      type="text"
                      required
                      value={editingInventoryItem.location}
                      onChange={(e) => setEditingInventoryItem({ ...editingInventoryItem, location: e.target.value })}
                      className="w-full bg-[#050505] text-xs text-white border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/35 font-sans font-semibold"
                    />
                  </div>
                </div>

                {/* Action buttons */}
                <div className="pt-4 border-t border-white/5 flex justify-end gap-3 font-mono text-xs uppercase">
                  <button
                    type="button"
                    onClick={() => { setShowEditInventoryModal(false); setEditingInventoryItem(null); }}
                    className="border border-white/10 hover:bg-white/5 text-[#777777] hover:text-white px-5 py-3 rounded-xl transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="bg-white text-black hover:bg-neutral-200 font-bold px-5 py-3 rounded-xl cursor-pointer"
                  >
                    Salvar Alterações
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <DeleteConfirmationModal
        isOpen={deleteModalOpen}
        onClose={() => {
          setDeleteModalOpen(false);
          setDeleteAction(null);
        }}
        onConfirm={() => {
          if (deleteAction) {
            deleteAction();
          }
        }}
        title={deleteTitle}
        message={deleteMessage}
        itemName={deleteItemName}
        confirmText="Confirmar"
      />

    </div>
  );
}
