import { useSiteContent } from '../utils/siteContent';
import { X, Instagram, MessageCircle, Mail } from 'lucide-react';

interface ContactModalProps {
  open: boolean;
  onClose: () => void;
}

export default function ContactModal({ open, onClose }: ContactModalProps) {
  const siteContent = useSiteContent();

  const whatsapp = siteContent['contact_whatsapp'] || '';
  const instagram = siteContent['contact_instagram'] || '';
  const email = siteContent['contact_email'] || '';
  const qrCode = siteContent['contact_qr_code'] || '';

  if (!open) return null;

  const whatsappLink = whatsapp
    ? `https://wa.me/${whatsapp.replace(/\D/g, '')}`
    : '#';

  const instagramLink = instagram
    ? `https://instagram.com/${instagram.replace('@', '')}`
    : '#';

  const emailLink = email ? `mailto:${email}` : '#';

  const hasData = whatsapp || instagram || email || qrCode;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[#0b0b0d] border border-white/10 p-6 md:p-8 rounded-2xl w-full max-w-lg shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-neutral-500 hover:text-white transition-colors z-10"
        >
          <X size={18} />
        </button>

        <div className="text-center mb-6">
          <div className="text-[9px] font-mono text-neutral-600 tracking-[0.3em] uppercase mb-2">
            ─────────────────────
          </div>
          <h2 className="text-base font-mono font-black tracking-[0.15em] text-white uppercase">
            FALE CONOSCO
          </h2>
          <div className="text-[9px] font-mono text-neutral-600 tracking-[0.3em] uppercase mt-2">
            ─────────────────────
          </div>
        </div>

        {!hasData ? null : (
          <div className="flex flex-col md:flex-row md:items-start gap-6 md:gap-8">
            {qrCode && (
              <div className="flex flex-col items-center gap-2 shrink-0">
                <img
                  src={qrCode}
                  alt="QR Code Instagram"
                  className="w-36 h-36 md:w-40 md:h-40 object-contain rounded-xl border border-white/5"
                />
                <span className="text-[9px] font-mono text-neutral-500 uppercase tracking-wider text-center leading-relaxed">
                  Escaneie para acessar
                  <br />
                  nosso Instagram.
                </span>
                <div className="w-full text-[9px] font-mono text-neutral-600 tracking-[0.3em] uppercase md:hidden text-center mt-1">
                  ───────────────
                </div>
              </div>
            )}

            <div className="flex-1 space-y-3 w-full">
              {instagram && (
                <a
                  href={instagramLink}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 p-3 rounded-xl bg-[#111] border border-white/5 hover:border-white/20 hover:bg-[#111] transition-all group"
                >
                  <div className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center shrink-0 group-hover:bg-white/10 transition-colors">
                    <Instagram size={18} className="text-neutral-400 group-hover:text-white transition-colors" />
                  </div>
                  <div>
                    <span className="text-[8px] text-neutral-500 font-mono block uppercase tracking-wider">Instagram</span>
                    <span className="text-sm font-bold text-neutral-300 group-hover:text-white transition-colors">{instagram}</span>
                  </div>
                </a>
              )}

              {whatsapp && (
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 p-3 rounded-xl bg-[#111] border border-white/5 hover:border-white/20 hover:bg-[#111] transition-all group"
                >
                  <div className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center shrink-0 group-hover:bg-white/10 transition-colors">
                    <MessageCircle size={18} className="text-neutral-400 group-hover:text-white transition-colors" />
                  </div>
                  <div>
                    <span className="text-[8px] text-neutral-500 font-mono block uppercase tracking-wider">WhatsApp</span>
                    <span className="text-sm font-bold text-neutral-300 group-hover:text-white transition-colors">{whatsapp}</span>
                  </div>
                </a>
              )}

              {email && (
                <a
                  href={emailLink}
                  className="flex items-center gap-3 p-3 rounded-xl bg-[#111] border border-white/5 hover:border-white/20 hover:bg-[#111] transition-all group"
                >
                  <div className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center shrink-0 group-hover:bg-white/10 transition-colors">
                    <Mail size={18} className="text-neutral-400 group-hover:text-white transition-colors" />
                  </div>
                  <div>
                    <span className="text-[8px] text-neutral-500 font-mono block uppercase tracking-wider">Email</span>
                    <span className="text-sm font-bold text-neutral-300 group-hover:text-white transition-colors">{email}</span>
                  </div>
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
