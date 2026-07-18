import { useState, useEffect, useRef, FormEvent } from 'react';
import { 
  Send, ShieldCheck, Activity, Terminal, AlertCircle, FileText, Sparkles, User, RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { User as UserType, Message } from '../../entities';
import { db } from '../../services/firebase';
import { 
  collection, query, where, onSnapshot, doc, setDoc, limit, getDocs, orderBy
} from 'firebase/firestore';
import { MessageMapper } from '../../mappers';
import { generateMessageId } from '../../utils/idGenerator';
import { handleFirestoreError, OperationType } from '../../utils/firestoreErrorHandler';
import { emailNotificationService } from '../../services/emailNotificationService';


interface PortalChatProps {
  user: UserType;
}

export default function PortalChat({ user }: PortalChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom helper
  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Real-time double listener (complies with security rules on sender/receiver)
  useEffect(() => {
    if (!db || !user) {
      setIsInitializing(false);
      return;
    }

    const messagesCol = collection(db, 'messages');

    // Query 1: Sent by this user
    const qSent = query(
      messagesCol,
      where('sender', '==', user.id)
    );

    // Query 2: Received by this user
    const qReceived = query(
      messagesCol,
      where('receiver', '==', user.id)
    );

    let sentMsgs: Message[] = [];
    let receivedMsgs: Message[] = [];

    const mergeAndSetMessages = () => {
      // Map to keep unique messages by id
      const mergedMap = new Map<string, Message>();
      
      sentMsgs.forEach(m => mergedMap.set(m.id, m));
      receivedMsgs.forEach(m => mergedMap.set(m.id, m));

      // Sort by chronological creation date
      const sorted = Array.from(mergedMap.values()).sort((a, b) => {
        const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tA - tB;
      });

      setMessages(sorted);
      setIsInitializing(false);
    };

    // Sub 1: Sent messages snapshot
    const unsubSent = onSnapshot(qSent, (snapshot) => {
      sentMsgs = snapshot.docs.map(docSnap => 
        MessageMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id)
      );
      mergeAndSetMessages();
    }, (error) => {
      console.error('Error fetching sent messages:', error);
      setErrorMsg('Erro de autenticação de criptografia ao ler as mensagens enviadas.');
      setIsInitializing(false);
    });

    // Sub 2: Received messages snapshot
    const unsubReceived = onSnapshot(qReceived, (snapshot) => {
      receivedMsgs = snapshot.docs.map(docSnap => 
        MessageMapper.toDomain(docSnap.data() as Record<string, any>, docSnap.id)
      );
      mergeAndSetMessages();
    }, (error) => {
      console.error('Error fetching received messages:', error);
      setErrorMsg('Erro de autenticação de criptografia ao ler as mensagens recebidas.');
      setIsInitializing(false);
    });

    return () => {
      unsubSent();
      unsubReceived();
    };
  }, [user]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !db || isSending) return;

    const textToSend = inputText.trim();
    setInputText('');
    setIsSending(true);

    try {
      const msgId = generateMessageId();
      const receiverId = 'admin_user_id'; // Default admin recipient in our system configuration

      const newMsg: Message = {
        id: msgId,
        sender: user.id,
        receiver: receiverId,
        message: textToSend,
        read: false,
        createdAt: new Date().toISOString(),
        type: 'text' as any
      };

      const payload = MessageMapper.toFirestore(newMsg);
      await setDoc(doc(db, 'messages', msgId), payload);

      // Trigger chat email notification (non-blocking)
      emailNotificationService.sendNewChatMessageEmail(user.id, receiverId).catch(err => {
        console.error('Error sending chat email notification:', err);
      });
    } catch (err) {
      console.error('Failed to send secure message:', err);
      setErrorMsg('Erro de integridade de sinal ao enviar mensagem.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6 flex flex-col h-[calc(100vh-120px)] lg:h-[calc(100vh-100px)]">
      {/* Upper Terminal Info */}
      <div className="shrink-0 flex justify-between items-center pb-4 border-b border-[#181818]">
        <div>
          <h1 className="text-2xl font-sans font-extrabold text-white tracking-tight uppercase flex items-center gap-2">
            <Terminal size={22} className="text-primary animate-pulse" />
            Canal de Comunicação Seguro
          </h1>
          <p className="text-neutral-400 text-xs mt-1">
            Chat encriptado direto em tempo real com o laboratório central de operações da NØIRSON.
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-2 bg-primary/10 border border-primary/20 px-3 py-1 rounded-full text-[10px] text-primary font-mono tracking-widest uppercase font-bold">
          <ShieldCheck size={12} />
          SSL SHIELD ACTIVE
        </div>
      </div>

      {/* Main Interactive Chat Window */}
      <div className="grow bg-[#060608] border border-[#181818] rounded-3xl flex flex-col overflow-hidden relative">
        {/* Signal pulse background layout */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#16161a_1px,transparent_1px),linear-gradient(to_bottom,#16161a_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-10 pointer-events-none"></div>

        {/* Messaging Box Area */}
        <div className="grow overflow-y-auto p-6 space-y-6 relative z-10">
          {isInitializing ? (
            <div className="h-full flex flex-col items-center justify-center space-y-3 font-mono text-xs text-neutral-500">
              <RefreshCw className="animate-spin text-primary" size={24} />
              <p className="uppercase tracking-widest">Sincronizando Terminal de Conversas...</p>
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4">
              <div className="w-16 h-16 rounded-full bg-white/2 border border-white/5 flex items-center justify-center text-neutral-500">
                <Send size={24} className="rotate-45 -translate-x-0.5 translate-y-0.5" />
              </div>
              <div className="space-y-1.5 max-w-sm">
                <h3 className="font-sans font-bold text-white text-sm uppercase">Nenhuma mensagem no registro</h3>
                <p className="text-xs text-neutral-500 leading-relaxed font-light">
                  Inicie a comunicação segura com o seu técnico. Escreva sua primeira mensagem abaixo sobre a sua ordem de serviço.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {messages.map((m) => {
                const isMe = m.sender === user.id;
                const formattedTime = m.createdAt 
                  ? new Date(m.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) 
                  : '';

                return (
                  <div key={m.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className="flex flex-col space-y-1 max-w-[70%]">
                      {/* Message Bubble */}
                      <div className={`p-4 rounded-2xl text-left text-xs leading-relaxed font-light ${
                        isMe 
                          ? 'bg-white text-black rounded-tr-none' 
                          : 'bg-[#0e0e11] border border-white/5 text-white rounded-tl-none'
                      }`}>
                        <p>{m.message}</p>
                      </div>

                      {/* Info & Metadata */}
                      <span className={`text-[9px] font-mono text-neutral-500 block ${isMe ? 'text-right' : 'text-left'}`}>
                        {isMe ? 'VOCÊ' : 'SUPORTE TÉCNICO'} • {formattedTime}
                      </span>
                    </div>
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>
          )}
        </div>

        {/* Signal Status and Error Panel */}
        <AnimatePresence>
          {errorMsg && (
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

        {/* Input box */}
        <form onSubmit={handleSend} className="p-4 bg-[#0a0a0d] border-t border-[#181818] flex items-center gap-3 shrink-0 relative z-10">
          <input 
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isSending || isInitializing}
            placeholder="Escreva sua mensagem segura..."
            className="flex-grow bg-[#121216] border border-white/5 focus:border-white/20 focus:outline-none rounded-xl px-4 py-3 text-xs font-sans text-white placeholder-neutral-500 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isSending || isInitializing}
            className="bg-white text-black hover:bg-neutral-200 transition-all p-3 rounded-xl flex items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer"
          >
            <Send size={14} className="rotate-45" />
          </button>
        </form>
      </div>
    </div>
  );
}
