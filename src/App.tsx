import { useState, useEffect } from 'react';
import { AppView } from './types';
import { AppProviders } from './contexts';
import AppRouter from './routes/AppRouter';
import ErrorBoundary from './components/ErrorBoundary';

export default function App() {
  const [currentView, setCurrentView] = useState<AppView>(() => {
    return window.location.pathname === '/admin/central-atendimento' ? 'adminSupport' : 'landing';
  });

  // Smooth scroll back to top when switching main views/routes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentView]);

  const handleViewChange = (view: AppView) => {
    setCurrentView(view);
  };

  return (
    <ErrorBoundary>
      <AppProviders>
        <AppRouter currentView={currentView} onViewChange={handleViewChange} />
      </AppProviders>
    </ErrorBoundary>
  );
}
