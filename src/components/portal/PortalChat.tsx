import { useState, useEffect, useRef, FormEvent } from 'react';
import {
  Send, ShieldCheck, Terminal, AlertCircle, RefreshCw, User
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { doc, updateDoc } from 'firebase/firestore';
import { User as UserType, Conversation, ChatMessage } from '../../entities';
import { ChatService } from '../../services/domainServices';
import { db } from '../../services/firebase';

interface PortalChatProps {
  user: UserType;
}

export default function PortalChat({ user }: PortalChatProps) {
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const shouldAutoScrollRef = useRef(true);

  useEffect(() => {
    if (shouldAutoScrollRef.current) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  useEffect(() => {
    if (!db || !conversation || messages.length === 0) return;

    const unreadAdminMessages = messages.filter(
      message => message.senderType === 'admin' && !message.read
    );

    if (unreadAdminMessages.length === 0 && conversation.unreadCountClient === 0) return;

    const readAt = new Date().toISOString();
    const updates = unreadAdminMessages.map(message =>
      updateDoc(doc(db, 'conversations', conversation.conversationId, 'messages', message.messageId), {
        read: true,
        readAt,
      })
    );

    if (conversation.unreadCountClient > 0) {
      updates.push(updateDoc(doc(db, 'conversations', conversation.conversationId), {
        unreadCountClient: 0,
      }));
    }

    Promise.all(updates).catch(error => {
      console.error('Error marking support messages as read:', error);
      setErrorMsg('Atendimento carregado, mas não foi possível atualizar o status de leitura.');
    });
  }, [conversation, messages]);

  useEffect(() => {
    if (!user?.id) {
      setIsInitializing(false);
      setErrorMsg('Não foi possível identificar o cliente autenticado.');
      return;
    }

    let cancelled = false;
    let unsubscribeConversation: (() => void) | undefined;
    let unsubscribeMessages: (() => void) | undefined;

    const setupSupportConversation = async () => {
      try {
        setIsInitializing(true);
        setErrorMsg(null);

        let supportConversation = await ChatService.getSupportConversationByClientId(user.id);

        if (!supportConversation) {
          supportConversation = await ChatService.createSupportConversation(user.id, 'admin_user_id');
        }

        if (cancelled) return;

        setConversation(supportConversation);

        unsubscribeConversation = ChatService.listenToConversation(
          supportConversation.conversationId,
          updatedConversation => {
            if (updatedConversation) {
              setConversation(updatedConversation);
            }
          },
          error => {
            console.error('Error listening to support conversation:', error);
            setErrorMsg('Erro ao sincronizar a conversa da Central de Atendimento.');
          }
        );

        unsubscribeMessages = ChatService.listenToMessages(
          supportConversation.conversationId,
          supportMessages => {
            setMessages(supportMessages);
          },
          error => {
            console.error('Error listening to support messages:', error);
            setErrorMsg('Erro ao sincronizar as mensagens da Central de Atendimento.');
          }
        );
      } catch (error) {
        console.error('Error initializing support conversation:', error);
        setErrorMsg('Não foi possível preparar sua Central de Atendimento.');
      } finally {
        if (!cancelled) {
          setIsInitializing(false);
        }
      }
    };

    setupSupportConversation();

    return () => {
      cancelled = true;
      unsubscribeConversation?.();
      unsubscribeMessages?.();
    };
  }, [user]);

  const formatDateTime = (dateVal: string | Date) => {
    const date = new Date(dateVal);
    if (Number.isNaN(date.getTime())) return '';

    return `${date.toLocaleDateString('pt-BR')} ${date.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !conversation || isSending || isInitializing) return;

    const textToSend = inputText.trim();
    setIsSending(true);
    setErrorMsg(null);
    shouldAutoScrollRef.current = true;

    try {
      await ChatService.sendMessage(
        conversation.conversationId,
        user.id,
        'client',
        textToSend
      );

      setInputText('');
    } catch (err) {
      console.error('Failed to send support message:', err);
      setErrorMsg('Erro ao enviar mensagem para a Central de Atendimento.');
    } finally {
      setIsSending(false);
      inputRef.current?.focus();
    }
  };

  const handleMessagesScroll = () => {
    const container = messagesRef.current;
    if (!container) return;

    const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
    shouldAutoScrollRef.current = distanceFromBottom < 96;
  };

  return (
    <div className="space-y-6 flex flex-col min-h-[620px] h-[calc(100vh-120px)] lg:h-[calc(100vh-100px)]">
      <div className="shrink-0 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 pb-4 border-b border-[#181818]">
        <div>
          <h1 className="text-2xl font-sans font-extrabold text-white tracking-tight uppercase flex items-center gap-2">
            <Terminal size={22} className="text-primary animate-pulse" />
            Central de Atendimento
          </h1>
          <p className="text-neutral-400 text-xs mt-1">
            Canal direto em tempo real entre cliente e administração da NØIRSON.
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-2 bg-primary/10 border border-primary/20 px-3 py-1 rounded-full text-[10px] text-primary font-mono tracking-widest uppercase font-bold">
          <ShieldCheck size={12} />
          SUPORTE ONLINE
        </div>
      </div>

      <div className="grow bg-[#060608] border border-[#181818] rounded-3xl flex flex-col overflow-hidden relative">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#16161a_1px,transparent_1px),linear-gradient(to_bottom,#16161a_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-10 pointer-events-none" />

        <div className="shrink-0 relative z-10 p-4 border-b border-[#181818] bg-[#0a0a0d]/90 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-neutral-900 border border-white/5 flex items-center justify-center text-neutral-400">
              <User size={18} />
            </div>
            <div>
              <p className="text-sm font-bold text-white">Atendimento ao Cliente</p>
              <p className="text-[10px] text-neutral-500 font-mono uppercase tracking-widest">
                {conversation ? `CONVERSA ${conversation.conversationId}` : 'PREPARANDO CONVERSA'}
              </p>
            </div>
          </div>

          <span className="text-[10px] text-neutral-500 font-mono uppercase sm:text-right line-clamp-2 max-w-full sm:max-w-md">
            {conversation?.lastMessage
              ? `Última atividade: ${formatDateTime(conversation.lastMessageAt || conversation.updatedAt)} • ${conversation.lastMessage}`
              : 'Sem mensagens recentes'}
          </span>
        </div>

        <div ref={messagesRef} onScroll={handleMessagesScroll} className="grow overflow-y-auto p-4 sm:p-6 space-y-6 relative z-10">
          {isInitializing ? (
            <div className="h-full flex flex-col items-center justify-center space-y-3 font-mono text-xs text-neutral-500">
              <RefreshCw className="animate-spin text-primary" size={24} />
              <p className="uppercase tracking-widest">Preparando Central de Atendimento...</p>
            </div>
          ) : errorMsg && messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4">
              <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
                <AlertCircle size={24} />
              </div>
              <div className="space-y-1.5 max-w-sm">
                <h3 className="font-sans font-bold text-white text-sm uppercase">Falha ao carregar atendimento</h3>
                <p className="text-xs text-neutral-500 leading-relaxed font-light">{errorMsg}</p>
              </div>
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4">
              <div className="w-16 h-16 rounded-full bg-white/2 border border-white/5 flex items-center justify-center text-neutral-500">
                <Send size={24} className="rotate-45 -translate-x-0.5 translate-y-0.5" />
              </div>
              <div className="space-y-1.5 max-w-sm">
                <h3 className="font-sans font-bold text-white text-sm uppercase">Nenhuma mensagem ainda</h3>
                <p className="text-xs text-neutral-500 leading-relaxed font-light">
                  Envie sua primeira mensagem para iniciar o atendimento com a administração.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {messages.map((message) => {
                const isClientMessage = message.senderType === 'client';

                return (
                  <div key={message.messageId} className={`flex ${isClientMessage ? 'justify-end' : 'justify-start'}`}>
                    <div className="flex flex-col space-y-1 max-w-xs sm:max-w-[70%]">
                      <div className={`p-4 rounded-2xl text-left text-xs leading-relaxed font-light ${
                        isClientMessage
                          ? 'bg-white text-black rounded-tr-none'
                          : 'bg-[#0e0e11] border border-white/5 text-white rounded-tl-none'
                      }`}>
                        <p>{message.text}</p>
                      </div>

                      <span className={`text-[9px] font-mono text-neutral-500 block ${isClientMessage ? 'text-right' : 'text-left'}`}>
                        {isClientMessage ? 'CLIENTE' : 'ADMINISTRAÇÃO'} • {formatDateTime(message.createdAt)}
                      </span>
                    </div>
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>
          )}
        </div>

        <AnimatePresence>
          {errorMsg && messages.length > 0 && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-red-500/10 border-t border-red-500/20 text-red-400 p-3 text-xs font-mono flex items-center gap-2"
            >
              <AlertCircle size={14} />
              <span>{errorMsg}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSend} className="p-3 sm:p-4 bg-[#0a0a0d] border-t border-[#181818] flex items-center gap-3 shrink-0 relative z-10">
          <input
            ref={inputRef}
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isSending || isInitializing || !conversation}
            placeholder="Escreva sua mensagem para a administração..."
            className="flex-grow bg-[#121216] border border-white/5 focus:border-white/20 focus:outline-none rounded-xl px-4 py-3 text-xs font-sans text-white placeholder-neutral-500 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isSending || isInitializing || !conversation}
            className="bg-white text-black hover:bg-neutral-200 transition-all p-3 rounded-xl flex items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer"
          >
            <Send size={14} className="rotate-45" />
          </button>
        </form>
      </div>
    </div>
  );
}
