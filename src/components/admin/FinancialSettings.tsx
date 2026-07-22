import { useState, useEffect } from 'react';
import { FinancialService } from '../../services/domainServices';
import type { FinancialSettings } from '../../entities';

const DEFAULT: FinancialSettings = {
  id: 'default',
  receiverName: '',
  bank: '',
  pixKeyType: 'random',
  pixKey: '',
  paymentMessage: '',
  paymentObservations: '',
  updatedAt: new Date().toISOString(),
};

const PIX_KEY_TYPES = [
  { value: 'cpf', label: 'CPF' },
  { value: 'cnpj', label: 'CNPJ' },
  { value: 'email', label: 'E-mail' },
  { value: 'phone', label: 'Telefone' },
  { value: 'random', label: 'Chave Aleatória' },
];

let toastTimeout: ReturnType<typeof setTimeout>;

export default function FinancialSettingsPanel() {
  const [settings, setSettings] = useState<FinancialSettings>(DEFAULT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  function triggerToast(msg: string) {
    setToast(msg);
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => setToast(null), 3000);
  }

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const existing = await FinancialService.getSettings();
        if (existing) setSettings(existing);
      } catch {
        triggerToast('Erro ao carregar configurações financeiras.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  function update<K extends keyof FinancialSettings>(key: K, value: FinancialSettings[K]) {
    setSettings(prev => ({ ...prev, [key]: value, updatedAt: new Date().toISOString() }));
  }

  async function handleSave() {
    setSaving(true);
    try {
      await FinancialService.saveSettings(settings);
      triggerToast('Configurações financeiras salvas com sucesso!');
    } catch {
      triggerToast('Erro ao salvar configurações financeiras.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="text-center py-8">
        <span className="text-xs text-neutral-500 font-mono">Carregando configurações financeiras...</span>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {toast && (
        <div className="fixed top-6 right-6 z-[100] bg-white text-black text-[11px] font-mono font-bold px-4 py-2.5 rounded-lg shadow-xl">
          {toast}
        </div>
      )}

      <div className="bg-[#111111] border border-white/5 p-6 rounded-2xl space-y-5">
        <h3 className="text-xs font-mono font-black uppercase text-white tracking-wider border-b border-white/5 pb-2">
          Dados Financeiros
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[#0a0a0a] border border-white/5 rounded-xl p-4 space-y-2">
            <span className="text-[10px] font-mono font-bold text-neutral-400 uppercase block">Nome do Recebedor</span>
            <input
              type="text"
              value={settings.receiverName}
              onChange={(e) => update('receiverName', e.target.value)}
              className="w-full bg-[#050505] border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white placeholder-neutral-600 focus:outline-none focus:border-white/30 transition-colors"
              placeholder="Ex: NØIRSON Engenharia Ltda"
            />
          </div>

          <div className="bg-[#0a0a0a] border border-white/5 rounded-xl p-4 space-y-2">
            <span className="text-[10px] font-mono font-bold text-neutral-400 uppercase block">Banco</span>
            <input
              type="text"
              value={settings.bank}
              onChange={(e) => update('bank', e.target.value)}
              className="w-full bg-[#050505] border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white placeholder-neutral-600 focus:outline-none focus:border-white/30 transition-colors"
              placeholder="Ex: Banco do Brasil / NuConta"
            />
          </div>

          <div className="bg-[#0a0a0a] border border-white/5 rounded-xl p-4 space-y-2">
            <span className="text-[10px] font-mono font-bold text-neutral-400 uppercase block">Tipo da Chave PIX</span>
            <select
              value={settings.pixKeyType}
              onChange={(e) => update('pixKeyType', e.target.value as FinancialSettings['pixKeyType'])}
              className="w-full bg-[#050505] border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-white/30 transition-colors"
            >
              {PIX_KEY_TYPES.map(t => (
                <option key={t.value} value={t.value} className="bg-[#050505]">{t.label}</option>
              ))}
            </select>
          </div>

          <div className="bg-[#0a0a0a] border border-white/5 rounded-xl p-4 space-y-2">
            <span className="text-[10px] font-mono font-bold text-neutral-400 uppercase block">Chave PIX</span>
            <input
              type="text"
              value={settings.pixKey}
              onChange={(e) => update('pixKey', e.target.value)}
              className="w-full bg-[#050505] border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white placeholder-neutral-600 focus:outline-none focus:border-white/30 transition-colors"
              placeholder="Digite a chave PIX"
            />
          </div>
        </div>

        <div className="bg-[#0a0a0a] border border-white/5 rounded-xl p-4 space-y-2">
          <span className="text-[10px] font-mono font-bold text-neutral-400 uppercase block">Mensagem exibida após o pagamento</span>
          <textarea
            value={settings.paymentMessage}
            onChange={(e) => update('paymentMessage', e.target.value)}
            rows={2}
            className="w-full bg-[#050505] border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white placeholder-neutral-600 focus:outline-none focus:border-white/30 transition-colors resize-none"
            placeholder="Ex: Seu pagamento foi confirmado. Sua ordem de serviço será iniciada em até 24 horas úteis."
          />
        </div>

        <div className="bg-[#0a0a0a] border border-white/5 rounded-xl p-4 space-y-2">
          <span className="text-[10px] font-mono font-bold text-neutral-400 uppercase block">Observações para pagamento</span>
          <textarea
            value={settings.paymentObservations}
            onChange={(e) => update('paymentObservations', e.target.value)}
            rows={2}
            className="w-full bg-[#050505] border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white placeholder-neutral-600 focus:outline-none focus:border-white/30 transition-colors resize-none"
            placeholder="Ex: Após o pagamento, envie o comprovante através do portal do cliente."
          />
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="bg-white text-black text-[11px] font-mono font-bold uppercase px-6 py-3 rounded-lg hover:brightness-110 transition-all disabled:opacity-50"
        >
          {saving ? 'Salvando...' : 'Salvar alterações'}
        </button>
      </div>
    </div>
  );
}
