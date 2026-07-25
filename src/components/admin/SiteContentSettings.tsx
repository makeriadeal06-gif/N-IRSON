import React, { useState, useEffect, useRef, useCallback, memo } from 'react';
import { cloudinaryService } from '../../services/cloudinary';
import { SiteContentService, ProjectService, OrderService } from '../../services/domainServices';
import type { SiteContent, Project, Order } from '../../entities';

interface ContentDef {
  type: string;
  label: string;
  group: string;
  kind: 'text' | 'image';
}

const CONTENT_DEFS: ContentDef[] = [
  { type: 'company_name', label: 'Nome da Empresa', group: 'INFORMAÇÕES GERAIS', kind: 'text' },
  { type: 'company_address', label: 'Endereço', group: 'INFORMAÇÕES GERAIS', kind: 'text' },
  { type: 'company_city', label: 'Cidade', group: 'INFORMAÇÕES GERAIS', kind: 'text' },
  { type: 'company_state', label: 'Estado', group: 'INFORMAÇÕES GERAIS', kind: 'text' },
  { type: 'company_zip', label: 'CEP', group: 'INFORMAÇÕES GERAIS', kind: 'text' },
  { type: 'company_hours', label: 'Horário de Funcionamento', group: 'INFORMAÇÕES GERAIS', kind: 'text' },
  { type: 'company_description', label: 'Descrição Institucional', group: 'INFORMAÇÕES GERAIS', kind: 'text' },
  { type: 'contact_whatsapp', label: 'WhatsApp', group: 'CONTATO', kind: 'text' },
  { type: 'contact_instagram', label: 'Instagram', group: 'CONTATO', kind: 'text' },
  { type: 'contact_email', label: 'Email Comercial', group: 'CONTATO', kind: 'text' },
  { type: 'contact_qr_code', label: 'QR Code Instagram', group: 'CONTATO', kind: 'image' },
  { type: 'social_instagram', label: 'Instagram', group: 'REDES SOCIAIS', kind: 'text' },
  { type: 'social_facebook', label: 'Facebook', group: 'REDES SOCIAIS', kind: 'text' },
  { type: 'social_linkedin', label: 'LinkedIn', group: 'REDES SOCIAIS', kind: 'text' },
  { type: 'social_github', label: 'GitHub', group: 'REDES SOCIAIS', kind: 'text' },
  { type: 'social_youtube', label: 'YouTube', group: 'REDES SOCIAIS', kind: 'text' },
  { type: 'social_tiktok', label: 'TikTok', group: 'REDES SOCIAIS', kind: 'text' },
  { type: 'social_threads', label: 'Threads', group: 'REDES SOCIAIS', kind: 'text' },
];

function makeDefaultContent(def: ContentDef): SiteContent {
  return { id: def.type, type: def.type, label: def.label, value: '', updatedAt: new Date().toISOString() };
}

let toastTimeout: ReturnType<typeof setTimeout>;

