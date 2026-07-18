import { useState, useMemo } from 'react';
import { 
  CheckCircle2, CreditCard, DollarSign, Search, Filter, 
  RefreshCw, Check, X, Calendar, User, ShieldAlert,
  TrendingUp, Award, Smartphone, Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ServiceOrder } from '../../types';
import { db } from '../../services/firebase';
import { updateDoc, doc, arrayUnion } from 'firebase/firestore';
import { useToast } from '../../hooks/useToast';
import { OrderStatus } from '../../enums';

interface LocalPaymentsDashboardProps {
  orders: ServiceOrder[];
  isLoading?: boolean;
}

export default function LocalPaymentsDashboard({ orders, isLoading = false }: LocalPaymentsDashboardProps) {
  const { addToast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [methodFilter, setMethodFilter] = useState<'all' | 'debito' | 'credito'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [selectedOrderToConfirm, setSelectedOrderToConfirm] = useState<ServiceOrder | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  // Filter local payment orders
  const localPaymentOrders = useMemo(() => {
    return orders.filter(o => o.paymentMethod === 'local');
  }, [orders]);

  // Statistics calculation
  const stats = useMemo(() => {
    let pendingCount = 0;
    let pendingAmount = 0;
    let completedCount = 0;
    let completedAmount = 0;
    let debitoCount = 0;
    let creditoCount = 0;

    localPaymentOrders.forEach(o => {
      const baseValue = o.budgetValue || 1250;
      const installments = o.localInstallments || 1;
      const hasInterest = o.localMethod === 'credito' && installments > 3;
      const finalValue = hasInterest ? baseValue * (1 + (installments * 0.015)) : baseValue;

      if (o.localPaymentStatus === 'completed') {
        completedCount++;
        completedAmount += finalValue;
      } else {
        pendingCount++;
        pendingAmount += finalValue;
      }

      if (o.localMethod === 'debito') {
        debitoCount++;
      } else if (o.localMethod === 'credito') {
        creditoCount++;
      }
    });

    return {
      pendingCount,
      pendingAmount,
      completedCount,
      completedAmount,
      totalCount: localPaymentOrders.length,
      totalAmount: pendingAmount + completedAmount,
      debitoCount,
      creditoCount
    };
  }, [localPaymentOrders]);

  // Filtered orders for table representation
  const filteredOrders = useMemo(() => {
    return localPaymentOrders.filter(o => {
      const matchesSearch = 
        o.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        o.client.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (o.project && o.project.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (o.clientEmail && o.clientEmail.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesMethod = 
        methodFilter === 'all' || 
        o.localMethod === methodFilter;

      const matchesStatus = 
        statusFilter === 'all' || 
        (o.localPaymentStatus || 'pending') === statusFilter;

      return matchesSearch && matchesMethod && matchesStatus;
    });
  }, [localPaymentOrders, searchTerm, methodFilter, statusFilter]);

  // Handle local payment confirmation
  const handleConfirmReceipt = async () => {
    if (!selectedOrderToConfirm) return;
    setIsConfirming(true);

    try {
      if (db) {
        const orderId = selectedOrderToConfirm.id;
        const baseValue = selectedOrderToConfirm.budgetValue || 1250;
        const installments = selectedOrderToConfirm.localInstallments || 1;
        const isCredito = selectedOrderToConfirm.localMethod === 'credito';
        const hasInterest = isCredito && installments > 3;
        const finalValue = hasInterest ? baseValue * (1 + (installments * 0.015)) : baseValue;
        
        const methodLabel = selectedOrderToConfirm.localMethod === 'debito' ? 'Débito' : 'Crédito';
        const detailText = isCredito 
          ? `em ${installments}x de R$ ${(finalValue / installments).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` 
          : '(À vista)';

        const logMsg = `Pagamento de R$ ${finalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} via Cartão de ${methodLabel} ${detailText} recebido e baixado pelo Administrador.`;

        await updateDoc(doc(db, 'orders', orderId), {
          localPaymentStatus: 'completed',
          timeline: arrayUnion({
            id: `TL-PAYCONF-${Date.now()}`,
            status: OrderStatus.EXECUCAO,
            message: logMsg,
            createdAt: new Date().toISOString(),
            createdBy: 'Administrador (NØIRSON)',
            internal: false,
          }),
          lastUpdate: new Date().toISOString()
        });

        addToast({
          title: 'Pagamento Confirmado',
          message: `O pagamento do pedido #${orderId} foi marcado como RECEBIDO com sucesso!`,
          type: 'success'
        });
      }
      setSelectedOrderToConfirm(null);
    } catch (error) {
      console.error('Error confirming local payment:', error);
      addToast({
        title: 'Erro ao Confirmar',
        message: 'Houve um erro técnico ao atualizar o status do pagamento.',
        type: 'error'
      });
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <div className="space-y-6 text-left font-sans">
      {/* Title block */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-white/5 pb-4 gap-4">
        <div>
          <span className="text-[9px] font-mono uppercase tracking-widest text-[#777777] block">ADMINISTRATIVO FINANCEIRO</span>
          <h3 className="text-base font-mono font-black text-white uppercase tracking-tight flex items-center gap-2">
            <Smartphone size={16} className="text-white" />
            Conciliação de Pagamentos Locais (Maquininha)
          </h3>
        </div>
        <div className="text-xs text-neutral-400 font-sans max-w-md">
          Painel de controle para confirmar os pagamentos efetuados nas maquininhas físicas levadas pelos técnicos em campo.
        </div>
      </div>

      {/* Grid containing Quick Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#111111] border border-white/5 p-4 rounded-xl flex flex-col justify-between">
          <span className="text-[10px] font-mono text-[#777777] uppercase block">A Receber (Pendentes)</span>
          <span className="text-xl font-bold text-neutral-200 block mt-2">
            R$ {stats.pendingAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <span className="text-[9px] font-mono text-neutral-500 block mt-1">
            {stats.pendingCount} solicitações em aberto
          </span>
        </div>

        <div className="bg-[#111111] border border-white/5 p-4 rounded-xl flex flex-col justify-between">
          <span className="text-[10px] font-mono text-[#777777] uppercase block">Confirmado (Em Caixa)</span>
          <span className="text-xl font-bold text-white block mt-2">
            R$ {stats.completedAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <span className="text-[9px] font-mono text-neutral-500 block mt-1">
            {stats.completedCount} liquidadas com sucesso
          </span>
        </div>

        <div className="bg-[#111111] border border-white/5 p-4 rounded-xl flex flex-col justify-between">
          <span className="text-[10px] font-mono text-[#777777] uppercase block">Total Agendado</span>
          <span className="text-xl font-bold text-white block mt-2">
            R$ {stats.totalAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <span className="text-[9px] font-mono text-neutral-500 block mt-1">
            {stats.totalCount} ordens de serviço locais
          </span>
        </div>

        <div className="bg-[#111111] border border-white/5 p-4 rounded-xl flex flex-col justify-between">
          <span className="text-[10px] font-mono text-[#777777] uppercase block">Divisão de Métodos</span>
          <div className="flex justify-between items-center mt-2.5">
            <span className="text-xs font-semibold text-neutral-300">Débito: {stats.debitoCount}</span>
            <span className="text-xs font-semibold text-neutral-400">Crédito: {stats.creditoCount}</span>
          </div>
          <span className="text-[9px] font-mono text-neutral-500 block mt-1">
            Percentual: {stats.totalCount > 0 ? Math.round((stats.creditoCount / stats.totalCount) * 100) : 0}% Crédito
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#0b0b0b] border border-white/5 p-4 rounded-xl flex flex-col lg:flex-row gap-4 items-center justify-between">
        {/* Search */}
        <div className="relative w-full lg:w-96">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input
            type="text"
            placeholder="Buscar por cliente, serviço ou ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#030303] text-xs text-white border border-neutral-800 rounded-lg pl-10 pr-4 py-2 focus:outline-none focus:border-neutral-500 font-sans"
          />
        </div>

        {/* Filters Grid */}
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          {/* Method Filter */}
          <div className="flex items-center gap-1.5 bg-[#030303] px-2.5 py-1.5 rounded-lg border border-neutral-850">
            <Filter size={10} className="text-[#777777]" />
            <span className="text-[9px] font-mono uppercase text-[#777777] mr-1">Forma:</span>
            {(['all', 'debito', 'credito'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethodFilter(m)}
                className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase transition-all font-bold cursor-pointer ${
                  methodFilter === m
                    ? 'bg-white/10 text-white'
                    : 'text-neutral-500 hover:text-white'
                }`}
              >
                {m === 'all' ? 'Todas' : m === 'debito' ? 'Débito' : 'Crédito'}
              </button>
            ))}
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 bg-[#030303] px-2.5 py-1.5 rounded-lg border border-neutral-850">
            <Filter size={10} className="text-[#777777]" />
            <span className="text-[9px] font-mono uppercase text-[#777777] mr-1">Status:</span>
            {(['all', 'pending', 'completed'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase transition-all font-bold cursor-pointer ${
                  statusFilter === s
                    ? 'bg-white/10 text-white'
                    : 'text-neutral-500 hover:text-white'
                }`}
              >
                {s === 'all' ? 'Todos' : s === 'pending' ? 'Pendente' : 'Recebido'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Table View */}
      <div className="bg-[#0b0b0b] border border-white/5 rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="py-20 text-center flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
            <span className="text-xs font-mono text-neutral-500 uppercase">Sincronizando cobranças...</span>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="py-16 text-center text-neutral-500 flex flex-col items-center justify-center gap-2">
            <Info size={24} className="text-neutral-700" />
            <p className="text-xs font-mono uppercase">Nenhuma solicitação de pagamento local encontrada</p>
            <p className="text-[10px] text-neutral-600 font-sans">Experimente alterar os filtros de busca no menu superior.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/5 text-[#777777] font-mono text-[9px] uppercase tracking-wider bg-white/1">
                  <th className="py-3.5 px-4 font-semibold">OS ID</th>
                  <th className="py-3.5 px-4 font-semibold">Cliente</th>
                  <th className="py-3.5 px-4 font-semibold">Serviço / Projeto</th>
                  <th className="py-3.5 px-4 font-semibold text-center">Forma</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Parcelas (Condição)</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Valor Final</th>
                  <th className="py-3.5 px-4 font-semibold text-center">Status</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-mono text-xs">
                {filteredOrders.map((o) => {
                  const baseValue = o.budgetValue || 1250;
                  const installments = o.localInstallments || 1;
                  const isCredito = o.localMethod === 'credito';
                  const hasInterest = isCredito && installments > 3;
                  const finalValue = hasInterest ? baseValue * (1 + (installments * 0.015)) : baseValue;
                  const valuePerInstallment = finalValue / installments;

                  const isCompleted = o.localPaymentStatus === 'completed';

                  return (
                    <tr key={o.id} className="hover:bg-white/1 transition-all group">
                      <td className="py-3.5 px-4 font-bold text-neutral-300">
                        #{o.id}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col">
                          <span className="text-white font-sans font-bold">{o.client}</span>
                          <span className="text-[10px] text-neutral-500 font-sans">{o.clientEmail || 'E-mail não cadastrado'}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-neutral-300 font-sans font-medium">{o.project || 'Manutenção Técnica'}</span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {o.localMethod === 'debito' ? (
                          <span className="px-2 py-0.5 rounded text-[9px] bg-neutral-900 text-neutral-300 font-bold border border-neutral-800">
                            DÉBITO
                          </span>
                        ) : o.localMethod === 'credito' ? (
                          <span className="px-2 py-0.5 rounded text-[9px] bg-white/10 text-white font-bold border border-white/20">
                            CRÉDITO
                          </span>
                        ) : (
                          <span className="text-neutral-600">-</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right text-neutral-400">
                        {o.localMethod === 'debito' ? (
                          <span className="text-[10px] text-neutral-500">1x (Sem Juros)</span>
                        ) : o.localMethod === 'credito' ? (
                          <div className="flex flex-col text-right">
                            <span className="text-white font-bold">{installments}x de R$ {valuePerInstallment.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            <span className="text-[9px] text-neutral-500">{hasInterest ? 'Juros Maquineta (1.5%/p)' : 'Sem Juros'}</span>
                          </div>
                        ) : (
                          <span className="text-neutral-600">-</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-black text-white text-sm">
                        R$ {finalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {isCompleted ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] bg-neutral-900 text-neutral-300 font-bold border border-neutral-800">
                            <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                            RECEBIDO
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] bg-white/5 text-white font-bold border border-white/10">
                            <span className="w-1.5 h-1.5 bg-neutral-400 rounded-full animate-pulse" />
                            PENDENTE
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {!isCompleted ? (
                          <button
                            type="button"
                            onClick={() => setSelectedOrderToConfirm(o)}
                            className="bg-white hover:bg-neutral-200 active:scale-95 text-black text-[10px] font-bold px-3 py-1.5 rounded-md font-sans uppercase cursor-pointer flex items-center gap-1 ml-auto"
                          >
                            <Check size={11} /> Confirmar
                          </button>
                        ) : (
                          <span className="text-xs text-neutral-500 font-sans italic flex items-center justify-end gap-1">
                            <CheckCircle2 size={12} className="text-neutral-400" /> Conciliado
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Warning Box */}
      <div className="p-4 bg-white/5 border border-white/10 rounded-xl flex items-start gap-3">
        <Info className="text-neutral-300 shrink-0 mt-0.5" size={16} />
        <div className="text-xs text-neutral-300 leading-relaxed font-sans">
          <strong>Diretriz de Conciliação Física:</strong> Sempre confirme os relatórios de transação emitidos pela maquininha física antes de dar a baixa no sistema. Ao confirmar o recebimento, o cliente receberá uma notificação na sua central de cliente informando a quitação correspondente e a ordem será mantida em execução técnica.
        </div>
      </div>

      {/* Confirmation Modal overlay */}
      <AnimatePresence>
        {selectedOrderToConfirm && (
          <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#0c0c0c] border border-white/10 p-6 rounded-2xl max-w-md w-full text-left relative space-y-4 shadow-xl shadow-black"
            >
              <button
                type="button"
                onClick={() => setSelectedOrderToConfirm(null)}
                className="absolute right-4 top-4 text-neutral-500 hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>

              <div className="flex items-center gap-2.5 text-white">
                <ShieldAlert size={20} />
                <h4 className="text-sm font-mono font-black uppercase tracking-wider">Confirmar Recebimento?</h4>
              </div>

              <p className="text-xs font-sans text-neutral-300 leading-relaxed">
                Você está confirmando que o pagamento do cliente <strong>{selectedOrderToConfirm.client}</strong> referente à ordem de serviço <strong>#{selectedOrderToConfirm.id}</strong> foi fisicamente liquidado na maquininha.
              </p>

              {/* Box Info details */}
              <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-850 space-y-1.5 font-sans text-xs text-neutral-400">
                <div className="flex justify-between">
                  <span>Projeto/Serviço:</span>
                  <span className="text-white font-semibold">{selectedOrderToConfirm.project}</span>
                </div>
                <div className="flex justify-between">
                  <span>Método Maquininha:</span>
                  <span className="text-white font-semibold uppercase">{selectedOrderToConfirm.localMethod === 'debito' ? 'Débito' : 'Crédito'}</span>
                </div>
                {selectedOrderToConfirm.localMethod === 'credito' && (
                  <div className="flex justify-between">
                    <span>Parcelamento:</span>
                    <span className="text-white font-mono">{selectedOrderToConfirm.localInstallments}x</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-neutral-900 pt-2 text-sm font-bold text-white">
                  <span>Valor Final Pago:</span>
                  <span className="text-white font-mono">
                    R$ {(selectedOrderToConfirm.localMethod === 'credito' && (selectedOrderToConfirm.localInstallments || 1) > 3
                      ? (selectedOrderToConfirm.budgetValue || 1250) * (1 + ((selectedOrderToConfirm.localInstallments || 1) * 0.015))
                      : (selectedOrderToConfirm.budgetValue || 1250)
                    ).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedOrderToConfirm(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-neutral-400 hover:text-white transition-all cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isConfirming}
                  onClick={handleConfirmReceipt}
                  className="bg-white hover:bg-neutral-200 active:scale-95 text-black font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer flex items-center gap-1.5"
                >
                  {isConfirming ? (
                    <div className="w-3.5 h-3.5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Check size={14} />
                  )}
                  Baixar Pagamento
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
