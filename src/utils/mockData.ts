import { Specialty, ServiceOrder, Testimonial, TimelineActivity } from '../types';

export const PARTNERS = [
  { name: 'Apple Authorized Service', logo: 'https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?auto=format&fit=crop&w=100&q=80' },
  { name: 'Samsung Care', logo: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?auto=format&fit=crop&w=100&q=80' },
  { name: 'Dell Technologies', logo: 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=100&q=80' },
  { name: 'Intel Partner', logo: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=100&q=80' },
  { name: 'Xiaomi Services', logo: 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=100&q=80' },
];

export const SPECIALTIES: Specialty[] = [
  {
    id: 'telas',
    icon: 'smartphone',
    title: 'Troca de Telas',
    description: 'Substituição de displays OLED e LCD de alta fidelidade para smartphones e tablets.',
  },
  {
    id: 'baterias',
    icon: 'battery-charging',
    title: 'Troca de Bateria',
    description: 'Substituição de baterias de Lítio com homologação técnica e garantia de saúde.',
  },
  {
    id: 'solda',
    icon: 'cpu',
    title: 'Micro Solda em Placas',
    description: 'Reparos avançados em circuitos integrados, conectores de carga e reballing de chips.',
  },
  {
    id: 'limpeza',
    icon: 'wind',
    title: 'Limpeza & Desoxidação',
    description: 'Limpeza química ultrassônica para aparelhos molhados ou com oxidação severa.',
  },
  {
    id: 'software',
    icon: 'code',
    title: 'Reparo de Software',
    description: 'Restauração de sistemas operacionais, recuperação de dados e desbloqueios técnicos.',
  },
  {
    id: 'notebooks',
    icon: 'laptop',
    title: 'Manutenção de Notebooks',
    description: 'Reparo de fontes, teclados, dobradiças e upgrades de SSD/RAM em portáteis de todas as marcas.',
  },
];

export const TESTIMONIALS: Testimonial[] = [
  {
    id: '1',
    name: 'Carlos Mendes',
    role: 'Cliente - iPhone 13 Pro',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=facearea&facepad=2&w=100&h=100&q=80',
    rating: 5,
    content: '"Excelente atendimento e qualidade excepcional nos serviços prestados. Trocaram a tela do meu iPhone em menos de 1 hora e ficou perfeito, como novo."',
  },
  {
    id: '2',
    name: 'Ana Paula',
    role: 'Cliente - MacBook Air M1',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=facearea&facepad=2&w=100&h=100&q=80',
    rating: 5,
    content: '"Profissionais comprometidos e soluções honestas. Fizeram o reparo na placa do meu MacBook que outra assistência disse que não tinha conserto."',
  },
  {
    id: '3',
    name: 'Ricardo Oliveira',
    role: 'Cliente - Galaxy S22 Ultra',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=facearea&facepad=2&w=100&h=100&q=80',
    rating: 5,
    content: '"Agilidade, precisão e total transparência. Acompanhar todo o progresso do reparo online pelo portal me deu muita segurança. Recomendo!"',
  },
];

export const SERVICE_ORDERS: ServiceOrder[] = [
  {
    id: '000127',
    project: 'Troca de Tela',
    client: 'João Silva',
    status: 'execucao',
    limitDate: '28/05/2024',
    startDate: '24/05/2024',
    lastUpdate: 'Há 15 min',
    progress: 75,
    description: 'Substituição de tela frontal que apresentou quebra após queda. Instalação de painel OLED original com calibração de TrueTone.',
    responsible: {
      name: 'Carlos Eduardo',
      role: 'Técnico Especialista Apple',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=facearea&facepad=2&w=100&h=100&q=80',
      quote: '"Calibrando as cores do display para garantir a precisão de imagem de fábrica."',
    },
    files: [
      {
        name: 'Checklist_Entrada_000127.pdf',
        size: '1.2 MB',
        date: '24/05/2024',
        type: 'pdf',
      },
    ],
    steps: [
      { label: 'Recebido', date: '24/05', status: 'completed' },
      { label: 'Em Análise', date: '24/05', status: 'completed' },
      { label: 'Em Manutenção', date: 'Atual', status: 'current' },
      { label: 'Pronto', date: '—', status: 'pending' },
    ],
  },
  {
    id: '000126',
    project: 'Limpeza Interna e Pasta Térmica',
    client: 'Maria Oliveira',
    status: 'analise',
    limitDate: '30/05/2024',
    startDate: '24/05/2024',
    lastUpdate: 'Há 1 hora',
    progress: 30,
    description: 'Notebook Dell Inspiron desligando por aquecimento excessivo. Diagnóstico inicial aponta necessidade de desoxidação de cooler e reposição de thermal pad danificado.',
    responsible: {
      name: 'Roberto Mendes',
      role: 'Técnico de Portáteis',
      avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=facearea&facepad=2&w=100&h=100&q=80',
      quote: '"Substituindo a pasta térmica original por uma de alta performance de prata para melhor dissipação."',
    },
    files: [
      {
        name: 'Relatorio_Termografia.pdf',
        size: '1.8 MB',
        date: '24/05/2024',
        type: 'pdf',
      },
    ],
    steps: [
      { label: 'Recebido', date: '24/05', status: 'completed' },
      { label: 'Em Análise', date: 'Atual', status: 'current' },
      { label: 'Em Manutenção', date: '—', status: 'pending' },
      { label: 'Pronto', date: '—', status: 'pending' },
    ],
  },
  {
    id: '000125',
    project: 'Conector de Carga',
    client: 'Carlos Lima',
    status: 'concluido',
    limitDate: '25/05/2024',
    startDate: '23/05/2024',
    lastUpdate: 'Ontem',
    progress: 100,
    description: 'Galaxy S23 Ultra não reconhecia carregador cabo. Efetuada a troca do sub-board do conector USB-C e teste de carga rápida de 45W validado.',
    responsible: {
      name: 'Amanda Costa',
      role: 'Especialista em Micro Solda',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=facearea&facepad=2&w=100&h=100&q=80',
      quote: '"Solda de precisão realizada sob microscópio trilocular para alinhamento perfeito de trilhas."',
    },
    files: [
      {
        name: 'Laudo_Retrabalho_Solda.pdf',
        size: '2.1 MB',
        date: '25/05/2024',
        type: 'pdf',
      },
    ],
    steps: [
      { label: 'Recebido', date: '23/05', status: 'completed' },
      { label: 'Em Análise', date: '23/05', status: 'completed' },
      { label: 'Em Manutenção', date: '24/05', status: 'completed' },
      { label: 'Pronto', date: '25/05', status: 'completed' },
    ],
  },
  {
    id: '000124',
    project: 'Upgrade SSD',
    client: 'Ana Paula',
    status: 'execucao',
    limitDate: '27/05/2024',
    startDate: '23/05/2024',
    lastUpdate: 'Há 2 horas',
    progress: 60,
    description: 'MacBook Air M1 com pouco espaço de armazenamento. Expansão de armazenamento interna via soldagem técnica de novos chips NAND Flash de 1TB.',
    responsible: {
      name: 'Lucas Lima',
      role: 'Técnico Especialista Apple',
      avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=facearea&facepad=2&w=100&h=100&q=80',
      quote: '"Upgrade de alta complexidade realizado na placa lógica com sucesso na gravação de firmware DFU."',
    },
    files: [
      {
        name: 'Upgrade_Report_NAND.pdf',
        size: '1.5 MB',
        date: '23/05/2024',
        type: 'pdf',
      },
    ],
    steps: [
      { label: 'Recebido', date: '23/05', status: 'completed' },
      { label: 'Em Análise', date: '23/05', status: 'completed' },
      { label: 'Em Manutenção', date: 'Atual', status: 'current' },
      { label: 'Pronto', date: '—', status: 'pending' },
    ],
  },
  {
    id: '000123',
    project: 'Troca de Bateria',
    client: 'Lucas Santos',
    status: 'concluido',
    limitDate: '24/05/2024',
    startDate: '22/05/2024',
    lastUpdate: '24/05/2024',
    progress: 100,
    description: 'iPad 9ª Geração descarregando rapidamente. Substituição de célula de bateria antiga por nova com 100% de capacidade e ciclos zerados.',
    responsible: {
      name: 'Amanda Costa',
      role: 'Especialista em Dispositivos Móveis',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=facearea&facepad=2&w=100&h=100&q=80',
      quote: '"Novo selamento adesivo térmico aplicado para reter a segurança e integridade original do iPad."',
    },
    files: [
      {
        name: 'Relatorio_Saude_Bateria.pdf',
        size: '980 KB',
        date: '24/05/2024',
        type: 'pdf',
      },
    ],
    steps: [
      { label: 'Recebido', date: '22/05', status: 'completed' },
      { label: 'Em Análise', date: '22/05', status: 'completed' },
      { label: 'Em Manutenção', date: '23/05', status: 'completed' },
      { label: 'Pronto', date: '24/05', status: 'completed' },
    ],
  },
];

export const TIMELINE_ACTIVITIES: TimelineActivity[] = [
  {
    id: 'act-1',
    title: 'Nova atualização OS #000127',
    description: 'Substituição de tela OLED iniciada por Carlos Eduardo.',
    time: 'Hoje, 11:30',
    type: 'primary',
  },
  {
    id: 'act-2',
    title: 'Laudo técnico gerado',
    description: 'Checklist_Entrada_000127.pdf foi anexado ao sistema.',
    time: 'Hoje, 09:15',
    type: 'success',
  },
  {
    id: 'act-3',
    title: 'Aguardando peças OS #000126',
    description: 'Cooler substituto original Dell solicitado ao fornecedor.',
    time: 'Ontem, 16:45',
    type: 'warning',
  },
  {
    id: 'act-4',
    title: 'Equipamento Entregue OS #000123',
    description: 'iPad 9ª Geração retirado e termo de garantia assinado.',
    time: 'Ontem, 14:10',
    type: 'success',
  },
];
