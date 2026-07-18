import { motion } from 'motion/react';
import { SPECIALTIES } from '../utils/mockData';
import { Zap, Cpu, Settings, Box, Printer, HardHat } from 'lucide-react';

// Map icon string to Lucide component
const getIconComponent = (icon: string) => {
  switch (icon) {
    case 'bolt': return <Zap className="text-primary" size={24} />;
    case 'memory': return <Cpu className="text-primary" size={24} />;
    case 'precision_manufacturing': return <Settings className="text-primary" size={24} />;
    case 'view_in_ar': return <Box className="text-primary" size={24} />;
    case 'print': return <Printer className="text-primary" size={24} />;
    case 'engineering': return <HardHat className="text-primary" size={24} />;
    default: return <Settings className="text-primary" size={24} />;
  }
};

export default function ServicesSection() {
  return (
    <section id="solucoes" className="py-24 bg-surface-container-lowest w-full relative">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary/2 to-transparent pointer-events-none"></div>

      <div className="max-w-[1440px] mx-auto px-6 md:px-10 space-y-16 relative">
        
        {/* Headers */}
        <div className="max-w-2xl space-y-4">
          <div className="font-mono text-xs text-primary font-bold uppercase tracking-wider">
            Áreas de Atuação
          </div>
          <h2 className="font-sans text-3xl md:text-4xl font-extrabold tracking-tighter text-white">
            Nossas especialidades
          </h2>
          <p className="text-on-surface-variant text-base md:text-lg leading-relaxed">
            Projetos de alta complexidade desenvolvidos com rigor técnico, segurança e tecnologia de ponta para otimizar os seus processos industriais e corporativos.
          </p>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {SPECIALTIES.map((spec, idx) => (
            <motion.div
              key={spec.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-100px' }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
              className="group bg-surface-container p-8 rounded-2xl border border-white/5 hover:border-primary/20 glow-hover transition-all flex flex-col justify-between h-64"
            >
              <div className="space-y-4">
                {/* Icon Circle */}
                <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center transition-transform group-hover:scale-105 duration-300">
                  {getIconComponent(spec.icon)}
                </div>
                
                {/* Info */}
                <h3 className="font-sans text-lg font-bold text-white group-hover:text-primary transition-colors">
                  {spec.title}
                </h3>
                <p className="text-on-surface-variant text-sm leading-relaxed">
                  {spec.description}
                </p>
              </div>

              {/* Action Button */}
              <div className="flex justify-end pt-4">
                <button 
                  onClick={() => {
                    const element = document.querySelector('#cta');
                    if (element) element.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="font-mono text-[10px] uppercase font-bold text-primary opacity-0 group-hover:opacity-100 group-hover:translate-x-0 -translate-x-2 transition-all flex items-center gap-1 cursor-pointer"
                >
                  Saber mais
                  <span>→</span>
                </button>
              </div>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
}
