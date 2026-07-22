import * as React from "react";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { cn } from "../lib/utils";
import { AppView } from "../types";
import { Smartphone, Phone, ArrowUp, Shield, Sparkles, Heart, Wrench, MessageCircle } from "lucide-react";
import { useSiteContent } from "../utils/siteContent";

// Register ScrollTrigger safely for React
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

// -------------------------------------------------------------------------
// 1. THEME-ADAPTIVE INLINE STYLES
// -------------------------------------------------------------------------
const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800;900&display=swap');

.cinematic-footer-wrapper {
  font-family: 'Plus Jakarta Sans', sans-serif;
  -webkit-font-smoothing: antialiased;
  
  /* Dynamic Variables using standard shadcn/tailwind tokens */
  --pill-bg-1: rgba(255, 255, 255, 0.03);
  --pill-bg-2: rgba(255, 255, 255, 0.01);
  --pill-shadow: rgba(0, 0, 0, 0.5);
  --pill-highlight: rgba(255, 255, 255, 0.1);
  --pill-inset-shadow: rgba(0, 0, 0, 0.8);
  --pill-border: rgba(255, 255, 255, 0.08);
  
  --pill-bg-1-hover: rgba(255, 255, 255, 0.08);
  --pill-bg-2-hover: rgba(255, 255, 255, 0.02);
  --pill-border-hover: rgba(255, 255, 255, 0.2);
  --pill-shadow-hover: rgba(0, 0, 0, 0.7);
  --pill-highlight-hover: rgba(255, 255, 255, 0.2);
}

@keyframes footer-breathe {
  0% { transform: translate(-50%, -50%) scale(1); opacity: 0.6; }
  100% { transform: translate(-50%, -50%) scale(1.1); opacity: 1; }
}

@keyframes footer-scroll-marquee {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}

@keyframes footer-heartbeat {
  0%, 100% { transform: scale(1); filter: drop-shadow(0 0 5px rgba(239, 68, 68, 0.5)); }
  15%, 45% { transform: scale(1.2); filter: drop-shadow(0 0 10px rgba(239, 68, 68, 0.8)); }
  30% { transform: scale(1); }
}

.animate-footer-breathe {
  animation: footer-breathe 8s ease-in-out infinite alternate;
}

.animate-footer-scroll-marquee {
  animation: footer-scroll-marquee 40s linear infinite;
}

.animate-footer-heartbeat {
  animation: footer-heartbeat 2s cubic-bezier(0.25, 1, 0.5, 1) infinite;
}

/* Theme-adaptive Grid Background */
.footer-bg-grid {
  background-size: 60px 60px;
  background-image: 
    linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
  mask-image: linear-gradient(to bottom, transparent, black 30%, black 70%, transparent);
  -webkit-mask-image: linear-gradient(to bottom, transparent, black 30%, black 70%, transparent);
}

/* Theme-adaptive Aurora Glow */
.footer-aurora {
  background: radial-gradient(
    circle at 50% 50%, 
    rgba(147, 51, 234, 0.15) 0%, 
    rgba(59, 130, 246, 0.15) 40%, 
    transparent 70%
  );
}

/* Glass Pill Theming */
.footer-glass-pill {
  background: linear-gradient(145deg, var(--pill-bg-1) 0%, var(--pill-bg-2) 100%);
  box-shadow: 
      0 10px 30px -10px var(--pill-shadow), 
      inset 0 1px 1px var(--pill-highlight), 
      inset 0 -1px 2px var(--pill-inset-shadow);
  border: 1px solid var(--pill-border);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.footer-glass-pill:hover {
  background: linear-gradient(145deg, var(--pill-bg-1-hover) 0%, var(--pill-bg-2-hover) 100%);
  border-color: var(--pill-border-hover);
  box-shadow: 
      0 20px 40px -10px var(--pill-shadow-hover), 
      inset 0 1px 1px var(--pill-highlight-hover);
  color: #ffffff;
}

/* Giant Background Text Masking */
.footer-giant-bg-text {
  font-size: 20vw;
  line-height: 0.75;
  font-weight: 900;
  letter-spacing: -0.05em;
  color: transparent;
  -webkit-text-stroke: 1px rgba(255, 255, 255, 0.05);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.1) 0%, transparent 60%);
  -webkit-background-clip: text;
  background-clip: text;
}

