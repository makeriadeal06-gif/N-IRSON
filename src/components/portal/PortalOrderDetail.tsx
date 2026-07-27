import { useState, useEffect, useRef, FormEvent, DragEvent, ChangeEvent } from 'react';
import { 
  ArrowLeft, Download, FileText, Calendar, Clock, User, Shield, Info, 
  Activity, Send, CheckSquare, RefreshCw, UploadCloud, FileUp, 
  MessageSquare, History, Infinity, CheckCircle2, ChevronRight, Plus, Minus,
  DollarSign, CreditCard, X, Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Order, File as DomainFile, TimelineItem, Conversation, ChatMessage } from '../../entities';
import { OrderStatus, Priority, FileType } from '../../enums';
import { OrderMapper } from '../../mappers';
import { useToast } from '../../hooks/useToast';
import { useAuth } from '../../hooks/useAuth';
import { db } from '../../services/firebase';
import { 
  onSnapshot, doc, updateDoc, arrayUnion 
} from 'firebase/firestore';
import { formatOrderId } from '../../utils/idGenerator';
import { orderService } from '../../services/orderService';
import { ChatService, FinancialService } from '../../services/domainServices';
import { cloudinaryService } from '../../services/cloudinary';
import { sendLocalPaymentEmail } from '../../utils/emailService';
import DeleteConfirmationModal from '../DeleteConfirmationModal';


interface PortalOrderDetailProps {
  order: Order;
  onBack: () => void;
}

export default function PortalOrderDetail({ order: initialOrder, onBack }: PortalOrderDetailProps) {
  const { addToast } = useToast();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role === 'technician' || user?.role === 'manager';
  
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  
  // Real-time Order sync
  const [order, setOrder] = useState<Order>(initialOrder);
  const [activeTab, setActiveTab] = useState<'geral' | 'checklist' | 'arquivos' | 'messages' | 'history'>('geral');
  const [showPaymentCheckout, setShowPaymentCheckout] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'pix' | 'local'>('pix');
  const [pixCopied, setPixCopied] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [localMethod, setLocalMethod] = useState<'debito' | 'credito' | null>(null);
  const [localInstallments, setLocalInstallments] = useState<number>(1);
  
  // Chat state
  const [orderMessages, setOrderMessages] = useState<ChatMessage[]>([]);
  const [conversationData, setConversationData] = useState<Conversation | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messageText, setMessageText] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [isChatInitializing, setIsChatInitializing] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatMessagesRef = useRef<HTMLDivElement>(null);
  const messageInputRef = useRef<HTMLTextAreaElement>(null);
  const shouldAutoScrollChatRef = useRef(true);

  // PIX dynamic state
  const [pixPayload, setPixPayload] = useState('');
  const [pixQrUrl, setPixQrUrl] = useState('');
  const [pixCopyPaste, setPixCopyPaste] = useState('');
  const [pixSettingsLoaded, setPixSettingsLoaded] = useState(false);

  useEffect(() => {
    if (order.status === 'aguardando_pagamento' && order.budgetValue && !pixSettingsLoaded) {
      FinancialService.getSettings().then(settings => {
        if (settings?.pixKey) {
          const generated = FinancialService.generatePixPayload({
            pixKey: settings.pixKey,
            receiverName: settings.receiverName,
            amount: Number(order.budgetValue || 0),
            description: order.project || 'Serviço NØIRSON',
            orderId: order.id,
          });
          setPixPayload(generated);
          setPixQrUrl(FinancialService.generateQrCodeUrl(generated));
          setPixCopyPaste(generated);
        }
        setPixSettingsLoaded(true);
      }).catch(() => setPixSettingsLoaded(true));
    }
  }, [order.status, order.budgetValue, order.id, order.project, pixSettingsLoaded]);

  // File Upload states
  const [isDragActive, setIsDragActive] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Sync order in real-time from Firestore if db is active
  useEffect(() => {
    if (!db || !initialOrder.id) return;
    const orderDocRef = doc(db, 'orders', initialOrder.id);
    const unsub = onSnapshot(orderDocRef, (snapshot) => {
      if (snapshot.exists()) {
        const raw = snapshot.data();
        const mapped = OrderMapper.toDomain(raw, snapshot.id);
        setOrder(mapped);
      }
    });
    return () => unsub();
  }, [initialOrder.id]);

  // Sync chat messages for this order using the chat architecture listeners.
  useEffect(() => {
    if (!user || !order.id) return;

    let cancelled = false;
    let unsubscribeConversation: (() => void) | undefined;
    let unsubscribeMessages: (() => void) | undefined;

    const setupChat = async () => {
      try {
        setIsChatInitializing(true);
        setChatError(null);
        let conversation = await ChatService.getConversationByOrderId(order.id);

        if (!conversation) {
          conversation = await ChatService.createConversation(
            order.id,
            order.clientId || '',
            order.responsible?.id || 'admin'
          );
        }

        if (cancelled) return;

        setConversationData(conversation);
        setConversationId(conversation.conversationId);
        unsubscribeConversation = ChatService.listenToConversation(
          conversation.conversationId,
          updatedConversation => {
            if (updatedConversation) {
              setConversationData(updatedConversation);
              setConversationId(updatedConversation.conversationId);
            }
          },
          error => console.error('Error listening to conversation:', error)
        );

        unsubscribeMessages = ChatService.listenToMessages(
          conversation.conversationId,
          messages => setOrderMessages(messages),
          error => console.error('Error listening to chat messages:', error)
        );
      } catch (error) {
        console.error('Error initializing order chat:', error);
        setChatError('Não foi possível preparar a conversa desta Ordem de Serviço.');
      } finally {
        if (!cancelled) {
          setIsChatInitializing(false);
        }
      }
    };

    setupChat();

    return () => {
      cancelled = true;
      unsubscribeConversation?.();
      unsubscribeMessages?.();
    };
  }, [user, order.id, order.clientId, order.responsible?.id]);

  useEffect(() => {
    if (activeTab !== 'messages' || !db || !user || !conversationId) return;

    const unreadIncomingMessages = orderMessages.filter(
      msg => !msg.read && msg.senderId !== user.id
    );

    const unreadField = isAdmin ? 'unreadCountAdmin' : 'unreadCountClient';
    const nowStr = new Date().toISOString();

    const hasUnreadCounter = conversationData
      ? (isAdmin ? conversationData.unreadCountAdmin : conversationData.unreadCountClient) > 0
      : false;

    if (unreadIncomingMessages.length === 0 && !hasUnreadCounter) return;

    const updates = unreadIncomingMessages.map(msg =>
      updateDoc(doc(db, 'conversations', conversationId, 'messages', msg.messageId), {
        read: true,
        readAt: nowStr,
      })
    );

    updates.push(updateDoc(doc(db, 'conversations', conversationId), {
      [unreadField]: 0,
    }));

    Promise.all(updates).catch(error => {
      console.error('Error marking chat messages as read:', error);
    });
  }, [activeTab, conversationData, conversationId, isAdmin, orderMessages, user]);

  // Scroll to bottom of chat
  useEffect(() => {
    if (activeTab === 'messages' && shouldAutoScrollChatRef.current) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [orderMessages, activeTab]);

  const handleChatScroll = () => {
    const container = chatMessagesRef.current;
    if (!container) return;

    const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
    shouldAutoScrollChatRef.current = distanceFromBottom < 80;
  };

  const handleDownload = (file: DomainFile | any) => {
    addToast({
      title: 'Download Iniciado',
      message: `O arquivo "${file.name}" está sendo baixado dos servidores centrais.`,
      type: 'success',
    });
  };

  // Chat message submit
  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!messageText.trim() || !user || isSendingMessage || isChatInitializing || chatError) return;

    const text = messageText.trim();
    setIsSendingMessage(true);
    shouldAutoScrollChatRef.current = true;

    try {
      let targetConversationId = conversationId;

      if (!targetConversationId) {
        let conversation = await ChatService.getConversationByOrderId(order.id);
        if (!conversation) {
          conversation = await ChatService.createConversation(
            order.id,
            order.clientId || '',
            order.responsible?.id || 'admin'
          );
        }
        targetConversationId = conversation.conversationId;
        setConversationId(targetConversationId);
      }

      await ChatService.sendMessage(
        targetConversationId,
        user.id,
        isAdmin ? 'admin' : 'client',
        text
      );

      setMessageText('');

    } catch (err) {
      console.error('Error sending message:', err);
      addToast({
        title: 'Falha no Sinal',
        message: 'Erro ao transmitir sua mensagem para a central técnica.',
        type: 'error',
      });
    } finally {
      setIsSendingMessage(false);
      messageInputRef.current?.focus();
    }
  };

  // Drag & Drop File Upload Handler
  const handleDrag = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = async (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await uploadFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      await uploadFile(e.target.files[0]);
    }
  };

  const getFileType = (ext: string): FileType => {
    const lower = ext.toLowerCase();
    if (lower === 'pdf') return FileType.PDF;
    if (lower === 'dwg') return FileType.DWG;
    if (['xlsx', 'xls', 'csv'].includes(lower)) return FileType.XLSX;
    if (['zip', 'rar', '7z', 'tar', 'gz'].includes(lower)) return FileType.ZIP;
    if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'].includes(lower)) return FileType.IMAGE;
    return FileType.OTHER;
  };

