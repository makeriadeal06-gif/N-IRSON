import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, AlertTriangle, Trash2 } from 'lucide-react';

interface DeleteConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  itemName?: string;
  confirmText?: string;
}

export default function DeleteConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  itemName,
  confirmText = "Confirmar Exclusão"
}: DeleteConfirmationModalProps) {
  const [typedConfirm, setTypedConfirm] = useState('');

  // Reset state when opened or closed
  useEffect(() => {
    if (isOpen) {
      setTypedConfirm('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isButtonEnabled = typedConfirm.trim().toUpperCase() === 'EXCLUIR';

  const handleConfirm = () => {
    if (isButtonEnabled) {
      onConfirm();
      onClose();
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/85 backdrop-blur-md"
        />

        {/* Modal Container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative w-full max-w-md bg-[#0d0d0f] border border-red-950/40 rounded-2xl overflow-hidden shadow-2xl z-10 font-sans"
        >
          {/* Top warning line decoration */}
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-red-500/80 to-transparent" />

          {/* Header */}
          <div className="flex justify-between items-center px-6 py-5 border-b border-white/5 bg-red-950/5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-red-500/10 border border-red-500/25 flex items-center justify-center text-red-400">
                <AlertTriangle size={16} />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-red-400">{title}</h3>
                <p className="text-[9px] font-mono text-neutral-500 uppercase tracking-widest">AÇÃO CRÍTICA & IRREVERSÍVEL</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-neutral-400 hover:text-white p-1 rounded-md hover:bg-white/5 transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-5 text-left">
            <div className="space-y-2">
              <p className="text-xs text-neutral-300 leading-relaxed">
                {message}
              </p>
              {itemName && (
                <div className="bg-red-500/5 border border-red-500/10 rounded-lg p-3 text-xs font-mono text-neutral-200 break-all select-all flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 flex-shrink-0" />
                  <div>
                    <span className="text-[10px] text-neutral-500 uppercase font-bold block mb-0.5 font-sans">Item Identificado:</span>
                    {itemName}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <label className="text-[10px] font-sans font-bold text-neutral-400 uppercase tracking-wider block">
                Para confirmar, digite <span className="text-red-400 font-mono font-bold select-all">EXCLUIR</span> abaixo:
              </label>
              <input
                type="text"
                value={typedConfirm}
                onChange={(e) => setTypedConfirm(e.target.value)}
                placeholder="EXCLUIR"
                className="w-full bg-[#121214] border border-white/5 focus:border-red-500/50 rounded-xl px-4 py-2.5 text-xs font-mono text-white tracking-widest placeholder-neutral-600 focus:outline-none transition-all text-center uppercase"
                autoFocus
              />
            </div>
          </div>

          {/* Actions */}
          <div className="px-6 py-4 bg-black/40 border-t border-white/5 flex justify-end gap-2.5">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-sans text-neutral-400 hover:text-white bg-white/0 hover:bg-white/5 border border-transparent hover:border-white/5 transition-all cursor-pointer"
            >
              Cancelar
            </button>
            <button
              disabled={!isButtonEnabled}
              onClick={handleConfirm}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-sans font-bold transition-all border ${
                isButtonEnabled
                  ? 'bg-red-950/20 text-red-400 border-red-900/30 hover:bg-red-500 hover:text-white hover:border-red-500 cursor-pointer shadow-sm'
                  : 'bg-neutral-900/40 text-neutral-600 border-neutral-900 cursor-not-allowed'
              }`}
            >
              <Trash2 size={13} />
              {confirmText}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
