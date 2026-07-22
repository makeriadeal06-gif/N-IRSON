import React, { ReactNode, useState } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ContactModal from '../components/ContactModal';
import { AppView } from '../types';
import { AnimatePresence } from 'motion/react';
import { useToast } from '../hooks/useToast';
import ServiceRequestModal from '../components/ServiceRequestModal';

interface PublicLayoutProps {
  children: ReactNode;
  currentView: AppView;
  onViewChange: (view: AppView) => void;
}

export default function PublicLayout({ children, currentView, onViewChange }: PublicLayoutProps) {
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [initialSpecialty, setInitialSpecialty] = useState<string | undefined>(undefined);
  const { addToast } = useToast();

  const onOpenRequest = (specialty?: string) => {
    setInitialSpecialty(typeof specialty === 'string' ? specialty : undefined);
    setIsRequestModalOpen(true);
  };

  return (
    <div className="flex flex-col min-h-screen bg-bg-deep text-on-surface font-sans antialiased selection:bg-primary/20 selection:text-primary">
      {/* Header / Navbar */}
      <Navbar currentView={currentView} onViewChange={onViewChange} />
      
      {/* Content Area */}
      <main className={`flex-grow flex flex-col w-full ${currentView === 'landing' ? '' : 'pt-20'}`}>
        {React.Children.map(children, child => {
          if (React.isValidElement(child)) {
            return React.cloneElement(child as any, { onOpenRequest });
          }
          return child;
        })}
      </main>

      {/* Footer */}
      <Footer onViewChange={onViewChange} onOpenRequest={onOpenRequest} onOpenContact={() => setIsContactModalOpen(true)} />

      <AnimatePresence>
        {isRequestModalOpen && (
          <ServiceRequestModal
            isOpen={isRequestModalOpen}
            onClose={() => setIsRequestModalOpen(false)}
            onViewChange={onViewChange}
            addToast={addToast}
            initialSpecialty={initialSpecialty}
          />
        )}
      </AnimatePresence>

      <ContactModal open={isContactModalOpen} onClose={() => setIsContactModalOpen(false)} />
    </div>
  );
}
