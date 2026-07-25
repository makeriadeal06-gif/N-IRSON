import { useState, FormEvent, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { X, ShieldAlert, Cpu, ArrowRight, ClipboardList, Clock, Layers, AlertCircle, CheckCircle, Upload, CreditCard } from 'lucide-react';
import { AppView, OrderStatus, Priority } from '../types';
import { useAuth } from '../hooks/useAuth';
import { orderService } from '../services/orderService';
import { ProjectService } from '../services/domainServices';
import { cloudinaryService } from '../services/cloudinary';
import { FileType } from '../enums';
import { generateFileId } from '../utils/idGenerator';

interface ServiceRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onViewChange: (view: AppView) => void;
  addToast: (toast: { title: string; message: string; type: 'success' | 'error' | 'info' }) => void;
  initialSpecialty?: string;
}

export default function ServiceRequestModal({ isOpen, onClose, onViewChange, addToast, initialSpecialty }: ServiceRequestModalProps) {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  // Form states
  const [project, setProject] = useState('');
  const [description, setDescription] = useState('');
  const [specialty, setSpecialty] = useState('Eletrônica');
  const [priority, setPriority] = useState<Priority>(Priority.MEDIUM);
  const [company, setCompany] = useState(user?.clientCompany || (user as any)?.company || '');
  const [phone, setPhone] = useState(user?.phone || '');
  
  // Keep specialty in sync with initialSpecialty when opening
  useEffect(() => {
    if (isOpen && initialSpecialty) {
      const lower = initialSpecialty.toLowerCase();
      if (lower.includes('elétrica') || lower.includes('eletrica')) setSpecialty('Engenharia Elétrica');
      else if (lower.includes('eletrônica') || lower.includes('eletronica')) setSpecialty('Eletrônica');
      else if (lower.includes('automação') || lower.includes('automacao')) setSpecialty('Automação');
      else if (lower.includes('cad') || lower.includes('3d') || lower.includes('impressão')) setSpecialty('Projetos CAD e Impressão 3D');
      else if (lower.includes('outros')) setSpecialty('Outros');
      else setSpecialty(initialSpecialty);
    }
  }, [isOpen, initialSpecialty]);
  
  // Default deadline: 15 days from now
  const defaultDeadline = () => {
    const date = new Date();
    date.setDate(date.getDate() + 15);
    return date.toISOString().split('T')[0];
  };
  const [limitDate, setLimitDate] = useState(defaultDeadline());
  const [attachedFileName, setAttachedFileName] = useState<string | null>(null);
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!project.trim()) {
      addToast({ title: 'Erro de validação', message: 'Por favor, insira o nome do projeto.', type: 'error' });
      return;
    }

    if (!description.trim()) {
      addToast({ title: 'Erro de validação', message: 'Por favor, insira uma descrição detalhada.', type: 'error' });
      return;
    }

    setIsLoading(true);

    try {
      const todayStr = new Date().toISOString();
      const limitDateIso = new Date(limitDate).toISOString();

      let uploadedUrl = '';
      let sizeStr = '0 B';
      let fileExt = '';

      if (attachedFile) {
        uploadedUrl = await cloudinaryService.uploadFile(attachedFile);
        
        sizeStr = attachedFile.size / (1024 * 1024) < 0.1 
          ? `${(attachedFile.size / 1024).toFixed(1)} KB` 
          : `${(attachedFile.size / (1024 * 1024)).toFixed(1)} MB`;
        fileExt = attachedFile.name.split('.').pop() || 'pdf';
      }

      const getFileType = (ext: string): FileType => {
        const lower = ext.toLowerCase();
        if (lower === 'pdf') return FileType.PDF;
        if (lower === 'dwg') return FileType.DWG;
        if (['xlsx', 'xls', 'csv'].includes(lower)) return FileType.XLSX;
        if (['zip', 'rar', '7z', 'tar', 'gz'].includes(lower)) return FileType.ZIP;
        if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'].includes(lower)) return FileType.IMAGE;
        return FileType.OTHER;
      };

      // Build real file attachment if user selected one and upload completed successfully
      const filesList = (attachedFile && uploadedUrl) ? [{
        id: generateFileId(),
        name: attachedFile.name,
        url: uploadedUrl,
        type: getFileType(fileExt),
        extension: fileExt,
        size: sizeStr,
        uploadedBy: user.name || 'Cliente',
        createdAt: todayStr
      }] : [];

      const projectTitle = `${specialty}: ${project.trim()}`;
      const newProject = await ProjectService.createProject({
        name: projectTitle,
        clientId: user.id,
        clientName: (user.fullName || user.name || '').trim() || 'Cliente NØIRSON',
        description: description.trim(),
        category: specialty,
        startDate: todayStr,
        status: 'planning' as any,
      });

      const newOrderData = {
        project: projectTitle,
        projectId: newProject.id,
        client: (() => {
          const companyVal = company.trim();
          if (companyVal.length >= 2) return companyVal;
          const nameVal = (user.fullName || user.name || '').trim();
          if (nameVal.length >= 2) return nameVal;
          return 'Cliente NØIRSON';
        })(),
        clientId: user.id,
        status: OrderStatus.ANALISE,
        priority,
        startDate: todayStr,
        limitDate: limitDateIso,
        progress: 0,
        description: description.trim(),
        responsible: {
          name: 'Suporte Técnico NØIRSON',
          role: 'Equipe de Engenharia',
          avatar: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%231a1a1a'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E",
          quote: 'Recebemos sua solicitação! Nossa equipe técnica está avaliando a viabilidade e requisitos iniciais.'
        },
        files: filesList,
        steps: [
          { label: 'Solicitação Enviada', date: todayStr.split('T')[0], status: 'completed' as const },
          { label: 'Análise de Viabilidade', status: 'current' as const },
          { label: 'Aprovação do Orçamento', status: 'pending' as const },
          { label: 'Execução do Serviço', status: 'pending' as const },
          { label: 'Calibração & Testes', status: 'pending' as const },
          { label: 'Entrega Final', status: 'pending' as const },
        ],
        timeline: [
          {
            id: `TLI-${Math.floor(Math.random() * 999999)}`,
            status: OrderStatus.ANALISE,
            message: `Solicitação registrada com sucesso pelo cliente (${user.name}). Aguardando análise preliminar.`,
            createdAt: todayStr,
            createdBy: user.name || 'Cliente',
            internal: false
          }
        ]
      };

      await orderService.createOrder(newOrderData as any);
      
      addToast({
        title: 'Solicitação Enviada!',
        message: 'Aviso: Fique atento à plataforma! Após a análise técnica da sua solicitação, geraremos seu link de pagamento.',
        type: 'success'
      });

      onClose();
      // Redirect to portal to track it
      onViewChange('portal');
    } catch (err: any) {
      console.error(err);
      addToast({
        title: 'Erro ao criar solicitação',
        message: err.message || 'Ocorreu um erro ao salvar sua solicitação no sistema.',
        type: 'error'
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
      />

      {/* Modal Container */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative w-full max-w-lg bg-[#0a0a0a] border border-white/10 rounded-2xl overflow-hidden shadow-2xl z-10 font-sans"
      >
        {/* Glow Effects */}
        <div className="absolute top-0 left-1/4 w-1/2 h-1 bg-gradient-to-r from-transparent via-primary to-transparent" />
        
        {/* Header */}
        <div className="flex justify-between items-center px-6 py-5 border-b border-white/5 bg-white/2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              <ClipboardList size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-white">Solicitação de Serviços</h3>
              <p className="text-[10px] font-mono text-neutral-500 uppercase tracking-widest">Abertura de Nova Ordem de Serviço</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="text-neutral-400 hover:text-white p-1 rounded-md hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[75vh] overflow-y-auto">
          {!user ? (
            /* Unauthorized Prompt */
            <div className="text-center py-6 space-y-6">
              <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 mx-auto">
                <ShieldAlert size={32} />
              </div>
              <div className="space-y-2">
                <h4 className="text-base font-bold text-white uppercase tracking-tight">Login Necessário</h4>
                <p className="text-xs text-neutral-400 max-w-sm mx-auto leading-relaxed">
                  Para solicitar um novo serviço e acompanhar o andamento e o relatório técnico em tempo real, você precisa estar autenticado no sistema.
                </p>
              </div>

              <div className="flex flex-col gap-2 max-w-xs mx-auto pt-2">
                <button
                  onClick={() => {
                    onClose();
                    onViewChange('auth');
                  }}
                  className="w-full bg-primary text-on-primary hover:brightness-110 active:scale-98 transition-all py-3 rounded-lg text-xs font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                >
                  Fazer Login / Cadastrar-se
                  <ArrowRight size={14} />
                </button>
                <button
                  onClick={onClose}
                  className="w-full bg-white/5 hover:bg-white/10 text-white transition-all py-3 rounded-lg text-xs font-mono uppercase tracking-wider cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            /* Service Request Form */
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Category / Specialty */}
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-400 mb-1.5 font-semibold">
                  Módulo de Especialidade
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    'Engenharia Elétrica', 
                    'Eletrônica', 
                    'Automação', 
                    'Projetos CAD e Impressão 3D', 
                    'Outros'
                  ].map((spec) => (
                    <button
                      key={spec}
                      type="button"
                      onClick={() => setSpecialty(spec)}
                      className={`py-2 px-3 rounded-lg text-[10px] font-mono uppercase tracking-wider font-bold transition-all border text-center cursor-pointer flex items-center justify-center min-h-[38px] ${
                        specialty === spec 
                          ? 'bg-primary border-primary/40 text-on-primary' 
                          : 'bg-white/5 border-white/5 text-neutral-400 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {spec}
                    </button>
                  ))}
                </div>
              </div>

              {/* Project / Equipment Name */}
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-400 mb-1.5 font-semibold">
                  Equipamento / Título do Projeto
                </label>
                <input
                  type="text"
                  required
                  value={project}
                  onChange={(e) => setProject(e.target.value)}
                  placeholder="Ex: Placa de Controle CNC, Sensor Industrial"
                  className="block w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-xs text-white placeholder-white/20 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all font-sans"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-400 mb-1.5 font-semibold">
                  Descrição Detalhada do Serviço
                </label>
                <textarea
                  required
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Descreva o problema ou o projeto solicitado. Inclua o máximo de informações possíveis para agilizar nossa avaliação."
                  className="block w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-xs text-white placeholder-white/20 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all font-sans resize-none"
                />
              </div>

              {/* Double row: Priority & Deadline */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-400 mb-1.5 font-semibold">
                    Prioridade
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as Priority)}
                    className="block w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all font-mono uppercase"
                  >
                    <option value={Priority.LOW} className="bg-neutral-950">Baixa (Padrão)</option>
                    <option value={Priority.MEDIUM} className="bg-neutral-950">Média (Urgente)</option>
                    <option value={Priority.HIGH} className="bg-neutral-950">Alta (Crítica)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-400 mb-1.5 font-semibold">
                    Prazo Pretendido
                  </label>
                  <input
                    type="date"
                    required
                    value={limitDate}
                    onChange={(e) => setLimitDate(e.target.value)}
                    className="block w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all font-mono"
                  />
                </div>
              </div>

              {/* Contact and Company fields */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-400 mb-1.5 font-semibold">
                    Empresa / Solicitante
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Sua Empresa"
                    className="block w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-lg text-xs text-white placeholder-white/20 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all font-sans"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-400 mb-1.5 font-semibold">
                    Telefone de Contato
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(11) 99999-9999"
                    className="block w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-lg text-xs text-white placeholder-white/20 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all font-sans"
                  />
                </div>
              </div>

              {/* Real Tech Attachment upload */}
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-400 mb-1.5 font-semibold">
                  Anexar Desenho Técnico / Esquema (Opcional)
                </label>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      const file = e.target.files[0];
                      setAttachedFile(file);
                      setAttachedFileName(file.name);
                      addToast({ title: 'Arquivo anexado', message: `Arquivo "${file.name}" pronto para envio.`, type: 'info' });
                    }
                  }}
                  className="hidden"
                />
                <div 
                  className="border border-dashed border-white/10 hover:border-white/25 rounded-lg p-4 text-center cursor-pointer bg-white/1 hover:bg-white/2 transition-all flex flex-col items-center justify-center gap-1.5 relative group"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={18} className="text-neutral-500 group-hover:text-white transition-colors" />
                  {attachedFileName ? (
                    <div className="text-xs text-primary font-mono font-bold flex flex-col items-center gap-1">
                      <span className="flex items-center gap-1">
                        <CheckCircle size={12} />
                        {attachedFileName}
                      </span>
                      <span className="text-[10px] text-neutral-500">
                        Clique para alterar o arquivo
                      </span>
                    </div>
                  ) : (
                    <>
                      <span className="text-xs text-neutral-400">Clique para selecionar um arquivo do seu dispositivo</span>
                      <span className="text-[10px] text-neutral-600 font-mono">SUPORTA TODOS OS TIPOS DE ARQUIVO (PDF, DWG, ZIP, PNG, etc.)</span>
                    </>
                  )}
                </div>
              </div>

              {/* Orientation message for payment link */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex gap-3 text-left">
                <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center text-white flex-shrink-0">
                  <CreditCard size={16} className="animate-pulse" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wide">Aviso Importante: Link de Pagamento</h4>
                  <p className="text-[11px] text-neutral-300 leading-relaxed font-sans">
                    Fique atento à plataforma! Após a análise técnica da sua solicitação pela nossa equipe de engenharia, <strong className="text-white font-bold">será gerado um link de pagamento seguro</strong> direto na plataforma para a autorização do serviço.
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-3 border-t border-white/5">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 bg-white/5 hover:bg-white/10 text-white transition-all py-3 rounded-lg text-xs font-mono font-semibold uppercase tracking-wider cursor-pointer text-center"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 bg-primary text-on-primary hover:brightness-110 active:scale-98 transition-all py-3 rounded-lg text-xs font-mono font-black uppercase tracking-widest cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isLoading ? (
                    <div className="w-4 h-4 border-2 border-on-primary border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <>
                      Enviar Solicitação
                      <ArrowRight size={14} />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}
