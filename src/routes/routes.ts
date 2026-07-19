import { AppView } from '../types';

export interface RouteConfig {
  path: string;
  view: AppView;
  label: string;
  layout: 'public' | 'client' | 'admin' | 'none';
  rolesAllowed?: ('admin' | 'client' | 'coordinator' | 'technician')[];
  isPublic: boolean;
}

export const APP_ROUTES: RouteConfig[] = [
  {
    path: '/',
    view: 'landing',
    label: 'Início',
    layout: 'public',
    isPublic: true
  },
  {
    path: '/consulta-publica',
    view: 'consulta',
    label: 'Consulta Pública',
    layout: 'public',
    isPublic: true
  },
  {
    path: '/quem-somos',
    view: 'about',
    label: 'Quem Somos',
    layout: 'public',
    isPublic: true
  },
  {
    path: '/servicos',
    view: 'services',
    label: 'Nossos Serviços',
    layout: 'public',
    isPublic: true
  },
  {
    path: '/contato',
    view: 'contact',
    label: 'Contato',
    layout: 'public',
    isPublic: true
  },
  {
    path: '/area-do-cliente',
    view: 'portal',
    label: 'Área do Cliente',
    layout: 'client',
    rolesAllowed: ['client', 'admin'],
    isPublic: false
  },
  {
    path: '/admin',
    view: 'dashboard',
    label: 'Painel Admin',
    layout: 'admin',
    rolesAllowed: ['admin', 'coordinator'],
    isPublic: false
  },
  {
    path: '/admin/central-atendimento',
    view: 'adminSupport',
    label: 'Central de Atendimento Admin',
    layout: 'admin',
    rolesAllowed: ['admin'],
    isPublic: false
  }
];
