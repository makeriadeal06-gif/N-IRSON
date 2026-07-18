import { motion } from 'motion/react';
import { Send, Search, Play, Award } from 'lucide-react';

export default function HowItWorksSection() {
  const steps = [
    {
      num: '01',
      icon: <Send className="text-primary" size={20} />,
      title: 'Você envia seu projeto',
      description: 'Briefing técnico inicial, planta ou memorial descritivo enviado de forma rápida pelo portal.'
    },
    {
      num: '02',
      icon: <Search className="text-primary" size={20} />,
      title: 'Avaliamos a viabilidade',
      description: 'Nossa equipe de engenharia analisa os requisitos técnicos e emite orçamento detalhado.'
    },
    {
      num: '03',
      icon: <Play className="text-primary" size={20} />,
      title: 'O projeto ganha vida',
      description: 'Montagem técnica de painéis, placas, cabeamento ou impressão 3D em nossos laboratórios.'
    },
    {
      num: '04',
      icon: <Award className="text-primary" size={20} />,
      title: 'Qualidade garantida',
      description: 'Protocolos rigorosos de testes industriais e calibração antes da entrega final homologada.'
    },
  ];

  return (
    <section id="como-funciona" className="py-24 bg-surface-container-lowest w-full relative overflow-hidden">
      {/* Glow */}
      <div className="absolute bottom-1/4 -right-32 w-80 h-80 bg-secondary/5 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="max-w-[1440px] mx-auto px-6 md:px-10 space-y-16">
        
        {/* Headers */}
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <div className="font-mono text-xs text-primary font-bold uppercase tracking-wider">
            Fluxo de Trabalho
          </div>
          <h2 className="font-sans text-3xl md:text-4xl font-extrabold tracking-tighter text-white">
            Como funciona
          </h2>
          <p className="text-on-surface-variant text-base">
            Do primeiro contato até a entrega qualificada, conheça as fases do nosso atendimento técnico de excelência.
          </p>
        </div>

        {/* Timeline Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 relative">
          
          {/* Connector Line for Desktop */}
          <div className="hidden lg:block absolute top-[68px] left-[10%] right-[10%] h-[1px] bg-gradient-to-r from-primary/10 via-primary/30 to-primary/10 z-0"></div>

          {steps.map((step, idx) => (
            <motion.div
              key={step.num}
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.5, delay: idx * 0.12 }}
              className="relative space-y-4 flex flex-col items-center lg:items-start text-center lg:text-left z-10 group"
            >
              {/* Node Circle */}
              <div className="w-16 h-16 rounded-2xl bg-surface-container border border-white/10 flex items-center justify-center relative group-hover:border-primary/40 group-hover:shadow-[0_0_15px_rgba(184,195,255,0.15)] transition-all duration-300">
                {step.icon}
                {/* Step Num Tag */}
                <span className="absolute -top-2 -right-2 bg-primary text-on-primary font-mono text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                  {step.num}
                </span>
              </div>

              {/* Text */}
              <div className="space-y-2">
                <h3 className="font-sans text-lg font-bold text-white group-hover:text-primary transition-colors">
                  {step.title}
                </h3>
                <p className="text-on-surface-variant text-sm leading-relaxed max-w-[260px] mx-auto lg:mx-0">
                  {step.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
}
