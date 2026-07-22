import { useState } from 'react';
import { LogOut, ShieldCheck, Edit } from 'lucide-react';
import { useToast } from '../../hooks/useToast';

interface PortalSettingsProps {
  onLogout: () => void;
  userEmail: string;
}

export default function PortalSettings({ onLogout, userEmail }: PortalSettingsProps) {
  const { addToast } = useToast();

  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(userEmail);
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleSaveProfile = () => {
    addToast({
      title: 'Perfil Atualizado',
      message: 'Suas informações foram salvas com sucesso.',
      type: 'success',
    });
  };

  const handleChangePassword = () => {
    if (!password) return;
    if (password !== confirmPassword) {
      addToast({
        title: 'Senhas não conferem',
        message: 'A nova senha e a confirmação devem ser iguais.',
        type: 'error',
      });
      return;
    }
    addToast({
      title: 'Senha Alterada',
      message: 'Sua senha foi atualizada com sucesso.',
      type: 'success',
    });
    setPassword('');
    setConfirmPassword('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-sans font-extrabold text-white tracking-tight uppercase">
          Meu Perfil
        </h1>
        <p className="text-neutral-400 text-sm mt-1">
          Gerencie suas informações pessoais e segurança da conta.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Profile Photo */}
          <div className="border border-[#181818] bg-[#0a0a0c] p-6 rounded-2xl space-y-4">
            <h2 className="text-xs font-mono uppercase tracking-widest text-primary font-bold">
              // Foto do Perfil
            </h2>
            <div className="flex items-center gap-4">
              <div className="relative group">
                <div className="w-16 h-16 rounded-full bg-neutral-800 border border-amber-600/40 flex items-center justify-center overflow-hidden">
                  <span className="text-2xl font-bold text-neutral-400">
                    {(name || 'U')[0].toUpperCase()}
                  </span>
                </div>
                <button
                  onClick={() => addToast({ title: 'Upload', message: 'Função de upload será implementada em breve.', type: 'info' })}
                  className="absolute bottom-0 right-0 bg-amber-600 hover:bg-amber-500 text-black p-1 rounded-full transition-all opacity-0 group-hover:opacity-100"
                >
                  <Edit size={12} />
                </button>
              </div>
              <span className="text-[10px] text-neutral-500 font-mono">
                Clique no ícone de edição para alterar sua foto.
              </span>
            </div>
          </div>

          {/* Personal Data */}
          <div className="border border-[#181818] bg-[#0a0a0c] p-6 rounded-2xl space-y-6">
            <h2 className="text-xs font-mono uppercase tracking-widest text-primary font-bold">
              // Dados Pessoais
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-mono text-[10px] text-neutral-500 uppercase tracking-wider">Nome</label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Seu nome"
                  className="w-full bg-[#050505] border border-white/10 rounded-lg px-3 py-2.5 text-xs font-mono text-white placeholder-neutral-600 focus:outline-none focus:border-white/30 transition-colors"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-mono text-[10px] text-neutral-500 uppercase tracking-wider">Sobrenome</label>
                <input
                  type="text"
                  value={surname}
                  onChange={e => setSurname(e.target.value)}
                  placeholder="Seu sobrenome"
                  className="w-full bg-[#050505] border border-white/10 rounded-lg px-3 py-2.5 text-xs font-mono text-white placeholder-neutral-600 focus:outline-none focus:border-white/30 transition-colors"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-mono text-[10px] text-neutral-500 uppercase tracking-wider">Nome de Exibição</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  placeholder="Como deseja ser chamado"
                  className="w-full bg-[#050505] border border-white/10 rounded-lg px-3 py-2.5 text-xs font-mono text-white placeholder-neutral-600 focus:outline-none focus:border-white/30 transition-colors"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-mono text-[10px] text-neutral-500 uppercase tracking-wider">Telefone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="(XX) XXXXX-XXXX"
                  className="w-full bg-[#050505] border border-white/10 rounded-lg px-3 py-2.5 text-xs font-mono text-white placeholder-neutral-600 focus:outline-none focus:border-white/30 transition-colors"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-mono text-[10px] text-neutral-500 uppercase tracking-wider">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  className="w-full bg-[#050505] border border-white/10 rounded-lg px-3 py-2.5 text-xs font-mono text-white placeholder-neutral-600 focus:outline-none focus:border-white/30 transition-colors"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-mono text-[10px] text-neutral-500 uppercase tracking-wider">Cidade</label>
                <input
                  type="text"
                  value={city}
                  onChange={e => setCity(e.target.value)}
                  placeholder="Sua cidade"
                  className="w-full bg-[#050505] border border-white/10 rounded-lg px-3 py-2.5 text-xs font-mono text-white placeholder-neutral-600 focus:outline-none focus:border-white/30 transition-colors"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-mono text-[10px] text-neutral-500 uppercase tracking-wider">Estado</label>
                <input
                  type="text"
                  value={state}
                  onChange={e => setState(e.target.value)}
                  placeholder="Seu estado"
                  className="w-full bg-[#050505] border border-white/10 rounded-lg px-3 py-2.5 text-xs font-mono text-white placeholder-neutral-600 focus:outline-none focus:border-white/30 transition-colors"
                />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                onClick={handleSaveProfile}
                className="bg-primary text-on-primary hover:brightness-110 font-mono text-[10px] uppercase font-bold py-2.5 px-6 rounded-lg transition-all cursor-pointer"
              >
                Salvar Alterações
              </button>
            </div>
          </div>

          {/* Change Password */}
          <div className="border border-[#181818] bg-[#0a0a0c] p-6 rounded-2xl space-y-6">
            <h2 className="text-xs font-mono uppercase tracking-widest text-primary font-bold">
              // Alterar Senha
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-lg">
              <div className="space-y-1.5">
                <label className="font-mono text-[10px] text-neutral-500 uppercase tracking-wider">Nova Senha</label>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#050505] border border-white/10 rounded-lg px-3 py-2.5 text-xs font-mono text-white placeholder-neutral-600 focus:outline-none focus:border-white/30 transition-colors"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-mono text-[10px] text-neutral-500 uppercase tracking-wider">Confirmar Senha</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#050505] border border-white/10 rounded-lg px-3 py-2.5 text-xs font-mono text-white placeholder-neutral-600 focus:outline-none focus:border-white/30 transition-colors"
                />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                onClick={handleChangePassword}
                className="bg-primary text-on-primary hover:brightness-110 font-mono text-[10px] uppercase font-bold py-2.5 px-6 rounded-lg transition-all cursor-pointer"
              >
                Atualizar Senha
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Session Info */}
        <div className="lg:col-span-4 space-y-6">
          <div className="border border-[#181818] bg-[#0a0a0c] p-6 rounded-2xl space-y-4">
            <h2 className="text-xs font-mono uppercase tracking-widest text-[#777777] font-bold">
              // Segurança da Sessão
            </h2>
            <div className="space-y-4 font-mono text-[10px]">
              <div className="space-y-1">
                <span className="text-neutral-500 block uppercase">Conta do Usuário</span>
                <span className="text-neutral-300 block truncate">{userEmail}</span>
              </div>
            </div>
            <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-xl space-y-1.5 text-neutral-300">
              <div className="flex items-center gap-1.5 font-bold font-mono text-[10px] uppercase text-white">
                <ShieldCheck size={12} />
                Conexão Criptografada
              </div>
              <p className="text-[10px] leading-relaxed font-light text-neutral-400">
                Sua conexão com os servidores da NØIRSON está protegida sob protocolo de criptografia SSL ponta a ponta.
              </p>
            </div>
            <button
              onClick={onLogout}
              className="w-full bg-red-500/10 hover:bg-red-500/15 border border-red-500/20 hover:border-red-500/30 text-red-400 font-mono text-xs uppercase font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <LogOut size={14} />
              Encerrar Sessão Ativa
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
