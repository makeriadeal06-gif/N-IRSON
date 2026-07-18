import { useState, useEffect, useRef } from 'react';
import { Star, ChevronLeft, ChevronRight, Quote, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const EXTENDED_TESTIMONIALS = [
  {
    id: '1',
    name: 'Carlos Mendes',
    role: 'Cliente - iPhone 13 Pro',
    company: 'Mendes Advocacia',
    avatar: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%231a1a1a'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E",
    rating: 5,
    tag: 'REPARO ELETRÔNICO',
    content: '"Excelente atendimento e qualidade excepcional nos serviços prestados. Trocaram a tela do meu iPhone em menos de 1 hora e ficou perfeito, como novo. O acompanhamento online é inovador."',
  },
  {
    id: '2',
    name: 'Ana Paula S.',
    role: 'Cliente - MacBook Air M1',
    company: 'Design Studio Corp',
    avatar: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23818cf8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%231e1b4b'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E",
    rating: 5,
    tag: 'REPARO DE PLACA',
    content: '"Profissionais comprometidos e soluções honestas. Fizeram o reparo na placa lógica do meu MacBook que outra assistência de grande porte disse que não tinha conserto. Nota dez!"',
  },
  {
    id: '3',
    name: 'Ricardo Oliveira',
    role: 'Cliente - Galaxy S22 Ultra',
    company: 'TechSolutions LTDA',
    avatar: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%232dd4bf' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%23042f2e'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E",
    rating: 5,
    tag: 'MICRO SOLDA',
    content: '"Agilidade, precisão e total transparência. Acompanhar todo o progresso do reparo online pelo portal me deu muita segurança e tranquilidade. Indico sem ressalvas."',
  },
  {
    id: '4',
    name: 'Mariana Duarte',
    role: 'Diretora - Impressão 3D',
    company: 'BioTech Solutions',
    avatar: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fbbf24' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%23451a03'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E",
    rating: 5,
    tag: 'PROTOTIPAGEM CAD',
    content: '"Desenvolvemos peças complexas em CAD e o NØIRSON executou a modelagem e impressão em resina de altíssima fidelidade. Atendimento técnico cirúrgico."',
  },
  {
    id: '5',
    name: 'Felipe Albuquerque',
    role: 'Gestor de Automação',
    company: 'Indústria Metalúrgica Sul',
    avatar: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fb7185' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%234c0519'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E",
    rating: 5,
    tag: 'AUTOMAÇÃO INDUSTRIAL',
    content: '"Sincronização impecável com nossos prazos. O controle de laudos, ordens de serviço e faturamento centralizados na plataforma economizou horas de trabalho administrativo."',
  },
];

export default function TestimonialsSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [direction, setDirection] = useState(0); // -1 for left, 1 for right
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-play control loop
  useEffect(() => {
    if (isHovered) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      handleNext();
    }, 6000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [activeIndex, isHovered]);

  const handlePrev = () => {
    setDirection(-1);
    setActiveIndex((prev) => (prev === 0 ? EXTENDED_TESTIMONIALS.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setDirection(1);
    setActiveIndex((prev) => (prev === EXTENDED_TESTIMONIALS.length - 1 ? 0 : prev + 1));
  };

  const handleDotClick = (index: number) => {
    setDirection(index > activeIndex ? 1 : -1);
    setActiveIndex(index);
  };

  // Slide transition configurations
  const slideVariants = {
    enter: (dir: number) => ({
      x: dir > 0 ? 120 : -120,
      opacity: 0,
      scale: 0.95,
    }),
    center: {
      x: 0,
      opacity: 1,
      scale: 1,
      transition: {
        x: { type: 'spring' as const, stiffness: 280, damping: 28 },
        opacity: { duration: 0.35 },
        scale: { duration: 0.35 },
      },
    },
    exit: (dir: number) => ({
      x: dir > 0 ? -120 : 120,
      opacity: 0,
      scale: 0.95,
      transition: {
        x: { type: 'spring' as const, stiffness: 280, damping: 28 },
        opacity: { duration: 0.25 },
        scale: { duration: 0.25 },
      },
    }),
  };

  const activeTest = EXTENDED_TESTIMONIALS[activeIndex];

  return (
    <section className="py-28 bg-[#050505] border-t border-white/5 relative z-10 w-full overflow-hidden">
      
      {/* Decorative ambient blurred nodes */}
      <div className="absolute right-10 top-1/3 w-80 h-80 bg-white/[0.015] rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute -left-20 bottom-10 w-96 h-96 bg-white/[0.01] rounded-full blur-[120px] pointer-events-none"></div>

      <div className="max-w-[1440px] mx-auto px-6 md:px-12">
        
        {/* Section Heading */}
        <div className="text-center space-y-4 mb-16 md:mb-20">
          <span className="font-mono text-xs text-white/50 font-bold tracking-widest uppercase block flex items-center justify-center gap-2">
            <Sparkles size={12} className="text-white/60 animate-pulse" />
            // DEPOIMENTOS DE CLIENTES
          </span>
          <h2 className="font-display text-4xl md:text-6xl font-light uppercase text-white tracking-tight leading-none">
            FEEDBACK DOS <span className="font-bold">PARCEIROS</span>
          </h2>
          <p className="text-white/50 text-sm md:text-base max-w-2xl mx-auto font-light">
            Parcerias sólidas construídas com base na transparência técnica, compromisso absoluto e inovação operacional.
          </p>
        </div>

        {/* Carousel Container */}
        <div 
          className="relative max-w-4xl mx-auto"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {/* Main Card Slot */}
          <div className="min-h-[380px] md:min-h-[320px] flex items-center justify-center relative">
            <AnimatePresence initial={false} custom={direction} mode="wait">
              <motion.div
                key={activeIndex}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="glass-card w-full p-8 md:p-12 rounded-[32px] flex flex-col justify-between border border-white/10 hover:border-white/20 transition-colors duration-300 relative overflow-hidden"
              >
                {/* Diagonal Pinstripe subtle style */}
                <div className="absolute inset-0 opacity-[0.01] pointer-events-none bg-[linear-gradient(45deg,#fff_12%,transparent_12%,transparent_50%,#fff_50%,#fff_62%,transparent_62%,transparent)] bg-[length:12px_12px]"></div>

                {/* Left/Right Accent Line */}
                <div className="absolute top-0 left-12 right-12 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>

                {/* Top Quote Icon & Technical tag */}
                <div className="flex justify-between items-start gap-4 mb-8">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/40">
                      <Quote size={18} className="transform -scale-x-100" />
                    </div>
                    <span className="font-mono text-[10px] text-white/50 border border-white/10 bg-white/5 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">
                      {activeTest.tag}
                    </span>
                  </div>
                  
                  {/* Glowing Rating */}
                  <div className="flex gap-0.5 bg-white/5 px-3 py-1.5 rounded-full border border-white/15">
                    {Array.from({ length: activeTest.rating }).map((_, i) => (
                      <Star key={i} size={11} className="fill-warning-amber text-warning-amber animate-pulse" />
                    ))}
                  </div>
                </div>

                {/* Main Content */}
                <div className="text-left mb-8 relative z-10">
                  <p className="font-sans text-lg md:text-xl text-white/90 leading-relaxed font-light italic">
                    {activeTest.content}
                  </p>
                </div>

                {/* Bottom Profile Details Row */}
                <div className="border-t border-white/5 pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <img 
                        src={activeTest.avatar} 
                        alt={activeTest.name} 
                        className="w-12 h-12 rounded-full object-cover border border-white/15 shadow-md"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#10B981] border-2 border-[#0d0d0d] active-node-glow"></div>
                    </div>
                    <div className="text-left">
                      <h4 className="font-sans text-base font-bold text-white leading-tight">
                        {activeTest.name}
                      </h4>
                      <p className="text-xs text-white/40 mt-1 leading-none font-medium">
                        {activeTest.role} • <span className="font-mono text-[10px] text-white/50">{activeTest.company}</span>
                      </p>
                    </div>
                  </div>

                  {/* Tiny progress timer (glowing line inside the card footer) */}
                  <div className="w-24 h-1 bg-white/5 rounded-full overflow-hidden hidden sm:block">
                    <motion.div 
                      key={activeIndex}
                      initial={{ width: 0 }}
                      animate={{ width: isHovered ? '0%' : '100%' }}
                      transition={{ duration: isHovered ? 0 : 6, ease: 'linear' }}
                      className="h-full bg-white/30"
                    />
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center justify-between mt-8 relative z-20">
            {/* Nav Arrows */}
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrev}
                className="w-11 h-11 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20 text-neutral-400 hover:text-white flex items-center justify-center transition-all active:scale-95 cursor-pointer"
                aria-label="Depoimento anterior"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                onClick={handleNext}
                className="w-11 h-11 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20 text-neutral-400 hover:text-white flex items-center justify-center transition-all active:scale-95 cursor-pointer"
                aria-label="Próximo depoimento"
              >
                <ChevronRight size={18} />
              </button>
            </div>

            {/* Pagination Indicators / Dots */}
            <div className="flex items-center gap-2.5">
              {EXTENDED_TESTIMONIALS.map((_, index) => (
                <button
                  key={index}
                  onClick={() => handleDotClick(index)}
                  className="group relative p-1.5 focus:outline-none cursor-pointer"
                  aria-label={`Ir para slide ${index + 1}`}
                >
                  <div className={`h-1.5 rounded-full transition-all duration-300 ${
                    index === activeIndex 
                      ? 'w-6 bg-white' 
                      : 'w-1.5 bg-white/20 group-hover:bg-white/40'
                  }`} />
                </button>
              ))}
            </div>

            {/* Auto-play Status Badge */}
            <div className="text-[10px] font-mono text-white/30 tracking-widest hidden sm:block uppercase">
              {isHovered ? '// AUTO-PLAY PAUSADO' : '// AUTO-PLAY ATIVO'}
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
