import { AppView } from '../types';
import PublicLayout from '../layouts/PublicLayout';
import LandingPage from '../pages/LandingPage';
import ClientPortal from '../pages/ClientPortal';
import Dashboard from '../pages/Dashboard';
import AdminSupportCenter from '../pages/AdminSupportCenter';
import ConsultaPublica from '../pages/ConsultaPublica';
import AuthPage from '../pages/AuthPage';
import { ProtectedRoute, GuestRoute, AdminRoute } from '../components/guards';
import ErrorScreen from '../components/ErrorScreen';

interface AppRouterProps {
  currentView: AppView;
  onViewChange: (view: AppView) => void;
}

export default function AppRouter({ currentView, onViewChange }: AppRouterProps) {
  
  // Render views based on route configuration
  switch (currentView) {
    case 'landing':
      return (
        <PublicLayout currentView={currentView} onViewChange={onViewChange}>
          <LandingPage onViewChange={onViewChange} />
        </PublicLayout>
      );
      
    case 'consulta':
      // Has its own custom interactive navigation header/back button inside
      return <ConsultaPublica onViewChange={onViewChange} />;
      
    case 'portal':
      return (
        <ProtectedRoute onViewChange={onViewChange}>
          <ClientPortal onViewChange={onViewChange} />
        </ProtectedRoute>
      );
      
    case 'dashboard':
      return (
        <AdminRoute onViewChange={onViewChange}>
          <Dashboard currentView={currentView} onViewChange={onViewChange} />
        </AdminRoute>
      );

    case 'adminSupport':
      return (
        <AdminRoute onViewChange={onViewChange}>
          <AdminSupportCenter onViewChange={onViewChange} />
        </AdminRoute>
      );

    case 'auth':
      return (
        <GuestRoute onViewChange={onViewChange}>
          <AuthPage onViewChange={onViewChange} />
        </GuestRoute>
      );

    case 'about':
      return (
        <PublicLayout currentView={currentView} onViewChange={onViewChange}>
          <div className="max-w-[1440px] mx-auto px-6 py-24 flex flex-col items-center text-center space-y-6">
            <span className="font-mono text-xs uppercase tracking-widest text-primary bg-primary/10 px-3 py-1 rounded-full font-bold">
              Sprint 00 • Planejado
            </span>
            <h1 className="text-3xl md:text-4xl font-sans font-extrabold text-white tracking-tight">
              Quem Somos
            </h1>
            <p className="text-on-surface-variant max-w-xl text-sm leading-relaxed">
              Estrutura de página institucional preparada para as próximas sprints. A história da NØIRSON, certificações laboratoriais e valores de conformidade técnica serão apresentados aqui.
            </p>
            <button 
              onClick={() => onViewChange('landing')}
              className="mt-4 bg-primary text-on-primary hover:brightness-110 font-mono text-xs uppercase font-bold py-3 px-6 rounded-lg transition-all cursor-pointer"
            >
              Voltar ao Início
            </button>
          </div>
        </PublicLayout>
      );

    case 'services':
      return (
        <PublicLayout currentView={currentView} onViewChange={onViewChange}>
          <div className="max-w-[1440px] mx-auto px-6 py-24 flex flex-col items-center text-center space-y-6">
            <span className="font-mono text-xs uppercase tracking-widest text-primary bg-primary/10 px-3 py-1 rounded-full font-bold">
              Sprint 00 • Planejado
            </span>
            <h1 className="text-3xl md:text-4xl font-sans font-extrabold text-white tracking-tight">
              Serviços & Calibração
            </h1>
            <p className="text-on-surface-variant max-w-xl text-sm leading-relaxed">
              Catálogo expandido de calibração laboratorial RBC, manutenções industriais e automações de processos. Estrutura pronta para a listagem interativa de serviços.
            </p>
            <button 
              onClick={() => onViewChange('landing')}
              className="mt-4 bg-primary text-on-primary hover:brightness-110 font-mono text-xs uppercase font-bold py-3 px-6 rounded-lg transition-all cursor-pointer"
            >
              Voltar ao Início
            </button>
          </div>
        </PublicLayout>
      );

    case 'contact':
      return (
        <PublicLayout currentView={currentView} onViewChange={onViewChange}>
          <div className="max-w-[1440px] mx-auto px-6 py-24 flex flex-col items-center text-center space-y-6">
            <span className="font-mono text-xs uppercase tracking-widest text-primary bg-primary/10 px-3 py-1 rounded-full font-bold">
              Sprint 00 • Planejado
            </span>
            <h1 className="text-3xl md:text-4xl font-sans font-extrabold text-white tracking-tight">
              Fale Conosco
            </h1>
            <p className="text-on-surface-variant max-w-xl text-sm leading-relaxed">
              Canal de comunicação comercial com formulário de solicitação de orçamentos, números de contato e localização das nossas centrais de atendimento técnico.
            </p>
            <button 
              onClick={() => onViewChange('landing')}
              className="mt-4 bg-primary text-on-primary hover:brightness-110 font-mono text-xs uppercase font-bold py-3 px-6 rounded-lg transition-all cursor-pointer"
            >
              Voltar ao Início
            </button>
          </div>
        </PublicLayout>
      );

    default:
      return (
        <ErrorScreen 
          code="404" 
          title="Página não encontrada" 
          message="A página que você procura não existe ou foi movida para outro lugar." 
          onBack={() => onViewChange('landing')} 
        />
      );
  }
}
