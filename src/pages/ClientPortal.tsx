import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { orderService } from '../services/orderService';
import { Order } from '../entities';
import { AppView } from '../types';

import PortalSidebar from '../components/portal/PortalSidebar';
import PortalDashboard from '../components/portal/PortalDashboard';
import PortalOrders from '../components/portal/PortalOrders';
import PortalOrderDetail from '../components/portal/PortalOrderDetail';
import PortalProfile from '../components/portal/PortalProfile';
import PortalSettings from '../components/portal/PortalSettings';
import PortalChat from '../components/portal/PortalChat';
import TechCircuit from '../components/TechCircuit';

interface ClientPortalProps {
  onViewChange: (view: AppView) => void;
}

export default function ClientPortal({ onViewChange }: ClientPortalProps) {
  const { user, logout, refreshProfile } = useAuth();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState<'dashboard' | 'orders' | 'profile' | 'settings' | 'chat'>('dashboard');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);

  // Sync client orders from domain level database
  useEffect(() => {
    async function loadOrders() {
      if (!user) return;
      try {
        setIsLoadingOrders(true);
        const allOrders = await orderService.listOrders(user);

        // Query filtering by client identifier or name/company
        let filtered = allOrders.filter(
          (o) => {
            // Enforce that we do not match against empty or default fallback names
            const hasValidName = user.name && user.name.trim() !== '' && user.name !== 'Usuário NØIRSON';
            const hasValidFullName = user.fullName && user.fullName.trim() !== '' && user.fullName !== 'Usuário NØIRSON';
            const hasValidCompany = user.clientCompany && user.clientCompany.trim() !== '' && 
                                     user.clientCompany !== 'Cliente' && user.clientCompany !== 'Cliente Corporativo';

            return (
              (hasValidName && o.client?.toLowerCase() === user.name?.toLowerCase()) ||
              (hasValidFullName && o.client?.toLowerCase() === user.fullName?.toLowerCase()) ||
              (hasValidCompany && o.client?.toLowerCase() === user.clientCompany?.toLowerCase()) ||
              o.clientId === user.id ||
              (o as any).userId === user.id ||
              (o.clientEmail && user.email && o.clientEmail.toLowerCase().trim() === user.email.toLowerCase().trim())
            );
          }
        );

        setOrders(filtered);
      } catch (error) {
        console.error('Falha ao sincronizar dados de ordens do cliente:', error);
        addToast({
          title: 'Erro de Sincronização',
          message: 'Não foi possível carregar suas ordens de serviço do banco de dados.',
          type: 'error',
        });
      } finally {
        setIsLoadingOrders(false);
      }
    }

    loadOrders();
  }, [user, addToast]);

  const handleLogout = async () => {
    try {
      await logout();
      addToast({
        title: 'Sessão Encerrada',
        message: 'Você se desconectou com sucesso do Portal do Cliente.',
        type: 'info',
      });
      onViewChange('landing');
    } catch (error) {
      console.error('Erro ao efetuar logout:', error);
    }
  };

  const handleBackToHome = () => {
    onViewChange('landing');
  };

  const selectedOrder = orders.find((o) => o.id === selectedOrderId);

  // Loading Splash Screen
  if (!user || isLoadingOrders) {
    return (
      <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-xs font-mono uppercase tracking-widest text-neutral-500">
          Carregando Portal...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col lg:flex-row relative">
      {/* Background visual components */}
      <TechCircuit className="absolute inset-0 opacity-[0.03] pointer-events-none z-0" />
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-primary/2 rounded-full blur-[160px] pointer-events-none z-0"></div>

      {/* Side Navigation Panel */}
      <PortalSidebar
        user={user as any}
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          setSelectedOrderId(null); // Clear selected order on tab change
        }}
        onLogout={handleLogout}
        onBackToHome={handleBackToHome}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
      />

      {/* Main Workspace Frame */}
      <main className="flex-grow p-6 md:p-10 lg:p-12 z-10 max-w-[1440px] mx-auto w-full overflow-hidden">
        <AnimatePresence mode="wait">
          {selectedOrderId && selectedOrder ? (
            /* Selected Order Details Panel */
            <motion.div
              key={`detail-${selectedOrderId}`}
              initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
              transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
            >
              <PortalOrderDetail order={selectedOrder} onBack={() => setSelectedOrderId(null)} />
            </motion.div>
          ) : (
            /* Workspace views depending on active tab selection */
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
              transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
            >
              {activeTab === 'dashboard' && (
                <PortalDashboard
                  user={user as any}
                  orders={orders}
                  onSelectOrder={(id) => setSelectedOrderId(id)}
                  onTabChange={setActiveTab}
                  onBackToHome={handleBackToHome}
                />
              )}

              {activeTab === 'orders' && (
                <PortalOrders orders={orders} onSelectOrder={(id) => setSelectedOrderId(id)} />
              )}

              {activeTab === 'profile' && (
                <PortalProfile user={user as any} refreshProfile={refreshProfile} />
              )}

              {activeTab === 'chat' && (
                <PortalChat user={user as any} />
              )}

              {activeTab === 'settings' && (
                <PortalSettings onLogout={handleLogout} userEmail={user.email} />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