/* Metallic Text Glow */
.footer-text-glow {
  background: linear-gradient(180deg, #ffffff 0%, rgba(255, 255, 255, 0.4) 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  filter: drop-shadow(0px 0px 20px rgba(255, 255, 255, 0.15));
}
`;

// -------------------------------------------------------------------------
// 2. MAGNETIC BUTTON PRIMITIVE (Zero Dependency)
// -------------------------------------------------------------------------
export type MagneticButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & 
  React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    as?: React.ElementType;
  };

const MagneticButton = React.forwardRef<HTMLElement, MagneticButtonProps>(
  ({ className, children, as: Component = "button", ...props }, forwardedRef) => {
    const localRef = useRef<HTMLElement>(null);

    useEffect(() => {
      if (typeof window === "undefined") return;
      const element = localRef.current;
      if (!element) return;

      const ctx = gsap.context(() => {
        const handleMouseMove = (e: MouseEvent) => {
          const rect = element.getBoundingClientRect();
          const h = rect.width / 2;
          const w = rect.height / 2;
          const x = e.clientX - rect.left - h;
          const y = e.clientY - rect.top - w;

          gsap.to(element, {
            x: x * 0.4,
            y: y * 0.4,
            rotationX: -y * 0.15,
            rotationY: x * 0.15,
            scale: 1.05,
            ease: "power2.out",
            duration: 0.4,
          });
        };

        const handleMouseLeave = () => {
          gsap.to(element, {
            x: 0,
            y: 0,
            rotationX: 0,
            rotationY: 0,
            scale: 1,
            ease: "elastic.out(1, 0.3)",
            duration: 1.2,
          });
        };

        element.addEventListener("mousemove", handleMouseMove as any);
        element.addEventListener("mouseleave", handleMouseLeave);

        return () => {
          element.removeEventListener("mousemove", handleMouseMove as any);
          element.removeEventListener("mouseleave", handleMouseLeave);
        };
      }, element);

      return () => ctx.revert();
    }, []);

    return (
      <Component
        ref={(node: HTMLElement) => {
          (localRef as any).current = node;
          if (typeof forwardedRef === "function") forwardedRef(node);
          else if (forwardedRef) (forwardedRef as any).current = node;
        }}
        className={cn("cursor-pointer", className)}
        {...props}
      >
        {children}
      </Component>
    );
  }
);
MagneticButton.displayName = "MagneticButton";

// -------------------------------------------------------------------------
// 3. MAIN COMPONENT
// -------------------------------------------------------------------------
const MarqueeItem = () => (
  <div className="flex items-center space-x-12 px-6">
    <span>Calibração RBC & Laboratorial</span> <span className="text-neutral-500">✦</span>
    <span>Rastreabilidade Inmetro</span> <span className="text-neutral-500">✦</span>
    <span>Orçamentos Técnicos Instantâneos</span> <span className="text-neutral-500">✦</span>
    <span>Suporte Especializado 24h</span> <span className="text-neutral-500">✦</span>
    <span>Laudos Digitais de Conformidade</span> <span className="text-neutral-500">✦</span>
  </div>
);

interface FooterProps {
  onViewChange?: (view: AppView) => void;
  onOpenRequest?: () => void;
  onOpenContact?: () => void;
}

export default function Footer({ onViewChange, onOpenRequest, onOpenContact }: FooterProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const giantTextRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const linksRef = useRef<HTMLDivElement>(null);
  const [showContactPreview, setShowContactPreview] = React.useState(false);
  const siteContent = useSiteContent();
  const whatsapp = siteContent['contact_whatsapp'] || '';
  const instagram = siteContent['contact_instagram'] || '';
  const email = siteContent['contact_email'] || '';
  const qrCode = siteContent['contact_qr_code'] || '';

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!wrapperRef.current) return;

    // React strict mode compatible GSAP context cleanup
    const ctx = gsap.context(() => {
      // Background Parallax
      gsap.fromTo(
        giantTextRef.current,
        { y: "10vh", scale: 0.8, opacity: 0 },
        {
          y: "0vh",
          scale: 1,
          opacity: 1,
          ease: "power1.out",
          scrollTrigger: {
            trigger: wrapperRef.current,
            start: "top 80%",
            end: "bottom bottom",
            scrub: 1,
          },
        }
      );

      // Staggered Content Reveal
      gsap.fromTo(
        [headingRef.current, linksRef.current],
        { y: 50, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.15,
          ease: "power3.out",
          scrollTrigger: {
            trigger: wrapperRef.current,
            start: "top 40%",
            end: "bottom bottom",
            scrub: 1,
          },
        }
      );
    }, wrapperRef);

    return () => ctx.revert();
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: STYLES }} />
      
      {/* 
        The "Curtain Reveal" Wrapper:
        It sits in standard flow. Because it has clip-path, its contents
        are ONLY visible within its bounding box. 
      */}
      <div
        ref={wrapperRef}
        className="relative h-screen w-full"
        style={{ clipPath: "polygon(0% 0, 100% 0%, 100% 100%, 0 100%)" }}
      >
        {/* The actual footer stays fixed to the viewport underneath everything */}
        <footer className="fixed bottom-0 left-0 flex h-screen w-full flex-col justify-between overflow-hidden bg-[#030303] text-white cinematic-footer-wrapper">
          
          {/* Ambient Light & Grid Background */}
          <div className="footer-aurora absolute left-1/2 top-1/2 h-[60vh] w-[80vw] -translate-x-1/2 -translate-y-1/2 animate-footer-breathe rounded-[50%] blur-[80px] pointer-events-none z-0" />
          <div className="footer-bg-grid absolute inset-0 z-0 pointer-events-none" />

          {/* Giant background text */}
          <div
            ref={giantTextRef}
            className="footer-giant-bg-text absolute -bottom-[2vh] left-1/2 -translate-x-1/2 whitespace-nowrap z-0 pointer-events-none select-none uppercase tracking-tighter"
          >
            NØIRSON
          </div>

          {/* 1. Diagonal Sleek Marquee (Top of footer) */}
          <div className="absolute top-12 left-0 w-full overflow-hidden border-y border-neutral-900 bg-black/60 backdrop-blur-md py-4 z-10 -rotate-2 scale-110 shadow-2xl">
            <div className="flex w-max animate-footer-scroll-marquee text-xs md:text-sm font-bold tracking-[0.3em] text-neutral-400 uppercase">
              <MarqueeItem />
              <MarqueeItem />
            </div>
          </div>

          {/* 2. Main Center Content */}
          <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 mt-20 w-full max-w-5xl mx-auto">
            <div className="space-y-4 mb-12 text-center">
              <span className="font-mono text-xs text-white/50 font-bold tracking-[0.3em] uppercase block">// CONTATO & SUPORTE</span>
              <h2
                ref={headingRef}
                className="font-display text-4xl md:text-6xl font-light uppercase text-white tracking-tight leading-none text-center max-w-3xl mx-auto"
              >
                Pronto para organizar seus <br className="hidden md:block" />
                <span className="font-bold">serviços técnicos?</span>
              </h2>
            </div>

            {/* Interactive Magnetic Pills Layout */}
            <div ref={linksRef} className="flex flex-col items-center gap-6 w-full">
              {/* Unified Pill Container */}
              <div className="flex flex-wrap items-center justify-center gap-2 bg-white/5 border border-white/10 p-1.5 rounded-3xl md:rounded-full backdrop-blur-xl relative">
                <MagneticButton 
                  as="button" 
                  onClick={onOpenRequest} 
                  className="px-6 md:px-8 py-3 md:py-4 rounded-full text-white font-bold text-xs md:text-sm flex items-center gap-2.5 group hover:bg-white/5 transition-colors"
                >
                  <Wrench className="w-4 h-4 md:w-5 md:h-5 text-white/50 group-hover:text-white transition-colors" />
                  Solicitar Serviço
                </MagneticButton>

                <div className="hidden md:block w-[1px] h-6 bg-white/15 shrink-0" />

                <MagneticButton 
                  as="button" 
                  onClick={() => onViewChange?.('portal')} 
                  className="px-6 md:px-8 py-3 md:py-4 rounded-full text-white font-bold text-xs md:text-sm flex items-center gap-2.5 group hover:bg-white/5 transition-colors"
                >
                  <Smartphone className="w-4 h-4 md:w-5 md:h-5 text-white/50 group-hover:text-white transition-colors" />
                  Área do Cliente
                </MagneticButton>
                
                <div className="hidden md:block w-[1px] h-6 bg-white/15 shrink-0" />

                <div 
                  className="relative"
                  onMouseEnter={() => setShowContactPreview(true)}
                  onMouseLeave={() => setShowContactPreview(false)}
                >
                  <MagneticButton 
                    as="button" 
                    onClick={() => onOpenContact?.()} 
                    className="px-6 md:px-8 py-3 md:py-4 rounded-full text-white font-bold text-xs md:text-sm flex items-center gap-2.5 group hover:bg-white/5 transition-colors"
                  >
                    <Phone className="w-4 h-4 md:w-5 md:h-5 text-white/50 group-hover:text-white transition-colors" />
                    Fale Conosco
                  </MagneticButton>

                  {/* Floating preview window */}
                  <div className={cn(
                    "absolute bottom-full left-1/2 -translate-x-1/2 mb-4 w-72 scale-95 opacity-0 pointer-events-none transition-all duration-300 origin-bottom z-50",
                    showContactPreview && "scale-100 opacity-100 pointer-events-auto"
                  )}>
                    <div className="bg-[#0b0b0d] border border-white/10 p-5 rounded-2xl shadow-[0_15px_50px_-15px_rgba(0,0,0,0.9)] backdrop-blur-xl relative">
                      {/* Triangle pointer */}
                      <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1.5 w-3 h-3 bg-[#0b0b0d] border-r border-b border-white/10 rotate-45"></div>
                      
                      <h4 className="text-[10px] font-mono font-black uppercase text-neutral-400 tracking-wider mb-3 pb-1.5 border-b border-white/5 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-white/50" />
                        Canais Oficiais
                      </h4>
                      
                      <div className="space-y-3">
                        {whatsapp && (
                          <a 
                            href={`https://wa.me/${whatsapp.replace(/\D/g, '')}`}
                            target="_blank" 
                            rel="noreferrer"
                            className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/5 hover:border-white/10 transition-colors group/link text-left"
                          >
                            <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-white/60 group-hover/link:text-white shrink-0">
                              <MessageCircle className="w-4 h-4" />
                            </div>
                            <div>
                              <span className="text-[9px] text-neutral-500 font-mono block uppercase tracking-wider">WhatsApp</span>
                              <span className="text-xs font-bold text-neutral-200 group-hover/link:text-white transition-colors">{whatsapp}</span>
                            </div>
                          </a>
                        )}

                        {instagram && (
                          <a 
                            href={`https://instagram.com/${instagram.replace('@', '')}`}
                            target="_blank" 
                            rel="noreferrer"
                            className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/5 hover:border-white/10 transition-colors group/link text-left"
                          >
                            <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-white/60 group-hover/link:text-white shrink-0">
                              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                              </svg>
                            </div>
                            <div>
                              <span className="text-[9px] text-neutral-500 font-mono block uppercase tracking-wider">Instagram</span>
                              <span className="text-xs font-bold text-neutral-200 group-hover/link:text-white transition-colors">{instagram}</span>
                            </div>
                          </a>
                        )}

                        {!whatsapp && !instagram && (
                          <p className="text-[10px] text-neutral-500 font-mono text-center py-2">
                            Nenhum canal de contato disponível no momento.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Bottom Bar / Credits */}
          <div className="relative z-20 w-full pb-8 px-6 md:px-12 flex items-center justify-center">
            {/* Back to top */}
            <MagneticButton
              as="button"
              onClick={scrollToTop}
              className="w-12 h-12 rounded-full footer-glass-pill flex items-center justify-center text-neutral-400 hover:text-white group"
            >
              <ArrowUp className="w-5 h-5 transform group-hover:-translate-y-1.5 transition-transform duration-300" />
            </MagneticButton>

          </div>
        </footer>
      </div>
    </>
  );
}
