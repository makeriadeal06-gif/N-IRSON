import { ReactNode } from 'react';
import { LayoutDashboard, ClipboardList, FolderDown, LogOut, Bell, Menu } from 'lucide-react';
import { AppView } from '../types';

interface ClientLayoutProps {
  children: ReactNode;
  activeTab: 'dashboard' | 'ordens' | 'arquivos';
  onTabChange: (tab: 'dashboard' | 'ordens' | 'arquivos') => void;
  onViewChange: (view: AppView) => void;
  clientName?: string;
  clientCompany?: string;
}

export default function ClientLayout({
  children,
  activeTab,
  onTabChange,
  onViewChange,
  clientName = "Petrobras S.A.",
  clientCompany = "Acesso Restrito"
}: ClientLayoutProps) {
  return (
    <div className="flex bg-[#0a0a0a] min-h-screen text-on-surface w-full">
      
      {/* Sidebar navigation */}
      <aside className="w-16 md:w-[260px] border-r border-white/5 bg-[#0d0d0d] flex flex-col justify-between shrink-0 p-4 md:p-6">
        <div>
          {/* Logo */}
          <div 
            onClick={() => onViewChange('landing')}
            className="flex items-center cursor-pointer group select-none"
          >
            <span className="font-display font-black text-3xl italic tracking-tighter text-white uppercase transition-all duration-300">
              Ø
            </span>
          </div>

          {/* Tab Navigation */}
          <nav className="space-y-1.5 mt-8">
            <button
              onClick={() => onTabChange('dashboard')}
              className={`w-full p-2.5 md:px-4 md:py-3 rounded-lg flex items-center gap-3.5 transition-all text-xs font-mono uppercase tracking-wider font-semibold ${
                activeTab === 'dashboard' ? 'bg-primary/10 text-primary border border-primary/20' : 'text-on-surface-variant hover:text-on-surface hover:bg-white/5'
              }`}
            >
              <LayoutDashboard size={16} />
              <span className="hidden md:block">Meu Painel</span>
            </button>

            <button
              onClick={() => onTabChange('ordens')}
              className={`w-full p-2.5 md:px-4 md:py-3 rounded-lg flex items-center gap-3.5 transition-all text-xs font-mono uppercase tracking-wider font-semibold ${
                activeTab === 'ordens' ? 'bg-primary/10 text-primary border border-primary/20' : 'text-on-surface-variant hover:text-on-surface hover:bg-white/5'
              }`}
            >
              <ClipboardList size={16} />
              <span className="hidden md:block">Ordens de Serviço</span>
            </button>

            <button
              onClick={() => onTabChange('arquivos')}
              className={`w-full p-2.5 md:px-4 md:py-3 rounded-lg flex items-center gap-3.5 transition-all text-xs font-mono uppercase tracking-wider font-semibold ${
                activeTab === 'arquivos' ? 'bg-primary/10 text-primary border border-primary/20' : 'text-on-surface-variant hover:text-on-surface hover:bg-white/5'
              }`}
            >
              <FolderDown size={16} />
              <span className="hidden md:block">Laudos & Downloads</span>
            </button>
          </nav>
        </div>

        {/* Logout Action */}
        <button 
          onClick={() => onViewChange('landing')}
          className="w-full p-2.5 md:px-4 md:py-3 rounded-lg hover:bg-red-500/10 text-on-surface-variant hover:text-red-400 transition-all text-xs font-mono uppercase tracking-wider font-semibold flex items-center gap-3.5 cursor-pointer"
        >
          <LogOut size={16} />
          <span className="hidden md:block">Sair do Portal</span>
        </button>
      </aside>

      {/* Main Container Area */}
      <div className="flex-grow flex flex-col min-w-0">
        
        {/* Portal top header */}
        <header className="h-16 border-b border-white/5 px-6 md:px-8 flex justify-between items-center bg-[#0d0d0d]/40 backdrop-blur-sm sticky top-0 z-40">
          <div className="flex items-center gap-3">
            <Menu size={18} className="md:hidden text-on-surface-variant cursor-pointer" />
            <div>
              <h2 className="text-xs font-semibold text-white uppercase tracking-wider">{clientName}</h2>
              <p className="text-[10px] text-on-surface-variant font-mono uppercase">{clientCompany}</p>
            </div>
          </div>

          {/* Notification / Profile indicators */}
          <div className="flex gap-3">
            <div className="relative p-2.5 rounded-lg bg-surface-container border border-white/5 text-on-surface hover:bg-white/5 transition-all cursor-pointer">
              <Bell size={16} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary shadow-[0_0_8px_#3b82f6]" />
            </div>
          </div>
        </header>

        {/* Page children contents */}
        <main className="flex-grow p-6 md:p-8 overflow-y-auto max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

    </div>
  );
}
