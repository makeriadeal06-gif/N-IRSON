import { useState, useEffect } from 'react';
import { AppView } from './types';
import { AppProviders } from './contexts';
import AppRouter from './routes/AppRouter';
import ErrorBoundary from './components/ErrorBoundary';
import { migrateOrdersToProjects } from './utils/migrateProjects';

export default function App() {
  const [currentView, setCurrentView] = useState<AppView>(() => {
    return window.location.pathname === '/admin/central-atendimento' ? 'adminSupport' : 'landing';
  });

  // Run the data migration for orders without projects
  useEffect(() => {
    migrateOrdersToProjects()
      .then(res => {
        if (res.migratedOrders > 0) {
          console.info(`[App Init] Migração bem-sucedida. ${res.migratedOrders} ordens vinculadas a novos projetos.`);
        }
      })
      .catch(err => {
        console.error('[App Init] Erro durante a migração de inicialização:', err);
      });
  }, []);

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
