import { motion } from 'motion/react';
import { ArrowRight, Cpu, HardHat, TrendingUp, Bell } from 'lucide-react';
import { AppView } from '../types';

interface HeroSectionProps {
  onViewChange: (view: AppView) => void;
}

export default function HeroSection({ onViewChange }: HeroSectionProps) {
  // Stats data
  const stats = [
    { value: '+10 Anos', label: 'de experiência' },
    { value: '+2.500', label: 'projetos realizados' },
    { value: '98%', label: 'satisfação' },
    { value: 'Suporte', label: 'especializado' },
  ];

  return (
    <section id="inicio" className="relative pt-12 pb-24 overflow-hidden w-full">
      {/* Background Glows */}
      <div className="absolute top-1/4 -right-24 w-80 h-80 bg-primary/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-10 -left-24 w-80 h-80 bg-secondary/5 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="max-w-[1440px] mx-auto px-6 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left Column: Context, Title, Actions */}
        <div className="lg:col-span-5 space-y-8 z-10">
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 bg-surface-container px-3.5 py-1.5 rounded-full border border-white/5"
          >
            <Cpu size={14} className="text-primary animate-pulse" />
            <span className="font-mono text-[10px] md:text-xs text-primary tracking-wider uppercase font-semibold">
              Especialistas em Engenharia
            </span>
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="font-sans text-4xl md:text-5xl lg:text-5xl font-extrabold tracking-tighter leading-tight text-white"
          >
            Soluções técnicas <br />
            <span className="text-primary">inteligentes</span> para <br />
            resultados reais.
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-on-surface-variant text-base md:text-lg max-w-lg leading-relaxed font-sans"
          >
            Engenharia elétrica, eletrônica, automação, projetos CAD, impressão 3D e muito mais. Tecnologia, precisão e compromisso em cada detalhe do seu projeto.
          </motion.p>

          {/* Quick Buttons */}
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-wrap gap-4 pt-4"
          >
            <button 
              onClick={() => {
                const element = document.querySelector('#cta');
                if (element) element.scrollIntoView({ behavior: 'smooth' });
              }}
              className="bg-primary-container text-on-primary-container hover:brightness-110 active:scale-98 transition-all px-8 py-4 rounded-xl text-sm font-bold shadow-lg shadow-primary/10 cursor-pointer"
            >
              Solicitar Orçamento
            </button>
            <button 
              onClick={() => onViewChange('portal')}
              className="bg-surface-container border border-white/10 hover:bg-white/5 active:scale-98 transition-all text-white px-8 py-4 rounded-xl text-sm font-semibold flex items-center gap-2 cursor-pointer"
            >
              Acompanhar Serviço
              <ArrowRight size={16} />
            </button>
          </motion.div>

          {/* Stats Bar */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="grid grid-cols-2 sm:grid-cols-4 gap-6 pt-10 border-t border-white/5"
          >
            {stats.map((stat, i) => (
              <div key={i} className="space-y-1">
                <div className="text-primary font-sans text-xl md:text-2xl font-extrabold">{stat.value}</div>
                <div className="text-on-surface-variant text-xs font-mono uppercase tracking-wide leading-tight">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Right Column: High-fidelity interactive mockup of Client Portal */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="lg:col-span-7 relative"
        >
          {/* Frame Outer Cover */}
          <div className="glass-panel p-2 rounded-[2rem] shadow-2xl relative overflow-hidden group">
            <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none duration-700"></div>
            
            {/* Mockup Container */}
            <div className="bg-surface-container-lowest rounded-[1.5rem] flex h-[500px] md:h-[550px] overflow-hidden select-none">
              
              {/* Sidebar Mockup */}
              <div className="w-16 md:w-52 border-r border-white/5 flex flex-col py-6 px-3 md:px-4 bg-surface-container-lowest shrink-0">
                <div className="text-primary font-bold tracking-widest text-lg mb-8 px-2 hidden md:block font-sans">
                  NØIRSON
                </div>
                <div className="text-primary font-bold tracking-widest text-lg mb-8 mx-auto md:hidden font-sans">
                  Ø
                </div>
                <div className="space-y-1.5 flex-1">
                  <div className="bg-primary/10 text-primary p-2 md:px-3 md:py-2.5 rounded-lg flex items-center gap-3 font-mono text-xs font-semibold">
                    <span className="material-symbols-outlined text-[18px]">dashboard</span>
                    <span className="hidden md:block">Dashboard</span>
                  </div>
                  <div className="text-on-surface-variant/60 p-2 md:px-3 md:py-2.5 rounded-lg flex items-center gap-3 font-mono text-xs hover:text-on-surface hover:bg-white/5 transition-colors">
                    <span className="material-symbols-outlined text-[18px]">assignment</span>
                    <span className="hidden md:block">Ordens</span>
                  </div>
                  <div className="text-on-surface-variant/60 p-2 md:px-3 md:py-2.5 rounded-lg flex items-center gap-3 font-mono text-xs hover:text-on-surface hover:bg-white/5 transition-colors">
                    <span className="material-symbols-outlined text-[18px]">account_tree</span>
                    <span className="hidden md:block">Projetos</span>
                  </div>
                  <div className="text-on-surface-variant/60 p-2 md:px-3 md:py-2.5 rounded-lg flex items-center gap-3 font-mono text-xs hover:text-on-surface hover:bg-white/5 transition-colors">
                    <span className="material-symbols-outlined text-[18px]">folder</span>
                    <span className="hidden md:block">Arquivos</span>
                  </div>
                </div>
              </div>

              {/* Main Content Mockup */}
              <div className="flex-1 bg-surface-container-low p-5 md:p-7 flex flex-col justify-between overflow-y-auto custom-scrollbar">
                <div>
                  <header className="flex justify-between items-center mb-6">
                    <div>
                      <h3 className="text-sm md:text-base font-bold text-white">Olá, João Silva</h3>
                      <p className="text-[10px] text-on-surface-variant">Portal do Cliente • OS Ativa</p>
                    </div>
                    <div className="flex gap-2">
                      <div className="w-8 h-8 rounded-full bg-surface-container-high border border-white/5 flex items-center justify-center text-on-surface-variant">
                        <Bell size={14} />
                      </div>
                      <img 
                        className="w-8 h-8 rounded-full border border-primary/20 object-cover" 
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuCEF7yf7GfamHn2qLbsppQF24Zqbq30dicoQvYdj2JNgCmQJ-rH9Uqky41nJeKDCFgLiDbQ0gT_1a5ZO6cfETnqfQ2nyeJ-1i4XH6FfbU6KrUXhZoFtDEXVJBsRR_WVcuZ0JtTgB20GZAX8B4p0348OClc5vuICIJhGsQf07VwsJTuN83hd17CCsm7H89bqmqg8tfVyRJsvG4_H65ResUhPxPgyhfOWERj5obINkWMeItZQdYt79uFSTEqO0ZADEwKZLcWaeQXi0SU" 
                        alt="João" 
                      />
                    </div>
                  </header>

                  {/* Operational Cards */}
                  <div className="grid grid-cols-2 gap-3 mb-6">
                    <div className="bg-surface-container p-3.5 rounded-xl border border-white/5">
                      <div className="font-mono text-[9px] text-on-surface-variant mb-1 uppercase tracking-wider">Ativos</div>
                      <div className="text-lg md:text-xl font-bold text-white leading-tight">12</div>
                      <div className="text-success-glow text-[10px] mt-1 font-mono">+15% este mês</div>
                    </div>
                    <div className="bg-surface-container p-3.5 rounded-xl border border-white/5">
                      <div className="font-mono text-[9px] text-on-surface-variant mb-1 uppercase tracking-wider">Finalizados</div>
                      <div className="text-lg md:text-xl font-bold text-white leading-tight">48</div>
                      <div className="text-primary text-[10px] mt-1 font-mono">Concluídos</div>
                    </div>
                  </div>

                  {/* Mini Progress Card */}
                  <div className="bg-surface-container-high p-4 md:p-5 rounded-2xl border border-white/5">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <div className="font-mono text-xs font-bold text-primary">OS-2025-1248</div>
                        <div className="text-[10px] text-on-surface-variant">Painel Automação Industrial</div>
                      </div>
                      <div className="text-primary font-mono text-xs font-bold">65%</div>
                    </div>
                    
                    {/* Progress Bar */}
                    <div className="w-full bg-surface-container rounded-full h-1.5 overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: '65%' }}
                        transition={{ duration: 1.5, delay: 0.5 }}
                        className="bg-primary h-full rounded-full"
                      />
                    </div>

                    <div className="flex justify-between mt-5 text-[9px] text-on-surface-variant font-mono">
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-2 h-2 rounded-full bg-success-glow"></div>
                        <span>Início</span>
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-2 h-2 rounded-full bg-success-glow"></div>
                        <span>Análise</span>
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-[0_0_8px_#b8c3ff]"></div>
                        <span className="text-primary font-medium">Execução</span>
                      </div>
                      <div className="flex flex-col items-center gap-1 opacity-40">
                        <div className="w-2 h-2 rounded-full bg-surface-variant"></div>
                        <span>Testes</span>
                      </div>
                      <div className="flex flex-col items-center gap-1 opacity-40">
                        <div className="w-2 h-2 rounded-full bg-surface-variant"></div>
                        <span>Entrega</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer of the frame dashboard with a direct link to the live portal view */}
                <div className="pt-4 border-t border-white/5 flex justify-between items-center text-[11px]">
                  <span className="text-on-surface-variant/70">Acesso via código público disponível</span>
                  <button 
                    onClick={() => onViewChange('portal')}
                    className="text-primary hover:underline font-mono uppercase font-semibold tracking-wider flex items-center gap-1 cursor-pointer"
                  >
                    Abrir Portal
                    <ArrowRight size={12} />
                  </button>
                </div>

              </div>

            </div>
          </div>

          {/* Background Decorative Blur Points */}
          <div className="absolute -top-6 -right-6 w-48 h-48 bg-primary/10 rounded-full blur-[80px] pointer-events-none"></div>
          <div className="absolute -bottom-6 -left-6 w-48 h-48 bg-tertiary/10 rounded-full blur-[80px] pointer-events-none"></div>
        </motion.div>
      </div>
    </section>
  );
}
