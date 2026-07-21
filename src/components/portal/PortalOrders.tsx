import { useState } from 'react';
import { 
  Search, ChevronRight, SlidersHorizontal, Wrench, Settings, 
  Activity, FileText, CheckCircle2, XCircle, Clock, Infinity, CreditCard
} from 'lucide-react';
import { motion } from 'motion/react';
import { Order } from '../../entities';
import { OrderStatus } from '../../enums';
import { formatOrderId } from '../../utils/idGenerator';

interface PortalOrdersProps {
  orders: Order[];
  onSelectOrder: (orderId: string) => void;
}

type StatusFilter = 'all' | OrderStatus | 'cancelada';

export default function PortalOrders({ orders, onSelectOrder }: PortalOrdersProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [visibleCount, setVisibleCount] = useState(6);

  // Filter orders
  const filteredOrders = orders.filter((o) => {
    const matchesSearch =
      o.project.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (o.description && o.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (o.client && o.client.toLowerCase().includes(searchQuery.toLowerCase()));

    let matchesStatus = false;
    if (statusFilter === 'all') {
      matchesStatus = true;
    } else if (statusFilter === 'cancelada') {
      matchesStatus = o.status === OrderStatus.IMPEDIDO;
    } else {
      matchesStatus = o.status === statusFilter;
    }

    return matchesSearch && matchesStatus;
  });

  // Helpers for exact design replication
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

  // Get a matching icon based on project title
  const getServiceIcon = (project: string, status: OrderStatus) => {
    const title = project.toLowerCase();
    if (title.includes('inversor')) return <Activity size={18} className="text-emerald-400" />;
    if (title.includes('instalação') || title.includes('elétrica')) return <Wrench size={18} className="text-amber-400" />;
    if (title.includes('limpeza') || title.includes('placa')) return <CheckCircle2 size={18} className="text-sky-400" />;
    if (status === OrderStatus.CONCLUIDO) return <CheckCircle2 size={18} className="text-emerald-400" />;
    if (status === OrderStatus.AGUARDANDO_PAGAMENTO) return <CreditCard size={18} className="text-purple-400 animate-pulse" />;
    if (status === OrderStatus.IMPEDIDO) return <XCircle size={18} className="text-rose-400" />;
    return <Settings size={18} className="text-neutral-400" />;
  };

  // Human-friendly date formatting: "Hoje 14:32", "Ontem 16:45", etc.
  const formatFriendlyTime = (dateStr: string | Date) => {
    if (!dateStr) return 'Hoje 14:32'; // Default fallback matching screenshot
    try {
      const d = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
      if (isNaN(d.getTime())) return String(dateStr);

      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
      const compareDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());

      const timeStr = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }).replace(':', ':');

      if (compareDate.getTime() === today.getTime()) {
        return `Hoje ${timeStr}`;
      } else if (compareDate.getTime() === yesterday.getTime()) {
        return `Ontem ${timeStr}`;
      } else {
        return `${d.toLocaleDateString('pt-BR')} ${timeStr}`;
      }
    } catch {
      return String(dateStr);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Structural layout tiny label */}
      <div className="text-[10px] font-mono tracking-widest text-neutral-500 uppercase">
        06 • ORDENS DE SERVIÇO
      </div>

      {/* Main Glassmorphic Panel */}
      <div className="bg-[#0a0a0c] border border-neutral-900/60 rounded-[28px] p-6 md:p-8 shadow-2xl relative overflow-hidden">
        
        {/* Header containing Title & Subtitle */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="text-left">
            <h1 className="text-2xl font-extrabold text-white tracking-tight font-sans">
              Ordens de Serviço
            </h1>
            <p className="text-xs text-neutral-500 font-sans mt-1">
              Gerencie todas as ordens cadastradas e acompanhe seus andamentos
            </p>
          </div>

          {/* Minimal Search Input inside Panel */}
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" size={13} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar ordem de serviço..."
              className="w-full bg-neutral-950/60 text-[11px] text-white border border-neutral-900 rounded-xl pl-9 pr-3 py-2.5 focus:border-neutral-700 focus:outline-none transition-all font-sans placeholder-neutral-600"
            />
          </div>
        </div>

        {/* Status Tab Filters exactly as the image design */}
        <div className="flex gap-2 border-b border-neutral-900/60 pb-5 mb-6 overflow-x-auto scrollbar-none">
          {[
            { id: 'all', label: 'Todas' },
            { id: OrderStatus.ANALISE, label: 'Aguardando' },
            { id: OrderStatus.AGUARDANDO_PAGAMENTO, label: 'Pagamento' },
            { id: OrderStatus.EXECUCAO, label: 'Em andamento' },
            { id: OrderStatus.CONCLUIDO, label: 'Concluídas' },
            { id: 'cancelada', label: 'Canceladas' },
          ].map((tab) => {
            const isActive = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setStatusFilter(tab.id as StatusFilter);
                  setVisibleCount(6);
                }}
                className={`px-4 py-2 rounded-full text-xs transition-all duration-200 cursor-pointer whitespace-nowrap ${
                  isActive 
                    ? 'bg-neutral-800 text-white font-semibold shadow-sm' 
                    : 'text-neutral-500 hover:text-neutral-300'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Cards Grid / List */}
        <div className="space-y-3 text-left">
          {filteredOrders.length === 0 ? (
            <div className="text-center py-16 border border-dashed border-neutral-900 rounded-2xl">
              <SlidersHorizontal size={28} className="mx-auto text-neutral-700 mb-3" />
              <p className="text-xs font-mono text-neutral-500 uppercase tracking-wider">
                Nenhuma ordem de serviço registrada neste status
              </p>
            </div>
          ) : (
            filteredOrders.slice(0, visibleCount).map((order, idx) => {
              const info = getStatusDetails(order.status);
              return (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.03, 0.3), duration: 0.2 }}
                  onClick={() => onSelectOrder(order.id)}
                  className="bg-[#0b0b0d]/90 border border-neutral-900/40 hover:border-neutral-800 rounded-2xl p-5 flex items-center justify-between gap-4 transition-all duration-300 hover:bg-[#0e0e11] cursor-pointer group"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    {/* Left Icon inside structured frame */}
                    <div className="w-11 h-11 rounded-full bg-neutral-950 border border-neutral-900 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                      {getServiceIcon(order.project, order.status)}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <h4 className="text-sm font-bold text-white tracking-tight font-sans">
                        {formatOrderId(order.id)}
                      </h4>
                      <p className="text-xs text-neutral-400 font-sans truncate">
                        <span className="text-neutral-500">Cliente:</span> {order.client || 'Cliente NØIRSON'}
                      </p>
                      <p className="text-xs text-neutral-400 font-sans truncate">
                        <span className="text-neutral-500">Serviço:</span> {order.project}
                      </p>
                    </div>
                  </div>

                  {/* Status & Timestamp align Right */}
                  <div className="text-right flex-shrink-0 flex flex-col items-end gap-2">
                    <div className={`${info.badgeBg} border px-3 py-1 rounded-full flex items-center gap-2`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${info.dotColor}`} />
                      <span className={`text-[10px] font-semibold ${info.textColor}`}>
                        {info.label}
                      </span>
                    </div>

                    <span className="text-[10px] font-mono text-neutral-500">
                      {formatFriendlyTime(order.lastUpdate || order.startDate)}
                    </span>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>

        {/* Load More Button matching image */}
        {filteredOrders.length > visibleCount && (
          <div className="mt-5">
            <button
              onClick={() => setVisibleCount(prev => prev + 6)}
              className="w-full bg-[#0b0b0d] hover:bg-[#0e0e11] border border-neutral-900 hover:border-neutral-800 text-xs font-semibold py-4 rounded-xl text-neutral-400 hover:text-white transition-all cursor-pointer text-center"
            >
              Carregar mais
            </button>
          </div>
        )}

        {/* Custom floating design accent matching provided image bottom */}
        <div className="flex justify-center pt-8 pb-2 border-t border-neutral-950 mt-8">
          <div className="relative flex items-center justify-center">
            {/* Glowing outer ring */}
            <div className="absolute inset-0 bg-white/2 rounded-full blur-md animate-pulse"></div>
            {/* The circular floating button containing NØIRSON infinite logo symbol */}
            <div className="w-12 h-12 rounded-full border border-neutral-800 bg-neutral-950 flex items-center justify-center text-neutral-400 shadow-xl shadow-black/90 z-10 hover:border-neutral-700 hover:text-white transition-all duration-300">
              <Infinity size={20} />
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