const SiteContentSettings = memo(function SiteContentSettings() {
  const [textItems, setTextItems] = useState<Record<string, SiteContent>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [featuredProjects, setFeaturedProjects] = useState<(Project & { orderId: string })[]>([]);
  const [uploadingProjectId, setUploadingProjectId] = useState<string | null>(null);
  const [uploadingProjectField, setUploadingProjectField] = useState<string | null>(null);

  const [imageUploadingType, setImageUploadingType] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingImageType, setPendingImageType] = useState<string | null>(null);

  const fetchFeaturedProjects = useCallback(async () => {
    try {
      const [allOrders, allProjects] = await Promise.all([
        OrderService.listOrders(),
        ProjectService.listProjects(),
      ]);
      const featuredOrders = allOrders.filter(o => o.featured);
      const joined = featuredOrders.map(order => {
        const project = allProjects.find(p => p.id === order.projectId);
        if (!project) return null;
        return {
          orderId: order.id,
          id: project.id,
          name: project.name,
          clientName: project.clientName,
          clientId: project.clientId,
          description: project.description,
          category: project.category,
          startDate: project.startDate as string,
          endDate: project.endDate as string | undefined,
          status: project.status as any,
          budget: project.budget,
          coverImage: project.coverImage,
          beforeImage: project.beforeImage,
          duringImage: project.duringImage,
          afterImage: project.afterImage,
          createdAt: project.createdAt as string,
          updatedAt: project.updatedAt as string,
        };
      }).filter((item): item is NonNullable<typeof item> => item !== null);
      setFeaturedProjects(joined);
    } catch {
      // silent - avoid UI disruption during background refresh
    }
  }, []);

  function triggerToast(msg: string) {
    setToast(msg);
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => setToast(null), 3000);
  }

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [all, allOrders, allProjects] = await Promise.all([
        SiteContentService.list(),
        OrderService.listOrders(),
        ProjectService.listProjects(),
      ]);
      const featuredOrders = allOrders.filter(o => o.featured);
      const joined = featuredOrders.map(order => {
        const project = allProjects.find(p => p.id === order.projectId);
        if (!project) return null;
        return {
          orderId: order.id,
          id: project.id,
          name: project.name,
          clientName: project.clientName,
          clientId: project.clientId,
          description: project.description,
          category: project.category,
          startDate: project.startDate as string,
          endDate: project.endDate as string | undefined,
          status: project.status as any,
          budget: project.budget,
          coverImage: project.coverImage,
          beforeImage: project.beforeImage,
          duringImage: project.duringImage,
          afterImage: project.afterImage,
          createdAt: project.createdAt as string,
          updatedAt: project.updatedAt as string,
        };
      }).filter((item): item is NonNullable<typeof item> => item !== null);
      setFeaturedProjects(joined);

      const merged: Record<string, SiteContent> = {};
      for (const def of CONTENT_DEFS) {
        merged[def.type] = makeDefaultContent(def);
      }

      if (all && all.length > 0) {
        for (const item of all) {
          if (merged[item.type]) {
            merged[item.type] = item;
          }
        }
      }
      setTextItems(merged);
    } catch {
      triggerToast('Erro ao carregar conteúdo do site.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  useEffect(() => {
    const interval = setInterval(() => {
      fetchFeaturedProjects();
    }, 3000);
    return () => clearInterval(interval);
  }, [fetchFeaturedProjects]);

  function handleTextChange(type: string, value: string) {
    setTextItems(prev => ({
      ...prev,
      [type]: { ...prev[type], value, updatedAt: new Date().toISOString() },
    }));
  }

  function handleImageUploadClick(type: string) {
    setPendingImageType(type);
    fileInputRef.current?.click();
  }

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !pendingImageType) return;

    setImageUploadingType(pendingImageType);
    try {
const rawUrl = await cloudinaryService.uploadImage(file);
       const url = `${rawUrl}?v=${Date.now()}`;
       setTextItems(prev => ({
         ...prev,
         [pendingImageType]: { ...prev[pendingImageType], value: url, updatedAt: new Date().toISOString() },
       }));
      triggerToast(`Upload de "${file.name}" concluído.`);
    } catch (err) {
      triggerToast(`Erro no upload: ${err instanceof Error ? err.message : 'Erro desconhecido'}`);
    } finally {
      setImageUploadingType(null);
      setPendingImageType(null);
      if (e.target) e.target.value = '';
    }
  }

  function handleImageRemove(type: string) {
    setTextItems(prev => ({
      ...prev,
      [type]: { ...prev[type], value: '', updatedAt: new Date().toISOString() },
    }));
    triggerToast('Imagem removida.');
  }

  async function handleProjectImageUpload(orderId: string, field: string, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const project = featuredProjects.find(p => p.orderId === orderId);
    if (!project) {
      triggerToast('Projeto não encontrado na lista de destaques.');
      return;
    }
    if (!project.id) {
      triggerToast('Este projeto não possui um vínculo válido. Recrie ou associe o projeto antes de enviar imagens.');
      return;
    }

    console.table({
      orderId,
      projectId: project.id,
      field,
      file: file.name,
      action: 'UPLOAD_START'
    });

    setUploadingProjectId(orderId);
    setUploadingProjectField(field);
    try {
const rawUrl = await cloudinaryService.uploadImage(file);
       const url = `${rawUrl}?v=${Date.now()}`;
       console.table({
         orderId,
         projectId: project.id,
         field,
         cloudinaryUrl: rawUrl,
         savedUrl: url,
         action: 'UPLOAD_CLOUDINARY_DONE'
       });

       await ProjectService.updateProject(project.id, { [field]: url });

       const updated = await ProjectService.getProjectById(project.id);
       if (updated) {
         const saved = updated[field as keyof Project];
         if (saved !== url) {
           console.error('VALIDATION_FAILED: campo salvo difere do enviado', { expected: url, saved });
           triggerToast('Erro de validação: imagem salva não confere com o enviado.');
           return;
         }
       }

       setFeaturedProjects(prev => prev.map(p => p.orderId === orderId ? { ...p, [field]: url } : p));
      triggerToast(`Imagem "${field}" atualizada.`);
    } catch (err) {
      triggerToast(`Erro no upload: ${err instanceof Error ? err.message : 'Erro desconhecido'}`);
    } finally {
      setUploadingProjectId(null);
      setUploadingProjectField(null);
      if (e.target) e.target.value = '';
    }
  }

  async function handleProjectImageRemove(orderId: string, field: string) {
    const project = featuredProjects.find(p => p.orderId === orderId);
    if (!project) {
      triggerToast('Projeto não encontrado na lista de destaques.');
      return;
    }
    if (!project.id) {
      triggerToast('Este projeto não possui um vínculo válido. Recrie ou associe o projeto antes de enviar imagens.');
      return;
    }
    try {
      await ProjectService.updateProject(project.id, { [field]: '' });
      setFeaturedProjects(prev => prev.map(p => p.orderId === orderId ? { ...p, [field]: undefined } : p));
      triggerToast('Imagem removida.');
    } catch {
      triggerToast('Erro ao remover imagem.');
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      const entries = Object.values(textItems);
      await Promise.all(entries.map(item => SiteContentService.save(item)));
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
        <span className="text-xs text-neutral-500 font-mono">Carregando conteúdo do site...</span>
      </div>
    );
  }

  const groupedDefs = CONTENT_DEFS.reduce((acc, def) => {
    if (!acc[def.group]) acc[def.group] = [];
    acc[def.group].push(def);
    return acc;
  }, {} as Record<string, ContentDef[]>);

  const groupOrder = ['INFORMAÇÕES GERAIS', 'CONTATO', 'PROJETOS EM DESTAQUE', 'REDES SOCIAIS'];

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

      {groupOrder.map(group => {
        if (group === 'PROJETOS EM DESTAQUE') {
          return (
            <div key={group} className="bg-[#111111] border border-white/5 p-6 rounded-2xl space-y-4">
              <h3 className="text-xs font-mono font-black uppercase text-white tracking-wider border-b border-white/5 pb-2">
                PROJETOS EM DESTAQUE
              </h3>
              <p className="text-[10px] text-neutral-500 font-mono">
                Os projetos destacados na Home são carregados automaticamente. Gerencie as imagens de antes, durante e depois de cada projeto.
              </p>
              {featuredProjects.length === 0 ? (
                <p className="text-xs text-neutral-600 font-mono">Nenhum projeto em destaque no momento.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {featuredProjects.map(project => (
                    <div key={project.orderId} className="bg-[#0a0a0a] border border-white/5 rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold text-neutral-400 uppercase">{project.name}</span>
                        <span className="text-[8px] font-mono text-neutral-600">{project.orderId}</span>
                      </div>

                      {/* Cover Image */}
                      <div className="space-y-1.5">
                        <span className="text-[9px] font-mono text-neutral-500 uppercase block">Imagem Principal</span>
                        {project.coverImage ? (
                          <div className="relative group/image">
                            <img
                              src={project.coverImage}
                              alt={`${project.name} - cover`}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-28 object-cover rounded-lg border border-white/5"
                            />
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/image:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                              <label className="text-[9px] font-mono font-bold uppercase bg-white text-black px-2.5 py-1.5 rounded-lg cursor-pointer">
                                {uploadingProjectId === project.orderId && uploadingProjectField === 'coverImage' ? 'Enviando...' : 'Substituir'}
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  disabled={uploadingProjectId === project.orderId}
                                  onChange={(e) => handleProjectImageUpload(project.orderId, 'coverImage', e)}
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => handleProjectImageRemove(project.orderId, 'coverImage')}
                                className="text-[9px] font-mono font-bold uppercase bg-red-500/20 text-red-400 px-2.5 py-1.5 rounded-lg"
                              >
                                Remover
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="w-full h-28 bg-[#050505] border border-dashed border-white/10 rounded-lg flex items-center justify-center">
                            <label className="text-[9px] font-mono font-bold uppercase bg-white/10 text-neutral-300 hover:bg-white/20 hover:text-white px-3 py-2 rounded-lg transition-colors cursor-pointer">
                              {uploadingProjectId === project.orderId && uploadingProjectField === 'coverImage' ? 'Enviando...' : 'Upload'}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                disabled={uploadingProjectId === project.orderId}
                                onChange={(e) => handleProjectImageUpload(project.orderId, 'coverImage', e)}
                              />
                            </label>
                          </div>
                        )}
                      </div>

                      {(['beforeImage', 'duringImage', 'afterImage'] as const).map(field => (
                        <div key={field} className="space-y-1.5">
                          <span className="text-[9px] font-mono text-neutral-500 uppercase block">
                            {field === 'beforeImage' ? 'Imagem Antes' : field === 'duringImage' ? 'Imagem Durante' : 'Imagem Depois'}
                          </span>
                          {project[field] ? (
                            <div className="relative group/image">
                              <img
                                src={project[field]}
                                alt={`${project.name} - ${field}`}
                                loading="lazy"
                                decoding="async"
                                className="w-full h-28 object-cover rounded-lg border border-white/5"
                              />
                              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/image:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                                <label className="text-[9px] font-mono font-bold uppercase bg-white text-black px-2.5 py-1.5 rounded-lg cursor-pointer">
                                  {uploadingProjectId === project.orderId && uploadingProjectField === field ? 'Enviando...' : 'Substituir'}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    disabled={uploadingProjectId === project.orderId}
                                    onChange={(e) => handleProjectImageUpload(project.orderId, field, e)}
                                  />
                                </label>
                                <button
                                  type="button"
                                  onClick={() => handleProjectImageRemove(project.orderId, field)}
                                  className="text-[9px] font-mono font-bold uppercase bg-red-500/20 text-red-400 px-2.5 py-1.5 rounded-lg"
                                >
                                  Remover
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="w-full h-28 bg-[#050505] border border-dashed border-white/10 rounded-lg flex items-center justify-center">
                              <label className="text-[9px] font-mono font-bold uppercase bg-white/10 text-neutral-300 hover:bg-white/20 hover:text-white px-3 py-2 rounded-lg transition-colors cursor-pointer">
                                {uploadingProjectId === project.orderId && uploadingProjectField === field ? 'Enviando...' : 'Upload'}
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  disabled={uploadingProjectId === project.orderId}
                                  onChange={(e) => handleProjectImageUpload(project.orderId, field, e)}
                                />
                              </label>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        }

        const defs = groupedDefs[group];
        if (!defs) return null;

        return (
          <div key={group} className="bg-[#111111] border border-white/5 p-6 rounded-2xl space-y-4">
            <h3 className="text-xs font-mono font-black uppercase text-white tracking-wider border-b border-white/5 pb-2">
              {group}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {defs.map(def => {
                const item = textItems[def.type];
                const isUploading = imageUploadingType === def.type;

                if (def.kind === 'text') {
                  return (
                    <div key={def.type} className="bg-[#0a0a0a] border border-white/5 rounded-xl p-4 space-y-2">
                      <span className="text-[10px] font-mono font-bold text-neutral-400 uppercase block">{def.label}</span>
                      <input
                        type="text"
                        value={item?.value || ''}
                        onChange={(e) => handleTextChange(def.type, e.target.value)}
                        className="w-full bg-[#050505] border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white placeholder-neutral-600 focus:outline-none focus:border-white/30 transition-colors"
                        placeholder={`Digite ${def.label.toLowerCase()}...`}
                      />
                    </div>
                  );
                }

                return (
                  <div key={def.type} className="bg-[#0a0a0a] border border-white/5 rounded-xl p-4 space-y-3">
                    <span className="text-[10px] font-mono font-bold text-neutral-400 uppercase block">{def.label}</span>

                    {item?.value ? (
                      <div className="relative group/image">
                        <img
                          src={item.value}
                          alt={def.label}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-28 object-cover rounded-lg border border-white/5"
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/image:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleImageUploadClick(def.type)}
                            className="text-[9px] font-mono font-bold uppercase bg-white text-black px-2.5 py-1.5 rounded-lg"
                          >
                            Substituir
                          </button>
                          <button
                            type="button"
                            onClick={() => handleImageRemove(def.type)}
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
                            onClick={() => handleImageUploadClick(def.type)}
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
        );
      })}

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
});

export default SiteContentSettings;
