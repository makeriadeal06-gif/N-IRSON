/**
 * Global Application Constants
 */

export const COMPANY_INFO = {
  name: 'NØIRSON',
  legalName: 'NØIRSON Engenharia e Serviços Laboratoriais Ltda',
  cnpj: '33.910.482/0001-90',
  address: 'Av. Industrial, 450 - Distrito Industrial, Salvador - BA',
  phone: '(71) 3302-8800',
  email: 'operacoes@noirson.com.br',
  workingHours: 'Segunda a Sexta, 08h às 18h'
};

export const SERVICE_ORDER_STATUS_MAP = {
  execucao: {
    label: 'Em Execução',
    color: 'text-white border-white/20 bg-white/5',
    pillClass: 'bg-white/10 text-white border-white/20'
  },
  analise: {
    label: 'Em Análise',
    color: 'text-neutral-400 border-neutral-800 bg-neutral-900/40',
    pillClass: 'bg-neutral-800/40 text-neutral-300 border-neutral-850'
  },
  concluido: {
    label: 'Concluído',
    color: 'text-white border-white/30 bg-white/10',
    pillClass: 'bg-white/15 text-white border-white/30'
  },
  impedido: {
    label: 'Impedido',
    color: 'text-neutral-500 border-neutral-900 bg-neutral-900/10',
    pillClass: 'bg-neutral-900/50 text-neutral-400 border-neutral-950'
  },
  aguardando_pagamento: {
    label: 'Aguardando Pagamento',
    color: 'text-neutral-300 border-neutral-850 bg-neutral-900/50',
    pillClass: 'bg-neutral-850 text-neutral-200 border-neutral-800'
  }
};

export const SUPPORT_LINKS = {
  terms: '#',
  security: '#',
  directSupport: '#',
  helpdesk: '#'
};
