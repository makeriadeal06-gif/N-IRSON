import { useState, FormEvent, DragEvent, useRef, useEffect } from 'react';
import { User, Phone, Landmark, Mail, ShieldAlert, Sparkles, Check, CheckCircle2, Save, Terminal, Upload, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';
import { User as UserType } from '../../entities';
import { authService } from '../../services/authService';
import { useToast } from '../../hooks/useToast';
import { cloudinaryService } from '../../services/cloudinary';
import { clientService } from '../../services/clientService';

interface PortalProfileProps {
  user: UserType;
  refreshProfile: () => Promise<void>;
}

const AVATAR_PRESETS = [
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%231a1a1a'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E",
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23818cf8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%231e1b4b'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E",
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%232dd4bf' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%23042f2e'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E",
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fbbf24' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%23451a03'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E",
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fb7185' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%234c0519'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E",
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2334d399' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='100%25' height='100%25' fill='%23022c22'/%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E"
];

export default function PortalProfile({ user, refreshProfile }: PortalProfileProps) {
  const { addToast } = useToast();
  const [name, setName] = useState(user.fullName || user.name || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [company, setCompany] = useState(user.clientCompany || '');
  const [avatar, setAvatar] = useState(user.avatar || AVATAR_PRESETS[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [clientCode, setClientCode] = useState<string | null>(null);

  useEffect(() => {
    async function fetchClientCode() {
      try {
        if (user && user.email) {
          const matched = await clientService.getClientByEmail(user.email);
          if (matched) {
            setClientCode(matched.id);
          }
        }
      } catch (error) {
        console.error('Error fetching client code in PortalProfile:', error);
      }
    }
    fetchClientCode();
  }, [user]);
  
  // Custom Cloudinary upload state
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (file: File) => {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      addToast({
        title: 'Formato Inválido',
        message: 'Por favor, selecione apenas arquivos de imagem (JPEG, PNG, WebP, etc).',
        type: 'error',
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      addToast({
        title: 'Arquivo muito grande',
        message: 'O tamanho máximo da imagem é de 5MB.',
        type: 'error',
      });
      return;
    }

    setIsUploading(true);
    try {
      addToast({
        title: 'Iniciando Upload',
        message: 'Enviando sua foto de perfil com segurança para o Cloudinary...',
        type: 'info',
      });

      // Upload file directly using the Cloudinary service (Signed/Unsigned based on available env variables)
      const secureUrl = await cloudinaryService.uploadImage(file);
      
      setAvatar(secureUrl);
      
      addToast({
        title: 'Upload Concluído',
        message: 'Foto de perfil atualizada com sucesso! Clique em "Salvar Alterações" para gravar.',
        type: 'success',
      });
    } catch (err) {
      console.error('Cloudinary upload failed:', err);
      addToast({
        title: 'Falha no Upload',
        message: err instanceof Error ? err.message : 'Não foi possível enviar a foto. Verifique a configuração das chaves de nuvem.',
        type: 'error',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const onDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const onDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      addToast({
        title: 'Campo Obrigatório',
        message: 'O nome do perfil não pode estar vazio.',
        type: 'error',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      // update database profile
      await authService.updateProfile(user.id, {
        name: name.trim(),
        phone: phone.trim(),
        company: company.trim(),
        photoURL: avatar,
      });

      // refresh local Auth context profile
      await refreshProfile();

      addToast({
        title: 'Perfil Atualizado',
        message: 'Suas alterações foram gravadas com sucesso em nosso banco de dados!',
        type: 'success',
      });
    } catch (error) {
      console.error('Erro ao salvar perfil:', error);
      addToast({
        title: 'Erro de Sincronização',
        message: error instanceof Error ? error.message : 'Falha ao atualizar perfil.',
        type: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-sans font-extrabold text-white tracking-tight uppercase">
          Perfil do Cliente
        </h1>
        <p className="text-neutral-400 text-sm mt-1">
          Gerencie suas informações cadastrais de contato e representação.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Form: Editable Area */}
        <form onSubmit={handleSubmit} className="lg:col-span-8 space-y-6">
          <div className="border border-[#181818] bg-[#0a0a0c] p-6 rounded-2xl space-y-6">
            <h2 className="text-xs font-mono uppercase tracking-widest text-primary font-bold">
              // Informações Editáveis
            </h2>

            {/* Foto de Perfil Customizada (Cloudinary) */}
            <div className="space-y-3 border-b border-[#111111] pb-6">
              <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block">
                Foto de Perfil Personalizada (Upload Direto Cloudinary)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                {/* Preview Circle */}
                <div className="sm:col-span-3 flex justify-center">
                  <div className="relative w-24 h-24 rounded-full overflow-hidden border border-primary/25 bg-black/40">
                    <img 
                      src={avatar} 
                      alt="Avatar Preview" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    {isUploading && (
                      <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center text-white text-[9px] font-mono">
                        <RefreshCw size={18} className="animate-spin text-primary mb-1.5" />
                        ENVIANDO...
                      </div>
                    )}
                  </div>
                </div>

                {/* Upload Dropzone */}
                <div className="sm:col-span-9">
                  <div
                    onDragOver={onDragOver}
                    onDragLeave={onDragLeave}
                    onDrop={onDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
                      isDragging 
                        ? 'border-primary bg-primary/5 scale-[1.01]' 
                        : 'border-[#181818] bg-black/20 hover:border-neutral-700 hover:bg-black/30'
                    }`}
                  >
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleFileChange(e.target.files[0]);
                        }
                      }}
                      accept="image/*"
                      className="hidden"
                    />
                    <Upload size={18} className="mx-auto text-neutral-500 mb-1.5" />
                    <p className="text-xs font-mono text-neutral-300">
                      Arraste sua foto de perfil ou <span className="text-primary hover:underline font-bold">clique para enviar</span>
                    </p>
                    <p className="text-[9px] font-mono text-neutral-500 mt-1 uppercase">
                      VITE_CLOUDINARY ATIVO • PNG, JPG, WEBP (MÁX. 5MB)
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Avatar Selector Presets */}
            <div className="space-y-3">
              <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block">
                Selecione o seu Avatar do Portal
              </span>
              <div className="flex flex-wrap gap-4 items-center">
                {AVATAR_PRESETS.map((preset) => {
                  const isSelected = avatar === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAvatar(preset)}
                      className={`relative w-14 h-14 rounded-full overflow-hidden border-2 cursor-pointer transition-all ${
                        isSelected ? 'border-primary scale-105' : 'border-transparent hover:border-neutral-700'
                      }`}
                    >
                      <img src={preset} alt="Avatar Preset" className="w-full h-full object-cover" />
                      {isSelected && (
                        <div className="absolute inset-0 bg-primary/20 flex items-center justify-center text-white">
                          <Check size={16} strokeWidth={3} />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Text Inputs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Name */}
              <div className="space-y-2">
                <label className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider flex items-center gap-1.5">
                  <User size={12} className="text-neutral-500" />
                  Nome Completo
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Seu nome completo"
                  className="w-full bg-black/40 text-xs text-white border border-[#181818] focus:border-neutral-700 focus:outline-none rounded-xl px-4 py-3.5 font-mono"
                />
              </div>

              {/* Phone */}
              <div className="space-y-2">
                <label className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Phone size={12} className="text-neutral-500" />
                  Telefone / WhatsApp
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(11) 99999-9999"
                  className="w-full bg-black/40 text-xs text-white border border-[#181818] focus:border-neutral-700 focus:outline-none rounded-xl px-4 py-3.5 font-mono"
                />
              </div>

              {/* Company */}
              <div className="space-y-2 md:col-span-2">
                <label className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Landmark size={12} className="text-neutral-500" />
                  Empresa Vinculada
                </label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Nome da empresa contratante"
                  className="w-full bg-black/40 text-xs text-white border border-[#181818] focus:border-neutral-700 focus:outline-none rounded-xl px-4 py-3.5 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="bg-white text-black hover:bg-neutral-200 disabled:opacity-50 font-mono text-xs uppercase font-bold tracking-widest px-6 py-4 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md"
          >
            <Save size={14} />
            {isSubmitting ? 'Gravando Alterações...' : 'Salvar Alterações'}
          </button>
        </form>

        {/* Right Info: Read Only Information */}
        <div className="lg:col-span-4 space-y-6">
          <div className="border border-[#181818] bg-[#0a0a0c] p-6 rounded-2xl space-y-4">
            <h2 className="text-xs font-mono uppercase tracking-widest text-[#777777] font-bold">
              // Registros Restritos
            </h2>

            <div className="space-y-4 font-mono text-[10px]">
              {/* Client Code (Sincronizado) */}
              <div className="space-y-1">
                <span className="text-neutral-500 block uppercase">Código de Cliente (Sincronizado)</span>
                <span className="text-white font-bold select-all block bg-purple-500/15 border border-purple-500/30 p-3 rounded-lg truncate">
                  {clientCode || 'Sincronizando...'}
                </span>
              </div>

              {/* UID */}
              <div className="space-y-1">
                <span className="text-neutral-500 block uppercase">Código UID do Usuário</span>
                <span className="text-neutral-300 select-all block bg-black/50 border border-white/5 p-3 rounded-lg truncate">
                  {user.id}
                </span>
              </div>

              {/* Email */}
              <div className="space-y-1">
                <span className="text-neutral-500 block uppercase flex items-center gap-1">
                  <Mail size={10} /> Endereço de E-mail
                </span>
                <span className="text-neutral-400 select-all block bg-black/50 border border-white/5 p-3 rounded-lg truncate">
                  {user.email}
                </span>
              </div>

              {/* Role */}
              <div className="space-y-1">
                <span className="text-neutral-500 block uppercase">Nível de Acesso (RBAC)</span>
                <span className="text-primary font-bold block bg-primary/5 border border-primary/10 p-3 rounded-lg truncate">
                  CLIENTE (CLIENT)
                </span>
              </div>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-xl space-y-1.5 text-neutral-300">
              <div className="flex items-center gap-1.5 font-bold font-mono text-[10px] uppercase text-white">
                <ShieldAlert size={12} />
                Instruções de Segurança
              </div>
              <p className="text-[10px] leading-relaxed font-light text-neutral-400">
                Os registros de e-mail de acesso e o perfil de permissões RBAC não podem ser modificados sem a intervenção direta de um engenheiro ou administrador da NØIRSON.
              </p>
            </div>
          </div>

          {/* User Authorized Permissions */}
          <div className="border border-[#181818] bg-[#0a0a0c] p-6 rounded-2xl space-y-3">
            <h2 className="text-xs font-mono uppercase tracking-widest text-[#777777] font-bold">
              // Permissões de Acesso
            </h2>
            <div className="space-y-2">
              {[
                { name: 'Painel Geral do Cliente', allowed: true },
                { name: 'Visualização de Minhas Ordens', allowed: true },
                { name: 'Relatórios de Laboratório (Downloads)', allowed: true },
                { name: 'Acesso Administrativo (Dashboard)', allowed: false },
                { name: 'CRUD de Ordens de Serviço', allowed: false },
              ].map((perm) => (
                <div key={perm.name} className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-neutral-400">{perm.name}</span>
                  <span
                    className={`font-bold uppercase ${perm.allowed ? 'text-emerald-400' : 'text-rose-400'}`}
                  >
                    {perm.allowed ? '✓ Ativo' : '✗ Bloqueado'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
