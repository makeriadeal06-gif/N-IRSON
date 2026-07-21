import React, { useState } from 'react';
import { Mail, Lock, User as UserIcon, ArrowRight, Shield, AlertCircle, Phone, Briefcase, Eye, EyeOff, Infinity as InfinityIcon } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { AppView, UserRole } from '../types';
import { useToast } from '../hooks/useToast';

interface AuthPageProps {
  onViewChange: (view: AppView) => void;
}

type AuthMode = 'login' | 'register' | 'forgot-password';

export default function AuthPage({ onViewChange }: AuthPageProps) {
  const { login, loginWithGoogle, register, resetPassword } = useAuth();
  const { addToast } = useToast();
  
  const [mode, setMode] = useState<AuthMode>('login');
  const [role] = useState<UserRole>('client'); // Set default role as client
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');

  const handleResetForm = () => {
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setName('');
    setPhone('');
    setCompany('');
  };

  const changeMode = (newMode: AuthMode) => {
    setMode(newMode);
    handleResetForm();
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email) {
      addToast({ title: 'Campo obrigatório', message: 'O e-mail é obrigatório.', type: 'error' });
      return;
    }

    setIsLoading(true);

    try {
      if (mode === 'login') {
        if (!password) {
          addToast({ title: 'Campo obrigatório', message: 'A senha é obrigatória.', type: 'error' });
          setIsLoading(false);
          return;
        }
        await login(email, password);
        addToast({ title: 'Sucesso', message: 'Autenticação realizada com sucesso!', type: 'success' });
        // onViewChange is handled automatically by GuestRoute or state transition in the router, 
        // but we can also trigger it based on the role as fallback.
      } else if (mode === 'register') {
        if (!password || !name) {
          addToast({ title: 'Campos obrigatórios', message: 'Nome, e-mail e senha são obrigatórios.', type: 'error' });
          setIsLoading(false);
          return;
        }
        if (password !== confirmPassword) {
          addToast({ title: 'Senhas diferentes', message: 'A confirmação de senha não confere.', type: 'error' });
          setIsLoading(false);
          return;
        }
        await register(email, password, name, role, { phone: phone || '', company: company || '' });
        addToast({ title: 'Conta criada', message: 'Sua conta foi criada e configurada com sucesso!', type: 'success' });
      } else if (mode === 'forgot-password') {
        await resetPassword(email);
        addToast({ title: 'E-mail enviado', message: 'Instruções de redefinição de senha enviadas por e-mail.', type: 'info' });
        setMode('login');
      }
    } catch (err: any) {
      addToast({ 
        title: 'Falha na operação', 
        message: err.message || 'Ocorreu um erro inesperado.', 
        type: 'error' 
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#030303] text-white flex flex-col justify-center py-16 px-4 sm:px-6 lg:px-8 relative overflow-hidden select-none">
      {/* Subtle, beautiful background vignette */}
      <div className="absolute inset-0 bg-radial-gradient from-transparent to-[#000000] opacity-80 pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-white/[0.015] rounded-full blur-[140px] pointer-events-none" />
      
      {/* Top page indicator matching mockup style */}
      <div className="absolute top-10 left-10 text-[10px] font-mono text-neutral-500 tracking-[0.25em] uppercase hidden sm:block">
        {mode === 'login' ? '02 • LOGIN' : mode === 'register' ? '03 • REGISTRO' : '00 • RECUPERAÇÃO'}
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-[430px] z-10 relative">
        {/* Main card box */}
        <div className="bg-[#0b0b0d] border border-neutral-900/60 rounded-[40px] px-8 py-11 sm:px-10 shadow-[0_30px_80px_rgba(0,0,0,0.95)] relative pb-20 overflow-visible">
          
          {/* Top Header Section */}
          {mode === 'login' ? (
            <div className="text-center mb-8">
              {/* NØIRSON Logo */}
              <div 
                onClick={() => onViewChange('landing')}
                className="flex items-center justify-center gap-1.5 cursor-pointer mb-5 text-white hover:text-white/80 transition-all duration-300"
              >
                <span className="font-display font-black text-3xl italic tracking-tighter text-white uppercase select-none">
                  Ø
                </span>
              </div>
              <span className="text-[10px] font-sans text-neutral-400 tracking-[0.25em] uppercase font-bold block mb-1">
                BEM-VINDO DE VOLTA
              </span>
              <h2 className="font-condensed text-[56px] sm:text-[64px] font-bold text-white tracking-normal uppercase leading-none mb-1">
                LOGIN
              </h2>
              <p className="text-xs text-neutral-500 font-medium font-sans">
                Acesse sua conta para continuar.
              </p>
            </div>
          ) : mode === 'register' ? (
            <div className="text-center mb-8 pt-4">
              <span className="text-[10px] font-sans text-neutral-400 tracking-[0.25em] uppercase font-bold block mb-1">
                NOVO POR AQUI?
              </span>
              <h2 className="font-condensed text-[56px] sm:text-[64px] font-bold text-white tracking-normal uppercase leading-none mb-1">
                CRIAR CONTA
              </h2>
              <p className="text-xs text-neutral-500 font-medium font-sans">
                Preencha os dados para começar.
              </p>
            </div>
          ) : (
            <div className="text-center mb-8 pt-4">
              <span className="text-[10px] font-sans text-neutral-400 tracking-[0.25em] uppercase font-bold block mb-1">
                RECUPERAÇÃO DE ACESSO
              </span>
              <h2 className="font-condensed text-[42px] sm:text-[48px] font-bold text-white tracking-normal uppercase leading-none mb-1.5">
                REDEFINIR SENHA
              </h2>
              <p className="text-xs text-neutral-500 font-medium font-sans">
                Insira o e-mail para receber as instruções.
              </p>
            </div>
          )}

          {/* Authentication Form */}
          <form className="space-y-4.5" onSubmit={handleAuthSubmit}>
            
            {/* Name Field (Register Only) */}
            {mode === 'register' && (
              <div className="space-y-1 text-left">
                <label className="block text-xs font-medium text-neutral-400 font-sans">
                  Nome completo
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Seu nome"
                  className="block w-full px-4.5 py-3.5 bg-[#131315] border border-neutral-800/80 focus:border-neutral-500 focus:outline-none rounded-xl text-sm text-white placeholder-neutral-600 transition-all font-sans"
                />
              </div>
            )}

            {/* Email Field */}
            <div className="space-y-1 text-left">
              <label className="block text-xs font-medium text-neutral-400 font-sans">
                E-mail
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seuemail@exemplo.com"
                className="block w-full px-4.5 py-3.5 bg-[#131315] border border-neutral-800/80 focus:border-neutral-500 focus:outline-none rounded-xl text-sm text-white placeholder-neutral-600 transition-all font-sans"
              />
            </div>

            {/* Password Field */}
            {mode !== 'forgot-password' && (
              <div className="space-y-1 text-left">
                <label className="block text-xs font-medium text-neutral-400 font-sans">
                  Senha
                </label>
                <div className="relative flex items-center bg-[#131315] border border-neutral-800/80 rounded-xl focus-within:border-neutral-500 transition-all">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="block w-full px-4.5 py-3.5 bg-transparent border-0 focus:ring-0 focus:outline-none text-sm text-white placeholder-neutral-600 font-sans"
                  />
                  <div className="h-6 w-px bg-neutral-800/80"></div>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="px-4 text-neutral-500 hover:text-white transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            )}

            {/* Confirm Password Field (Register Only) */}
            {mode === 'register' && (
              <div className="space-y-1 text-left">
                <label className="block text-xs font-medium text-neutral-400 font-sans">
                  Confirmar senha
                </label>
                <div className="relative flex items-center bg-[#131315] border border-neutral-800/80 rounded-xl focus-within:border-neutral-500 transition-all">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="block w-full px-4.5 py-3.5 bg-transparent border-0 focus:ring-0 focus:outline-none text-sm text-white placeholder-neutral-600 font-sans"
                  />
                  <div className="h-6 w-px bg-neutral-800/80"></div>
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="px-4 text-neutral-500 hover:text-white transition-colors cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            )}

            {/* Checkbox and Forgot Password (Login Only) */}
            {mode === 'login' && (
              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-neutral-400 hover:text-white transition-colors select-none">
                  <input 
                    type="checkbox" 
                    defaultChecked 
                    className="rounded border-neutral-800 bg-[#131315] text-white focus:ring-0 focus:ring-offset-0 w-4 h-4" 
                  />
                  <span className="font-sans">Lembrar de mim</span>
                </label>
                <button
                  type="button"
                  onClick={() => changeMode('forgot-password')}
                  className="text-neutral-400 hover:text-white transition-colors cursor-pointer font-sans"
                >
                  Esqueci minha senha
                </button>
              </div>
            )}

            {/* Submit Button */}
            <div className="pt-3">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center items-center gap-2 bg-[#ffffff] hover:bg-neutral-100 text-black font-semibold py-3.5 px-4 rounded-xl text-sm font-sans transition-all cursor-pointer disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    {mode === 'login' && 'Entrar'}
                    {mode === 'register' && 'Criar conta'}
                    {mode === 'forgot-password' && 'Enviar link'}
                  </>
                )}
              </button>
            </div>

            {/* Separator and Google Button (Login Only) */}
            {mode === 'login' && (
              <>
                <div className="relative flex py-2 items-center">
                  <div className="flex-grow border-t border-neutral-900"></div>
                  <span className="flex-shrink mx-4 text-[10px] text-neutral-500 uppercase tracking-widest font-medium font-sans">ou continue com</span>
                  <div className="flex-grow border-t border-neutral-900"></div>
                </div>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={async () => {
                    setIsLoading(true);
                    try {
                      await loginWithGoogle();
                      addToast({ title: 'Sucesso', message: 'Autenticado com o Google!', type: 'success' });
                    } catch (err: any) {
                      addToast({ 
                        title: 'Falha no login Google', 
                        message: err.message || 'Erro ao realizar login Google.', 
                        type: 'error' 
                      });
                    } finally {
                      setIsLoading(false);
                    }
                  }}
                  className="w-full flex justify-center items-center gap-2.5 bg-transparent hover:bg-neutral-900/40 border border-neutral-800 text-white font-sans text-xs py-3.5 rounded-xl transition-all cursor-pointer disabled:opacity-50"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
                  </svg>
                  <span>Entrar com Google</span>
                </button>
              </>
            )}
          </form>

          {/* Toggle Screen Links */}
          <div className="mt-6 text-center">
            {mode === 'login' ? (
              <button
                type="button"
                onClick={() => changeMode('register')}
                className="text-xs text-neutral-400 hover:text-white transition-colors cursor-pointer"
              >
                Não tem uma conta? <span className="font-bold hover:underline">Criar conta</span>
              </button>
            ) : mode === 'register' ? (
              <button
                type="button"
                onClick={() => changeMode('login')}
                className="text-xs text-neutral-400 hover:text-white transition-colors cursor-pointer"
              >
                Já tem uma conta? <span className="font-bold hover:underline">Fazer login</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => changeMode('login')}
                className="text-xs text-neutral-400 hover:text-white transition-colors cursor-pointer"
              >
                Voltar para o <span className="font-bold hover:underline">Login</span>
              </button>
            )}
          </div>

          {/* Curved wavy bottom decorative footer plate */}
          <div className="absolute bottom-0 left-0 right-0 h-10 overflow-visible pointer-events-none select-none">
            <svg className="absolute bottom-0 w-full h-10 text-[#030303] fill-current" viewBox="0 0 100 20" preserveAspectRatio="none">
              <path d="M 0 0 L 36 0 C 42 0 44 18 50 18 C 56 18 58 0 64 0 L 100 0 L 100 20 L 0 20 Z" />
            </svg>
            <div className="absolute -bottom-7 left-1/2 -translate-x-1/2 flex items-center justify-center pointer-events-auto">
              <div className="w-14 h-14 rounded-full border-2 border-white bg-black p-0.5 flex items-center justify-center shadow-[0_0_20px_rgba(255,255,255,0.15)]">
                <div className="w-full h-full rounded-full border border-neutral-800 bg-black flex items-center justify-center">
                  <InfinityIcon size={24} className="text-white" />
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

