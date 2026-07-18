import { Infinity, ArrowLeft } from 'lucide-react';

interface ErrorScreenProps {
  code?: string;
  title?: string;
  message?: string;
  onBack?: () => void;
}

export default function ErrorScreen({
  code = '404',
  title = 'Página não encontrada',
  message = 'A página que você procura não existe ou foi movida para outro lugar.',
  onBack
}: ErrorScreenProps) {
  const handleBackToBeginning = () => {
    if (onBack) {
      onBack();
    } else {
      window.location.href = '/';
    }
  };

  return (
    <div className="min-h-screen bg-[#050506] text-white flex flex-col justify-center items-center p-4 sm:p-6 md:p-8 select-none font-sans relative overflow-hidden">
      {/* Subtle Background Radial Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-white/[0.01] rounded-full blur-[120px] pointer-events-none"></div>

      {/* Top Margin Label */}
      <div className="w-full max-w-sm text-left mb-2.5 text-[10px] font-mono tracking-widest text-neutral-500 uppercase font-bold">
        14 • {code === '404' ? '404 / NOT FOUND' : 'ERRO DE PROCESSAMENTO'}
      </div>

      {/* Main Glassmorphic Card */}
      <div className="w-full max-w-sm bg-[#0b0b0d]/90 border border-neutral-900/60 p-8 sm:p-10 rounded-3xl flex flex-col items-center text-center relative overflow-hidden shadow-[0_24px_48px_-12px_rgba(0,0,0,0.8)]">
        {/* Fine Diagonal Pinstripes Overlay to replicate high-tech glass card texture */}
        <div className="absolute inset-0 opacity-[0.02] pointer-events-none bg-[linear-gradient(45deg,#fff_12%,transparent_12%,transparent_50%,#fff_50%,#fff_62%,transparent_62%,transparent)] bg-[length:12px_12px]"></div>

        {/* Huge display text */}
        <h1 className="text-8xl sm:text-9xl font-sans font-black tracking-tighter text-white leading-none opacity-95 my-6 select-none select-none">
          {code}
        </h1>

        {/* Title */}
        <h2 className="text-lg font-sans font-extrabold text-white tracking-tight leading-tight uppercase">
          {title}
        </h2>

        {/* Subtitle */}
        <p className="text-xs text-neutral-500 font-sans leading-relaxed mt-2.5 max-w-[260px]">
          {message}
        </p>

        {/* Voltar para o início Button */}
        <button
          onClick={handleBackToBeginning}
          className="mt-8 bg-white text-black hover:bg-neutral-200 transition-all font-sans font-bold text-[11px] uppercase tracking-wider py-2.5 px-6 rounded-xl shadow-md cursor-pointer flex items-center justify-center gap-1.5"
        >
          <span>Voltar para o início</span>
        </button>

        {/* Curved bottom with Infinity badge at the very bottom */}
        <div className="w-full h-10 overflow-visible pointer-events-none select-none relative mt-10">
          {/* Curved path svg */}
          <svg 
            className="absolute bottom-[-40px] left-[-32px] right-[-32px] w-[calc(100%+64px)] h-12 text-[#050506] stroke-neutral-900 fill-current" 
            viewBox="0 0 100 20" 
            preserveAspectRatio="none" 
            style={{ vectorEffect: 'non-scaling-stroke', strokeWidth: '1px' }}
          >
            <path d="M 0 0 L 38 0 C 43 0 45 15 50 15 C 55 15 57 0 62 0 L 100 0 L 100 20 L 0 20 Z" />
          </svg>

          {/* Central badge */}
          <div className="absolute -bottom-[32px] left-1/2 -translate-x-1/2 flex items-center justify-center pointer-events-auto">
            <div className="w-10 h-10 rounded-full border border-neutral-850 bg-neutral-950 flex items-center justify-center shadow-2xl transition-transform duration-300 hover:scale-110">
              <Infinity size={18} className="text-neutral-400 hover:text-white transition-colors" />
            </div>
          </div>
        </div>
      </div>

      {/* Footer Branding Card below */}
      <div className="w-full max-w-sm bg-[#0b0b0d]/90 border border-neutral-900/60 p-5 sm:p-6 rounded-2xl mt-4 flex items-center justify-between text-left relative overflow-hidden shadow-xl">
        <div className="space-y-0.5">
          <p className="text-[10px] font-sans font-bold text-neutral-500 uppercase tracking-wider">
            © 2026 NØIRSON.
          </p>
          <p className="text-[9px] font-mono text-neutral-600 uppercase tracking-widest font-bold">
            Todos os direitos reservados.
          </p>
        </div>
        <div className="text-neutral-700">
          <Infinity size={20} />
        </div>
      </div>
    </div>
  );
}
