import { useState, FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, ShieldAlert, CheckCircle2, ArrowRight, ArrowLeft, 
  User, Calendar, Landmark, Sparkles, ShieldCheck, Activity, Eye, 
  Terminal, ShieldX, Wrench, RefreshCw, Cpu 
} from 'lucide-react';
import { AppView, ServiceOrder } from '../types';
import { SERVICE_ORDERS } from '../utils/mockData';
import { orderService } from '../services/orderService';
import Navbar from '../components/Navbar';

interface ConsultaPublicaProps {
  onViewChange: (view: AppView) => void;
}

export default function ConsultaPublica({ onViewChange }: ConsultaPublicaProps) {
  const [osQuery, setOsQuery] = useState('000127'); // pre-populate with 000127 as shown in mockups
  const [searchedOS, setSearchedOS] = useState<ServiceOrder | null>(SERVICE_ORDERS[0]); // default to first OS
  const [hasSearched, setHasSearched] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    if (!osQuery.trim()) return;

    setIsSearching(true);
    setErrorMsg(null);
    setSearchedOS(null);

    try {
      const queryStr = osQuery.trim();
      let found: any = null;
      
      // Try exact ID search
      found = await orderService.getOrderById(queryStr);

      // If not found and input is numeric/short, try formatting or search
      if (!found) {
        // e.g. "127" -> "000127"
        const paddedId = queryStr.padStart(6, '0');
        found = await orderService.getOrderById(paddedId);
      }

      // If still not found, search in local fallback Db just in case
      if (!found) {
        const fallbackFound = SERVICE_ORDERS.find(
          os => os.id === queryStr || os.id.endsWith(queryStr) || os.id === queryStr.padStart(6, '0')
        );
        if (fallbackFound) {
          found = fallbackFound;
        }
      }

      setHasSearched(true);
      if (found) {
        setSearchedOS(found);
        setErrorMsg(null);
      } else {
        setSearchedOS(null);
        setErrorMsg(`Código de OS "${osQuery}" não foi encontrado em nosso registro central. Digite um ID de OS válido.`);
      }
    } catch (error) {
      console.error("Erro ao pesquisar OS:", error);
      setErrorMsg("Ocorreu um erro ao realizar a consulta de OS.");
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#050505] text-white w-full select-none relative pt-12">
      <Navbar currentView="consulta" onViewChange={onViewChange} />
      
      {/* Blueprint background grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#111111_1px,transparent_1px),linear-gradient(to_bottom,#111111_1px,transparent_1px)] bg-[size:5rem_5rem] opacity-20 pointer-events-none"></div>

      {/* ====================================================
          Futuristic Tech Header (Matching Image 11 Top Navigation)
          ==================================================== */}
      <header className="hidden border-b border-white/5 py-5 bg-[#0a0a0c]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-[1440px] mx-auto px-6 md:px-10 flex justify-between items-center">
          
          {/* Logo Brand */}
          <div 
            onClick={() => onViewChange('landing')}
            className="flex items-center cursor-pointer group select-none"
          >
            <span className="font-display font-black text-3xl italic tracking-tighter text-white uppercase transition-all duration-300">
              Ø
            </span>
          </div>

          {/* Nav Items */}
          <nav className="hidden md:flex gap-8 items-center font-mono text-xs uppercase tracking-wider text-[#777777]">
            <button onClick={() => onViewChange('landing')} className="hover:text-white transition-colors">Services</button>
            <button onClick={() => onViewChange('landing')} className="hover:text-white transition-colors">Portfolio</button>
            <button onClick={() => onViewChange('landing')} className="hover:text-white transition-colors">About</button>
            <button onClick={() => onViewChange('consulta')} className="text-white font-bold transition-colors">// OS Search</button>
          </nav>

          {/* Action buttons */}
          <div className="flex items-center gap-4">
            <button 
              onClick={() => onViewChange('auth')}
              className="text-xs font-mono uppercase text-[#777777] hover:text-white transition-colors py-2 px-3 hover:bg-white/5 rounded-lg"
            >
              Login
            </button>
            <button 
              onClick={() => onViewChange('auth')}
              className="bg-white text-black font-mono text-xs font-bold uppercase px-4 py-2 rounded-lg hover:bg-neutral-200 transition-all cursor-pointer"
            >
              Get Started
            </button>
          </div>

        </div>
      </header>

      {/* ====================================================
          Main Interactive Workspace (Image 11 Dual-Column Layout)
          ==================================================== */}
      <main className="flex-grow max-w-[1440px] mx-auto w-full py-16 px-6 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start z-10 relative">
        
        {/* Left Column: Form and Query Control */}
        <section className="lg:col-span-5 space-y-8 text-left">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 px-3.5 py-1 rounded-full font-mono text-[10px] text-primary uppercase tracking-wider font-bold">
              <Activity size={12} className="animate-pulse" />
              DIAGNOSTIC CONSOLE
            </div>
            <h1 className="font-sans text-3xl md:text-4xl font-extrabold uppercase text-white tracking-tight">
              ORDER SERVICE STATUS
            </h1>
            <p className="text-on-surface-variant text-sm font-light leading-relaxed">
              Query our active telemetry system using your unique Service Order ID to analyze hardware diagnosis, active repair tasks, and quality control tests in real-time.
            </p>
          </div>

          {/* Inquiry form card */}
          <div className="glass-panel p-6 md:p-8 rounded-[24px] border border-white/10 shadow-2xl bg-[#09090b]/90 backdrop-blur-md space-y-6">
            <h2 className="font-mono text-xs text-primary font-bold tracking-widest uppercase">// INQUIRY CODE ENTRY</h2>
            
            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="relative flex-grow">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#777777]" size={14} />
                <input 
                  type="text"
                  value={osQuery}
                  onChange={(e) => setOsQuery(e.target.value)}
                  placeholder="EX: 000127, 000126, 000125"
                  className="w-full bg-[#111111] text-xs text-white border border-white/10 focus:border-primary/50 focus:outline-none rounded-xl pl-10 pr-4 py-4 font-mono"
                />
              </div>
              <button
                type="submit"
                className="bg-primary text-on-primary hover:brightness-110 font-mono text-xs font-bold uppercase tracking-widest px-6 rounded-xl transition-all cursor-pointer"
              >
                {isSearching ? 'RUNNING' : 'EXECUTE'}
              </button>
            </form>

            {/* Hardware calibration tags */}
            <div className="pt-4 border-t border-white/5 flex flex-wrap gap-4 items-center justify-between text-[11px] font-mono text-[#777777]">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse"></span>
                <span>SYSTEM ONLINE</span>
              </div>
              <div>
                <span>LAST SYNC: 2M AGO</span>
              </div>
            </div>
          </div>

          {/* Quick Help block */}
          <div className="glass-card p-6 rounded-[24px] border border-white/5 space-y-3">
            <h3 className="font-sans text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck size={16} className="text-primary" />
              Security Integrity Protocol
            </h3>
            <p className="text-[#777777] text-xs leading-relaxed font-light">
              All data transmissions are fully cryptographically shielded. Technical logs are updated directly by laboratory automated sensors.
            </p>
          </div>
        </section>

        {/* Right Column: Diagnostic & Steps Flow Visualizer (Image 11 style) */}
        <section className="lg:col-span-7">
          <AnimatePresence mode="wait">
            {errorMsg && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="glass-panel p-8 rounded-[32px] border border-red-500/10 bg-[#0c0505]/80 text-left space-y-4"
              >
                <div className="w-12 h-12 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center justify-center text-red-400">
                  <ShieldX size={24} />
                </div>
                <h3 className="font-mono text-sm font-bold text-red-400 uppercase tracking-wider">// REGISTER RESOLUTION ERROR</h3>
                <p className="text-[#a3a3a3] text-xs font-mono">{errorMsg}</p>
                <button
                  onClick={() => { setOsQuery('000127'); setSearchedOS(SERVICE_ORDERS[0]); setErrorMsg(null); }}
                  className="mt-2 text-primary font-mono text-[11px] uppercase hover:underline font-bold"
                >
                  Reset with Default OS (000127)
                </button>
              </motion.div>
            )}

            {searchedOS && (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="glass-panel p-8 rounded-[32px] border border-white/10 bg-[#09090b]/90 backdrop-blur-md text-left space-y-8 shadow-2xl relative"
              >
                <div className="absolute top-0 left-12 w-32 h-[1px] bg-primary/30"></div>

                {/* Top Title: Active Process */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/5 pb-6">
                  <div>
                    <span className="font-mono text-[10px] text-primary tracking-widest uppercase font-bold block">// ACTIVE PROCESS</span>
                    <h2 className="text-2xl font-black font-sans text-white uppercase mt-1">
                      {searchedOS.project}
                    </h2>
                    <span className="text-xs text-[#777777] font-mono block mt-1">
                      OS REFERENCE: <strong className="text-neutral-300 font-bold font-mono">#{searchedOS.id}</strong>
                    </span>
                  </div>

                  <span className={`text-[9px] font-mono font-bold px-3 py-1.5 rounded-full uppercase border tracking-wider ${
                    searchedOS.status === 'concluido'
                      ? 'bg-[#10b981]/10 text-[#10b981] border-[#10b981]/20'
                      : 'bg-primary/10 text-primary border-primary/20'
                  }`}>
                    {searchedOS.status === 'concluido' ? 'READY FOR DISPATCH' : 'IN CALIBRATION'}
                  </span>
                </div>

                {/* Technical Equipment Card Info */}
                <div className="bg-black/50 border border-white/5 rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-1">
                    <span className="font-mono text-[9px] text-[#777777] uppercase tracking-wider block">Hard Spec Equipment</span>
                    <div className="text-sm font-bold text-white">{searchedOS.project.split(' - ')[0]}</div>
                    <span className="text-xs text-[#777777] block mt-0.5 font-mono">Input date: {searchedOS.startDate}</span>
                  </div>

                  <div className="space-y-1">
                    <span className="font-mono text-[9px] text-[#777777] uppercase tracking-wider block">Custodian / Client</span>
                    <div className="text-sm font-sans font-bold text-neutral-200">{searchedOS.client}</div>
                    <span className="text-xs text-[#777777] block mt-0.5 font-mono">Forecast limit: {searchedOS.limitDate}</span>
                  </div>
                </div>

                {/* Detailed Steps tracker list (Image 11 Right list box) */}
                <div className="space-y-4">
                  <span className="font-mono text-[10px] text-[#777777] uppercase tracking-wider block">// TELEMETRY STATE CHECKPOINTS</span>

                  <div className="space-y-3">
                    {searchedOS.steps.map((step, idx) => {
                      const isDone = step.status === 'completed';
                      const isCurrent = step.status === 'current';
                      
                      return (
                        <div 
                          key={idx}
                          className={`border rounded-2xl p-5 flex items-center justify-between gap-4 transition-all ${
                            isCurrent
                              ? 'bg-primary/5 border-primary/30'
                              : isDone
                              ? 'bg-[#10b981]/3 border-[#10b981]/15'
                              : 'bg-transparent border-white/5 opacity-50'
                          }`}
                        >
                          <div className="flex items-center gap-4 text-left">
                            {/* Visual Check / Pulse marker */}
                            <span className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono text-xs font-bold border ${
                              isDone
                                ? 'bg-[#10b981]/10 text-[#10b981] border-[#10b981]/30'
                                : isCurrent
                                ? 'bg-primary text-on-primary border-primary animate-pulse'
                                : 'bg-black/40 text-[#525252] border-white/5'
                            }`}>
                              {isDone ? '✓' : idx + 1}
                            </span>
                            
                            <div>
                              <h4 className={`text-sm font-bold ${isCurrent ? 'text-primary' : 'text-white'}`}>
                                {step.label}
                              </h4>
                              {isCurrent && (
                                <p className="text-[10px] text-[#777777] font-mono mt-0.5">
                                  Running active micro-calibration protocols...
                                </p>
                              )}
                            </div>
                          </div>

                          <span className="font-mono text-xs text-[#777777]">
                            {isDone ? 'DONE' : isCurrent ? 'RUNNING' : 'STANDBY'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Diagnostics Progress bar */}
                <div className="bg-[#111111] border border-white/5 rounded-2xl p-6 space-y-4">
                  <div className="flex justify-between items-center text-xs font-mono">
                    <span className="text-[#777777]">PHYSICAL ACCURACY FEEDBACK</span>
                    <span className="text-primary font-bold">{searchedOS.progress}%</span>
                  </div>
                  
                  <div className="w-full h-1 bg-black/40 rounded-full overflow-hidden">
                    <div className="bg-primary h-full rounded-full" style={{ width: `${searchedOS.progress}%` }}></div>
                  </div>
                </div>

                {/* Coordinator section and action shortcut */}
                <div className="border-t border-white/5 pt-6 mt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs">
                  <div className="flex items-center gap-2 font-mono">
                    <User size={13} className="text-[#777777]" />
                    <span className="text-neutral-400">
                      Assigned Tech: <strong className="text-white font-normal">{searchedOS.responsible.name}</strong>
                    </span>
                  </div>

                  <button 
                    onClick={() => onViewChange('portal')}
                    className="bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-xl px-4 py-2.5 font-mono text-[11px] uppercase font-bold flex items-center gap-1 cursor-pointer transition-all"
                  >
                    Client Workspace
                    <ArrowRight size={12} />
                  </button>
                </div>

              </motion.div>
            )}
          </AnimatePresence>
        </section>

      </main>

      {/* Public Footer */}
      <footer className="border-t border-white/5 py-12 bg-[#050505] text-xs text-[#777777] font-mono mt-auto relative z-10">
        <div className="max-w-[1440px] mx-auto px-6 md:px-10 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="font-display font-black text-3xl italic tracking-tighter text-white uppercase transition-all duration-300 select-none">Ø</span>
            <span className="text-[10px] text-[#525252]">• REAL-TIME OPERATIONS</span>
          </div>
          <span className="text-[10px]">© 2024 GX SERVICE ECOSYSTEM. ALL RIGHTS RESERVED.</span>
        </div>
      </footer>

    </div>
  );
}
