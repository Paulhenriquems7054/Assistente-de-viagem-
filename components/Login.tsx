import React, { useState } from 'react';
import { login as authLogin, register, forgotPassword } from '../services/authService';
import { useTripStore } from '../store/tripStore';
import { PlaneIcon, SpinnerIcon } from './icons';

interface LoginProps {}

export const Login: React.FC<LoginProps> = () => {
    const { login } = useTripStore();
    const [view, setView] = useState<'login' | 'register' | 'forgot'>('login');
    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const handleLoginSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);
        setSuccessMessage(null);

        try {
            const { user } = await authLogin(name, password);
            login(user);
        } catch (err: any) {
            setError(err.message || 'Ocorreu um erro desconhecido.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleRegisterSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);
        setSuccessMessage(null);

        try {
            const { user } = await register(name, password);
            setSuccessMessage("Conta criada com sucesso! Fazendo login...");
            setTimeout(() => login(user), 1500);
        } catch (err: any) {
            setError(err.message || 'Ocorreu um erro desconhecido.');
        } finally {
            setIsLoading(false);
        }
    };
    
     const handleForgotSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);
        setSuccessMessage(null);

        try {
            const message = await forgotPassword(name);
            setSuccessMessage(message);
        } catch (err: any) {
            setError(err.message || 'Ocorreu um erro desconhecido.');
        } finally {
            setIsLoading(false);
        }
    };
    
    const resetForm = () => {
        setName('');
        setPassword('');
        setError(null);
        setSuccessMessage(null);
    }

    const renderLogin = () => (
        <>
            <div className="text-center mb-8">
                <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100 mt-2">Bem-vindo de Volta!</h1>
                <p className="text-slate-500 dark:text-slate-400 mt-1">Faça login para continuar planejando.</p>
            </div>
            
            <form onSubmit={handleLoginSubmit} className="space-y-6">
                <div>
                    <label htmlFor="name-login" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Nome</label>
                    <input
                        id="name-login"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Seu nome de usuário"
                        required
                        className="mt-1 block w-full px-4 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent text-slate-800 dark:text-slate-200"
                    />
                </div>
                <div>
                    <div className="flex justify-between items-center">
                        <label htmlFor="password-login" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Senha</label>
                        <button type="button" onClick={() => { setView('forgot'); resetForm(); }} className="text-sm font-medium text-sky-600 hover:text-sky-500">
                            Esqueci minha senha
                        </button>
                    </div>
                    <input
                        id="password-login"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        className="mt-1 block w-full px-4 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent text-slate-800 dark:text-slate-200"
                    />
                </div>
                
                {error && ( <p className="text-sm text-red-500 dark:text-red-400 text-center">{error}</p> )}
                {successMessage && ( <p className="text-sm text-green-600 dark:text-green-400 text-center">{successMessage}</p> )}

                <div>
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full flex justify-center items-center gap-2 py-3 px-4 border border-transparent rounded-md shadow-sm text-base font-medium text-white bg-sky-600 hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 disabled:bg-slate-400 dark:disabled:bg-slate-500 transition-colors"
                    >
                        {isLoading ? <SpinnerIcon className="w-6 h-6 text-white" /> : 'Entrar'}
                    </button>
                </div>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
                Não tem uma conta?{' '}
                <button onClick={() => { setView('register'); resetForm(); }} className="font-medium text-sky-600 hover:text-sky-500">
                    Crie uma agora
                </button>
            </p>
        </>
    );

    const renderRegister = () => (
         <>
            <div className="text-center mb-8">
                <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100 mt-2">Crie sua Conta</h1>
                <p className="text-slate-500 dark:text-slate-400 mt-1">É rápido e fácil!</p>
            </div>
            
            <form onSubmit={handleRegisterSubmit} className="space-y-6">
                <div>
                    <label htmlFor="name-register" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Nome</label>
                    <input
                        id="name-register"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Seu nome de usuário"
                        required
                        className="mt-1 block w-full px-4 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent text-slate-800 dark:text-slate-200"
                    />
                </div>
                <div>
                    <label htmlFor="password-register" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Senha</label>
                    <input
                        id="password-register"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        className="mt-1 block w-full px-4 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent text-slate-800 dark:text-slate-200"
                    />
                </div>
                
                {error && ( <p className="text-sm text-red-500 dark:text-red-400 text-center">{error}</p> )}
                {successMessage && ( <p className="text-sm text-green-600 dark:text-green-400 text-center">{successMessage}</p> )}

                <div>
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full flex justify-center items-center gap-2 py-3 px-4 border border-transparent rounded-md shadow-sm text-base font-medium text-white bg-sky-600 hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 disabled:bg-slate-400 dark:disabled:bg-slate-500 transition-colors"
                    >
                        {isLoading ? <SpinnerIcon className="w-6 h-6 text-white" /> : 'Criar Conta'}
                    </button>
                </div>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
                Já tem uma conta?{' '}
                <button onClick={() => { setView('login'); resetForm(); }} className="font-medium text-sky-600 hover:text-sky-500">
                    Faça login
                </button>
            </p>
        </>
    );
    
     const renderForgot = () => (
         <>
            <div className="text-center mb-8">
                <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100 mt-2">Recuperar Senha</h1>
                <p className="text-slate-500 dark:text-slate-400 mt-1">Insira seu nome de usuário para continuar.</p>
            </div>
            
            <form onSubmit={handleForgotSubmit} className="space-y-6">
                <div>
                    <label htmlFor="name-forgot" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Nome de Usuário</label>
                    <input
                        id="name-forgot"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Seu nome de usuário"
                        required
                        className="mt-1 block w-full px-4 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent text-slate-800 dark:text-slate-200"
                    />
                </div>
                
                {error && ( <p className="text-sm text-red-500 dark:text-red-400 text-center">{error}</p> )}
                {successMessage && ( <p className="text-sm text-green-600 dark:text-green-400 text-center">{successMessage}</p> )}

                <div>
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full flex justify-center items-center gap-2 py-3 px-4 border border-transparent rounded-md shadow-sm text-base font-medium text-white bg-sky-600 hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 disabled:bg-slate-400 dark:disabled:bg-slate-500 transition-colors"
                    >
                        {isLoading ? <SpinnerIcon className="w-6 h-6 text-white" /> : 'Recuperar'}
                    </button>
                </div>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
                Lembrou a senha?{' '}
                <button onClick={() => { setView('login'); resetForm(); }} className="font-medium text-sky-600 hover:text-sky-500">
                    Voltar para o login
                </button>
            </p>
        </>
    );

    return (
        <div className="flex items-center justify-center min-h-screen bg-slate-50 dark:bg-slate-900 p-4">
            <div className="max-w-md w-full bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700">
                <div className="text-center mb-4">
                    <PlaneIcon className="w-12 h-12 mx-auto text-sky-500" />
                </div>
                
                {view === 'login' && renderLogin()}
                {view === 'register' && renderRegister()}
                {view === 'forgot' && renderForgot()}
            </div>
        </div>
    );
};