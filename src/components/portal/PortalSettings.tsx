import { useState } from 'react';
import { Globe, Sliders, LogOut, ShieldCheck, Moon, Sun, Smartphone, Bell, SlidersHorizontal } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';
import { useToast } from '../../hooks/useToast';

interface PortalSettingsProps {
  onLogout: () => void;
  userEmail: string;
}

export default function PortalSettings({ onLogout, userEmail }: PortalSettingsProps) {
  const { theme, setTheme } = useTheme();
  const { addToast } = useToast();

  const [language, setLanguage] = useState('pt-BR');
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [whatsappAlerts, setWhatsappAlerts] = useState(false);
  const [monthlyReports, setMonthlyReports] = useState(true);

  const handleLanguageChange = (lang: string) => {
    setLanguage(lang);
    addToast({
      title: 'Idioma Alterado',
      message: `A interface agora será exibida de acordo com suas preferências linguísticas (${
        lang === 'pt-BR' ? 'Português' : lang === 'en-US' ? 'English' : 'Español'
      }).`,
      type: 'success',
    });
  };

  const togglePreference = (prefName: string, state: boolean, setter: (s: boolean) => void) => {
    const newState = !state;
    setter(newState);
    addToast({
      title: 'Preferência Gravada',
      message: `A preferência para "${prefName}" foi ${newState ? 'ativada' : 'desativada'} com sucesso.`,
      type: 'info',
    });
  };

  const handleThemeChange = (selectedTheme: 'light' | 'dark') => {
    setTheme(selectedTheme);
    addToast({
      title: 'Tema Atualizado',
      message: `O portal agora está configurado para o modo ${selectedTheme === 'dark' ? 'Escuro' : 'Claro'}.`,
      type: 'info',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-sans font-extrabold text-white tracking-tight uppercase">
          Configurações do Portal
        </h1>
        <p className="text-neutral-400 text-sm mt-1">
          Ajuste as preferências de notificação, acessibilidade e segurança do seu painel.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Config Forms */}
        <div className="lg:col-span-8 space-y-6">
          {/* Aesthetic Theme & Accessibility Settings */}
          <div className="border border-[#181818] bg-[#0a0a0c] p-6 rounded-2xl space-y-6">
            {/* Language Selector */}
            <div className="space-y-3">
              <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block">
                Idioma Local do Sistema
              </span>
              <div className="grid grid-cols-3 gap-4">
                {[
                  { id: 'pt-BR', label: 'Português (BR)' },
                  { id: 'en-US', label: 'English (US)' },
                  { id: 'es-ES', label: 'Español (ES)' },
                ].map((lang) => {
                  const isSelected = language === lang.id;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => handleLanguageChange(lang.id)}
                      className={`p-3.5 rounded-xl border text-center font-mono text-[10px] uppercase font-bold cursor-pointer transition-all ${
                        isSelected
                          ? 'border-white bg-white text-black font-extrabold'
                          : 'border-[#181818] bg-black/25 text-neutral-400 hover:border-neutral-800'
                      }`}
                    >
                      {lang.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Alerts & Technical Notifications Preferences */}
          <div className="border border-[#181818] bg-[#0a0a0c] p-6 rounded-2xl space-y-6">
            <h2 className="text-xs font-mono uppercase tracking-widest text-primary font-bold">
              // Alertas & Telemetria de Atendimento
            </h2>

            <div className="space-y-4">
              {/* Pref 1 */}
              <div className="flex items-start justify-between gap-4 border-b border-white/5 pb-4">
                <div className="space-y-1">
                  <h4 className="text-sm font-sans font-bold text-white flex items-center gap-1.5">
                    <Bell size={14} className="text-neutral-500" />
                    Notificações de E-mail
                  </h4>
                  <p className="text-xs text-neutral-400 font-light leading-relaxed">
                    Receba um alerta detalhado sempre que o status de uma de suas ordens de serviço for atualizado no laboratório.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => togglePreference('E-mail de Atualização', emailAlerts, setEmailAlerts)}
                  className={`w-12 h-6 rounded-full p-1 transition-colors flex items-center cursor-pointer ${
                    emailAlerts ? 'bg-primary justify-end' : 'bg-neutral-800 justify-start'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white shadow" />
                </button>
              </div>

              {/* Pref 2 */}
              <div className="flex items-start justify-between gap-4 border-b border-white/5 pb-4">
                <div className="space-y-1">
                  <h4 className="text-sm font-sans font-bold text-white flex items-center gap-1.5">
                    <Smartphone size={14} className="text-neutral-500" />
                    Alertas de WhatsApp
                  </h4>
                  <p className="text-xs text-neutral-400 font-light leading-relaxed">
                    Envio automático de mensagens instantâneas com códigos de rastreamento e avisos de finalização de manutenção.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => togglePreference('Alertas no WhatsApp', whatsappAlerts, setWhatsappAlerts)}
                  className={`w-12 h-6 rounded-full p-1 transition-colors flex items-center cursor-pointer ${
                    whatsappAlerts ? 'bg-primary justify-end' : 'bg-neutral-800 justify-start'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white shadow" />
                </button>
              </div>

              {/* Pref 3 */}
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <h4 className="text-sm font-sans font-bold text-white flex items-center gap-1.5">
                    <Globe size={14} className="text-neutral-500" />
                    Relatório Mensal Consolidado
                  </h4>
                  <p className="text-xs text-neutral-400 font-light leading-relaxed">
                    Compilado de calibrações mensais e histórico de conformidade de qualidade em formato PDF original enviado diretamente.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => togglePreference('Relatórios Consolidados', monthlyReports, setMonthlyReports)}
                  className={`w-12 h-6 rounded-full p-1 transition-colors flex items-center cursor-pointer ${
                    monthlyReports ? 'bg-primary justify-end' : 'bg-neutral-800 justify-start'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white shadow" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Security/Session Data */}
        <div className="lg:col-span-4 space-y-6">
          <div className="border border-[#181818] bg-[#0a0a0c] p-6 rounded-2xl space-y-4">
            <h2 className="text-xs font-mono uppercase tracking-widest text-[#777777] font-bold">
              // Segurança da Sessão
            </h2>

            <div className="space-y-4 font-mono text-[10px]">
              {/* Session ID */}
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
                Sua conexão com os servidores da NØIRSON está protegida sob protocolo de criptografia SSL ponta a ponta. Todas as operações são devidamente registradas para fins de auditoria de conformidade técnica.
              </p>
            </div>

            {/* Logout button */}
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
