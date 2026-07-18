import { PARTNERS } from '../utils/mockData';

export default function PartnersSection() {
  return (
    <section className="py-16 bg-surface-container-low border-t border-b border-white/5 w-full">
      <div className="max-w-[1440px] mx-auto px-6 md:px-10 space-y-8">
        
        {/* Lighter Section Title */}
        <div className="text-center">
          <p className="font-mono text-[10px] md:text-xs text-on-surface-variant uppercase tracking-widest font-semibold">
            Grandes parceiros & clientes que confiam em nosso rigor técnico
          </p>
        </div>

        {/* Logos Container */}
        <div className="flex flex-wrap items-center justify-center gap-12 md:gap-16 lg:gap-24 opacity-60">
          {PARTNERS.map((partner) => (
            <div 
              key={partner.name}
              className="h-10 flex items-center justify-center grayscale hover:grayscale-0 hover:opacity-100 transition-all duration-300 pointer-events-auto"
              title={partner.name}
            >
              <img 
                src={partner.logo} 
                alt={partner.name} 
                className="max-h-8 md:max-h-10 object-contain max-w-[130px]"
                referrerPolicy="no-referrer"
              />
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
