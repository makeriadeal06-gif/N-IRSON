import React from 'react';

interface TechCircuitProps {
  variant?: 'simple' | 'complex' | 'notched' | 'grid';
  className?: string;
}

export default function TechCircuit({ variant = 'simple', className = '' }: TechCircuitProps) {
  if (variant === 'simple') {
    return (
      <div className={`w-full text-white/5 mt-4 select-none pointer-events-none flex items-center gap-1.5 ${className}`}>
        <div className="w-1.5 h-1.5 rounded-full border border-current shrink-0"></div>
        <div className="h-px flex-grow bg-gradient-to-r from-current to-transparent"></div>
        <div className="flex gap-0.5 text-[7px] font-mono tracking-widest scale-95 shrink-0 opacity-40">
          <span>01</span>
          <span>//</span>
          <span>Ø</span>
        </div>
      </div>
    );
  }

  if (variant === 'notched') {
    return (
      <div className={`w-full text-white/10 mt-5 select-none pointer-events-none ${className}`}>
        <svg viewBox="0 0 300 16" className="w-full h-4 text-current fill-none stroke-current" strokeWidth="1">
          <path d="M 0,8 L 60,8 L 70,14 L 170,14 L 180,8 L 300,8" />
          <line x1="80" y1="11" x2="90" y2="11" strokeWidth="2" />
          <line x1="95" y1="11" x2="105" y2="11" strokeWidth="2" />
          <line x1="110" y1="11" x2="120" y2="11" strokeWidth="2" />
          <line x1="125" y1="11" x2="135" y2="11" strokeWidth="2" />
          <line x1="140" y1="11" x2="150" y2="11" strokeWidth="2" />
          <circle cx="4" cy="8" r="2" className="fill-current" />
          <circle cx="296" cy="8" r="2" className="fill-current" />
        </svg>
      </div>
    );
  }

  if (variant === 'complex') {
    return (
      <div className={`w-full text-white/10 mt-4 select-none pointer-events-none ${className}`}>
        <svg viewBox="0 0 400 24" className="w-full h-6 text-current fill-none stroke-current" strokeWidth="1">
          <path d="M 0,12 L 120,12 L 130,20 L 270,20 L 280,12 L 400,12" />
          <path d="M 140,8 L 150,4 L 250,4 L 260,8" opacity="0.5" />
          <circle cx="150" cy="4" r="1.5" className="fill-current" />
          <circle cx="250" cy="4" r="1.5" className="fill-current" />
          <line x1="160" y1="16" x2="175" y2="16" strokeWidth="2" />
          <line x1="185" y1="16" x2="200" y2="16" strokeWidth="2" />
          <line x1="210" y1="16" x2="225" y2="16" strokeWidth="2" />
          <line x1="235" y1="16" x2="240" y2="16" strokeWidth="2" />
          <circle cx="6" cy="12" r="2" className="fill-current" />
          <circle cx="394" cy="12" r="2" className="fill-current" />
        </svg>
      </div>
    );
  }

  // default grid decorative lines
  return (
    <div className={`flex gap-1 py-1 ${className}`}>
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="w-3 h-1 bg-current opacity-10 rounded-[1px]"></div>
      ))}
    </div>
  );
}
