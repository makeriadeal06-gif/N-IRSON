import { useState, FormEvent, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowRight, Play, Cpu, Sparkles, Check, Database, FileText, 
  ExternalLink, Download, Clock, Landmark, User, MessageSquare, 
  Smartphone, ShieldCheck, Activity, Eye, Search, AlertTriangle, Infinity,
  Zap, Layers, Terminal, Printer, Wrench, X
} from 'lucide-react';
import { AppView } from '../types';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { GooeyText } from '../components/ui/gooey-text';
import TestimonialsSection from '../sections/TestimonialsSection';
import { ProjectService } from '../services/domainServices';
import { db } from '../services/firebase';
import { collection, onSnapshot } from 'firebase/firestore';

interface LandingPageProps {
  onViewChange: (view: AppView) => void;
  onOpenRequest?: (specialty?: string) => void;
}

export default function LandingPage({ onViewChange, onOpenRequest }: LandingPageProps) {
  const { user } = useAuth();
  const { addToast } = useToast();
  
  // OS search state
  const [activeTab, setActiveTab] = useState<'all' | 'eletrônica' | 'cad' | 'automação'>('all');

  // Hover states for animated cards
  const [hoveredComp, setHoveredComp] = useState<number | null>(null);
  const [hoveredService, setHoveredService] = useState<number | null>(null);
  const [hoveredProject, setHoveredProject] = useState<number | null>(null);

  // Featured projects dynamic state and details modal state
  const [dbCaseStudies, setDbCaseStudies] = useState<any[]>([]);
  const [selectedProject, setSelectedProject] = useState<any | null>(null);
  const [activeProjectIndex, setActiveProjectIndex] = useState(0);
  const [stackDirection, setStackDirection] = useState(0);

  const buildFeaturedFrom = useCallback((orders: any[], projects: any[]) => {
    const projectMap = new Map<string, any>();
    for (const p of projects) {
      projectMap.set(p.id, p);
    }
    const featuredOrders = orders.filter((o: any) => o.featured);
    if (featuredOrders.length === 0) {
      setDbCaseStudies([]);
      return;
    }
    const mapped = featuredOrders.map((o: any, idx: number) => {
      const project = o.projectId ? projectMap.get(o.projectId) : null;
      if (!project) return null;
      
      let tag = project.category;
      if (!tag) {
        tag = 'Outros';
        const projLower = (project.name || '').toLowerCase();
        if (projLower.includes('subestação') || projLower.includes('elétr') || projLower.includes('subestacao')) {
          tag = 'Engenharia Elétrica';
        } else if (projLower.includes('médico') || projLower.includes('eletrôn') || projLower.includes('pcb') || projLower.includes('placa')) {
          tag = 'Eletrônica Avançada';
        } else if (projLower.includes('braço') || projLower.includes('automação') || projLower.includes('automacao') || projLower.includes('robô') || projLower.includes('robo')) {
          tag = 'Robótica & Automação';
        } else if (projLower.includes('cad') || projLower.includes('impressão') || projLower.includes('impressao') || projLower.includes('3d')) {
          tag = 'Projetos CAD e Impressão 3D';
        }
      }
      
      return {
        id: project.id,
        title: project.name,
        tag: tag,
        description: project.description,
        imageGlow: idx % 3 === 0 ? 'from-amber-500/10 to-red-500/10' :
                   idx % 3 === 1 ? 'from-emerald-500/10 to-cyan-500/10' :
                   'from-blue-500/10 to-indigo-500/10',
        coverImage: project.coverImage || '',
        beforeImage: project.beforeImage || '',
        duringImage: project.duringImage || '',
        afterImage: project.afterImage || '',
      };
    }).filter((item): item is NonNullable<typeof item> => item !== null);
    
    setDbCaseStudies(mapped);
    setActiveProjectIndex(0);
  }, []);

  // Initial fetch + real-time sync for orders and projects
  useEffect(() => {
    if (!db) return;

    let cachedProjects: any[] = [];
    let cachedOrders: any[] = [];

    const unsubOrders = onSnapshot(collection(db, 'orders'), (snapshot) => {
      cachedOrders = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      if (cachedProjects.length > 0) {
        buildFeaturedFrom(cachedOrders, cachedProjects);
      } else {
        ProjectService.listProjects().then(projects => {
          cachedProjects = projects;
          buildFeaturedFrom(cachedOrders, cachedProjects);
        });
      }
    });

    const unsubProjects = onSnapshot(collection(db, 'projects'), (snapshot) => {
      cachedProjects = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      if (cachedOrders.length > 0) {
        buildFeaturedFrom(cachedOrders, cachedProjects);
      }
    });

    return () => {
      unsubOrders();
      unsubProjects();
    };
  }, [buildFeaturedFrom]);

  // Core Competencies Matrix items (Por que escolher o NØIRSON)
  const coreCompetencies = [
    {
      module: 'DIFERENCIAL 01',
      title: 'Transparência',
      subtitle: 'Acompanhamento em tempo real',
      description: 'Você acompanha todo o andamento do serviço e cada etapa do atendimento através da nossa plataforma.',
      metric: 'Transparência 100%',
      status: 'OPERACIONAL',
      statusColor: 'text-white bg-white/5 border-white/10',
      pulseColor: 'bg-white',
    },
    {
      module: 'DIFERENCIAL 02',
      title: 'Organização',
      subtitle: 'Dados centralizados',
      description: 'Todos os documentos, laudos, projetos, relatórios e fotos ficam centralizados em um único local seguro.',
      metric: 'Acesso Rápido',
      status: 'ATIVO',
      statusColor: 'text-white bg-white/5 border-white/10',
      pulseColor: 'bg-white',
    },
    {
      module: 'DIFERENCIAL 03',
      title: 'Profissionalismo',
      subtitle: 'Processos padronizados',
      description: 'Processos técnicos padronizados, metodologias claras e atendimento altamente especializado.',
      metric: 'Qualidade Técnica',
      status: 'GARANTIDO',
      statusColor: 'text-white bg-white/5 border-white/10',
      pulseColor: 'bg-white',
    }
  ];

  // Applied Technical Services (4-item grid with neutral white elements)
  const appliedServices = [
    { id: '01', title: 'Engenharia Elétrica', desc: 'Projetos, dimensionamento, manutenção e suporte técnico.', icon: Zap, color: 'text-white bg-white/5 border-white/10' },
    { id: '02', title: 'Eletrônica', desc: 'Diagnóstico, reparo e desenvolvimento de soluções eletrônicas.', icon: Cpu, color: 'text-white bg-white/5 border-white/10' },
    { id: '03', title: 'Automação', desc: 'Integração de sistemas e otimização de processos.', icon: Infinity, color: 'text-white bg-white/5 border-white/10' },
    { id: '04', title: 'Projetos CAD e Impressão 3D', desc: 'Modelagem, prototipagem e desenvolvimento de peças.', icon: Layers, color: 'text-white bg-white/5 border-white/10' }
  ];



  return (
    <div className="flex flex-col bg-[#050505] text-white w-full select-none overflow-x-hidden relative">
      
      {/* ====================================================
          HERO SECTION (01 • LANDING PAGE - Light Silver Canvas)
          ==================================================== */}
      <section className="relative bg-gradient-to-b from-[#e5e7eb] via-[#f3f4f6] to-[#ffffff] text-[#000000] pt-44 pb-48 px-6 sm:px-12 md:px-16 overflow-hidden rounded-b-[48px] border-b border-white/10 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.5)]">
        {/* Subtle decorative geometric lines */}
        <div className="absolute inset-0 bg-size-[40px_40px] bg-[linear-gradient(to_right,rgba(0,0,0,0.015)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.015)_1px,transparent_1px)] opacity-60"></div>
        <div className="absolute -right-40 -top-40 w-96 h-96 bg-black/[0.02] rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="max-w-[1440px] mx-auto w-full flex flex-col items-center justify-center relative z-10 text-center">
          
          {/* Left Hero side - Centered on the page with increased size */}
          <div className="space-y-8 text-center flex flex-col items-center justify-center max-w-5xl mx-auto w-full">
            <GooeyText
              texts={["NØIRSON", "Soluções", "Qualidade", "Confiança"]}
              className="h-16 sm:h-20 md:h-24 lg:h-28 mb-4"
              textClassName="font-display tracking-tighter text-4xl sm:text-6xl md:text-7xl lg:text-8xl leading-[1.1] text-black"
            />

            <p className="text-neutral-600 text-sm md:text-base max-w-2xl leading-relaxed font-sans font-medium pt-2 mx-auto text-center">
              Gestão técnica inteligente para <span className="font-extrabold">empresas, oficinas</span> e projetos profissionais.
            </p>

            {/* Action buttons matching exact layout & style */}
            <motion.div 
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-wrap justify-center gap-4 pt-4"
            >
              <button 
                onClick={() => {
                  const element = document.getElementById('services-section');
                  if (element) {
                    element.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                className="bg-[#0c0c0e] text-white hover:bg-black active:scale-98 transition-all px-9 py-4 rounded-xl text-[11px] font-mono font-extrabold uppercase tracking-widest flex items-center gap-2 cursor-pointer border border-neutral-800"
              >
                Conhecer soluções
              </button>
            </motion.div>

            {/* Real Stats Counters */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-3 gap-4 sm:gap-8 md:gap-12 pt-12 max-w-2xl w-full border-t border-neutral-200 mt-12"
            >
              <motion.div 
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="text-center space-y-1"
              >
                <span className="text-3xl md:text-4xl font-display font-black text-black tracking-tight block">+200</span>
                <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 font-bold block">Serviços realizados</span>
              </motion.div>
              <motion.div 
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="text-center space-y-1 border-x border-neutral-200 px-2 sm:px-4"
              >
                <span className="text-3xl md:text-4xl font-display font-black text-black tracking-tight block">24h</span>
                <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 font-bold block">Acompanhamento online</span>
              </motion.div>
              <motion.div 
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className="text-center space-y-1"
              >
                <span className="text-3xl md:text-4xl font-display font-black text-black tracking-tight block">100%</span>
                <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 font-bold block">Histórico organizado</span>
              </motion.div>
            </motion.div>

          </div>

        </div>

        {/* Signature curve at the bottom with central circle infinity logo (Deep swoop curve & badge) */}
        <div className="absolute bottom-0 left-0 right-0 h-16 overflow-visible pointer-events-none select-none z-20">
          <svg className="absolute bottom-0 w-full h-16 text-[#050505] fill-current" viewBox="0 0 100 20" preserveAspectRatio="none">
            <path d="M 0 0 C 35 0 38 18 50 18 C 62 18 65 0 100 0 L 100 20 L 0 20 Z" />
          </svg>
          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 flex items-center justify-center pointer-events-auto">
            <div className="w-16 h-16 rounded-full border-[3px] border-white bg-black flex items-center justify-center shadow-[0_12px_40px_rgba(0,0,0,0.8)] transition-all duration-300 hover:scale-110">
              <Infinity size={26} className="text-white" />
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================
          FEATURES BLOCK (01 • LANDING PAGE - Underneath curve - Light, clean, premium layout)
          ==================================================== */}
      <section className="pt-24 pb-16 px-6 sm:px-12 md:px-16 relative z-10 bg-[#050505]">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-[1440px] mx-auto w-full"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
            
            <div className="space-y-4 text-left">
              <div className="w-11 h-11 rounded-xl bg-[#0c0c0e] border border-neutral-800 flex items-center justify-center text-neutral-400">
                <Cpu size={18} />
              </div>
              <h3 className="font-mono text-[13px] font-bold text-white uppercase tracking-wider">Ordens de serviço</h3>
              <p className="text-neutral-500 text-xs leading-relaxed max-w-xs font-sans font-medium">
                Acompanhe cada etapa do atendimento em tempo real.
              </p>
            </div>

            <div className="space-y-4 text-left">
              <div className="w-11 h-11 rounded-xl bg-[#0c0c0e] border border-neutral-800 flex items-center justify-center text-neutral-400">
                <FileText size={18} />
              </div>
              <h3 className="font-mono text-[13px] font-bold text-white uppercase tracking-wider">Arquivos centralizados</h3>
              <p className="text-neutral-500 text-xs leading-relaxed max-w-xs font-sans font-medium">
                Projetos, laudos, fotos e documentos em um único lugar.
              </p>
            </div>

            <div className="space-y-4 text-left">
              <div className="w-11 h-11 rounded-xl bg-[#0c0c0e] border border-neutral-800 flex items-center justify-center text-neutral-400">
                <MessageSquare size={18} />
              </div>
              <h3 className="font-mono text-[13px] font-bold text-white uppercase tracking-wider">Comunicação direta</h3>
              <p className="text-neutral-500 text-xs leading-relaxed max-w-xs font-sans font-medium">
                Cliente e técnico conectados sem perda de informações.
              </p>
            </div>

            <div className="space-y-4 text-left">
              <div className="w-11 h-11 rounded-xl bg-[#0c0c0e] border border-neutral-800 flex items-center justify-center text-neutral-400">
                <ShieldCheck size={18} />
              </div>
              <h3 className="font-mono text-[13px] font-bold text-white uppercase tracking-wider">Mais organização</h3>
              <p className="text-neutral-500 text-xs leading-relaxed max-w-xs font-sans font-medium">
                Histórico completo de serviços e evidências técnicas.
              </p>
            </div>

          </div>
        </motion.div>
      </section>

      {/* Decorative vertical/horizontal telemetry axes */}
      <div className="absolute top-10 left-10 text-[9px] font-mono text-neutral-500 select-none tracking-widest hidden lg:block uppercase">
        SYS.LOC // LAT_55_N // ELEV_99
      </div>
      <div className="absolute top-10 right-10 text-[9px] font-mono text-neutral-500 select-none tracking-widest hidden lg:block uppercase">
        REF_GRID: NOIRSON_STABLE_V1
      </div>

      <div className="absolute top-[120vh] left-1/4 w-[600px] h-[600px] bg-white/2 rounded-full blur-[140px] pointer-events-none"></div>

      {/* ====================================================
          ABOUT US SECTION (Sobre o NØIRSON)
          ==================================================== */}
      <section id="about-section" className="py-28 px-6 md:px-12 border-t border-white/5 bg-[#050505] relative z-10">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-white/[0.01] rounded-full blur-[140px] pointer-events-none"></div>

        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-120px" }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-[1000px] mx-auto w-full space-y-10 text-center"
        >
          <div className="space-y-4">
            <span className="font-mono text-xs text-white/50 font-bold tracking-widest uppercase block">// SOBRE A EMPRESA</span>
            <h2 className="font-display text-4xl md:text-6xl font-light uppercase text-white tracking-tight leading-none">
              Sobre o <span className="font-bold">NØIRSON</span>
            </h2>
          </div>

          <div className="max-w-3xl mx-auto space-y-6 text-white/70 text-base md:text-lg leading-relaxed font-light">
            <p>
              O NØIRSON nasceu para oferecer uma experiência mais profissional na gestão de serviços técnicos.
            </p>
            <p>
              Atendemos demandas de engenharia elétrica, eletrônica, automação, manutenção, projetos CAD, impressão 3D e suporte técnico, com foco em organização, transparência e qualidade.
            </p>
            <p className="text-white/90 font-medium">
              Nossa missão é transformar processos técnicos em uma experiência clara, moderna e confiável.
            </p>
          </div>
        </motion.div>
      </section>

      {/* ====================================================
          CORE COMPETENCIES MATRIX (Diferenciais)
          ==================================================== */}
      <section id="competencies-section" className="py-28 px-6 md:px-12 border-t border-white/5 relative z-10">
        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-120px" }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-[1440px] mx-auto w-full"
        >
          
          {/* Centered titles */}
          <div className="text-center space-y-4 mb-20">
            <span className="font-mono text-xs text-white/50 font-bold tracking-widest uppercase block">// POR QUE ESCOLHER NOSSA PLATAFORMA</span>
            <h2 className="font-display text-4xl md:text-6xl font-light uppercase text-white tracking-tight leading-none">
              Por que escolher o <span className="font-bold">NØIRSON?</span>
            </h2>
            <p className="text-white/50 text-sm md:text-base max-w-2xl mx-auto font-light">
              Descubra as vantagens de gerenciar seus atendimentos e projetos técnicos com uma plataforma moderna e transparente.
            </p>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {coreCompetencies.map((comp, idx) => (
              <motion.div 
                key={idx}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.5, delay: idx * 0.1, ease: [0.16, 1, 0.3, 1] }}
                onMouseEnter={() => setHoveredComp(idx)}
                onMouseLeave={() => setHoveredComp(null)}
                className={`glass-card rounded-[32px] border p-8 flex flex-col justify-between transition-all duration-300 relative group cursor-pointer overflow-hidden ${
                  hoveredComp === idx 
                    ? 'border-white/30 bg-white/[0.03] shadow-[0_20px_50px_rgba(255,255,255,0.05)] translate-y-[-4px]' 
                    : 'border-white/10 hover:border-white/20'
                }`}
              >
                {/* Corner brackets that appear on hover */}
                {hoveredComp === idx && (
                  <>
                    <div className="absolute top-4 left-4 w-6 h-6">
                      <div className="absolute top-0 left-0 w-4 h-0.5 bg-white" />
                      <div className="absolute top-0 left-0 w-0.5 h-4 bg-white" />
                    </div>
                    <div className="absolute bottom-4 right-4 w-6 h-6">
                      <div className="absolute bottom-0 right-0 w-4 h-0.5 bg-white" />
                      <div className="absolute bottom-0 right-0 w-0.5 h-4 bg-white" />
                    </div>
                  </>
                )}

                <div className="absolute top-0 left-10 right-10 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
                
                <div className="space-y-6">
                  {/* Top metadata */}
                  <div className="flex justify-between items-center">
                    <span className="font-mono text-[9px] text-[#77] tracking-widest uppercase">{comp.module}</span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[9px] font-bold px-3 py-1 rounded-full border border-white/10 bg-white/5 text-white/90">
                      <span className="w-1.5 h-1.5 rounded-full bg-white active-node-glow"></span>
                      {comp.status}
                    </span>
                  </div>

                  {/* Details */}
                  <div className="space-y-3 text-left">
                    <h3 className={`font-display text-2xl font-bold uppercase tracking-tight transition-colors duration-300 ${hoveredComp === idx ? 'text-white' : 'text-white/95'}`}>{comp.title}</h3>
                    <span className="font-mono text-xs text-[#a3a3a3] block">{comp.subtitle}</span>
                    <p className="text-white/60 text-xs leading-relaxed font-light mt-4">
                      {comp.description}
                    </p>
                  </div>
                </div>

                {/* Bottom stats row */}
                <div className="border-t border-white/5 pt-6 mt-8 flex justify-between items-center">
                  <span className="font-mono text-xs text-white/90 font-bold">{comp.metric}</span>
                  <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-[#77] group-hover:text-white transition-colors">
                    <Check size={14} />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

        </motion.div>
      </section>

      {/* ====================================================
          SERVICES SECTION (3-Column Grid with Glass Cards)
          ==================================================== */}
      <section id="services-section" className="py-28 px-6 md:px-12 border-t border-white/5 bg-[#050505] relative z-10">
        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-120px" }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-[1440px] mx-auto w-full space-y-16"
        >
          {/* Section Heading */}
          <div className="text-center space-y-4">
            <span className="font-mono text-xs text-white/50 font-bold tracking-widest uppercase block">// SOLUÇÕES TÉCNICAS PROFISSIONAIS</span>
            <h2 className="font-display text-4xl md:text-6xl font-light uppercase text-white tracking-tight leading-none">
              Nossas <span className="font-bold">Soluções</span>
            </h2>
            <p className="text-white/50 text-sm md:text-base max-w-2xl mx-auto font-light">
              Desenvolvemos e executamos serviços técnicos com máxima precisão, organização e alto padrão de qualidade.
            </p>
          </div>

          {/* 4-Column Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {appliedServices.map((service, idx) => {
              const IconComp = service.icon;
              return (
                <motion.div 
                  key={idx}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 0.5, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                  onMouseEnter={() => setHoveredService(idx)}
                  onMouseLeave={() => setHoveredService(null)}
                  className={`glass-card rounded-[32px] border p-8 flex flex-col justify-between transition-all duration-300 relative group text-left cursor-pointer overflow-hidden ${
                    hoveredService === idx 
                      ? 'border-white/30 bg-white/[0.03] shadow-[0_20px_50px_rgba(255,255,255,0.05)] translate-y-[-4px]' 
                      : 'border-white/10 hover:border-white/20'
                  }`}
                >
                  {/* Corner brackets that appear on hover */}
                  {hoveredService === idx && (
                    <>
                      <div className="absolute top-4 left-4 w-6 h-6">
                        <div className="absolute top-0 left-0 w-4 h-0.5 bg-white" />
                        <div className="absolute top-0 left-0 w-0.5 h-4 bg-white" />
                      </div>
                      <div className="absolute bottom-4 right-4 w-6 h-6">
                        <div className="absolute bottom-0 right-0 w-4 h-0.5 bg-white" />
                        <div className="absolute bottom-0 right-0 w-0.5 h-4 bg-white" />
                      </div>
                    </>
                  )}

                  {/* Subtle top glow bar */}
                  <div className="absolute top-0 left-10 right-10 h-[1px] bg-gradient-to-r from-transparent via-white/15 to-transparent"></div>
                  
                  <div className="space-y-6">
                    {/* Top Row: Icon + Service ID */}
                    <div className="flex justify-between items-center">
                      <div className={`p-3.5 rounded-2xl border ${service.color} flex items-center justify-center`}>
                        <IconComp size={20} />
                      </div>
                      <span className="font-mono text-[10px] text-neutral-500 font-bold tracking-widest uppercase">
                        SYS // {service.id}
                      </span>
                    </div>

                    {/* Content */}
                    <div className="space-y-2">
                      <h3 className={`font-display text-xl font-bold uppercase tracking-tight transition-colors duration-300 ${hoveredService === idx ? 'text-white' : 'text-white/95'}`}>
                        {service.title}
                      </h3>
                      <p className="text-white/60 text-xs leading-relaxed font-light">
                        {service.desc}
                      </p>
                    </div>
                  </div>

                  {/* Bottom details row */}
                  <div className="border-t border-white/5 pt-5 mt-6 flex justify-between items-center">
                    <span className="font-mono text-[9px] text-neutral-500 tracking-wider">
                      STATUS // OPERACIONAL
                    </span>
                    <span 
                      onClick={() => onOpenRequest?.(service.title)}
                      className="text-[10px] font-mono text-white/40 group-hover:text-white group-hover:translate-x-1 transition-all duration-300 flex items-center gap-1 cursor-pointer"
                    >
                      SOLICITAR <ArrowRight size={10} />
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </section>

      {/* ====================================================
          PROJECT SHOWCASE (Engineering Case Studies)
          ==================================================== */}
      <section id="showcase-section" className="py-28 px-6 md:px-12 border-t border-white/5 bg-[#050505] relative z-10">
        <div className="absolute top-1/4 left-1/3 w-[500px] h-[500px] bg-white/[0.01] rounded-full blur-[140px] pointer-events-none"></div>

        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-120px" }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-[1440px] mx-auto w-full space-y-16"
        >
          {/* Section Heading */}
          <div className="text-center space-y-4">
            <span className="font-mono text-xs text-white/50 font-bold tracking-widest uppercase block">// ENGINEERING EXCELLENCE PROFILES</span>
            <h2 className="font-display text-4xl md:text-6xl font-light uppercase text-white tracking-tight leading-none">
              PROJETOS EM <span className="font-bold">DESTAQUE</span>
            </h2>
            <p className="text-white/50 text-sm md:text-base max-w-2xl mx-auto font-light">
              Explore nossos estudos de caso reais de engenharia, onde solucionamos gargalos técnicos complexos com máxima precisão.
            </p>
          </div>

          {/* Animated Card Stack */}
          {dbCaseStudies.length > 0 && (
            <div className="relative w-full max-w-xl mx-auto" style={{ minHeight: 560 }}>
              <AnimatePresence initial={false} mode="popLayout">
                {dbCaseStudies.map((project, idx) => {
                  const isActive = idx === activeProjectIndex;
                  const isNext = idx === activeProjectIndex + 1;
                  const isStacked = idx > activeProjectIndex;

                  if (idx < activeProjectIndex) return null;

                  const stackOffset = isActive ? 0 : (idx - activeProjectIndex) * 20;
                  const stackScale = isActive ? 1 : Math.max(0.85, 1 - (idx - activeProjectIndex) * 0.07);
                  const stackOpacity = isActive ? 1 : Math.max(0.2, 1 - (idx - activeProjectIndex) * 0.35);

                  return (
                    <motion.div
                      key={project.id}
                      layout
                      initial={false}
                      animate={{
                        y: stackOffset,
                        scale: stackScale,
                        opacity: stackOpacity,
                        zIndex: dbCaseStudies.length - idx,
                      }}
                      exit={{ opacity: 0, scale: 0.8, y: -80, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } }}
                      transition={{
                        layout: { type: 'spring', stiffness: 300, damping: 30 },
                        y: { type: 'spring', stiffness: 300, damping: 30 },
                        scale: { type: 'spring', stiffness: 300, damping: 30 },
                      }}
                      className={`absolute inset-0 bg-[#0b0b0d]/90 border rounded-[32px] overflow-hidden text-left ${
                        isActive
                          ? 'border-white/20 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.9)] cursor-pointer'
                          : 'border-neutral-900/60 pointer-events-none'
                      }`}
                      onClick={() => isActive && setSelectedProject(project)}
                      onMouseEnter={() => isActive && setHoveredProject(idx)}
                      onMouseLeave={() => setHoveredProject(null)}
                    >
                      {/* Diagonal Pinstripe */}
                      <div className="absolute inset-0 opacity-[0.015] pointer-events-none bg-[linear-gradient(45deg,#fff_12%,transparent_12%,transparent_50%,#fff_50%,#fff_62%,transparent_62%,transparent)] bg-[length:12px_12px]"></div>

                      {/* Ambient glow */}
                      {isActive && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 0.6 }}
                          className={`absolute -right-20 -top-20 w-48 h-48 bg-gradient-to-br ${project.imageGlow} rounded-full blur-2xl pointer-events-none`}
                        />
                      )}

                      <div className="p-8 sm:p-10 space-y-6 relative z-10">
                        {/* Cover image */}
                        {project.coverImage && (
                          <motion.div layout className="w-full rounded-2xl overflow-hidden">
                            <img
                              src={project.coverImage}
                              alt={project.title}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-52 object-cover"
                            />
                          </motion.div>
                        )}

                        {/* Identifier & tag */}
                        <div className="flex justify-between items-center">
                          <span className="font-mono text-[9px] text-[#555] font-bold tracking-widest">{project.id}</span>
                          <span className="text-[10px] font-mono text-white/80 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full font-semibold uppercase">
                            {project.tag}
                          </span>
                        </div>

                        {/* Title */}
                        <h3 className="font-display text-2xl font-bold uppercase tracking-tight text-white">
                          {project.title}
                        </h3>

                        {/* Divider */}
                        <div className="h-[1px] bg-neutral-900/60 w-full"></div>

                        {/* Description */}
                        <p className="text-white/60 text-xs leading-relaxed font-light line-clamp-3">
                          {project.description}
                        </p>

                        {/* Active card actions */}
                        {isActive && (
                          <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.15, duration: 0.3 }}
                            className="flex gap-3 pt-2"
                          >
                            <button
                              onClick={(e) => { e.stopPropagation(); setSelectedProject(project); }}
                              className="bg-white hover:bg-neutral-200 text-black font-semibold text-xs py-2.5 px-5 rounded-xl transition-all hover:scale-[1.02] active:scale-95 cursor-pointer flex items-center gap-2"
                            >
                              Ver Projeto <ArrowRight size={12} />
                            </button>
                            {dbCaseStudies.length > 1 && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setStackDirection(1);
                                  setActiveProjectIndex(prev => (prev + 1) % dbCaseStudies.length);
                                }}
                                className="bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs py-2.5 px-4 rounded-xl transition-all border border-white/10 hover:border-white/20 cursor-pointer"
                              >
                                Próximo
                              </button>
                            )}
                          </motion.div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}

          {/* Navigation outside stack */}
          {dbCaseStudies.length > 1 && (
            <div className="flex items-center justify-center gap-3 mt-6">
              {dbCaseStudies.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => { setStackDirection(idx > activeProjectIndex ? 1 : -1); setActiveProjectIndex(idx); }}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                    idx === activeProjectIndex ? 'w-6 bg-white' : 'w-1.5 bg-white/20 hover:bg-white/40'
                  }`}
                  aria-label={`Projeto ${idx + 1}`}
                />
              ))}
            </div>
          )}
        </motion.div>
      </section>

      {/* ====================================================
          TESTIMONIALS SECTION
          ==================================================== */}
      <TestimonialsSection />

      {/* Featured Project Detail Modal */}
      <AnimatePresence>
        {selectedProject && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedProject(null)}
              className="absolute inset-0 bg-[#030303]/80 backdrop-blur-md"
            />

            {/* Modal Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-2xl bg-[#09090b] border border-white/10 rounded-3xl overflow-hidden shadow-[0_30px_70px_rgba(0,0,0,0.8)] z-10 flex flex-col text-left"
            >
              {/* Top ambient color glow accent */}
              <div className={`absolute -right-24 -top-24 w-60 h-60 bg-gradient-to-br ${selectedProject.imageGlow || 'from-amber-500/10 to-red-500/10'} rounded-full blur-3xl opacity-60 pointer-events-none`} />

              {/* Header with Title and Close Button */}
              <div className="p-8 pb-4 flex justify-between items-start border-b border-white/5 relative z-10">
                <div className="space-y-1">
                  <span className="font-mono text-[9px] text-[#777] font-bold tracking-widest uppercase block">// INFORMAÇÕES DO DESTAQUE</span>
                  <h2 className="font-display text-2xl md:text-3xl font-black text-white uppercase tracking-tight">
                    {selectedProject.title}
                  </h2>
                </div>
                <button
                  onClick={() => setSelectedProject(null)}
                  className="p-1.5 text-[#777] hover:text-white hover:bg-white/5 rounded-lg transition-all cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Main Content Area */}
              <div className="p-8 space-y-6 overflow-y-auto max-h-[60vh] relative z-10">

                {/* Category */}
                <div className="bg-white/2 border border-white/5 p-4 rounded-xl">
                  <span className="text-[8px] font-mono text-[#555] uppercase block tracking-wider">CATEGORIA</span>
                  <span className="text-sm text-white font-medium">{selectedProject.tag}</span>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <h4 className="text-[10px] font-mono text-white/40 uppercase tracking-wider">DESCRIÇÃO DO PROJETO</h4>
                  <p className="text-white/70 text-sm leading-relaxed font-light font-sans whitespace-pre-line">
                    {selectedProject.description}
                  </p>
                </div>

                {/* Gallery */}
                {[selectedProject.beforeImage, selectedProject.duringImage, selectedProject.afterImage].some(Boolean) && (
                  <div className="space-y-4 pt-2 border-t border-white/5">
                    <h4 className="text-[10px] font-mono text-white/40 uppercase tracking-wider">GALERIA</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {selectedProject.beforeImage && (
                        <div className="space-y-1.5">
                          <span className="text-[9px] font-mono text-neutral-500 uppercase block">Antes</span>
                          <img src={selectedProject.beforeImage} alt="Antes" loading="lazy" decoding="async" className="w-full h-44 object-cover rounded-xl border border-white/5" />
                        </div>
                      )}
                      {selectedProject.duringImage && (
                        <div className="space-y-1.5">
                          <span className="text-[9px] font-mono text-neutral-500 uppercase block">Durante</span>
                          <img src={selectedProject.duringImage} alt="Durante" loading="lazy" decoding="async" className="w-full h-44 object-cover rounded-xl border border-white/5" />
                        </div>
                      )}
                      {selectedProject.afterImage && (
                        <div className="space-y-1.5">
                          <span className="text-[9px] font-mono text-neutral-500 uppercase block">Depois</span>
                          <img src={selectedProject.afterImage} alt="Depois" loading="lazy" decoding="async" className="w-full h-44 object-cover rounded-xl border border-white/5 col-span-1 sm:col-span-2" />
                        </div>
                      )}
                    </div>
                  </div>
                )}

              </div>

              {/* Bottom Actions Row */}
              <div className="p-8 pt-4 bg-black/40 border-t border-white/5 flex flex-col sm:flex-row gap-3 relative z-10">
                <button
                  onClick={() => {
                    const mappedSpecialty = 
                      selectedProject.tag === 'Engenharia Elétrica' ? 'Engenharia Elétrica' :
                      selectedProject.tag === 'Eletrônica Avançada' ? 'Eletrônica' :
                      selectedProject.tag === 'Robótica & Automação' ? 'Automação' :
                      selectedProject.tag === 'Projetos CAD e Impressão 3D' ? 'Projetos CAD e Impressão 3D' : 'Outros';
                    
                    setSelectedProject(null);
                    onOpenRequest?.(mappedSpecialty);
                  }}
                  className="grow bg-white hover:bg-neutral-200 text-black font-semibold text-xs py-3 px-6 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg hover:scale-[1.01]"
                >
                  SOLICITAR SERVIÇO COMPATÍVEL <ArrowRight size={13} />
                </button>
                <button
                  onClick={() => setSelectedProject(null)}
                  className="bg-white/5 hover:bg-white/10 text-white font-medium text-xs py-3 px-6 rounded-xl transition-all border border-white/10 cursor-pointer"
                >
                  Fechar
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
