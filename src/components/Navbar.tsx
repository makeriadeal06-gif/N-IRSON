import { useState } from 'react';
import { Menu, X, Shield, LayoutDashboard, Search, LogOut, ArrowRight, User, Home, Wrench, Info, Mail } from 'lucide-react';
import { AppView } from '../types';
import { useAuth } from '../hooks/useAuth';
import { Dock, DockIcon, DockItem, DockLabel } from './ui/dock';

interface NavbarProps {
  currentView: AppView;
  onViewChange: (view: AppView) => void;
}

export default function Navbar({ currentView, onViewChange }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, logout, role } = useAuth();

  const isLanding = currentView === 'landing';

  const handleLogoClick = () => {
    const userRole = role || user?.role;
    if (user) {
      if (userRole === 'admin' || userRole === 'manager' || userRole === 'technician') {
        onViewChange('dashboard');
      } else {
        onViewChange('portal');
      }
    } else {
      onViewChange('landing');
    }
  };

  // Specific landing page navigation links matching Screenshot 1
  const landingNavItems = [
    { label: 'HOME', href: '#top', onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }) },
    { label: 'SERVIÇOS', href: '#search-section' },
    { label: 'SOBRE', href: '#competencies-section' },
    { label: 'PORTAL', href: '#portal', onClick: () => onViewChange('portal') },
    { label: 'CONTATO', href: '#footer-anchor' },
  ];

  const appNavItems = [
    { label: 'Início', href: '#search-section', onClick: () => onViewChange('landing') },
    { label: 'Serviços', href: '#search-section', onClick: () => onViewChange('landing') },
    { label: 'Portal', href: '#search-section', onClick: () => onViewChange('portal') },
    { label: 'Consultar OS', href: '#search-section', onClick: () => onViewChange('consulta') },
  ];

  const handleNavClick = (item: { label: string; href: string; onClick?: () => void }) => {
    setMobileMenuOpen(false);
    if (item.onClick) {
      item.onClick();
    } else {
      onViewChange('landing');
      setTimeout(() => {
        const element = document.querySelector(item.href);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }, 150);
    }
  };

  if (isLanding) {
    return (
      <header className="absolute top-0 left-0 right-0 z-50 w-full select-none pt-8 md:pt-10 px-6 sm:px-12 md:px-16">
        <div className="max-w-[1440px] mx-auto flex justify-between items-center">
          
          {/* Logo - Matching screenshot 1 */}
          <div 
            onClick={handleLogoClick}
            className="flex items-center cursor-pointer group"
          >
            <span className="font-display font-black text-3xl italic tracking-tighter text-black uppercase transition-all duration-300">
              Ø
            </span>
          </div>

          {/* Center Navigation Links - Matching screenshot 1 */}
          <div className="hidden md:flex items-center">
            <Dock className="bg-transparent border-none shadow-none px-4 gap-3 flex items-center justify-center" panelHeight={48} magnification={60} distance={100}>
              {landingNavItems.map((item, idx) => {
                const Icon = {
                  'HOME': Home,
                  'SERVIÇOS': Wrench,
                  'SOBRE': Info,
                  'PORTAL': User,
                  'CONTATO': Mail
                }[item.label] || Info;

                return (
                  <DockItem key={idx} className="aspect-square bg-transparent border-none flex items-center justify-center cursor-pointer">
                    <DockLabel className="font-mono text-[9px] uppercase tracking-wider">{item.label}</DockLabel>
                    <DockIcon className="w-full h-full flex items-center justify-center">
                      <button onClick={() => handleNavClick(item)} className="w-full h-full flex items-center justify-center text-black hover:text-neutral-700 cursor-pointer p-0.5">
                        <Icon className="w-full h-full text-black stroke-[2.2]" />
                      </button>
                    </DockIcon>
                  </DockItem>
                );
              })}
            </Dock>
          </div>

          {/* Right CTA Button: ENTRAR - Matching screenshot 1 */}
          <div className="flex items-center gap-3">
            {user && (role === 'client' || user.role === 'client') ? (
              <div 
                onClick={() => onViewChange('portal')}
                className="flex items-center gap-2 bg-black/5 border border-black/10 py-1.5 pl-2 pr-4 rounded-full hover:bg-black/10 cursor-pointer transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
              >
                <img 
                  src={user.avatar || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E"} 
                  alt={user.name} 
                  className="w-6 h-6 rounded-full border border-black/10 object-cover"
                />
                <span className="text-[10px] font-sans font-bold text-black truncate max-w-[100px]">{user.name}</span>
                <button 
                  onClick={async (e) => {
                    e.stopPropagation();
                    await logout();
                    onViewChange('landing');
                  }}
                  className="ml-1 text-neutral-500 hover:text-red-600 transition-colors cursor-pointer"
                  title="Sair"
                >
                  <LogOut size={12} />
                </button>
              </div>
            ) : user ? (
              // Hide profile button/pill for logged in non-client/developer users as requested
              null
            ) : (
              <button
                onClick={() => onViewChange('auth')}
                className="bg-black text-white hover:bg-neutral-900 shadow-md px-8 py-3.5 rounded-2xl font-mono text-xs font-bold hover:shadow-lg transition-all cursor-pointer uppercase tracking-widest text-[11px]"
              >
                ENTRAR
              </button>
            )}

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden text-black p-1.5 rounded-full hover:bg-black/5 transition-colors"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden absolute top-full left-4 right-4 mt-2 bg-white/95 backdrop-blur-md border border-neutral-200 px-6 py-6 rounded-3xl shadow-2xl z-50">
            <div className="flex flex-col gap-4 text-left">
              {landingNavItems.map((item) => (
                <button
                  key={item.label}
                  onClick={() => handleNavClick(item)}
                  className="text-neutral-600 hover:text-black transition-colors font-mono text-[11px] uppercase tracking-widest font-extrabold text-left py-1"
                >
                  {item.label}
                </button>
              ))}
              
              {user ? (
                <div className="border-t border-neutral-100 pt-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <img 
                      src={user.avatar || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E"} 
                      alt={user.name} 
                      className="w-8 h-8 rounded-full border border-neutral-200 object-cover"
                    />
                    <div>
                      <span className="text-xs font-bold block leading-none text-black">{user.name}</span>
                      <span className="text-[9px] font-mono uppercase tracking-widest text-neutral-500 mt-1 block leading-none font-bold">{user.role}</span>
                    </div>
                  </div>
                  <button 
                    onClick={async () => {
                      setMobileMenuOpen(false);
                      await logout();
                      onViewChange('landing');
                    }}
                    className="w-full text-left text-red-600 font-mono text-[11px] uppercase tracking-widest flex items-center gap-2 cursor-pointer pt-2 font-bold"
                  >
                    <LogOut size={12} />
                    Sair da Conta
                  </button>
                </div>
              ) : (
                <div className="border-t border-neutral-100 pt-4 flex flex-col gap-3">
                  <button 
                    onClick={() => { setMobileMenuOpen(false); onViewChange('auth'); }}
                    className="bg-black text-white font-mono text-[11px] font-bold uppercase py-3.5 rounded-2xl text-center cursor-pointer tracking-widest"
                  >
                    ENTRAR
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </header>
    );
  }

  // App Layout Navbar (Dark mode style for dashboard/portal/etc)
  return (
    <header className="fixed top-4 left-0 right-0 z-50 w-full px-4 sm:px-6 md:px-8 select-none">
      <div className="glass-card max-w-[1440px] mx-auto px-6 py-3 rounded-full flex justify-between items-center border border-white/8 shadow-[0_12px_40px_rgba(0,0,0,0.6)] backdrop-blur-xl">
        
        {/* Logo */}
        <div 
          onClick={handleLogoClick}
          className="flex items-center cursor-pointer group"
        >
          <span className="font-display font-black text-3xl italic tracking-tighter text-white uppercase transition-all duration-300">
            Ø
          </span>
        </div>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center">
          <Dock className="bg-transparent border-none gap-6 px-0" panelHeight={48} magnification={60} distance={100}>
            {appNavItems.map((item, idx) => {
              const isOSSearch = item.label === 'Consultar OS';
              const isActive = (isOSSearch && currentView === 'consulta') || (!isOSSearch && (currentView as string) === 'landing');

              return (
                <DockItem key={idx} mode="scale" className="w-auto px-2 flex items-center justify-center cursor-pointer">
                  <button
                    onClick={() => handleNavClick(item)}
                    className={`transition-all font-mono text-[10px] uppercase tracking-widest font-bold bg-transparent border-none p-0 cursor-pointer ${
                      isActive ? 'text-white' : 'text-neutral-400 hover:text-white/80'
                    }`}
                  >
                    {item.label}
                  </button>
                </DockItem>
              );
            })}

            {/* Quick Shortcuts */}
            {user && (
              <DockItem mode="scale" className="w-auto px-2 flex items-center justify-center cursor-pointer">
                {user.role === 'client' ? (
                  <button
                    onClick={() => onViewChange('portal')}
                    className="text-neutral-400 hover:text-white transition-colors bg-transparent border-none p-0 font-mono text-[10px] uppercase tracking-widest flex items-center gap-1.5 cursor-pointer font-bold"
                  >
                    Portal
                  </button>
                ) : (
                  <button
                    onClick={() => onViewChange('dashboard')}
                    className="text-neutral-400 hover:text-white transition-colors bg-transparent border-none p-0 font-mono text-[10px] uppercase tracking-widest flex items-center gap-1.5 cursor-pointer font-bold"
                  >
                    Admin
                  </button>
                )}
              </DockItem>
            )}
          </Dock>
        </div>

        {/* Right CTA */}
        <div className="flex items-center gap-3">
          
          {user && (role === 'client' || user.role === 'client') ? (
            <div 
              onClick={() => onViewChange('portal')}
              className="hidden md:flex items-center gap-2.5 bg-white/5 border border-white/10 py-1 pl-1 pr-3 rounded-full hover:bg-white/10 cursor-pointer transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
            >
              <img 
                src={user.avatar || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E"} 
                alt={user.name} 
                className="w-6 h-6 rounded-full border border-white/10 object-cover"
              />
              <div className="flex flex-col text-left">
                <span className="text-[9px] font-sans font-bold leading-none text-white truncate max-w-[120px]">{user.name}</span>
                <span className="text-[7px] font-mono uppercase tracking-widest text-neutral-400 mt-0.5 leading-none">{user.role}</span>
              </div>
              <button 
                onClick={async (e) => {
                  e.stopPropagation();
                  await logout();
                  onViewChange('landing');
                }}
                className="ml-1 text-[#777] hover:text-red-400 transition-colors cursor-pointer"
                title="Sair"
              >
                <LogOut size={11} />
              </button>
            </div>
          ) : user ? (
            // Hide profile button/pill for logged in non-client/developer users as requested
            null
          ) : (
            <button
              onClick={() => onViewChange('auth')}
              className="hidden md:inline-flex items-center gap-1.5 text-neutral-400 hover:text-white transition-colors font-mono text-[10px] uppercase tracking-widest py-1.5 px-3.5 rounded-full cursor-pointer font-bold"
            >
              Login
            </button>
          )}

          {/* Core action button */}
          <button
            onClick={() => onViewChange('consulta')}
            className="hidden sm:inline-flex items-center gap-1.5 glass-pill hover:glass-pill-active text-white transition-all px-4.5 py-2 rounded-full font-mono text-[9px] font-bold uppercase tracking-widest cursor-pointer"
          >
            <Search size={11} />
            Pesquisa OS
          </button>
          
          <button
            onClick={() => onViewChange('auth')}
            className="bg-white text-black hover:bg-neutral-200 shadow-md px-5 py-2.5 rounded-full font-mono text-[9px] font-black hover:shadow-[0_0_20px_rgba(255,255,255,0.2)] transition-all cursor-pointer uppercase tracking-widest"
          >
            Começar
          </button>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden text-[#777] hover:text-white p-1.5 rounded-full hover:bg-white/5 transition-colors"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden absolute top-full left-4 right-4 mt-2 bg-[#0a0a0c]/95 border border-white/10 px-6 py-6 rounded-3xl shadow-2xl z-50">
          <div className="flex flex-col gap-4 text-left">
            {appNavItems.map((item) => (
              <button
                key={item.label}
                onClick={() => handleNavClick(item)}
                className="text-[#777] hover:text-white transition-colors font-mono text-[10px] uppercase tracking-widest font-bold text-left"
              >
                {item.label}
              </button>
            ))}
            
            {user ? (
              <div className="border-t border-white/5 pt-4 space-y-3">
                <div className="flex items-center gap-3">
                  <img 
                    src={user.avatar || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E"} 
                    alt={user.name} 
                    className="w-8 h-8 rounded-full border border-white/10 object-cover"
                  />
                  <div>
                    <span className="text-xs font-bold block leading-none text-white">{user.name}</span>
                    <span className="text-[9px] font-mono uppercase tracking-widest text-neutral-400 mt-1 block leading-none font-bold">{user.role}</span>
                  </div>
                </div>
                {user.role === 'client' ? (
                  <button 
                    onClick={() => { setMobileMenuOpen(false); onViewChange('portal'); }}
                    className="w-full bg-white/5 hover:bg-white/10 text-white border border-white/10 text-[9px] font-mono py-2.5 rounded-full uppercase tracking-widest text-center cursor-pointer font-bold"
                  >
                    Client Workspace
                  </button>
                ) : (
                  <button 
                    onClick={() => { setMobileMenuOpen(false); onViewChange('dashboard'); }}
                    className="w-full bg-white/5 hover:bg-white/10 text-white border border-white/10 text-[9px] font-mono py-2.5 rounded-full uppercase tracking-widest text-center cursor-pointer font-bold"
                  >
                    Admin Panel
                  </button>
                )}
                <button 
                  onClick={async () => {
                    setMobileMenuOpen(false);
                    await logout();
                    onViewChange('landing');
                  }}
                  className="w-full text-left text-red-400 hover:text-red-300 font-mono text-[10px] uppercase tracking-widest flex items-center gap-2 cursor-pointer pt-2 font-bold"
                >
                  <LogOut size={12} />
                  Sair da Conta
                </button>
              </div>
            ) : (
              <div className="border-t border-white/5 pt-4 flex flex-col gap-3">
                <button 
                  onClick={() => { setMobileMenuOpen(false); onViewChange('auth'); }}
                  className="text-neutral-400 hover:text-white transition-colors font-mono text-[10px] uppercase tracking-widest text-left py-2 font-bold"
                >
                  Entrar na Conta
                </button>
                <button 
                  onClick={() => { setMobileMenuOpen(false); onViewChange('auth'); }}
                  className="bg-white text-black font-mono text-[9px] font-black uppercase py-3 rounded-full text-center cursor-pointer tracking-widest"
                >
                  Começar
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

