import { motion } from 'motion/react';
import { Check, ArrowRight, Layout, Sparkles, FolderOpen, ShieldCheck } from 'lucide-react';
import { AppView } from '../types';

interface ClientPortalSectionProps {
  onViewChange: (view: AppView) => void;
}

export default function ClientPortalSection({ onViewChange }: ClientPortalSectionProps) {
  const benefits = [
    {
      icon: <Layout className="text-primary" size={20} />,
      title: 'Transparência Total',
      description: 'Veja o progresso da sua Ordem de Serviço em tempo real com barra de progresso interativa e linha do tempo.'
    },
    {
      icon: <FolderOpen className="text-primary" size={20} />,
      title: 'Praticidade e Segurança',
      description: 'Acesso rápido para download de laudos técnicos, diagramas CAD/DWG, cronogramas e orçamentos aprovados.'
    },
    {
      icon: <ShieldCheck className="text-primary" size={20} />,
      title: 'Comunicação Ágil',
      description: 'Esclareça dúvidas técnicas de forma direta com o coordenador técnico responsável pelo seu projeto.'
    },
  ];

  return (
    <section id="recursos" className="py-24 bg-surface-container-low w-full overflow-hidden relative">
      {/* Background Decorative Element */}
      <div className="absolute top-1/2 -left-32 w-96 h-96 bg-primary/5 rounded-full blur-[140px] pointer-events-none"></div>

      <div className="max-w-[1440px] mx-auto px-6 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
        
        {/* Left Column: Visual Mockup of Mobile Client Portal */}
        <div className="lg:col-span-6 relative order-last lg:order-first">
          <div className="relative mx-auto max-w-[280px] md:max-w-[320px]">
            {/* Phone Shell */}
            <div className="absolute inset-0 bg-neutral-900 rounded-[3rem] border-4 border-neutral-800 -m-3 shadow-2xl pointer-events-none z-10"></div>
            
            {/* Phone Screen Container */}
            <div className="relative bg-bg-deep rounded-[2.5rem] overflow-hidden border border-white/10 h-[560px] md:h-[620px] flex flex-col justify-between p-5">
              
              {/* Phone Status bar */}
              <div className="flex justify-between items-center text-[10px] text-on-surface-variant font-mono mb-4 px-2">
                <span>09:41</span>
                <div className="flex gap-1.5 items-center">
                  <span className="material-symbols-outlined text-[12px]">signal_cellular_4_bar</span>
                  <span className="material-symbols-outlined text-[12px]">wifi</span>
                  <span className="material-symbols-outlined text-[12px]">battery_charging_full</span>
                </div>
              </div>

              {/* Client Portal Header */}
              <div className="space-y-4 flex-1">
                <div className="flex justify-between items-center bg-surface-container/60 p-3.5 rounded-2xl border border-white/5">
                  <div className="flex items-center gap-2.5">
                    <img 
                      className="w-9 h-9 rounded-full border border-primary/20 object-cover" 
                      src="https://lh3.googleusercontent.com/aida-public/AB6AXuCEF7yf7GfamHn2qLbsppQF24Zqbq30dicoQvYdj2JNgCmQJ-rH9Uqky41nJeKDCFgLiDbQ0gT_1a5ZO6cfETnqfQ2nyeJ-1i4XH6FfbU6KrUXhZoFtDEXVJBsRR_WVcuZ0JtTgB20GZAX8B4p0348OClc5vuICIJhGsQf07VwsJTuN83hd17CCsm7H89bqmqg8tfVyRJsvG4_H65ResUhPxPgyhfOWERj5obINkWMeItZQdYt79uFSTEqO0ZADEwKZLcWaeQXi0SU" 
                      alt="João Silva" 
                    />
                    <div>
                      <h4 className="text-xs font-bold text-white">João Silva</h4>
                      <p className="text-[9px] text-on-surface-variant">Petrobras S.A.</p>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-primary text-[18px]">notifications</span>
                </div>

                {/* Mobile Active Order Item */}
                <div className="bg-surface-container p-4 rounded-2xl border border-primary/20 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="font-mono text-[9px] bg-primary/10 text-primary px-2 py-0.5 rounded-full border border-primary/20 font-bold">OS-1248</span>
                    <span className="text-[10px] text-success-glow font-mono flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-success-glow animate-pulse"></span>
                      Em Execução
                    </span>
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-white">Automação Linha A</h5>
                    <p className="text-[9px] text-on-surface-variant mt-0.5">Prazo: 15/05/2025</p>
                  </div>
                  
                  {/* Process Step progress */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex justify-between text-[9px] text-on-surface-variant font-mono">
                      <span>Progresso técnico</span>
                      <span className="text-primary font-bold">65%</span>
                    </div>
                    <div className="w-full bg-surface-container-high rounded-full h-1">
                      <div className="bg-primary h-full rounded-full w-[65%]" />
                    </div>
                  </div>
                </div>

                {/* Coordinator Mobile Card */}
                <div className="bg-surface-container/40 p-3.5 rounded-2xl border border-white/5 flex items-center gap-3">
                  <img 
                    className="w-8 h-8 rounded-full object-cover" 
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuA_rU6QTJ3WOQM45GJu_I1lz-izEn2iP8olhq-65ffTJZl_t0Nan0nvL_EW81S0EqntAd-604dtf271kCjMpr8YOqHHGJuzgGBVH4pDQkjfkp32nS04TBiHoKzgQA-vSVD5kXwtfnNHNuRy9MFQq1U94Ch1nmOrR5V48zSL0ZwxlzGwQGyr4sTKnDZ0BB0GYoqckNFVO_ffxgY55RaJtXQr46s5Us5aiGL9cC0rWyHgJu3K8xIrq-E1EsmSDFrVMVq8eccOS4U2uOc" 
                    alt="Roberto" 
                  />
                  <div className="flex-1">
                    <h5 className="text-[10px] font-bold text-white leading-none">Eng. Roberto Silva</h5>
                    <p className="text-[8px] text-on-surface-variant mt-1 leading-none">Coordenador Técnico</p>
                  </div>
                  <button className="bg-primary-container text-on-primary-container p-1.5 rounded-lg text-[10px] hover:scale-102 transition-transform cursor-pointer">
                    <span className="material-symbols-outlined text-[14px]">chat</span>
                  </button>
                </div>
              </div>

              {/* Action Inside Phone App */}
              <button 
                onClick={() => onViewChange('portal')}
                className="w-full bg-primary-container text-on-primary-container py-3 rounded-xl font-mono text-xs font-bold hover:scale-98 active:scale-95 transition-all text-center cursor-pointer"
              >
                Conhecer Portal do Cliente
              </button>

            </div>
          </div>
        </div>

        {/* Right Column: Descriptions and CTA */}
        <div className="lg:col-span-6 space-y-8 z-10">
          <div className="space-y-4">
            <div className="font-mono text-xs text-primary font-bold uppercase tracking-wider flex items-center gap-2">
              <Sparkles size={14} />
              Área Exclusiva
            </div>
            <h2 className="font-sans text-3xl md:text-4xl font-extrabold tracking-tighter text-white">
              Portal do Cliente: Acompanhe tudo em tempo real
            </h2>
            <p className="text-on-surface-variant text-base md:text-lg leading-relaxed">
              Desenvolvemos uma ferramenta exclusiva para que você tenha total controle sobre o andamento físico e documental de suas ordens de serviço. Esqueça e-mails soltos e ligações constantes de status.
            </p>
          </div>

          {/* Benefits Bullet Points */}
          <div className="space-y-6">
            {benefits.map((benefit, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.15 }}
                className="flex gap-4"
              >
                <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                  {benefit.icon}
                </div>
                <div className="space-y-1.5">
                  <h4 className="font-sans text-base font-bold text-white">{benefit.title}</h4>
                  <p className="text-on-surface-variant text-sm leading-relaxed">{benefit.description}</p>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Button trigger */}
          <div className="pt-4">
            <button 
              onClick={() => onViewChange('portal')}
              className="bg-primary-container text-on-primary-container hover:brightness-110 active:scale-98 transition-all px-8 py-4 rounded-xl text-sm font-bold flex items-center gap-2 cursor-pointer shadow-lg shadow-primary/10"
            >
              Conhecer Portal do Cliente
              <ArrowRight size={16} />
            </button>
          </div>
        </div>

      </div>
    </section>
  );
}
