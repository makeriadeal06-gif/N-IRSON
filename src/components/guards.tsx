import { ReactNode, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { AppView, UserRole } from '../types';

interface GuardProps {
  children: ReactNode;
  onViewChange: (view: AppView) => void;
}

export function ProtectedRoute({ children, onViewChange }: GuardProps) {
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && !user) {
      onViewChange('auth');
    }
  }, [user, isLoading, onViewChange]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-bg-deep flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-xs font-mono uppercase tracking-widest text-on-surface-variant">Carregando...</p>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return <>{children}</>;
}

export function GuestRoute({ children, onViewChange }: GuardProps) {
  const { user, isLoading, role } = useAuth();

  useEffect(() => {
    if (!isLoading && user) {
      if (role === 'admin' || role === 'manager' || role === 'technician') {
        onViewChange('dashboard');
      } else {
        onViewChange('portal');
      }
    }
  }, [user, isLoading, role, onViewChange]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-bg-deep flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-xs font-mono uppercase tracking-widest text-on-surface-variant">Carregando...</p>
      </div>
    );
  }

  if (user) {
    return null;
  }

  return <>{children}</>;
}

interface RoleGuardProps extends GuardProps {
  allowedRoles: UserRole[];
  fallbackView?: AppView;
}

export function RoleGuard({ children, onViewChange, allowedRoles, fallbackView = 'landing' }: RoleGuardProps) {
  const { user, role, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && (!user || !role || !allowedRoles.includes(role))) {
      onViewChange(fallbackView);
    }
  }, [user, role, isLoading, allowedRoles, onViewChange, fallbackView]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-bg-deep flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-xs font-mono uppercase tracking-widest text-on-surface-variant">Carregando...</p>
      </div>
    );
  }

  if (!user || !role || !allowedRoles.includes(role)) {
    return (
      <div className="min-h-screen bg-bg-deep flex flex-col items-center justify-center text-center p-6">
        <h2 className="text-xl font-bold text-red-500 mb-2">Acesso Negado</h2>
        <p className="text-on-surface-variant text-sm mb-4">Você não possui permissão para acessar esta área.</p>
        <button 
          onClick={() => onViewChange(fallbackView)}
          className="bg-primary text-on-primary px-4 py-2 rounded-lg font-mono text-xs uppercase cursor-pointer"
        >
          Voltar
        </button>
      </div>
    );
  }

  return <>{children}</>;
}

export function AdminRoute({ children, onViewChange }: GuardProps) {
  return (
    <RoleGuard onViewChange={onViewChange} allowedRoles={['admin', 'manager']}>
      {children}
    </RoleGuard>
  );
}

export function ClientRoute({ children, onViewChange }: GuardProps) {
  return (
    <RoleGuard onViewChange={onViewChange} allowedRoles={['client']}>
      {children}
    </RoleGuard>
  );
}
