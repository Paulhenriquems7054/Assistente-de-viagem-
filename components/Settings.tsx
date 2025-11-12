import React, { useState, useEffect, useRef } from 'react';
import { getProfile, updateProfile, updateUserEmail, updateUserPassword, uploadAvatar } from '../services/supabaseService';
import type { Profile } from '../types';
import { useTheme } from '../hooks/useTheme';
import { CheckCircleIcon, XCircleIcon, SunIcon, MoonIcon, SettingsIcon, SpinnerIcon } from './icons';

type Status = {
    type: 'success' | 'error';
    message: string;
} | null;

const StatusAlert: React.FC<{ status: Status }> = ({ status }) => {
    if (!status) return null;

    const isSuccess = status.type === 'success';
    const Icon = isSuccess ? CheckCircleIcon : XCircleIcon;
    const colors = isSuccess ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';

    return (
        <div className={`p-3 rounded-md flex items-center gap-3 text-sm ${colors} animate-fade-in-down`}>
            <Icon className="w-5 h-5" />
            <span>{status.message}</span>
        </div>
    );
};


export const Settings: React.FC = () => {
    const [profile, setProfile] = useState<Profile | null>(null);
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [passwordConfirm, setPasswordConfirm] = useState('');
    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
    const [uploading, setUploading] = useState(false);

    const [infoStatus, setInfoStatus] = useState<Status>(null);
    const [passwordStatus, setPasswordStatus] = useState<Status>(null);
    
    const [loading, setLoading] = useState(true);
    const [infoLoading, setInfoLoading] = useState(false);
    const [passwordLoading, setPasswordLoading] = useState(false);
    const [theme, toggleTheme] = useTheme();
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const data = await getProfile();
                setProfile(data);
                setFullName(data.fullName);
                setEmail(data.email);
                setAvatarPreview(data.avatarUrl);
            } catch (error) {
                console.error("Error fetching profile", error);
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, []);

    const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setAvatarFile(file);
            const previewUrl = URL.createObjectURL(file);
            setAvatarPreview(previewUrl);
        }
    };

    const handleInfoSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setInfoLoading(true);
        setInfoStatus(null);
        setUploading(false);

        try {
            let avatarUrl = profile?.avatarUrl;
            if (avatarFile) {
                setUploading(true);
                avatarUrl = await uploadAvatar(avatarFile);
                setUploading(false);
            }

            if (fullName !== profile?.fullName || avatarUrl !== profile?.avatarUrl) {
                await updateProfile({ fullName, avatarUrl });
            }
            if (email !== profile?.email) {
                await updateUserEmail(email);
            }
            
            setInfoStatus({ type: 'success', message: 'Perfil atualizado com sucesso!' });
        } catch (error: any) {
            setInfoStatus({ type: 'error', message: error.message || 'Falha ao atualizar perfil.' });
        } finally {
            setInfoLoading(false);
            setTimeout(() => setInfoStatus(null), 4000);
        }
    };

    const handlePasswordSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (password !== passwordConfirm) {
            setPasswordStatus({ type: 'error', message: 'As senhas não coincidem.' });
            return;
        }
        setPasswordLoading(true);
        setPasswordStatus(null);

        try {
            await updateUserPassword(password);
            setPasswordStatus({ type: 'success', message: 'Senha atualizada com sucesso!' });
            setPassword('');
            setPasswordConfirm('');
        } catch (error: any) {
            setPasswordStatus({ type: 'error', message: error.message || 'Falha ao atualizar senha.' });
        } finally {
            setPasswordLoading(false);
            setTimeout(() => setPasswordStatus(null), 4000);
        }
    };
    
    if (loading) {
        return <div className="p-8 text-center">Carregando perfil...</div>
    }

    return (
        <div className="p-4 sm:p-8 h-full overflow-y-auto tracking-tight">
            <div className="max-w-4xl mx-auto">
                <div className="flex items-center gap-3 mb-8">
                    <div className="w-12 h-12 bg-sky-500 rounded-full flex items-center justify-center">
                        <SettingsIcon className="h-7 w-7 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Configurações</h1>
                        <p className="text-slate-500 dark:text-slate-400">Gerencie seu perfil e preferências.</p>
                    </div>
                </div>

                {/* --- SEÇÃO DO PERFIL --- */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-md border border-slate-200 dark:border-slate-700">
                    <h2 className="text-lg font-semibold mb-4 text-slate-700 dark:text-slate-200">Informações Pessoais</h2>
                    <form onSubmit={handleInfoSubmit} className="space-y-6">
                        <div className="flex flex-col sm:flex-row items-center gap-6">
                            <div className="relative">
                                <img src={avatarPreview || `https://i.pravatar.cc/150?u=default`} alt="Avatar" className="w-24 h-24 rounded-full object-cover" />
                                <button type="button" onClick={() => fileInputRef.current?.click()} className="absolute -bottom-1 -right-1 bg-white dark:bg-slate-700 p-2 rounded-full shadow-md border border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-600">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-slate-500 dark:text-slate-300" viewBox="0 0 20 20" fill="currentColor"><path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" /><path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" /></svg>
                                </button>
                                <input type="file" ref={fileInputRef} onChange={handleAvatarChange} accept="image/*" className="hidden" />
                            </div>
                             <div className="flex-grow w-full">
                                <div>
                                    <label htmlFor="fullName" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Nome Completo</label>
                                    <input type="text" id="fullName" value={fullName} onChange={e => setFullName(e.target.value)} className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm" required />
                                </div>
                                <div className="mt-4">
                                    <label htmlFor="email" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Email</label>
                                    <input type="email" id="email" value={email} onChange={e => setEmail(e.target.value)} className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm" required />
                                </div>
                            </div>
                        </div>
                        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                            <div className="w-full sm:w-auto flex-grow"><StatusAlert status={infoStatus} /></div>
                            <button type="submit" disabled={infoLoading} className="w-full sm:w-auto flex justify-center items-center gap-2 py-2 px-6 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-sky-600 hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed">
                                {infoLoading ? <SpinnerIcon className="w-5 h-5 text-white" /> : 'Salvar Alterações'}
                            </button>
                        </div>
                    </form>
                </div>
                
                {/* --- SEÇÃO DA SENHA --- */}
                 <div className="mt-8 bg-white dark:bg-slate-800 p-6 rounded-lg shadow-md border border-slate-200 dark:border-slate-700">
                    <h2 className="text-lg font-semibold mb-4 text-slate-700 dark:text-slate-200">Alterar Senha</h2>
                    <form onSubmit={handlePasswordSubmit} className="space-y-4">
                       <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="password" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Nova Senha</label>
                                <input type="password" id="password" value={password} onChange={e => setPassword(e.target.value)} className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm" />
                            </div>
                             <div>
                                <label htmlFor="passwordConfirm" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Confirmar Nova Senha</label>
                                <input type="password" id="passwordConfirm" value={passwordConfirm} onChange={e => setPasswordConfirm(e.target.value)} className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm" />
                            </div>
                       </div>
                        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                            <div className="w-full sm:w-auto flex-grow"><StatusAlert status={passwordStatus} /></div>
                            <button type="submit" disabled={passwordLoading} className="w-full sm:w-auto flex justify-center items-center gap-2 py-2 px-6 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-sky-600 hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed">
                                {passwordLoading ? <SpinnerIcon className="w-5 h-5 text-white" /> : 'Atualizar Senha'}
                            </button>
                        </div>
                    </form>
                </div>
                
                {/* --- SEÇÃO DE PREFERÊNCIAS --- */}
                <div className="mt-8 bg-white dark:bg-slate-800 p-6 rounded-lg shadow-md border border-slate-200 dark:border-slate-700">
                     <h2 className="text-lg font-semibold mb-4 text-slate-700 dark:text-slate-200">Preferências</h2>
                     <div className="flex items-center justify-between">
                         <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Modo Escuro</label>
                         <button onClick={toggleTheme} className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors ${theme === 'dark' ? 'bg-sky-600' : 'bg-slate-300'}`}>
                             <span className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform ${theme === 'dark' ? 'translate-x-6' : 'translate-x-1'}`} />
                             <div className="absolute inset-0 flex items-center justify-between px-1.5">
                                <SunIcon className={`w-3 h-3 text-yellow-400 transition-opacity ${theme === 'light' ? 'opacity-100' : 'opacity-0'}`} />
                                <MoonIcon className={`w-3 h-3 text-slate-900 transition-opacity ${theme === 'dark' ? 'opacity-100' : 'opacity-0'}`} />
                             </div>
                         </button>
                     </div>
                </div>
            </div>
             <style>{`
                @keyframes fade-in-down {
                    0% {
                        opacity: 0;
                        transform: translateY(-10px);
                    }
                    100% {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
                .animate-fade-in-down {
                    animation: fade-in-down 0.3s ease-out forwards;
                }
            `}</style>
        </div>
    );
};