import { LayoutDashboard, FileText, User, Settings, LogOut, Menu, X, ArrowLeft, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { User as UserType } from '../../entities';

interface PortalSidebarProps {
  user: UserType;
  activeTab: 'dashboard' | 'orders' | 'profile' | 'settings' | 'chat';
  onTabChange: (tab: 'dashboard' | 'orders' | 'profile' | 'settings' | 'chat') => void;
  onLogout: () => void;
  onBackToHome: () => void;
  isOpen: boolean;
  onToggle: () => void;
}

export default function PortalSidebar({
  user,
  activeTab,
  onTabChange,
  onLogout,
  onBackToHome,
  isOpen,
  onToggle,
}: PortalSidebarProps) {
  const menuItems = [
    { id: 'dashboard', label: 'Painel Geral', icon: LayoutDashboard },
    { id: 'orders', label: 'Minhas Ordens', icon: FileText },
    { id: 'chat', label: 'Central de Atendimento', icon: MessageSquare },
    { id: 'profile', label: 'Meu Perfil', icon: User },
    { id: 'settings', label: 'Configurações', icon: Settings },
  ] as const;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#050505]/80 backdrop-blur-xl text-white">
      {/* Brand Header */}
      <div className="p-6 border-b border-white/5 flex items-center justify-between">
        <div onClick={onBackToHome} className="flex items-center cursor-pointer group select-none">
          <span className="font-display font-black text-3xl italic tracking-tighter text-white uppercase transition-all duration-300">
            Ø
          </span>
        </div>
        <button className="lg:hidden text-neutral-400 hover:text-white" onClick={onToggle}>
          <X size={18} />
        </button>
      </div>

      {/* User Information */}
      <div className="p-6 border-b border-white/5 flex items-center gap-3 bg-white/2">
        <img
          src={user.avatar || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E"}
          alt={user.name}
          className="w-10 h-10 rounded-full border border-white/10 object-cover"
          referrerPolicy="no-referrer"
        />
        <div className="min-w-0 text-left">
          <p className="text-xs font-sans font-bold text-white truncate">{user.name}</p>
          <p className="text-[9px] text-[#777] font-mono uppercase tracking-widest truncate mt-0.5 font-bold">
            {user.clientCompany || 'CLIENTE'}
          </p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-grow p-4 space-y-1.5">
        {menuItems.map((item) => {
          const isActive = activeTab === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => {
                onTabChange(item.id);
                if (isOpen) onToggle();
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-full font-mono text-[10px] uppercase tracking-widest transition-all cursor-pointer font-bold ${
                isActive
                  ? 'bg-white text-black font-black shadow-lg shadow-white/5 border border-white'
                  : 'text-neutral-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon size={14} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Footer / Utilities with Stability Indicator */}
      <div className="p-4 border-t border-white/5 space-y-1.5">

        <button
          onClick={onBackToHome}
          className="w-full flex items-center gap-3 px-4 py-3 text-[#777] hover:text-white font-mono text-[10px] uppercase tracking-widest transition-all cursor-pointer rounded-full font-bold"
        >
          <ArrowLeft size={14} />
          <span>Voltar ao Site</span>
        </button>
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3 text-red-400 hover:bg-red-500/5 hover:text-red-300 font-mono text-[10px] uppercase tracking-widest transition-all cursor-pointer rounded-full font-bold"
        >
          <LogOut size={14} />
          <span>Sair da Conta</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Top Navbar */}
      <div className="lg:hidden w-full bg-[#050505] border-b border-white/5 p-4 flex justify-between items-center sticky top-0 z-30">
        <div onClick={onBackToHome} className="flex items-center cursor-pointer">
          <span className="font-display font-black text-3xl italic tracking-tighter text-white uppercase transition-all duration-300">
            Ø
          </span>
        </div>
        <button onClick={onToggle} className="text-white p-2 hover:bg-white/5 rounded-full">
          <Menu size={18} />
        </button>
      </div>

      {/* Desktop Sidebar (Persistent) */}
      <aside className="hidden lg:block w-64 border-r border-white/5 flex-shrink-0 min-h-screen bg-[#050505] sticky top-0 h-screen z-25">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer (Animated) */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={onToggle}
              className="lg:hidden fixed inset-0 bg-black z-40"
            />
            {/* Drawer */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="lg:hidden fixed top-0 bottom-0 left-0 w-64 z-50 shadow-2xl h-full"
            >
              {sidebarContent}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
