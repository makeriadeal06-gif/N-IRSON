import { useState, useEffect } from 'react';
import { 
  Bell, FileText, ChevronRight, Folder, Layers, MessageSquare, 
  CreditCard, Infinity, MoreVertical, X, CheckCircle2, Clock, 
  AlertTriangle, DollarSign, ArrowRight, Download, ArrowLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Order } from '../../entities';
import { OrderStatus } from '../../enums';
import { db } from '../../services/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { clientService } from '../../services/clientService';
import { formatOrderId } from '../../utils/idGenerator';
import { useToast } from '../../hooks/useToast';

interface PortalDashboardProps {
  user: { id?: string; name: string; avatar?: string; email?: string };
  orders: Order[];
  onSelectOrder: (orderId: string) => void;
  onTabChange?: (tab: 'dashboard' | 'orders' | 'profile' | 'settings' | 'chat') => void;
  onBackToHome?: () => void;
}

export default function PortalDashboard({ user, orders, onSelectOrder, onTabChange, onBackToHome }: PortalDashboardProps) {
  const { addToast } = useToast();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showPaymentsModal, setShowPaymentsModal] = useState(false);
  const [clientCode, setClientCode] = useState<string | null>(null);

  useEffect(() => {
    async function fetchClientCode() {
      try {
        if (user && user.email) {
          const matched = await clientService.getClientByEmail(user.email);
          if (matched) {
            setClientCode(matched.id);
          }
        }
      } catch (error) {
        console.error('Error fetching client code in PortalDashboard:', error);
      }
    }
    fetchClientCode();
  }, [user]);

  // Status mapping to replicate UI styles
  const getStatusDetails = (status: OrderStatus) => {
    switch (status) {
      case OrderStatus.EXECUCAO:
        return { 
          label: 'Em andamento', 
          dotColor: 'bg-white', 
          textColor: 'text-neutral-200',
          badgeBg: 'bg-white/5 border-white/20' 
        };
      case OrderStatus.ANALISE:
        return { 
          label: 'Aguardando', 
          dotColor: 'bg-neutral-400', 
          textColor: 'text-neutral-300',
          badgeBg: 'bg-neutral-900/40 border-neutral-800' 
        };
      case OrderStatus.AGUARDANDO_PAGAMENTO:
        return { 
          label: 'Aguardando Pagamento', 
          dotColor: 'bg-neutral-300', 
          textColor: 'text-neutral-200',
          badgeBg: 'bg-neutral-900/50 border-neutral-800' 
        };
      case OrderStatus.CONCLUIDO:
        return { 
          label: 'Concluída', 
          dotColor: 'bg-white', 
          textColor: 'text-white font-bold',
          badgeBg: 'bg-white/10 border-white/30' 
        };
      case OrderStatus.IMPEDIDO:
        return { 
          label: 'Cancelada', 
          dotColor: 'bg-neutral-600', 
          textColor: 'text-neutral-400',
          badgeBg: 'bg-neutral-900/20 border-neutral-900' 
        };
      default:
        return { 
          label: status, 
          dotColor: 'bg-neutral-500', 
          textColor: 'text-neutral-400',
          badgeBg: 'bg-neutral-900/60 border-neutral-800/40' 
        };
    }
  };

  // Helper to determine active time or dynamic fallback
  const formatFriendlyTime = (idx: number) => {
    if (idx === 0) return 'Atualizado há 2h';
    if (idx === 1) return 'Atualizado há 1d';
    return 'Atualizado há 3d';
  };

  // Limit orders display to top 3 matching mock screenshot
  const displayOrders = orders.slice(0, 3);

  // Real-time notifications state
  const [liveNotifications, setLiveNotifications] = useState<any[]>([]);

  useEffect(() => {
    if (!user || !(user as any).id) return;
    
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', (user as any).id)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      // Sort by createdAt descending
      list.sort((a: any, b: any) => {
        const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tB - tA;
      });

      setLiveNotifications(list);
    }, (error) => {
      console.error("Error listening to notifications:", error);
    });

    return () => unsubscribe();
  }, [user]);

  // Fallback to dynamic, user-specific notifications based on their actual orders
  const notifications = liveNotifications.length > 0 ? liveNotifications : (
    orders.length > 0 ? orders.map((order, idx) => {
      let statusLabel = 'Em Andamento';
      if (order.status === 'concluido') statusLabel = 'Concluída';
      if (order.status === 'analise') statusLabel = 'Em Análise';
      if (order.status === 'impedido') statusLabel = 'Impedida / Aguardando';
      
      const pName = order.project.split(' - ')[0];
      return {
        id: `dynamic-mock-${order.id}`,
        title: 'Atualização de status',
        message: `Sua ordem #${order.id} (${pName}) mudou para "${statusLabel}"`,
        time: idx === 0 ? 'Há algumas horas' : idx === 1 ? 'Há 1 dia' : 'Há 3 dias',
        read: idx > 0
      };
    }) : [
      { id: 'welcome', title: 'Bem-vindo(a)!', message: 'Seja bem-vindo(a) ao NØIRSON. Suas novas atualizações aparecerão aqui.', time: 'Agora', read: false }
    ]
  );

  const formatNotificationTime = (createdAt: any) => {
    if (!createdAt) return 'Agora';
    try {
      const d = new Date(createdAt);
      if (isNaN(d.getTime())) return String(createdAt);
      return d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return 'Agora';
    }
  };

  // Generate real invoices from actual user orders that have a budget value
  const realInvoices = orders
    .filter(o => o.budgetValue && o.budgetValue > 0)
    .map((o, idx) => {
      const isPaid = o.status === 'concluido' || o.status === 'execucao';
      const orderDate = o.startDate ? new Date(o.startDate).toLocaleDateString('pt-BR') : 'Recente';
      return {
        id: `FAT-${o.id.replace(/\D/g, '') || idx + 2045}`,
        project: o.project.split(' - ')[0],
        amount: `R$ ${o.budgetValue?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
        date: orderDate,
        status: isPaid ? 'Pago' : 'Aguardando',
        method: 'Pix'
      };
    });

  const invoices = realInvoices.length > 0 ? realInvoices : [
    { id: 'FAT-NENHUMA', project: 'Nenhum faturamento registrado', amount: 'R$ 0,00', date: '—', status: 'Pago', method: '—' }
  ];

  return (
    <div className="space-y-6 text-left flex flex-col grow">
      
      {/* Main Container Wrapper */}
      <div className="bg-[#0b0b0d]/90 border border-neutral-900/60 p-6 sm:p-8 rounded-2xl flex flex-col text-left relative overflow-hidden">
        
        {/* Header Block with Title, Subtitle, Bell & Avatar */}
        <div className="flex justify-between items-center pb-6 border-b border-neutral-900/40">
          <div className="space-y-0.5">
            <h1 className="text-3xl font-display text-white tracking-tight leading-none uppercase">
              Portal do Cliente
            </h1>
            <p className="text-xs text-neutral-500 font-sans font-medium flex items-center gap-2">
              <span>Bem-vindo, {user.name}</span>
              {clientCode && (
                <span className="bg-purple-500/10 text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded text-[9px] font-mono font-bold select-all" title="Seu código de cliente sincronizado">
                  CÓD: {clientCode}
                </span>
              )}
            </p>
          </div>
 
          <div className="flex items-center gap-3 relative">
            {/* Voltar ao Início Button */}
            {onBackToHome && (
              <button 
                onClick={onBackToHome}
                className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 bg-neutral-950 border border-neutral-900 hover:border-neutral-800 text-neutral-400 hover:text-white rounded-xl transition-all font-sans text-xs font-semibold cursor-pointer"
                title="Voltar à Página Inicial"
              >
                <ArrowLeft size={14} />
                <span>Voltar ao Início</span>
              </button>
            )}
 
            {/* Bell Notification Button */}
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2.5 text-neutral-400 hover:text-white bg-neutral-950 border border-neutral-900 rounded-xl hover:border-neutral-800 transition-all cursor-pointer relative"
              title="Notificações"
            >
              <Bell size={16} />
              {notifications.some(n => !(n.isRead !== undefined ? n.isRead : n.read)) && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-purple-500 rounded-full border border-black animate-pulse"></span>
              )}
            </button>
 
            {/* Notification drop menu */}
            <AnimatePresence>
              {showNotifications && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)}></div>
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute right-0 top-12 w-80 bg-[#0a0a0c] border border-neutral-900 rounded-2xl p-4 shadow-2xl z-50 text-left space-y-3"
                  >
                    <div className="flex justify-between items-center pb-2 border-b border-neutral-900">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 font-semibold">Central de Avisos</span>
                      <button onClick={() => setShowNotifications(false)} className="text-neutral-500 hover:text-white text-xs">Fechar</button>
                    </div>
                    <div className="space-y-2.5 max-h-60 overflow-y-auto">
                      {notifications.map(n => (
                        <div 
                          key={n.id} 
                          onClick={() => {
                            if (n.link) {
                              onSelectOrder(n.link);
                              setShowNotifications(false);
                            }
                          }}
                          className={`p-2.5 rounded-lg border flex items-start gap-2 transition-all ${
                            n.link ? 'cursor-pointer hover:bg-purple-950/20 hover:border-purple-900/40 bg-neutral-900/40 border-neutral-900/60' : 'bg-neutral-900/20 border-neutral-900/40'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 ${
                            (n.isRead !== undefined ? n.isRead : n.read) ? 'bg-neutral-700' : 'bg-purple-500 animate-pulse'
                          }`}></span>
                          <div className="space-y-0.5 min-w-0">
                            <span className="text-xs font-semibold text-white block truncate">{n.title}</span>
                            <span className="text-[11px] text-neutral-400 block leading-tight">{n.message}</span>
                            <span className="text-[9px] text-neutral-600 font-mono block pt-1">
                              {formatNotificationTime(n.createdAt || n.time)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>

            {/* User Avatar */}
            <img 
              src={user.avatar || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E"} 
              alt={user.name} 
              className="w-10 h-10 rounded-full border border-neutral-800 object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>

        {/* Section 1: Minhas Ordens */}
        <div className="space-y-4 mt-6">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-sans font-bold text-white/90 uppercase tracking-wider">
              Minhas Ordens
            </h2>
            <button 
              onClick={() => onTabChange && onTabChange('orders')}
              className="bg-[#121214] border border-neutral-800 hover:border-neutral-700 text-neutral-300 hover:text-white text-[10px] font-sans font-bold uppercase tracking-wider px-3 py-1.5 rounded-xl transition-all cursor-pointer"
            >
              Ver todas
            </button>
          </div>

          <div className="space-y-3">
            {displayOrders.length === 0 ? (
              <div className="text-center py-8 text-neutral-500 font-sans text-xs bg-[#121214]/40 border border-neutral-900/60 rounded-xl">
                Nenhuma ordem de serviço ativa vinculada à sua conta.
              </div>
            ) : (
              displayOrders.map((order, idx) => {
                const statusInfo = getStatusDetails(order.status);
                return (
                  <div 
                    key={order.id}
                    onClick={() => onSelectOrder(order.id)}
                    className="bg-[#121214]/60 border border-neutral-900/60 p-4 rounded-xl flex items-center justify-between hover:border-neutral-800/80 hover:bg-[#121214]/90 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Left Icon Block */}
                      <div className="w-11 h-11 rounded-xl bg-neutral-950 border border-neutral-900 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform text-neutral-400">
                        <FileText size={18} />
                      </div>
                      
                      <div className="min-w-0 text-left">
                        <span className="text-sm font-sans font-semibold text-white block">
                          {formatOrderId(order.id)}
                        </span>
                        <span className="text-xs font-sans text-neutral-400 block truncate mt-0.5">
                          {order.project}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      {/* Status & Friendly update time */}
                      <div className="text-right flex flex-col items-end">
                        <div className={`px-2.5 py-1 rounded-full border ${statusInfo.badgeBg} flex items-center gap-1.5`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dotColor}`}></span>
                          <span className={`text-[9px] font-mono uppercase tracking-wider font-bold ${statusInfo.textColor}`}>
                            {statusInfo.label}
                          </span>
                        </div>
                        <span className="text-[9px] font-mono text-neutral-500 mt-1">
                          {formatFriendlyTime(idx)}
                        </span>
                      </div>

                      {/* Options dots */}
                      <button 
                        className="p-1 text-neutral-500 hover:text-white transition-colors cursor-pointer"
                        title="Detalhes"
                      >
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Section 2: Acesso Rápido */}
        <div className="space-y-4 mt-8">
          <h2 className="text-sm font-sans font-bold text-white/90 uppercase tracking-wider text-left">
            Acesso Rápido
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* Folder - Meus Arquivos */}
            <button 
              onClick={() => onTabChange && onTabChange('orders')}
              className="bg-[#121214]/50 border border-neutral-900/60 p-5 rounded-xl flex flex-col items-center justify-center gap-3 hover:bg-[#121214]/80 hover:border-neutral-800/80 transition-all cursor-pointer group"
            >
              <div className="w-11 h-11 rounded-xl bg-neutral-950 border border-neutral-900 flex items-center justify-center text-neutral-400 group-hover:text-white group-hover:scale-105 transition-all">
                <Folder size={18} />
              </div>
              <span className="text-xs font-sans font-semibold text-neutral-300">Meus Arquivos</span>
            </button>

            {/* Layers - Projetos */}
            <button 
              onClick={() => onTabChange && onTabChange('orders')}
              className="bg-[#121214]/50 border border-neutral-900/60 p-5 rounded-xl flex flex-col items-center justify-center gap-3 hover:bg-[#121214]/80 hover:border-neutral-800/80 transition-all cursor-pointer group"
            >
              <div className="w-11 h-11 rounded-xl bg-neutral-950 border border-neutral-900 flex items-center justify-center text-neutral-400 group-hover:text-white group-hover:scale-105 transition-all">
                <Layers size={18} />
              </div>
              <span className="text-xs font-sans font-semibold text-neutral-300">Projetos</span>
            </button>

            {/* MessageSquare - Mensagens */}
            <button 
              onClick={() => onTabChange && onTabChange('chat')}
              className="bg-[#121214]/50 border border-neutral-900/60 p-5 rounded-xl flex flex-col items-center justify-center gap-3 hover:bg-[#121214]/80 hover:border-neutral-800/80 transition-all cursor-pointer group"
            >
              <div className="w-11 h-11 rounded-xl bg-neutral-950 border border-neutral-900 flex items-center justify-center text-neutral-400 group-hover:text-white group-hover:scale-105 transition-all">
                <MessageSquare size={18} />
              </div>
              <span className="text-xs font-sans font-semibold text-neutral-300">Mensagens</span>
            </button>

            {/* CreditCard - Pagamentos */}
            <button 
              onClick={() => setShowPaymentsModal(true)}
              className="bg-[#121214]/50 border border-neutral-900/60 p-5 rounded-xl flex flex-col items-center justify-center gap-3 hover:bg-[#121214]/80 hover:border-neutral-800/80 transition-all cursor-pointer group"
            >
              <div className="w-11 h-11 rounded-xl bg-neutral-950 border border-neutral-900 flex items-center justify-center text-neutral-400 group-hover:text-white group-hover:scale-105 transition-all">
                <CreditCard size={18} />
              </div>
              <span className="text-xs font-sans font-semibold text-neutral-300">Pagamentos</span>
            </button>
          </div>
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
          CLIENT PORTAL PLATFORM
        </div>
      </div>

      {/* High Fidelity Payments & Invoices Modal */}
      <AnimatePresence>
        {showPaymentsModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-lg bg-[#0a0a0a] border border-neutral-900 rounded-2xl overflow-hidden shadow-2xl p-6 text-left"
            >
              <div className="flex justify-between items-center pb-4 border-b border-neutral-900">
                <div className="space-y-1">
                  <h3 className="text-base font-display font-bold uppercase tracking-wider text-white">Extrato de Faturamento</h3>
                  <p className="text-[11px] text-neutral-500 font-sans">Acompanhe suas transações e baixe notas fiscais</p>
                </div>
                <button 
                  onClick={() => setShowPaymentsModal(false)}
                  className="text-neutral-500 hover:text-white transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-3.5 mt-5">
                {invoices.map(invoice => (
                  <div 
                    key={invoice.id} 
                    className="p-4 rounded-xl bg-neutral-900/30 border border-neutral-900 hover:border-neutral-800 transition-all flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs uppercase ${
                        invoice.status === 'Pago' ? 'text-emerald-500 bg-emerald-500/10' : 'text-amber-500 bg-amber-500/10'
                      }`}>
                        <DollarSign size={16} />
                      </div>
                      <div className="space-y-0.5">
                        <span className="text-xs font-semibold text-white block">{invoice.project}</span>
                        <span className="text-[10px] text-neutral-500 font-mono block">
                          {invoice.id} • {invoice.date} • {invoice.method}
                        </span>
                      </div>
                    </div>

                    <div className="text-right flex items-center gap-3">
                      <div className="space-y-0.5">
                        <span className="text-xs font-bold text-white block">{invoice.amount}</span>
                        <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border block text-center ${
                          invoice.status === 'Pago' 
                            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                            : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                        }`}>
                          {invoice.status}
                        </span>
                      </div>

                      {/* Download Invoice Mock Trigger */}
                      <button 
                        onClick={() => addToast({
                          title: 'Download Iniciado',
                          message: `O download do faturamento ${invoice.id} foi solicitado com sucesso.`,
                          type: 'success'
                        })}
                        className="p-2 text-neutral-500 hover:text-white hover:bg-neutral-900 rounded-lg transition-all cursor-pointer"
                        title="Baixar Nota Fiscal"
                      >
                        <Download size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex pt-5 border-t border-neutral-900 mt-5">
                <button 
                  onClick={() => setShowPaymentsModal(false)}
                  className="w-full bg-neutral-900 hover:bg-neutral-800 text-white transition-all py-3 rounded-xl text-xs font-mono font-semibold uppercase tracking-wider cursor-pointer text-center"
                >
                  Fechar Extrato
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