const uploadFile = async (rawFile: File) => {
      if (!db) {
        addToast({ title: 'Falha no Anexo', message: 'Banco de dados não disponível. Verifique sua conexão.', type: 'error' });
        return;
      }
      setIsUploading(true);

      // --------------------
console.group('UPLOAD DEBUG');
        console.log('Order ID:', order.id);
        console.log('Arquivo:', rawFile);
        console.log('Nome:', rawFile.name);
        console.log('Tipo:', rawFile.type);
        console.log('Tamanho:', rawFile.size);

      try {
        console.time('Upload Cloudinary');
        const secureUrl = await cloudinaryService.uploadImage(rawFile);
        console.timeEnd('Upload Cloudinary');
        // Cloudinary response logging is handled inside cloudinaryService
        const fileExt = rawFile.name.split('.').pop() || 'pdf';
        const newFileObj = {
          id: `FILE-${Date.now()}`,
          name: rawFile.name,
          url: secureUrl,
          type: getFileType(fileExt),
          extension: fileExt,
          size: `${(rawFile.size / (1024 * 1024)).toFixed(2)} MB`,
          uploadedBy: user?.name || 'Cliente',
          createdAt: new Date().toISOString(),
        };

        // Firestore write logging
        console.group('FIRESTORE WRITE');
        console.log('collection', 'orders');
        console.log('document', order.id);
        console.log('payload', newFileObj);
        console.groupEnd();

        console.log('Objeto que será salvo:', newFileObj);
        console.time('AddOrderFile');
        console.time('React State Update');
        const updatedOrder = await orderService.addOrderFile(order.id, newFileObj);
        setOrder(updatedOrder);
        console.timeEnd('React State Update');
        console.timeEnd('AddOrderFile');

        // Add timeline log
        const newTimelineItem: TimelineItem = {
          id: `TL-FILE-${Date.now()}`,
          status: order.status,
          message: `Cliente anexou um novo documento: ${rawFile.name}`,
          createdAt: new Date().toISOString(),
          createdBy: user?.name || 'Cliente',
          internal: false,
        };

        console.time('Update Timeline');
        await updateDoc(doc(db, 'orders', order.id), {
          timeline: arrayUnion(newTimelineItem)
        });
        console.timeEnd('Update Timeline');

        addToast({
          title: 'Documento Anexado',
          message: `O arquivo ${rawFile.name} foi associado à sua ordem com sucesso.`,
          type: 'success',
        });
} catch (e) {
          console.group('UPLOAD ERROR');
          console.log('name:', e?.name);
          console.log('message:', e?.message);
          console.log('code:', e?.code);
          console.log('stack:', e?.stack);
          console.log('full:', e);
          console.groupEnd();
          throw e;
        }
    };


  // Helpers for Status Styling
  const getStatusDetails = (status: OrderStatus) => {
    switch (status) {
      case OrderStatus.EXECUCAO:
        return { label: 'Em andamento', color: 'bg-white', text: 'text-neutral-200', border: 'border-white/20' };
      case OrderStatus.ANALISE:
        return { label: 'Em análise', color: 'bg-neutral-400', text: 'text-neutral-300', border: 'border-neutral-800' };
      case OrderStatus.AGUARDANDO_PAGAMENTO:
        return { label: 'Aguardando Pagamento', color: 'bg-neutral-300', text: 'text-neutral-200', border: 'border-neutral-800' };
      case OrderStatus.CONCLUIDO:
        return { label: 'Concluído', color: 'bg-white', text: 'text-white font-bold', border: 'border-white/30' };
      case OrderStatus.IMPEDIDO:
        return { label: 'Impedido', color: 'bg-neutral-600', text: 'text-neutral-400', border: 'border-neutral-900' };
      default:
        return { label: status, color: 'bg-neutral-500', text: 'text-neutral-400', border: 'border-neutral-800' };
    }
  };

  const getPriorityLabel = (priority: Priority) => {
    switch (priority) {
      case Priority.LOW:
        return { label: 'Baixa', color: 'bg-neutral-900 text-neutral-400 border border-neutral-800' };
      case Priority.MEDIUM:
        return { label: 'Média', color: 'bg-neutral-850 text-neutral-300 border border-neutral-800' };
      case Priority.HIGH:
        return { label: 'Alta', color: 'bg-neutral-800 text-white border border-neutral-700' };
      case Priority.CRITICAL:
        return { label: 'Crítica', color: 'bg-white text-black font-bold border border-white' };
      default:
        return { label: priority, color: 'bg-neutral-500 text-neutral-400' };
    }
  };

  const parseDate = (val: any): Date | null => {
    if (!val) return null;
    
    // 1. If it's already a Date object
    if (val instanceof Date) return val;
    
    // 2. If it's a Firestore Timestamp object with seconds & nanoseconds
    if (typeof val === 'object' && val !== null) {
      if (typeof val.seconds === 'number') {
        const ms = val.seconds * 1000 + Math.floor((val.nanoseconds || 0) / 1000000);
        return new Date(ms);
      }
      if (typeof val.toDate === 'function') {
        try {
          return val.toDate();
        } catch {}
      }
    }
    
    // 3. If it's a string matching Timestamp(seconds=..., nanoseconds=...) representation
    const str = String(val);
    const match = str.match(/Timestamp\s*\(\s*seconds\s*=\s*(\d+)\s*,\s*nanoseconds\s*=\s*(\d+)\s*\)/i);
    if (match) {
      const seconds = parseInt(match[1], 10);
      const nanoseconds = parseInt(match[2], 10);
      return new Date(seconds * 1000 + Math.floor(nanoseconds / 1000000));
    }
    
    // 4. Try parsing as regular date string or milliseconds number
    const num = Number(val);
    if (!isNaN(num) && str.trim() !== '' && num > 100000000) {
      return new Date(num);
    }
    
    const d = new Date(val);
    if (!isNaN(d.getTime())) {
      return d;
    }
    
    return null;
  };

  const formatDate = (dateVal: any) => {
    try {
      const d = parseDate(dateVal);
      if (!d || isNaN(d.getTime())) return String(dateVal || '');
      return d.toLocaleDateString('pt-BR');
    } catch {
      return String(dateVal || '');
    }
  };

  const formatTime = (dateVal: any) => {
    try {
      const d = parseDate(dateVal);
      if (!d || isNaN(d.getTime())) return '';
      return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  const formatLastActivity = (dateVal: any) => {
    const date = parseDate(dateVal);
    if (!date || isNaN(date.getTime())) return 'Sem atividade';

    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const dateKey = date.toDateString();
    if (dateKey === today.toDateString()) return `Hoje ${formatTime(dateVal)}`;
    if (dateKey === yesterday.toDateString()) return `Ontem ${formatTime(dateVal)}`;
    return formatDate(dateVal);
  };

  const statusInfo = getStatusDetails(order.status);
  const priorityInfo = getPriorityLabel(order.priority);
  const chatUnreadCount = conversationData
    ? (isAdmin ? conversationData.unreadCountAdmin : conversationData.unreadCountClient)
    : 0;
  const lastChatMessage = conversationData?.lastMessage || orderMessages[orderMessages.length - 1]?.text || 'Nenhuma mensagem ainda';
  const lastChatActivity = formatLastActivity(conversationData?.lastMessageAt || orderMessages[orderMessages.length - 1]?.createdAt);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Tiny structural layout title matching reference image */}
      <div className="text-[10px] font-mono tracking-widest text-neutral-500 uppercase">
        07 • DETALHES DA ORDEM
      </div>

      {/* Main Glassmorphic Card Container */}
      <div className="bg-[#0a0a0c] border border-neutral-900/60 rounded-[28px] p-6 md:p-8 shadow-2xl relative overflow-hidden">
        
        {/* Card Header (Row 1: Back Button & Last Update Timestamp) */}
        <div className="flex justify-between items-center mb-6">
          <button
            onClick={onBack}
            className="border border-neutral-800 hover:border-neutral-700 bg-neutral-900/40 px-4 py-2 text-[11px] font-mono uppercase tracking-wider text-neutral-300 hover:text-white rounded-full flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <ArrowLeft size={12} />
            Voltar
          </button>

          <span className="text-[11px] font-mono text-neutral-500">
            {formatTime(order.lastUpdate) ? `Hoje ${formatTime(order.lastUpdate)}` : 'Hoje 14:32'}
          </span>
        </div>

        {/* Card Header (Row 2: Order Number Title & Status Badge) */}
        <div className="flex items-center gap-4 mb-8 flex-wrap">
          <h1 className="text-3xl font-extrabold text-white tracking-tight font-sans">
            {formatOrderId(order.id)}
          </h1>

          <div className="bg-neutral-900/80 border border-neutral-800/60 px-3.5 py-1.5 rounded-full flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${statusInfo.color} animate-pulse`} />
            <span className="text-xs font-medium text-white">
              {statusInfo.label}
            </span>
          </div>
        </div>

        {/* Horizontal Navigation Tabs */}
        <div className="flex gap-2 border-b border-neutral-900/60 pb-4 mb-6 overflow-x-auto scrollbar-none">
          {[
            { id: 'geral', label: 'Geral' },
            { id: 'checklist', label: 'Checklist' },
            { id: 'arquivos', label: 'Arquivos' },
            { id: 'messages', label: 'Mensagens' },
            { id: 'history', label: 'Histórico' }
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2 rounded-full text-xs transition-all duration-200 cursor-pointer whitespace-nowrap flex items-center gap-2 ${
                  isActive 
                    ? 'bg-neutral-800/80 text-white font-semibold' 
                    : 'text-neutral-500 hover:text-neutral-300'
                }`}
              >
                <span>{tab.label}</span>
                {tab.id === 'messages' && chatUnreadCount > 0 && (
                  <span className="min-w-5 h-5 px-1.5 rounded-full bg-white text-black text-[10px] font-mono font-bold flex items-center justify-center">
                    {chatUnreadCount > 9 ? '9+' : chatUnreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Dynamic Tab Workspace Section */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
            className="min-h-[250px]"
          >
            {/* TAB 1: GERAL */}
            {activeTab === 'geral' && (
              <div className="space-y-4">
                {/* Aguardando Pagamento Alert Banner */}
                {order.status === 'aguardando_pagamento' && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-[#581c87]/15 border border-[#a855f7]/30 rounded-2xl p-5 md:p-6 space-y-4 text-left relative overflow-hidden shadow-lg shadow-purple-500/5"
                  >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
                    
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400 flex-shrink-0">
                        <CreditCard size={22} className="animate-pulse" />
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                          Ação Requerida: Efetuar Pagamento
                          <span className="text-[9px] font-mono bg-purple-500/25 text-purple-300 px-2 py-0.5 rounded uppercase tracking-widest font-black animate-pulse">Pendente</span>
                        </h4>
                        <p className="text-xs text-purple-300 leading-relaxed font-sans max-w-2xl whitespace-pre-line">
                          {order.budgetDescription || 'Sua solicitação foi analisada! Geramos os detalhes do pagamento e orçamento seguro para aprovar a Ordem de Serviço. Efetue o pagamento abaixo para dar início à execução técnica imediata.'}
                        </p>
                      </div>
                    </div>

                    {/* Dynamic budget items breakdown list */}
                    {order.budgetItems && order.budgetItems.length > 0 && (
                      <div className="border-t border-purple-500/10 pt-4 mt-3 space-y-2">
                        <span className="text-[10px] font-mono text-purple-400 uppercase tracking-widest block font-bold">Detalhamento Técnico de Peças e Serviços</span>
                        <div className="bg-[#050505]/60 border border-purple-500/10 rounded-xl overflow-hidden divide-y divide-purple-500/5 text-xs font-sans">
                          {order.budgetItems.map((item, idx) => (
                            <div key={idx} className="flex justify-between items-center px-4 py-2.5">
                              <span className="text-purple-200">{item.description}</span>
                              <span className="font-mono font-bold text-purple-300">R$ {Number(item.price).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>
                          ))}
                          <div className="flex justify-between items-center px-4 py-3 bg-purple-950/10 font-bold border-t border-purple-500/15">
                            <span className="text-purple-100 font-sans uppercase text-[10px] tracking-wider">Valor Total do Orçamento</span>
                            <span className="font-mono text-sm text-purple-300">R$ {Number(order.budgetValue || 1250).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="pt-2 flex flex-wrap gap-3 items-center">
                      <button
                        onClick={() => setShowPaymentCheckout(true)}
                        className="bg-purple-600 hover:bg-purple-500 active:scale-98 text-white px-5 py-2.5 rounded-xl text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-purple-900/40"
                      >
                        <DollarSign size={14} />
                        Pagar Agora (R$ {Number(order.budgetValue || 1250).toLocaleString('pt-BR', { minimumFractionDigits: 2 })})
                      </button>
                      <span className="text-[10px] font-mono text-purple-400/80">
                        Pagamento oficial e verificado via gateway integrado NØIRSON
                      </span>
                    </div>
                  </motion.div>
                )}

                {/* Informações Section/Card */}
                <div className="bg-[#0b0b0d]/60 border border-neutral-900/60 rounded-2xl p-5 md:p-6 space-y-4 text-left">
                  <h3 className="text-sm font-bold text-white tracking-wide">
                    Informações
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-y-5 gap-x-12">
                    {/* Client Name */}
                    <div>
                      <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block mb-1">
                        Cliente
                      </span>
                      <span className="text-sm font-semibold text-white">
                        {order.client || 'Lucas Andrade'}
                      </span>
                    </div>

                    {/* Priority */}
                    <div>
                      <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block mb-1">
                        Prioridade
                      </span>
                      {isAdmin ? (
                        <select
                          value={order.priority}
                          onChange={async (e) => {
                            const newPriority = e.target.value as Priority;
                            try {
                              await updateDoc(doc(db, 'orders', order.id), {
                                priority: newPriority,
                                lastUpdate: new Date().toISOString()
                              });
                              addToast({
                                title: 'Prioridade Atualizada',
                                message: `A prioridade foi atualizada para ${newPriority.toUpperCase()}.`,
                                type: 'success',
                              });
                            } catch (error) {
                              console.error('Error updating priority:', error);
                            }
                          }}
                          className="bg-[#030303] text-xs text-white border border-neutral-900 rounded-lg px-2.5 py-1 focus:outline-none cursor-pointer"
                        >
                          <option value={Priority.LOW}>Baixa</option>
                          <option value={Priority.MEDIUM}>Média</option>
                          <option value={Priority.HIGH}>Alta</option>
                          <option value={Priority.CRITICAL}>Crítica</option>
                        </select>
                      ) : (
                        <span className="text-sm font-semibold text-white flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${order.priority === Priority.HIGH || order.priority === Priority.CRITICAL ? 'bg-red-500 animate-pulse' : 'bg-amber-400'}`} />
                          {priorityInfo.label}
                        </span>
                      )}
                    </div>

                    {/* Phone */}
                    <div>
                      <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block mb-1">
                        Telefone
                      </span>
                      <span className="text-sm font-semibold text-white">
                        {order.clientId === 'user_lucas' || order.client?.includes('Lucas') ? '(81) 99876-5432' : '(11) 99888-7766'}
                      </span>
                    </div>

                    {/* Responsible Technician */}
                    <div>
                      <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block mb-1">
                        Técnico Responsável
                      </span>
                      {isAdmin ? (
                        <select
                          value={order.responsible?.name || 'Carlos Henrique'}
                          onChange={async (e) => {
                            const name = e.target.value;
                            const technicianDetails = {
                              'Carlos Eduardo': { role: 'Especialista em Automação', avatar: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%231a1a1a'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E" },
                              'Carlos Henrique': { role: 'Especialista em Inversores', avatar: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23818cf8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%231e1b4b'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E" },
                              'Elias Vance': { role: 'Engenheiro Mecânico', avatar: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%232dd4bf' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%23042f2e'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E" },
                              'Barney Calhoun': { role: 'Técnico de Campo', avatar: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fbbf24' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%23451a03'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E" },
                              'Isaac Kleiner': { role: 'Cientista de Sistemas', avatar: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fb7185' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%234c0519'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E" },
                            }[name] || { role: 'Técnico de Campo', avatar: '' };

                            try {
                              await orderService.updateOrderResponsible(order.id, {
                                name,
                                role: technicianDetails.role,
                                avatar: technicianDetails.avatar,
                              });
                              addToast({
                                title: 'Responsável Atualizado',
                                message: `O técnico ${name} foi designado para esta ordem.`,
                                type: 'success',
                              });
                            } catch (error) {
                              console.error('Error updating responsible:', error);
                            }
                          }}
                          className="bg-[#030303] text-xs text-white border border-neutral-900 rounded-lg px-2.5 py-1 focus:outline-none cursor-pointer"
                        >
                          <option value="Carlos Eduardo">Carlos Eduardo</option>
                          <option value="Carlos Henrique">Carlos Henrique</option>
                          <option value="Elias Vance">Elias Vance</option>
                          <option value="Barney Calhoun">Barney Calhoun</option>
                          <option value="Isaac Kleiner">Isaac Kleiner</option>
                        </select>
                      ) : (
                        <span className="text-sm font-semibold text-white">
                          {order.responsible?.name || 'Carlos Henrique'}
                        </span>
                      )}
                    </div>

                    {/* Service requested */}
                    <div>
                      <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block mb-1">
                        Serviço
                      </span>
                      <span className="text-sm font-semibold text-white">
                        {order.project || 'Manutenção de Inversor'}
                      </span>
                    </div>

                    {/* Data de Solicitação */}
                    <div>
                      <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block mb-1">
                        Solicitado em
                      </span>
                      <span className="text-sm font-semibold text-white">
                        {order.createdAt ? `${formatDate(order.createdAt)}${formatTime(order.createdAt) ? ` às ${formatTime(order.createdAt)}` : ''}` : 'Não informada'}
                      </span>
                    </div>

                    {/* Previsão (Limit date) */}
                    <div>
                      <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block mb-1">
                        Previsão de Entrega
                      </span>
                      <span className="text-sm font-semibold text-white">
                        {order.limitDate ? `${formatDate(order.limitDate)}${formatTime(order.limitDate) ? ` às ${formatTime(order.limitDate)}` : ''}` : 'Não informada'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Descrição Section/Card */}
                <div className="bg-[#0b0b0d]/60 border border-neutral-900/60 rounded-2xl p-5 md:p-6 space-y-3 text-left">
                  <h3 className="text-sm font-bold text-white tracking-wide">
                    Descrição
                  </h3>
                  <p className="text-xs text-neutral-400 leading-relaxed font-light whitespace-pre-line">
                    {order.description || 'Falha intermitente no inversor, queda de produção e mensagens de erro no display.'}
                  </p>
                </div>

                {/* Progresso do Serviço Section/Card */}
                <div className="bg-[#0b0b0d]/60 border border-neutral-900/60 rounded-2xl p-5 md:p-6 space-y-4 text-left">
                  <div className="flex justify-between items-center">
                    <h3 className="text-sm font-bold text-white tracking-wide">
                      Progresso do Serviço
                    </h3>
                    <div className="flex items-center gap-2">
                      {isAdmin && (
                        <div className="flex gap-1 mr-2">
                          <button
                            onClick={async () => {
                              const prevProg = order.progress || 0;
                              const nextProg = Math.max(0, prevProg - 10);
                              // Optimistic state update
                              setOrder(prev => ({ ...prev, progress: nextProg }));
                              try {
                                await orderService.updateOrderProgress(order.id, nextProg);
                                addToast({
                                  title: 'Progresso Atualizado',
                                  message: `Progresso alterado para ${nextProg}% com sucesso.`,
                                  type: 'success',
                                });
                              } catch (err) {
                                console.error('Erro ao atualizar progresso:', err);
                                addToast({
                                  title: 'Erro de Atualização',
                                  message: 'Não foi possível atualizar o progresso. Revertendo...',
                                  type: 'error',
                                });
                                setOrder(prev => ({ ...prev, progress: prevProg }));
                              }
                            }}
                            className="p-1 bg-[#030303] border border-neutral-900 hover:bg-neutral-900 text-neutral-400 hover:text-white rounded"
                          >
                            <Minus size={10} />
                          </button>
                          <button
                            onClick={async () => {
                              const prevProg = order.progress || 0;
                              const nextProg = Math.min(100, prevProg + 10);
                              // Optimistic state update
                              setOrder(prev => ({ ...prev, progress: nextProg }));
                              try {
                                await orderService.updateOrderProgress(order.id, nextProg);
                                addToast({
                                  title: 'Progresso Atualizado',
                                  message: `Progresso alterado para ${nextProg}% com sucesso.`,
                                  type: 'success',
                                });
                              } catch (err) {
                                console.error('Erro ao atualizar progresso:', err);
                                addToast({
                                  title: 'Erro de Atualização',
                                  message: 'Não foi possível atualizar o progresso. Revertendo...',
                                  type: 'error',
                                });
                                setOrder(prev => ({ ...prev, progress: prevProg }));
                              }
                            }}
                            className="p-1 bg-[#030303] border border-neutral-900 hover:bg-neutral-900 text-neutral-400 hover:text-white rounded"
                          >
                            <Plus size={10} />
                          </button>
                        </div>
                      )}
                      <span className="text-xs font-mono font-bold text-white">
                        {order.progress || 0}%
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-2.5 bg-neutral-950 rounded-full overflow-hidden border border-neutral-900/40">
                    <div
                      className="bg-white h-full rounded-full transition-all duration-500"
                      style={{ width: `${order.progress || 0}%` }}
                    />
                  </div>
                </div>

                {/* Painel Administrativo Section/Card */}
                {isAdmin && (
                  <div className="bg-[#0b0b0d]/60 border border-neutral-900/60 rounded-2xl p-5 md:p-6 space-y-4 text-left">
                    <h3 className="text-sm font-bold text-white tracking-wide flex items-center gap-2">
                      <Shield size={16} className="text-amber-500" />
                      Painel Administrativo (Ações Rápidas)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Status Selector */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block font-semibold">Alterar Status da Ordem</label>
                        <select
                          value={order.status}
                          onChange={async (e) => {
                            const newStatus = e.target.value as OrderStatus;
                            try {
                              const updatedOrder = await orderService.updateOrderStatus(order.id, newStatus);
                              
                              let prog = order.progress;
                              if (newStatus === OrderStatus.CONCLUIDO) prog = 100;
                              if (newStatus === OrderStatus.ANALISE) prog = 25;
                              if (newStatus === OrderStatus.EXECUCAO) prog = 65;
                              if (newStatus === OrderStatus.IMPEDIDO) prog = 40;

                              await orderService.updateOrderProgress(order.id, prog);
                              
                              addToast({
                                title: 'Status Atualizado',
                                message: `O status da ordem foi alterado para ${newStatus.toUpperCase()} com sucesso.`,
                                type: 'success',
                              });
                            } catch (err) {
                              console.error('Error changing order status in PortalOrderDetail:', err);
                              addToast({
                                title: 'Erro de Status',
                                message: 'Não foi possível alterar o status no servidor.',
                                type: 'error',
                              });
                            }
                          }}
                          className="w-full bg-[#030303] text-xs text-white border border-neutral-850 rounded-xl px-4 py-3 focus:outline-none focus:border-neutral-750 cursor-pointer font-sans font-semibold"
                        >
                          <option value={OrderStatus.ANALISE}>Em análise / Aguardando</option>
                          <option value={OrderStatus.EXECUCAO}>Em execução / Em andamento</option>
                          <option value={OrderStatus.AGUARDANDO_PAGAMENTO}>Aguardando Pagamento</option>
                          <option value={OrderStatus.CONCLUIDO}>Concluído</option>
                          <option value={OrderStatus.IMPEDIDO}>Cancelada / Impedida</option>
                        </select>
                      </div>

                      {/* Delete Button */}
                      <div className="flex items-end">
                        <button
                          onClick={() => setShowDeleteModal(true)}
                          className="w-full px-4 py-3 bg-rose-950/20 text-rose-400 border border-rose-900/30 hover:bg-rose-500 hover:text-white hover:border-rose-500 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
                        >
                          <Trash2 size={13} />
                          Excluir Ordem de Serviço
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: CHECKLIST */}
            {activeTab === 'checklist' && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-white tracking-wide mb-2">
                  Etapas & Checklist do Equipamento
                </h3>
                {order.steps && order.steps.length > 0 ? (
                  <div className="space-y-3">
                    {order.steps.map((step, idx) => {
                      const isCompleted = step.status === 'completed';
                      const isCurrent = step.status === 'current';
                      return (
                        <div 
                          key={idx} 
                          onClick={async () => {
                            if (!isAdmin) return;
                            const nextStatus = isCompleted ? 'pending' : 'completed';
                            const updatedSteps = order.steps.map((s, sIdx) => {
                              if (sIdx === idx) {
                                return { ...s, status: nextStatus as any };
                              }
                              return s;
                            });
                            try {
                              await updateDoc(doc(db, 'orders', order.id), {
                                steps: updatedSteps,
                                lastUpdate: new Date().toISOString()
                              });
                              addToast({
                                title: 'Status da Etapa Atualizado',
                                message: `A etapa "${step.label}" foi marcada como ${isCompleted ? 'pendente' : 'concluída'}.`,
                                type: 'success',
                              });
                            } catch (error) {
                              console.error('Error updating step status:', error);
                            }
                          }}
                          className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                            isCurrent 
                              ? 'bg-neutral-900/40 border-primary/20 shadow-md shadow-primary/2' 
                              : 'bg-neutral-950/40 border-neutral-900/40'
                          } ${isAdmin ? 'cursor-pointer hover:border-neutral-700' : ''}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all ${
                              isCompleted 
                                ? 'bg-primary border-primary text-white' 
                                : isCurrent 
                                ? 'border-primary text-primary animate-pulse' 
                                : 'border-neutral-800 text-transparent'
                            }`}>
                              <CheckSquare size={12} className={isCompleted ? 'opacity-100' : 'opacity-0'} />
                            </div>
                            <span className={`text-xs ${isCompleted ? 'text-neutral-500 line-through' : isCurrent ? 'text-white font-medium' : 'text-neutral-400'}`}>
                              {step.label}
                            </span>
                          </div>
                          {step.date && (
                            <span className="text-[10px] font-mono text-neutral-500 bg-neutral-900/60 px-2 py-0.5 rounded">
                              {step.date}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-10 border border-dashed border-neutral-900 rounded-2xl">
                    <CheckSquare size={28} className="mx-auto text-neutral-600 mb-3" />
                    <p className="text-xs font-mono text-neutral-500">
                      NENHUMA ETAPA ATRIBUÍDA PARA ESTA ORDEM
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: ARQUIVOS */}
            {activeTab === 'arquivos' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-bold text-white tracking-wide mb-2">
                    Gabinete de Documentos & Relatórios
                  </h3>
                  <p className="text-[11px] text-neutral-500 font-sans mb-4">
                    Visualize laudos, diagramas CAD, diagramas elétricos e certificados técnicos associados à sua Ordem de Serviço.
                  </p>
                </div>

                {/* Drag and Drop Zone */}
                <div
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all relative ${
                    isDragActive 
                      ? 'border-primary bg-primary/2' 
                      : 'border-neutral-900 bg-neutral-950/20 hover:border-neutral-800'
                  }`}
                >
                  <input
                    type="file"
                    id="file-upload-input"
                    className="hidden"
                    onChange={handleFileSelect}
                  />
                  <label htmlFor="file-upload-input" className="cursor-pointer space-y-2 block">
                    <div className="w-10 h-10 rounded-full bg-neutral-900 flex items-center justify-center mx-auto text-neutral-400">
                      {isUploading ? (
                        <RefreshCw size={18} className="animate-spin text-primary" />
                      ) : (
                        <UploadCloud size={18} />
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-medium text-white">
                        {isUploading ? 'Salvando no banco de dados...' : 'Arraste arquivos aqui ou clique para selecionar'}
                      </p>
                      <p className="text-[10px] text-neutral-500 font-mono mt-1">
                        SOPORTA PDF, DWG, XLSX, ZIP ATÉ 50MB
                      </p>
                    </div>
                  </label>
                </div>

                {/* Files List */}
                <div className="space-y-3">
                  {order.files && order.files.length > 0 ? (
                    order.files.map((file, idx) => (
                      <div
                        key={file.id || idx}
                        className="border border-neutral-900 bg-neutral-950/40 p-4 rounded-xl flex items-center justify-between gap-4 hover:border-neutral-800 transition-all"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-lg bg-neutral-900/80 border border-neutral-800/60 flex items-center justify-center text-primary flex-shrink-0">
                            <FileText size={18} />
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-xs font-sans font-bold text-white truncate">
                              {file.name}
                            </h4>
                            <p className="text-[10px] font-mono text-neutral-500 mt-0.5 uppercase">
                              {file.size} • {file.uploadedBy || 'Técnico'}
                            </p>
                          </div>
                        </div>

                        <button
                          onClick={() => handleDownload(file)}
                          className="bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 p-2 rounded-lg text-white transition-all cursor-pointer"
                          title="Fazer Download"
                        >
                          <Download size={14} />
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-6 border border-dashed border-neutral-900/60 rounded-xl">
                      <p className="text-xs font-mono text-neutral-500">
                        NENHUM RELATÓRIO DOCUMENTAL ANEXADO
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: MENSAGENS */}
            {activeTab === 'messages' && (
              <div className="flex flex-col h-[460px]">
                <div className="mb-4 rounded-2xl border border-neutral-900/60 bg-neutral-950/50 p-4 overflow-hidden">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                      <h3 className="text-base font-bold text-white tracking-wide flex items-center gap-2">
                        <MessageSquare size={16} className="text-primary" />
                        Chat da Ordem de Serviço
                      </h3>
                      <p className="text-[10px] text-neutral-500 font-mono mt-1 uppercase tracking-wider">
                        Conversa vinculada permanentemente à OS
                      </p>
                    </div>

                    <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/5 px-2 py-0.5 rounded border border-emerald-500/10 self-start md:self-auto">
                      CANAL EXCLUSIVO DA {formatOrderId(order.id)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
                    <div className="bg-black/30 border border-neutral-900/70 rounded-xl px-3 py-2">
                      <span className="text-[9px] font-mono text-neutral-500 uppercase tracking-wider block mb-1">
                        Ordem de Serviço
                      </span>
                      <span className="text-xs font-bold text-white">{formatOrderId(order.id)}</span>
                    </div>

                    <div className="bg-black/30 border border-neutral-900/70 rounded-xl px-3 py-2">
                      <span className="text-[9px] font-mono text-neutral-500 uppercase tracking-wider block mb-1">
                        Equipamento
                      </span>
                      <span className="text-xs font-bold text-white line-clamp-1">
                        {order.project || 'Equipamento não informado'}
                      </span>
                    </div>

                    <div className="bg-black/30 border border-neutral-900/70 rounded-xl px-3 py-2">
                      <span className="text-[9px] font-mono text-neutral-500 uppercase tracking-wider block mb-1">
                        Status Atual
                      </span>
                      <span className={`text-xs font-bold ${statusInfo.text}`}>{statusInfo.label}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                    <div className="bg-black/30 border border-neutral-900/70 rounded-xl px-3 py-2">
                      <span className="text-[9px] font-mono text-neutral-500 uppercase tracking-wider block mb-1">
                        Última mensagem
                      </span>
                      <span className="text-xs text-neutral-300 line-clamp-1">{lastChatMessage}</span>
                    </div>

                    <div className="bg-black/30 border border-neutral-900/70 rounded-xl px-3 py-2">
                      <span className="text-[9px] font-mono text-neutral-500 uppercase tracking-wider block mb-1">
                        Última atividade
                      </span>
                      <span className="text-xs text-neutral-300">{lastChatActivity}</span>
                    </div>
                  </div>
                </div>

                {/* Messages Container */}
                <div
                  ref={chatMessagesRef}
                  onScroll={handleChatScroll}
                  className="flex-grow overflow-y-auto pr-1 space-y-4 mb-4 bg-neutral-950/40 rounded-2xl border border-neutral-900/40 p-4 scrollbar-thin"
                >
                  {isChatInitializing ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6">
                      <RefreshCw size={24} className="text-neutral-500 mb-3 animate-spin" />
                      <p className="text-xs font-medium text-white">Preparando conversa da Ordem de Serviço...</p>
                      <p className="text-[10px] text-neutral-500 mt-1 max-w-[260px]">
                        Estamos criando ou recuperando o canal vinculado a esta OS.
                      </p>
                    </div>
                  ) : chatError ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6">
                      <Info size={24} className="text-red-400 mb-3" />
                      <p className="text-xs font-medium text-white">Não foi possível abrir a conversa.</p>
                      <p className="text-[10px] text-neutral-500 mt-1 max-w-[260px]">{chatError}</p>
                    </div>
                  ) : orderMessages.length > 0 ? (
                    orderMessages.map((msg) => {
                      const isClientMessage = msg.senderType === 'client';
                      const senderLabel = isClientMessage ? 'Cliente' : 'Administrador';
                      return (
                        <div 
                          key={msg.messageId} 
                          className={`flex flex-col ${isClientMessage ? 'items-end' : 'items-start'}`}
                        >
                          <div className="text-[9px] font-mono text-neutral-500 mb-1 px-1">
                            {senderLabel} • {formatDate(msg.createdAt)} • {formatTime(msg.createdAt)}
                          </div>
                          <div 
                            className={`max-w-[75%] p-3 rounded-2xl text-xs leading-relaxed ${
                              isClientMessage 
                                ? 'bg-neutral-800 text-white rounded-tr-none' 
                                : 'bg-neutral-900 text-neutral-200 rounded-tl-none border border-neutral-800/60'
                            }`}
                          >
                            {msg.text}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6">
                      <MessageSquare size={24} className="text-neutral-700 mb-2" />
                      <p className="text-xs font-medium text-white">A conversa desta Ordem de Serviço ainda não foi iniciada.</p>
                      <p className="text-[10px] text-neutral-500 mt-1 max-w-[250px]">
                        Envie a primeira mensagem abaixo para iniciar o contato entre cliente e administração.
                      </p>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Message input */}
                <form onSubmit={handleSendMessage} className="flex gap-2 items-end">
                  <textarea
                    ref={messageInputRef}
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        e.currentTarget.form?.requestSubmit();
                      }
                    }}
                    placeholder="Digite sua dúvida ou instrução técnica..."
                    rows={2}
                    disabled={isSendingMessage || isChatInitializing || !!chatError}
                    className="flex-grow resize-none bg-neutral-900/80 border border-neutral-800 rounded-xl px-4 py-3 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-neutral-700 transition-all disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={!messageText.trim() || isSendingMessage || isChatInitializing || !!chatError}
                    className="bg-white hover:bg-neutral-200 text-neutral-950 font-semibold px-4 py-3 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Send size={14} />
                    <span className="hidden sm:inline text-xs">Enviar</span>
                  </button>
                </form>
              </div>
            )}

            {/* TAB 5: HISTÓRICO */}
            {activeTab === 'history' && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-white tracking-wide mb-2">
                  Histórico Central de Eventos
                </h3>
                
                <div className="relative border-l border-neutral-900 ml-3 pl-6 space-y-6 py-2">
                  {(order.timeline && order.timeline.length > 0 ? order.timeline : []).map((item, idx) => (
                    <div key={item.id || idx} className="relative space-y-1">
                      {/* Circle Point Marker */}
                      <span className="absolute -left-[30px] top-1 w-2.5 h-2.5 rounded-full bg-white border-2 border-[#0a0a0c] outline outline-1 outline-neutral-800" />
                      
                      <div className="flex justify-between items-start gap-2 flex-wrap">
                        <span className="text-[11px] font-mono font-bold text-neutral-300">
                          {getStatusDetails(item.status).label}
                        </span>
                        <span className="text-[10px] font-mono text-neutral-500">
                          {formatDate(item.createdAt)} {formatTime(item.createdAt)}
                        </span>
                      </div>

                      <p className="text-xs text-neutral-400 font-light leading-relaxed">
                        {item.message}
                      </p>

                      <span className="text-[9px] font-mono text-neutral-500 uppercase block">
                        Registrado por: {item.createdBy || 'Sistema'}
                      </span>
                    </div>
                  ))}

                  {(!order.timeline || order.timeline.length === 0) && (
                    <div className="relative space-y-1">
                      <span className="absolute -left-[30px] top-1 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-[#0a0a0c]" />
                      <div className="flex justify-between items-start gap-2">
                        <span className="text-[11px] font-mono font-bold text-neutral-300">
                          Inicializado
                        </span>
                        <span className="text-[10px] font-mono text-neutral-500">
                          {formatDate(order.startDate)}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-400 font-light">
                        Ordem de serviço aberta e integrada ao centro de operações NØIRSON.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Custom luxury bottom design accent matching reference image */}
        <div className="flex justify-center pt-8 pb-2 border-t border-neutral-950 mt-8">
          <div className="relative flex items-center justify-center">
            {/* Glowing outer ring */}
            <div className="absolute inset-0 bg-white/2 rounded-full blur-md animate-pulse"></div>
            {/* The circular floating button containing NØIRSON infinite logo symbol */}
            <div className="w-12 h-12 rounded-full border border-neutral-800 bg-neutral-950 flex items-center justify-center text-neutral-400 hover:text-white transition-all duration-300 shadow-xl shadow-black/90 z-10 hover:border-neutral-700 group">
              <Infinity size={20} className="group-hover:scale-110 transition-transform duration-300" />
            </div>
          </div>
        </div>

      </div>

      {/* High Fidelity Payment Gateway Modal */}
      <AnimatePresence>
        {showPaymentCheckout && (
          <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-[9999] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative w-full max-w-md bg-[#0a0a0d] border border-[#a855f7]/25 rounded-2xl overflow-hidden shadow-2xl p-6 text-left"
            >
              {/* Top border glowing line */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-600 via-fuchsia-500 to-purple-600" />

              {/* Header */}
              <div className="flex justify-between items-center pb-4 border-b border-neutral-900">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                    <DollarSign size={16} />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white">Gateway de Pagamento</h3>
                    <p className="text-[10px] font-mono text-neutral-500 uppercase tracking-widest">Ordem de Serviço {formatOrderId(order.id)}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowPaymentCheckout(false)}
                  className="text-neutral-500 hover:text-white transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Price Tag */}
              <div className="my-5 p-4 bg-purple-500/5 border border-purple-500/10 rounded-xl text-center">
                <span className="text-[10px] font-mono text-purple-400 uppercase tracking-widest block mb-0.5">Valor Total Autorizado</span>
                <span className="text-2xl font-black text-white font-sans">R$ {Number(order.budgetValue || 1250).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                <span className="text-[9px] text-neutral-500 block mt-1 font-mono uppercase">SERVIÇO: {order.project}</span>
              </div>

              {/* Tabs: Pix vs. Local Payment */}
              <div className="grid grid-cols-2 gap-2 mb-4">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('pix')}
                  className={`py-2 px-3 rounded-lg text-xs font-mono uppercase tracking-wider font-bold transition-all border text-center cursor-pointer ${
                    paymentMethod === 'pix' 
                      ? 'bg-purple-600/20 border-purple-500/40 text-purple-200' 
                      : 'bg-white/2 border-white/5 text-neutral-500 hover:text-white hover:bg-white/5'
                  }`}
                >
                  PIX Instantâneo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('local');
                    // Reset local payment selection if toggling
                    setLocalMethod(null);
                    setLocalInstallments(1);
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-mono uppercase tracking-wider font-bold transition-all border text-center cursor-pointer ${
                    paymentMethod === 'local' 
                      ? 'bg-purple-600/20 border-purple-500/40 text-purple-200' 
                      : 'bg-white/2 border-white/5 text-neutral-500 hover:text-white hover:bg-white/5'
                  }`}
                >
                  Pagamento Local
                </button>
              </div>

              {/* PIX Method Workspace */}
              {paymentMethod === 'pix' ? (
                <div className="space-y-4 text-center py-2 flex flex-col items-center">
                  {/* QR Code PIX gerado dinamicamente */}
                  <div className="p-3 bg-white rounded-xl w-32 h-32 flex items-center justify-center border border-purple-500/20">
                    <img 
                      src={pixQrUrl || `https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=00020126360014BR.GOV.BCB.PIX0114a${Number(order.budgetValue || 0).toFixed(2)}5802BR5911NOIRSON6007SAOPAULO62070503***6304`}
                      alt="Pix QR Code" 
                      className="w-full h-full object-contain"
                    />
                  </div>

                  <p className="text-[11px] text-neutral-400 max-w-xs leading-relaxed">
                    Escaneie o código QR acima no aplicativo do seu banco ou copie o código Pix Copia e Cola abaixo.
                  </p>

                  <div className="w-full flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={pixCopyPaste || '...'}
                      className="flex-grow bg-white/2 border border-white/5 rounded-lg px-3 py-2 text-[10px] font-mono text-neutral-500 focus:outline-none text-ellipsis overflow-hidden"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(pixCopyPaste);
                        setPixCopied(true);
                        addToast({ title: 'Pix Copiado!', message: 'Código Pix Copia e Cola salvo na sua área de transferência.', type: 'info' });
                        setTimeout(() => setPixCopied(false), 3000);
                      }}
                      className="bg-white hover:bg-neutral-200 text-black text-[10px] font-mono font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap"
                    >
                      {pixCopied ? 'Copiado!' : 'Copiar'}
                    </button>
                  </div>

                  {!pixSettingsLoaded && (
                    <p className="text-[9px] text-neutral-600 font-mono">Carregando dados PIX...</p>
                  )}
                </div>
              ) : (
                /* Local Method Workspace */
                <div className="space-y-4 py-2 text-left">
                  <div>
                    <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider block mb-2 text-center">
                      Qual a forma de pagamento na maquininha?
                    </span>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setLocalMethod('debito');
                          setLocalInstallments(1);
                        }}
                        className={`py-3 px-4 rounded-xl text-xs font-bold border flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          localMethod === 'debito'
                            ? 'bg-white/10 border-white text-white shadow-md shadow-white/5'
                            : 'bg-neutral-950/40 border-neutral-800 text-neutral-400 hover:text-white hover:bg-neutral-900/60'
                        }`}
                      >
                        <span className="font-sans font-bold text-sm">Débito</span>
                        <span className="text-[9px] font-mono uppercase text-neutral-500">Sem acréscimo</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setLocalMethod('credito');
                        }}
                        className={`py-3 px-4 rounded-xl text-xs font-bold border flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          localMethod === 'credito'
                            ? 'bg-white/10 border-white text-white shadow-md shadow-white/5'
                            : 'bg-neutral-950/40 border-neutral-800 text-neutral-400 hover:text-white hover:bg-neutral-900/60'
                        }`}
                      >
                        <span className="font-sans font-bold text-sm">Crédito</span>
                        <span className="text-[9px] font-mono uppercase text-neutral-500">Com parcelas</span>
                      </button>
                    </div>
                  </div>

                  <AnimatePresence mode="wait">
                    {localMethod === 'debito' && (
                      <motion.div
                        key="debito"
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -5 }}
                        className="bg-white/5 border border-white/10 rounded-xl p-3.5 text-center text-xs leading-relaxed text-neutral-200 font-sans"
                      >
                        O pagamento no <strong>Débito</strong> será realizado diretamente na maquininha física com o técnico no momento do atendimento. <br />
                        <span className="text-[10px] font-mono text-neutral-300 mt-2 block font-semibold">TAXA DA MAQUINETA: 0% PARA O CLIENTE</span>
                      </motion.div>
                    )}

                    {localMethod === 'credito' && (
                      <motion.div
                        key="credito"
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -5 }}
                        className="space-y-3"
                      >
                        <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-center text-xs leading-relaxed text-neutral-200 font-sans">
                          O pagamento no <strong>Crédito</strong> será realizado na maquininha física com o técnico. Confira as condições de parcelamento abaixo.
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block font-bold">Número de Parcelas</label>
                          <select
                            value={localInstallments}
                            onChange={(e) => setLocalInstallments(Number(e.target.value))}
                            className="w-full bg-[#030303] text-xs text-white border border-neutral-800 rounded-xl px-4 py-3 focus:outline-none focus:border-neutral-500 cursor-pointer font-sans font-semibold"
                          >
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((num) => {
                              // Up to 3x is interest-free, 4x to 12x has simple interest of 1.5% per installment
                              const baseVal = order.budgetValue || 1250;
                              const hasInterest = num > 3;
                              const totalAmount = hasInterest 
                                ? baseVal * (1 + (num * 0.015)) 
                                : baseVal;
                              const installmentValue = totalAmount / num;

                              return (
                                <option key={num} value={num}>
                                  {num}x de R$ {installmentValue.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} 
                                  {hasInterest ? ' (com juros da maquineta)' : ' (sem juros)'}
                                </option>
                              );
                            })}
                          </select>
                        </div>

                        {/* Informative Rate block */}
                        <div className="p-3 bg-[#030303] border border-neutral-900 rounded-xl text-[11px] font-sans text-neutral-400 space-y-1">
                          <div className="flex justify-between items-center text-xs text-white pb-1 border-b border-neutral-900">
                            <span>Taxas da Maquineta:</span>
                            <span className="font-mono text-[9px] text-neutral-300 uppercase font-bold">Condições</span>
                          </div>
                          <div className="flex justify-between pt-1">
                            <span>Até 3 parcelas:</span>
                            <span className="font-semibold text-neutral-200">Sem juros</span>
                          </div>
                          <div className="flex justify-between">
                            <span>De 4x até 12x:</span>
                            <span className="font-semibold text-neutral-400">Juros de 1.5% por parcela</span>
                          </div>
                          {localInstallments > 3 && (
                            <div className="pt-1.5 border-t border-neutral-900 flex justify-between font-bold text-white">
                              <span>Valor Final com Juros:</span>
                              <span className="font-mono text-white font-bold">
                                R$ {((order.budgetValue || 1250) * (1 + (localInstallments * 0.015))).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </span>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Submit Button */}
              <div className="pt-4 border-t border-neutral-900 mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  disabled={isProcessingPayment || (paymentMethod === 'local' && !localMethod)}
                  onClick={async () => {
                    setIsProcessingPayment(true);
                    // Simulate API lag
                    setTimeout(async () => {
                      try {
                        if (db) {
                          const budget = Number(order.budgetValue || 1250);
                          let localPaymentDetail = '';
                          if (paymentMethod === 'local') {
                            if (localMethod === 'debito') {
                              localPaymentDetail = 'via Débito (Sem juros da maquineta) localmente';
                            } else {
                              const interestRate = localInstallments > 3 ? (1 + (localInstallments * 0.015)) : 1;
                              const finalValue = budget * interestRate;
                              localPaymentDetail = `via Crédito em ${localInstallments}x de R$ ${(finalValue / localInstallments).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (Total de R$ ${finalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} com juros da maquineta) localmente`;
                            }
                          }

                          const messageText = paymentMethod === 'pix'
                            ? `Pagamento faturado com sucesso no valor de R$ ${budget.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} via PIX.`
                            : `Pagamento agendado localmente ${localPaymentDetail} diretamente com o técnico. Ordem de serviço aprovada para execução técnica.`;

                          // Update Firestore document in real-time
                          await updateDoc(doc(db, 'orders', order.id), {
                            status: OrderStatus.EXECUCAO,
                            progress: 10,
                            paymentMethod: paymentMethod,
                            localMethod: paymentMethod === 'local' ? localMethod : null,
                            localInstallments: paymentMethod === 'local' ? localInstallments : null,
                            localPaymentStatus: paymentMethod === 'local' ? 'pending' : 'completed',
                            timeline: arrayUnion({
                              id: `TL-PAY-${Date.now()}`,
                              status: OrderStatus.EXECUCAO,
                              message: messageText,
                              createdAt: new Date().toISOString(),
                              createdBy: user?.name || 'Cliente',
                              internal: false,
                            }),
                            lastUpdate: new Date().toISOString()
                          });

                          // Send automatic email if local payment method
                          if (paymentMethod === 'local') {
                            try {
                              await sendLocalPaymentEmail(
                                order.id,
                                order.client,
                                budget,
                                localMethod as 'debito' | 'credito',
                                localInstallments
                              );
                            } catch (emailErr) {
                              console.error("Failed to send automatic email notification:", emailErr);
                            }
                          }
                        }
                        
                        addToast({
                          title: 'Pagamento Confirmado!',
                          message: paymentMethod === 'pix' 
                            ? 'Sua transação via Pix foi liquidada com sucesso!' 
                            : 'Forma de pagamento local registrada! A ordem foi liberada para execução técnica.',
                          type: 'success'
                        });

                        setShowPaymentCheckout(false);
                      } catch (err: any) {
                        console.error("Error confirming payment in Firestore:", err);
                        addToast({
                          title: 'Erro na Liquidacao',
                          message: 'Ocorreu um problema ao registrar seu pagamento.',
                          type: 'error'
                        });
                      } finally {
                        setIsProcessingPayment(false);
                      }
                    }, 1500);
                  }}
                  className="w-full bg-white hover:bg-neutral-200 active:scale-98 text-black py-3 rounded-xl text-xs font-mono font-black uppercase tracking-widest cursor-pointer flex items-center justify-center gap-2 disabled:opacity-40"
                >
                  {isProcessingPayment ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      Confirmar Pagamento Simulado
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPaymentCheckout(false)}
                  className="w-full bg-white/2 hover:bg-white/5 text-neutral-400 py-2.5 rounded-xl text-[10px] font-mono uppercase tracking-wider cursor-pointer text-center"
                >
                  Cancelar & Voltar
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <DeleteConfirmationModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={async () => {
          try {
            await orderService.deleteOrder(order.id);
            addToast({
              title: 'Ordem Excluída',
              message: `A OS #${order.id} foi removida definitivamente do sistema.`,
              type: 'success',
            });
            onBack();
          } catch (err) {
            console.error('Error deleting order in PortalOrderDetail:', err);
            addToast({
              title: 'Erro de Exclusão',
              message: 'Não foi possível excluir esta ordem de serviço.',
              type: 'error',
            });
          }
        }}
        title="Excluir Ordem de Serviço"
        message={`Você está prestes a excluir permanentemente a Ordem de Serviço #${order.id}. Esta ação removerá definitivamente todos os dados associados do sistema, incluindo histórico, checklist e conversas.`}
        itemName={`OS #${order.id} - ${order.project}`}
        confirmText="Excluir OS"
      />

    </div>
  );
}
