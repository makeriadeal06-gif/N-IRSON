import { ReactNode } from 'react';
import { BarChart3, Users, Briefcase, Database, LogOut, Menu, UserCheck } from 'lucide-react';
import { AppView } from '../types';

interface AdminLayoutProps {
  children: ReactNode;
  onViewChange: (view: AppView) => void;
  title?: string;
  subtitle?: string;
  headerActions?: ReactNode;
}

export default function AdminLayout({
  children,
  onViewChange,
  title = "Painel Técnico & Administrativo",
  subtitle = "Gestão Operacional de Serviços",
  headerActions
}: AdminLayoutProps) {
  return (
    <div className="flex bg-[#0a0a0a] min-h-screen text-on-surface w-full">
      
      {/* Admin Sidebar Navigation */}
      <aside className="w-16 md:w-[260px] border-r border-white/5 bg-[#0d0d0d] flex flex-col justify-between shrink-0 p-4 md:p-6">
        <div>
          {/* Logo */}
          <div 
            onClick={() => onViewChange('landing')}
            className="flex items-center cursor-pointer group select-none animate-fade-in"
          >
            <span className="font-display font-black text-3xl italic tracking-tighter text-white uppercase transition-all duration-300">
              Ø
            </span>
          </div>

          {/* Admin Navigation */}
          <nav className="space-y-1.5 mt-8">
            <div className="bg-white/5 text-white p-2.5 md:px-4 md:py-3 rounded-lg flex items-center gap-3.5 font-mono text-xs uppercase tracking-wider font-semibold">
              <BarChart3 size={16} />
              <span className="hidden md:block">Visão Geral</span>
            </div>

            <div className="text-on-surface-variant/50 cursor-not-allowed p-2.5 md:px-4 md:py-3 rounded-lg flex items-center gap-3.5 font-mono text-xs uppercase tracking-wider">
              <Users size={16} />
              <span className="hidden md:block">Clientes</span>
            </div>

            <div className="text-on-surface-variant/50 cursor-not-allowed p-2.5 md:px-4 md:py-3 rounded-lg flex items-center gap-3.5 font-mono text-xs uppercase tracking-wider">
              <Briefcase size={16} />
              <span className="hidden md:block">Faturamento</span>
            </div>

            <div className="text-on-surface-variant/50 cursor-not-allowed p-2.5 md:px-4 md:py-3 rounded-lg flex items-center gap-3.5 font-mono text-xs uppercase tracking-wider">
              <Database size={16} />
              <span className="hidden md:block">Laudos & Logs</span>
            </div>
          </nav>
        </div>

        {/* Back navigation */}
        <button 
          onClick={() => onViewChange('landing')}
          className="w-full p-2.5 md:px-4 md:py-3 rounded-lg hover:bg-white/5 text-on-surface-variant hover:text-white transition-all text-xs font-mono uppercase tracking-wider font-semibold flex items-center gap-3.5 cursor-pointer"
        >
          <LogOut size={16} />
          <span className="hidden md:block">Sair do Painel</span>
        </button>
      </aside>

      {/* Main Container Area */}
      <div className="flex-grow flex flex-col min-w-0">
        
        {/* Main top admin header bar */}
        <header className="border-b border-white/5 p-6 md:p-8 flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-[#0d0d0d]/30 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <Menu size={18} className="md:hidden text-on-surface-variant cursor-pointer" />
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-success-glow rounded-full animate-ping" />
                <h1 className="text-lg md:text-xl font-sans font-bold text-white tracking-tight">
                  {title}
                </h1>
              </div>
              <p className="text-xs text-on-surface-variant font-mono mt-0.5">{subtitle}</p>
            </div>
          </div>

          {/* Action slots */}
          {headerActions && (
            <div className="flex items-center gap-3 shrink-0">
              {headerActions}
            </div>
          )}
        </header>

        {/* Scrollable contents slot */}
        <main className="flex-grow p-6 md:p-8 overflow-y-auto max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

    </div>
  );
}
