import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, AlertCircle, Clock, MessageSquare, RefreshCw, Search, Send, ShieldCheck, Terminal, User } from 'lucide-react';
import { collection, doc, onSnapshot, query, updateDoc, where } from 'firebase/firestore';
import { useAuth } from '../hooks/useAuth';
import { ChatMessage, Conversation, User as UserType } from '../entities';
import { ConversationMapper } from '../mappers';
import { UserRepository } from '../repositories';
import { ChatService } from '../services/domainServices';
import { db } from '../services/firebase';
import { AppView } from '../types';

interface AdminSupportCenterProps {
  onViewChange: (view: AppView) => void;
}

export default function AdminSupportCenter({ onViewChange }: AdminSupportCenterProps) {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [clientsById, setClientsById] = useState<Record<string, UserType | null>>({});
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const clientsByIdRef = useRef<Record<string, UserType | null>>({});
  const shouldAutoScrollRef = useRef(true);

  useEffect(() => {
    clientsByIdRef.current = clientsById;
  }, [clientsById]);

  useEffect(() => {
    if (shouldAutoScrollRef.current) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, selectedConversation?.conversationId]);

  useEffect(() => {
    if (!db) {
      setIsLoadingList(false);
      setListError('Banco de dados indisponível para listar atendimentos.');
      return;
    }

    setIsLoadingList(true);
    setListError(null);

    const supportQuery = query(collection(db, 'conversations'), where('type', '==', 'support'));
    const unsubscribe = onSnapshot(
      supportQuery,
      async snapshot => {
        const supportConversations = snapshot.docs
          .map(docSnap => ConversationMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id))
          .filter(conversation => conversation.type === 'support')
          .sort((a, b) => getTime(b.lastMessageAt || b.updatedAt) - getTime(a.lastMessageAt || a.updatedAt));

        setConversations(supportConversations);
        setSelectedConversation(current => {
          if (!current) return supportConversations[0] || null;
          return supportConversations.find(item => item.conversationId === current.conversationId) || current;
        });
        setIsLoadingList(false);

        const missingClientIds = supportConversations
          .map(conversation => conversation.clientId)
          .filter(clientId => clientId && !(clientId in clientsByIdRef.current));

        if (missingClientIds.length > 0) {
          const uniqueIds = Array.from(new Set(missingClientIds));
          const loadedEntries = await Promise.all(
            uniqueIds.map(async clientId => [clientId, await UserRepository.getById(clientId)] as const)
          );

          setClientsById(prev => ({
            ...prev,
            ...Object.fromEntries(loadedEntries),
          }));
        }
      },
      error => {
        console.error('Error loading support conversations:', error);
        setListError('Não foi possível carregar a lista da Central de Atendimento.');
        setIsLoadingList(false);
      }
    );

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!selectedConversation) {
      setMessages([]);
      return;
    }

    setIsLoadingMessages(true);
    setChatError(null);

    const unsubscribeConversation = ChatService.listenToConversation(
      selectedConversation.conversationId,
      conversation => {
        if (conversation) {
          setSelectedConversation(conversation);
        }
      },
      error => {
        console.error('Error listening to admin support conversation:', error);
        setChatError('Erro ao sincronizar a conversa selecionada.');
      }
    );

    const unsubscribeMessages = ChatService.listenToMessages(
      selectedConversation.conversationId,
      supportMessages => {
        setMessages(supportMessages);
        setIsLoadingMessages(false);
      },
      error => {
        console.error('Error listening to admin support messages:', error);
        setChatError('Erro ao sincronizar o histórico do atendimento.');
        setIsLoadingMessages(false);
      }
    );

    return () => {
      unsubscribeConversation();
      unsubscribeMessages();
    };
  }, [selectedConversation?.conversationId]);

  useEffect(() => {
    if (!db || !selectedConversation || messages.length === 0) return;

    const unreadClientMessages = messages.filter(
      message => message.senderType === 'client' && !message.read
    );

    if (unreadClientMessages.length === 0 && selectedConversation.unreadCountAdmin === 0) return;

    const readAt = new Date().toISOString();
    const updates = unreadClientMessages.map(message =>
      updateDoc(doc(db, 'conversations', selectedConversation.conversationId, 'messages', message.messageId), {
        read: true,
        readAt,
      })
    );

    if (selectedConversation.unreadCountAdmin > 0) {
      updates.push(updateDoc(doc(db, 'conversations', selectedConversation.conversationId), {
        unreadCountAdmin: 0,
      }));
    }

    Promise.all(updates).catch(error => {
      console.error('Error marking admin support messages as read:', error);
      setChatError('Atendimento carregado, mas não foi possível atualizar o status de leitura.');
    });
  }, [messages, selectedConversation]);

  const handleSend = async (event: FormEvent) => {
    event.preventDefault();
    if (!inputText.trim() || !selectedConversation || !user?.id || isSending) return;

    const textToSend = inputText.trim();
    setIsSending(true);
    setChatError(null);
    shouldAutoScrollRef.current = true;

    try {
      await ChatService.sendMessage(
        selectedConversation.conversationId,
        user.id,
        'admin',
        textToSend
      );
      setInputText('');
    } catch (error) {
      console.error('Error sending admin support message:', error);
      setChatError('Erro ao enviar resposta para o cliente.');
    } finally {
      setIsSending(false);
      inputRef.current?.focus();
    }
  };

  const getClientName = (conversation: Conversation) => {
    const client = clientsById[conversation.clientId];
    return client?.fullName || client?.name || client?.clientCompany || `Cliente ${conversation.clientId}`;
  };

  const filteredConversations = useMemo(() => {
    const normalizedSearch = normalizeSearch(searchTerm);
    if (!normalizedSearch) return conversations;

    return conversations.filter(conversation => {
      const client = clientsById[conversation.clientId];
      const haystack = [
        getClientName(conversation),
        client?.email,
        conversation.orderId,
        conversation.conversationId,
      ].filter(Boolean).join(' ');

      return normalizeSearch(haystack).includes(normalizedSearch);
    });
  }, [clientsById, conversations, searchTerm]);

  const handleMessagesScroll = () => {
    const container = messagesRef.current;
    if (!container) return;

    const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
    shouldAutoScrollRef.current = distanceFromBottom < 96;
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white relative overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#16161a_1px,transparent_1px),linear-gradient(to_bottom,#16161a_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-10 pointer-events-none" />
      <div className="relative z-10 max-w-[1440px] mx-auto p-4 sm:p-6 md:p-10 space-y-6">
        <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between pb-4 border-b border-[#181818]">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => onViewChange('dashboard')}
              className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-neutral-500 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft size={12} />
              Voltar ao Dashboard
            </button>
            <h1 className="text-2xl md:text-3xl font-sans font-extrabold text-white tracking-tight uppercase flex items-center gap-2">
              <Terminal size={24} className="text-primary animate-pulse" />
              Central de Atendimento Admin
            </h1>
            <p className="text-neutral-400 text-xs">
              Painel administrativo para acompanhar e responder conversas de suporte dos clientes.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-primary/10 border border-primary/20 px-3 py-1 rounded-full text-[10px] text-primary font-mono tracking-widest uppercase font-bold w-fit">
            <ShieldCheck size={12} />
            Atendimento Support
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6 lg:h-[calc(100vh-210px)] lg:min-h-[620px]">
          <aside className="bg-[#060608] border border-[#181818] rounded-3xl overflow-hidden flex flex-col min-h-96 lg:min-h-0">
            <div className="p-4 border-b border-[#181818] bg-[#0a0a0d]/90">
              <p className="text-sm font-bold text-white uppercase flex items-center gap-2">
                <MessageSquare size={16} className="text-primary" />
                Conversas de Suporte
              </p>
              <p className="text-[10px] text-neutral-500 font-mono uppercase tracking-widest mt-1">
                {filteredConversations.length} de {conversations.length} atendimento(s)
              </p>
              <div className="mt-4 relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-600" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Pesquisar cliente, e-mail ou OS..."
                  className="w-full bg-[#121216] border border-white/5 focus:border-white/20 focus:outline-none rounded-xl pl-9 pr-3 py-2.5 text-xs font-sans text-white placeholder-neutral-600"
                />
              </div>
            </div>

            <div className="grow overflow-y-auto p-3 space-y-2">
              {isLoadingList ? (
                <StatePanel icon={<RefreshCw className="animate-spin" size={20} />} title="Carregando" text="Listando conversas de suporte..." />
              ) : listError ? (
                <StatePanel icon={<AlertCircle size={20} />} title="Falha ao carregar" text={listError} tone="error" />
              ) : conversations.length === 0 ? (
                <StatePanel icon={<MessageSquare size={20} />} title="Sem atendimentos" text="Nenhuma conversa de suporte foi criada pelos clientes ainda." />
              ) : filteredConversations.length === 0 ? (
                <StatePanel icon={<Search size={20} />} title="Nada encontrado" text="Nenhum atendimento corresponde à pesquisa informada." />
              ) : (
                filteredConversations.map(conversation => {
                  const isSelected = selectedConversation?.conversationId === conversation.conversationId;
                  const unreadCount = conversation.unreadCountAdmin;

                  return (
                    <button
                      key={conversation.conversationId}
                      type="button"
                      onClick={() => setSelectedConversation(conversation)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-white text-black border-white'
                          : 'bg-[#0e0e11] border-white/5 text-white hover:border-white/20 hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-bold uppercase truncate">{getClientName(conversation)}</p>
                      {clientsById[conversation.clientId]?.email && (
                        <p className={`text-[10px] ${isSelected ? 'text-black/60' : 'text-neutral-400'}`}>{clientsById[conversation.clientId]?.email}</p>
                      )}
                          <p className={`text-[10px] mt-1 line-clamp-2 ${isSelected ? 'text-black/60' : 'text-neutral-500'}`}>
                            {conversation.lastMessage || 'Sem mensagens recentes'}
                          </p>
                        </div>
                        {unreadCount > 0 && (
                          <span className={`shrink-0 min-w-6 h-6 px-2 rounded-full text-[10px] font-mono font-black flex items-center justify-center ${isSelected ? 'bg-black text-white' : 'bg-primary text-black'}`}>
                            {unreadCount}
                          </span>
                        )}
                      </div>
                      <div className={`flex items-center gap-1.5 mt-3 text-[9px] font-mono uppercase tracking-widest ${isSelected ? 'text-black/50' : 'text-neutral-600'}`}>
                        <Clock size={10} />
                        {formatDateTime(conversation.lastMessageAt || conversation.updatedAt)}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          <section className="bg-[#060608] border border-[#181818] rounded-3xl overflow-hidden flex flex-col relative min-h-[620px]">
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#16161a_1px,transparent_1px),linear-gradient(to_bottom,#16161a_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-10 pointer-events-none" />
            <div className="shrink-0 relative z-10 p-4 border-b border-[#181818] bg-[#0a0a0d]/90 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-neutral-900 border border-white/5 flex items-center justify-center text-neutral-400">
                  <User size={18} />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">
                    {selectedConversation ? getClientName(selectedConversation) : 'Selecione uma conversa'}
                  </p>
                  <p className="text-[10px] text-neutral-500 font-mono uppercase tracking-widest">
                    {selectedConversation ? selectedConversation.conversationId : 'Nenhum atendimento selecionado'}
                  </p>
                </div>
              </div>
              <span className="text-[10px] text-neutral-500 font-mono uppercase">
                {selectedConversation?.lastMessageAt ? `Última atividade: ${formatDateTime(selectedConversation.lastMessageAt)}` : 'Aguardando seleção'}
              </span>
            </div>

            <div ref={messagesRef} onScroll={handleMessagesScroll} className="grow overflow-y-auto p-4 sm:p-6 space-y-6 relative z-10">
              {!selectedConversation ? (
                <StatePanel icon={<MessageSquare size={24} />} title="Nenhuma conversa selecionada" text="Selecione um atendimento na lista para carregar o histórico." />
              ) : isLoadingMessages ? (
                <StatePanel icon={<RefreshCw className="animate-spin" size={24} />} title="Sincronizando" text="Carregando histórico do atendimento..." />
              ) : chatError && messages.length === 0 ? (
                <StatePanel icon={<AlertCircle size={24} />} title="Falha no atendimento" text={chatError} tone="error" />
              ) : messages.length === 0 ? (
                <StatePanel icon={<Send size={24} className="rotate-45" />} title="Histórico vazio" text="Esta conversa ainda não possui mensagens." />
              ) : (
                <div className="space-y-6">
                  {messages.map(message => {
                    const isAdminMessage = message.senderType === 'admin';

                    return (
                      <div key={message.messageId} className={`flex ${isAdminMessage ? 'justify-end' : 'justify-start'}`}>
                        <div className="flex flex-col space-y-1 max-w-xs sm:max-w-[70%]">
                          <div className={`p-4 rounded-2xl text-left text-xs leading-relaxed font-light ${
                            isAdminMessage
                              ? 'bg-white text-black rounded-tr-none'
                              : 'bg-[#0e0e11] border border-white/5 text-white rounded-tl-none'
                          }`}>
                            <p>{message.text}</p>
                          </div>
                          <span className={`text-[9px] font-mono text-neutral-500 block ${isAdminMessage ? 'text-right' : 'text-left'}`}>
                            {isAdminMessage ? 'ADMINISTRAÇÃO' : 'CLIENTE'} • {formatDateTime(message.createdAt)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={chatEndRef} />
                </div>
              )}
            </div>

            {chatError && messages.length > 0 && (
              <div className="bg-red-500/10 border-t border-red-500/20 text-red-400 p-3 text-xs font-mono flex items-center gap-2 relative z-10">
                <AlertCircle size={14} />
                <span>{chatError}</span>
              </div>
            )}

            <form onSubmit={handleSend} className="p-3 sm:p-4 bg-[#0a0a0d] border-t border-[#181818] flex items-center gap-3 shrink-0 relative z-10">
              <input
                ref={inputRef}
                type="text"
                value={inputText}
                onChange={(event) => setInputText(event.target.value)}
                disabled={!selectedConversation || isSending}
                placeholder="Responder ao cliente..."
                className="flex-grow bg-[#121216] border border-white/5 focus:border-white/20 focus:outline-none rounded-xl px-4 py-3 text-xs font-sans text-white placeholder-neutral-500 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || !selectedConversation || isSending}
                className="bg-white text-black hover:bg-neutral-200 transition-all p-3 rounded-xl flex items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer"
              >
                <Send size={14} className="rotate-45" />
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}

function StatePanel({ icon, title, text, tone = 'neutral' }: { icon: React.ReactNode; title: string; text: string; tone?: 'neutral' | 'error' }) {
  return (
    <div className="h-full min-h-48 flex flex-col items-center justify-center text-center p-8 space-y-4">
      <div className={`w-16 h-16 rounded-full border flex items-center justify-center ${
        tone === 'error'
          ? 'bg-red-500/10 border-red-500/20 text-red-400'
          : 'bg-white/2 border-white/5 text-neutral-500'
      }`}>
        {icon}
      </div>
      <div className="space-y-1.5 max-w-sm">
        <h3 className="font-sans font-bold text-white text-sm uppercase">{title}</h3>
        <p className="text-xs text-neutral-500 leading-relaxed font-light">{text}</p>
      </div>
    </div>
  );
}

function getTime(value: string | Date | null) {
  if (!value) return 0;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function formatDateTime(value: string | Date | null) {
  if (!value) return 'Sem atividade';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Sem atividade';

  return `${date.toLocaleDateString('pt-BR')} ${date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}

function normalizeSearch(value: string) {
  return value.toLowerCase().trim();
}
