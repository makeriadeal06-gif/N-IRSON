import { Infinity } from 'lucide-react';

interface InfinityFooterProps {
  bgClass?: string;
  borderColorClass?: string;
}

export default function InfinityFooter({ bgClass = 'text-[#0a0a0a]', borderColorClass = 'stroke-neutral-800' }: InfinityFooterProps) {
  return (
    <div className="absolute bottom-0 left-0 right-0 h-10 overflow-visible pointer-events-none z-10 select-none">
      <div className="relative w-full h-full">
        {/* Curved bottom plate with subtle border */}
        <svg 
          className={`absolute bottom-0 w-full h-10 ${bgClass} ${borderColorClass} fill-current`} 
          viewBox="0 0 100 20" 
          preserveAspectRatio="none" 
          style={{ vectorEffect: 'non-scaling-stroke', strokeWidth: '1px' }}
        >
          <path d="M 0 0 L 38 0 C 43 0 45 15 50 15 C 55 15 57 0 62 0 L 100 0 L 100 20 L 0 20 Z" />
        </svg>

        {/* Central badge */}
        <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 flex items-center justify-center pointer-events-auto">
          <div className="w-10 h-10 rounded-full border border-white bg-[#050505] flex items-center justify-center shadow-lg transition-transform duration-300 hover:scale-110">
            <Infinity size={18} className="text-white" />
          </div>
        </div>
      </div>
    </div>
  );
}
