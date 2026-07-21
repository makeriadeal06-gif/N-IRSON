import React, { useState, useEffect, useRef } from 'react';
import { cloudinaryService } from '../../services/cloudinary';
import { InstitutionalContentService } from '../../services/domainServices';
import type { InstitutionalContent, InstitutionalContentType } from '../../entities';

const CONTENT_ITEMS: { type: InstitutionalContentType; label: string; group: string }[] = [
  { type: 'project_01', label: 'Imagem Projeto 01', group: 'PROJETOS EM DESTAQUE' },
  { type: 'project_02', label: 'Imagem Projeto 02', group: 'PROJETOS EM DESTAQUE' },
  { type: 'project_03', label: 'Imagem Projeto 03', group: 'PROJETOS EM DESTAQUE' },
  { type: 'project_04', label: 'Imagem Projeto 04', group: 'PROJETOS EM DESTAQUE' },
  { type: 'qr_code_instagram', label: 'QR Code Instagram', group: 'CONTATO' },
];

const DEFAULT_CONTENT: Record<InstitutionalContentType, InstitutionalContent> = {
  project_01: { id: 'project_01', type: 'project_01', url: '', label: 'Imagem Projeto 01', updatedAt: new Date().toISOString() },
  project_02: { id: 'project_02', type: 'project_02', url: '', label: 'Imagem Projeto 02', updatedAt: new Date().toISOString() },
  project_03: { id: 'project_03', type: 'project_03', url: '', label: 'Imagem Projeto 03', updatedAt: new Date().toISOString() },
  project_04: { id: 'project_04', type: 'project_04', url: '', label: 'Imagem Projeto 04', updatedAt: new Date().toISOString() },
  qr_code_instagram: { id: 'qr_code_instagram', type: 'qr_code_instagram', url: '', label: 'QR Code Instagram', updatedAt: new Date().toISOString() },
};

let toastTimeout: ReturnType<typeof setTimeout>;

export default function InstitutionalContentSettings() {
  const [items, setItems] = useState<Record<InstitutionalContentType, InstitutionalContent>>(DEFAULT_CONTENT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [uploadingType, setUploadingType] = useState<InstitutionalContentType | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingType, setPendingType] = useState<InstitutionalContentType | null>(null);

  useEffect(() => {
    loadContent();
  }, []);

  function triggerToast(msg: string) {
    setToast(msg);
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => setToast(null), 3000);
  }

  async function loadContent() {
    setLoading(true);
    try {
      const all = await InstitutionalContentService.list();
      if (all && all.length > 0) {
        const merged = { ...DEFAULT_CONTENT };
        for (const item of all) {
          const t = item.type as InstitutionalContentType;
          if (merged[t]) {
            merged[t] = item;
          }
        }
        setItems(merged);
      }
    } catch {
      triggerToast('Erro ao carregar conteúdo institucional.');
    } finally {
      setLoading(false);
    }
  }

  function handleUploadClick(type: InstitutionalContentType) {
    setPendingType(type);
    fileInputRef.current?.click();
  }

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !pendingType) return;

    setUploadingType(pendingType);
    try {
      const url = await cloudinaryService.uploadImage(file);
      setItems(prev => ({
        ...prev,
        [pendingType]: { ...prev[pendingType], url, updatedAt: new Date().toISOString() },
      }));
      triggerToast(`Upload de "${file.name}" concluído.`);
    } catch (err) {
      triggerToast(`Erro no upload: ${err instanceof Error ? err.message : 'Erro desconhecido'}`);
    } finally {
      setUploadingType(null);
      setPendingType(null);
      if (e.target) e.target.value = '';
    }
  }

  function handleRemove(type: InstitutionalContentType) {
    setItems(prev => ({
      ...prev,
      [type]: { ...prev[type], url: '', updatedAt: new Date().toISOString() },
    }));
    triggerToast('Imagem removida.');
  }

  async function handleSave() {
    setSaving(true);
    try {
      const entries = Object.values(items);
      await Promise.all(entries.map(item => InstitutionalContentService.save(item)));
      triggerToast('Alterações salvas com sucesso!');
    } catch {
      triggerToast('Erro ao salvar alterações.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="text-center py-8">
        <span className="text-xs text-neutral-500 font-mono">Carregando conteúdo institucional...</span>
      </div>
    );
  }

  const groupedItems = CONTENT_ITEMS.reduce((acc, item) => {
    if (!acc[item.group]) acc[item.group] = [];
    acc[item.group].push(item);
    return acc;
  }, {} as Record<string, typeof CONTENT_ITEMS>);

  return (
    <div className="w-full space-y-6">
      {toast && (
        <div className="fixed top-6 right-6 z-[100] bg-white text-black text-[11px] font-mono font-bold px-4 py-2.5 rounded-lg shadow-xl">
          {toast}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileSelected}
      />

      {Object.entries(groupedItems).map(([group, groupItems]) => (
        <div key={group} className="bg-[#111111] border border-white/5 p-6 rounded-2xl space-y-4">
          <h3 className="text-xs font-mono font-black uppercase text-white tracking-wider border-b border-white/5 pb-2">
            {group}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {groupItems.map(({ type, label }) => {
              const item = items[type];
              const isUploading = uploadingType === type;

              return (
                <div key={type} className="bg-[#0a0a0a] border border-white/5 rounded-xl p-4 space-y-3">
                  <span className="text-[10px] font-mono font-bold text-neutral-400 uppercase block">{label}</span>

                  {item.url ? (
                    <div className="relative group/image">
                      <img
                        src={item.url}
                        alt={label}
                        className="w-full h-28 object-cover rounded-lg border border-white/5"
                      />
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/image:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleUploadClick(type)}
                          className="text-[9px] font-mono font-bold uppercase bg-white text-black px-2.5 py-1.5 rounded-lg"
                        >
                          Substituir
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemove(type)}
                          className="text-[9px] font-mono font-bold uppercase bg-red-500/20 text-red-400 px-2.5 py-1.5 rounded-lg"
                        >
                          Remover
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full h-28 bg-[#050505] border border-dashed border-white/10 rounded-lg flex items-center justify-center">
                      {isUploading ? (
                        <span className="text-[10px] text-neutral-500 font-mono">Enviando...</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleUploadClick(type)}
                          className="text-[9px] font-mono font-bold uppercase bg-white/10 text-neutral-300 hover:bg-white/20 hover:text-white px-3 py-2 rounded-lg transition-colors"
                        >
                          Upload
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}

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
