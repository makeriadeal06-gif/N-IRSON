import { useState, FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Phone, Mail, MapPin, CheckCircle, Send, Landmark, ShieldAlert, Cpu, MessageCircle, Instagram } from 'lucide-react';
import { useSiteContent } from '../utils/siteContent';

export default function CTASection() {
  const siteContent = useSiteContent();
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    telefone: '',
    empresa: '',
    servico: 'automacao',
    mensagem: '',
  });

  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!formData.nome || !formData.email || !formData.mensagem) {
      alert('Por favor, preencha os campos obrigatórios (Nome, E-mail e Mensagem).');
      return;
    }
    // Simulate successful form submit
    setSubmitted(true);
    setTimeout(() => {
      // Clear form
      setFormData({
        nome: '',
        email: '',
        telefone: '',
        empresa: '',
        servico: 'automacao',
        mensagem: '',
      });
    }, 5000);
  };

  const advantages = [
    { title: 'CREA Ativo', desc: 'Engenheiros e técnicos certificados com CREA e ART em todos os projetos.' },
    { title: 'Normas Técnicas', desc: 'Atendimento estrito às diretrizes de segurança da NR-10, NR-12 e ISO 9001.' },
    { title: 'Suporte 24h', desc: 'Canal de atendimento emergencial dedicado para clientes com contrato ativo.' },
    { title: 'Foco em Eficiência', desc: 'Sistemas focados na redução do consumo de insumos elétricos e desperdício.' },
  ];

  return (
    <section id="cta" className="py-24 bg-surface-container-lowest w-full relative overflow-hidden">
      {/* Decorative vector overlays */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/2 rounded-full blur-[140px] pointer-events-none"></div>

      <div className="max-w-[1440px] mx-auto px-6 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-16 relative">
        
        {/* Left Side: Text and Contact Details */}
        <div className="lg:col-span-5 space-y-8">
          <div className="space-y-4">
            <div className="font-mono text-xs text-primary font-bold uppercase tracking-wider">
              Fale Conosco
            </div>
            <h2 className="font-sans text-3xl md:text-4xl font-extrabold tracking-tighter text-white">
              Pronto para iniciar <br />seu projeto?
            </h2>
            <p className="text-on-surface-variant text-base leading-relaxed">
              Entre em contato conosco hoje mesmo e garanta uma parceria de excelência técnica para suas demandas de automação, engenharia e montagem.
            </p>
          </div>

          {/* Quick Technical Guidelines */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4">
            {advantages.map((adv, idx) => (
              <div key={idx} className="space-y-1 bg-surface-container/40 p-4 rounded-xl border border-white/5">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                  <h4 className="font-sans text-sm font-bold text-white">{adv.title}</h4>
                </div>
                <p className="text-on-surface-variant text-xs leading-relaxed">{adv.desc}</p>
              </div>
            ))}
          </div>

          {/* Office Details — consumido do painel administrativo */}
          <div className="space-y-4 pt-4 border-t border-white/5 font-mono text-xs text-on-surface-variant">
            {siteContent['company_address'] && (
              <div className="flex items-center gap-3">
                <MapPin size={16} className="text-primary shrink-0" />
                <span>{siteContent['company_address']}</span>
              </div>
            )}
            {siteContent['contact_whatsapp'] && (
              <div className="flex items-center gap-3">
                <MessageCircle size={16} className="text-primary shrink-0" />
                <span>{siteContent['contact_whatsapp']}</span>
              </div>
            )}
            {siteContent['contact_email'] && (
              <div className="flex items-center gap-3">
                <Mail size={16} className="text-primary shrink-0" />
                <span>{siteContent['contact_email']}</span>
              </div>
            )}
            {siteContent['contact_qr_code'] && (
              <div className="flex items-center gap-3 pt-2">
                <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center shrink-0 overflow-hidden p-1">
                  <img
                    src={siteContent['contact_qr_code']}
                    alt="QR Code Instagram"
                    className="w-full h-full object-contain"
                  />
                </div>
                {siteContent['contact_instagram'] && (
                  <span className="text-[10px] text-on-surface-variant font-mono">Siga {siteContent['contact_instagram']} no Instagram</span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Contact Form Card */}
        <div className="lg:col-span-7">
          <div className="glass-panel p-6 md:p-8 rounded-2xl relative overflow-hidden">
            <AnimatePresence mode="wait">
              {!submitted ? (
                <motion.form 
                  key="form"
                  initial={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onSubmit={handleSubmit}
                  className="space-y-5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="font-mono text-[11px] text-on-surface-variant uppercase tracking-wider font-semibold">
                        Nome Completo *
                      </label>
                      <input 
                        type="text" 
                        required
                        value={formData.nome}
                        onChange={(e) => setFormData({...formData, nome: e.target.value})}
                        placeholder="Ex: Carlos Mendes"
                        className="w-full bg-surface-container text-white border border-white/10 rounded-lg p-3 text-sm focus:border-primary/50 focus:outline-none transition-colors"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="font-mono text-[11px] text-on-surface-variant uppercase tracking-wider font-semibold">
                        E-mail Corporativo *
                      </label>
                      <input 
                        type="email" 
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({...formData, email: e.target.value})}
                        placeholder="Ex: carlos@empresa.com"
                        className="w-full bg-surface-container text-white border border-white/10 rounded-lg p-3 text-sm focus:border-primary/50 focus:outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="font-mono text-[11px] text-on-surface-variant uppercase tracking-wider font-semibold">
                        Telefone / WhatsApp
                      </label>
                      <input 
                        type="tel" 
                        value={formData.telefone}
                        onChange={(e) => setFormData({...formData, telefone: e.target.value})}
                        placeholder="Ex: (11) 99999-9999"
                        className="w-full bg-surface-container text-white border border-white/10 rounded-lg p-3 text-sm focus:border-primary/50 focus:outline-none transition-colors"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="font-mono text-[11px] text-on-surface-variant uppercase tracking-wider font-semibold">
                        Nome da Empresa
                      </label>
                      <input 
                        type="text" 
                        value={formData.empresa}
                        onChange={(e) => setFormData({...formData, empresa: e.target.value})}
                        placeholder="Ex: Petrobras S.A."
                        className="w-full bg-surface-container text-white border border-white/10 rounded-lg p-3 text-sm focus:border-primary/50 focus:outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-mono text-[11px] text-on-surface-variant uppercase tracking-wider font-semibold">
                      Área de Interesse
                    </label>
                    <select 
                      value={formData.servico}
                      onChange={(e) => setFormData({...formData, servico: e.target.value})}
                      className="w-full bg-surface-container text-white border border-white/10 rounded-lg p-3 text-sm focus:border-primary/50 focus:outline-none transition-colors"
                    >
                      <option value="automacao">Automação de Processos</option>
                      <option value="eletrica">Elétrica Industrial</option>
                      <option value="eletronica">Desenvolvimento Eletrônico</option>
                      <option value="cad">Projetos CAD 3D</option>
                      <option value="impressao">Impressão 3D e Prototipagem</option>
                      <option value="consultoria">Consultoria Técnica e ART</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-mono text-[11px] text-on-surface-variant uppercase tracking-wider font-semibold">
                      Sua Mensagem *
                    </label>
                    <textarea 
                      required
                      rows={4}
                      value={formData.mensagem}
                      onChange={(e) => setFormData({...formData, mensagem: e.target.value})}
                      placeholder="Descreva brevemente as necessidades técnicas do seu projeto..."
                      className="w-full bg-surface-container text-white border border-white/10 rounded-lg p-3 text-sm focus:border-primary/50 focus:outline-none transition-colors resize-none"
                    />
                  </div>

                  {/* Submission row */}
                  <button
                    type="submit"
                    className="w-full bg-primary-container text-on-primary-container hover:brightness-110 active:scale-98 py-4 px-6 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-primary/10"
                  >
                    Enviar Mensagem
                    <Send size={15} />
                  </button>
                </motion.form>
              ) : (
                <motion.div 
                  key="success"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="py-12 flex flex-col items-center text-center space-y-4"
                >
                  <div className="w-16 h-16 bg-success-glow/10 border border-success-glow/20 rounded-full flex items-center justify-center mb-2">
                    <CheckCircle className="text-success-glow animate-bounce" size={32} />
                  </div>
                  <h3 className="font-sans text-xl font-extrabold text-white">Solicitação Recebida!</h3>
                  <p className="text-on-surface-variant text-sm max-w-sm leading-relaxed">
                    Agradecemos seu contato. Nossa equipe técnica de engenharia analisará as informações enviadas e entrará em contato em até <strong>24 horas úteis</strong>.
                  </p>
                  <button 
                    onClick={() => setSubmitted(false)}
                    className="font-mono text-xs uppercase font-bold text-primary hover:underline pt-4 cursor-pointer"
                  >
                    Enviar outra solicitação
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

      </div>
    </section>
  );
}
