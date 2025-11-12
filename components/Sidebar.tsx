import React from 'react';
import type { View } from '../types';
import { useTripStore } from '../store/tripStore';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
    MapIcon, WalletIcon, PhotographIcon, BookOpenIcon,
    FolderIcon, LightbulbIcon, SettingsIcon, LogoutIcon, CompassIcon, SparklesCameraIcon, MagnifyingGlassIcon, MicIcon
} from './icons';

interface SidebarProps {
    view: View;
    onNavigate: (view: View) => void;
    onNewPlan: () => void;
    onLogout: () => void;
}

const NavItem: React.FC<{
    icon: React.FC<React.SVGProps<SVGSVGElement>>;
    label: string;
    isActive: boolean;
    onClick: () => void;
    disabled?: boolean;
}> = ({ icon: Icon, label, isActive, onClick, disabled = false }) => (
    <li>
        <button
            onClick={onClick}
            disabled={disabled}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                ? 'bg-sky-100 text-sky-600 dark:bg-sky-900/50 dark:text-sky-400'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            title={disabled ? "Funcionalidade indisponível offline" : undefined}
        >
            <Icon className="w-5 h-5" />
            <span>{label}</span>
        </button>
    </li>
);

export const Sidebar: React.FC<SidebarProps> = ({ view, onNavigate, onNewPlan, onLogout }) => {
    const { user, currentTrip } = useTripStore();
    const isOnline = useOnlineStatus();
    
    if (!user) return null;

    return (
        <nav className="flex flex-col w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-4">
            <div className="flex items-center gap-2 px-2 pb-4 border-b border-slate-200 dark:border-slate-800">
                <LightbulbIcon className="w-8 h-8 text-sky-500" />
                <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">Viagem.IA</h1>
            </div>

            <div className="flex-grow mt-4 overflow-y-auto">
                <button 
                    onClick={onNewPlan} 
                    disabled={!isOnline}
                    title={!isOnline ? "Funcionalidade indisponível offline" : "Criar um novo roteiro"}
                    className="w-full mb-4 py-2.5 px-3 bg-sky-600 text-white rounded-lg text-sm font-semibold hover:bg-sky-700 transition-colors disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed">
                    Novo Roteiro
                </button>

                {currentTrip && (
                    <div className="mb-4">
                        <h3 className="px-3 mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">Viagem Atual</h3>
                        <ul className="space-y-1">
                             <NavItem icon={MapIcon} label="Roteiro" isActive={view === 'itinerary'} onClick={() => onNavigate('itinerary')} />
                             <NavItem icon={WalletIcon} label="Orçamento" isActive={view === 'budget'} onClick={() => onNavigate('budget')} />
                             <NavItem icon={PhotographIcon} label="Galeria" isActive={view === 'gallery'} onClick={() => onNavigate('gallery')} />
                             <NavItem icon={BookOpenIcon} label="Diário" isActive={view === 'diary'} onClick={() => onNavigate('diary')} />
                        </ul>
                    </div>
                )}
                
                <div>
                    <h3 className="px-3 mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">Geral</h3>
                     <ul className="space-y-1">
                        <NavItem icon={MicIcon} label="Conversa por Voz" isActive={view === 'liveAudio'} onClick={() => onNavigate('liveAudio')} disabled={!isOnline} />
                        <NavItem icon={CompassIcon} label="Inspirar Destino" isActive={view === 'destinationFinder'} onClick={() => onNavigate('destinationFinder')} disabled={!isOnline} />
                        <NavItem icon={MagnifyingGlassIcon} label="Explorar Mapa" isActive={view === 'mapExplorer'} onClick={() => onNavigate('mapExplorer')} disabled={!isOnline || !currentTrip} />
                        <NavItem icon={SparklesCameraIcon} label="Gemini Lens" isActive={view === 'geminiLens'} onClick={() => onNavigate('geminiLens')} disabled={!isOnline} />
                        <NavItem icon={FolderIcon} label="Roteiros Salvos" isActive={view === 'saved'} onClick={() => onNavigate('saved')} />
                    </ul>
                </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                 <ul className="space-y-1 mb-4">
                    <NavItem icon={SettingsIcon} label="Ajustes" isActive={view === 'settings'} onClick={() => onNavigate('settings')} />
                    <li>
                         <button
                            onClick={onLogout}
                            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
                        >
                            <LogoutIcon className="w-5 h-5" />
                            <span>Sair</span>
                        </button>
                    </li>
                </ul>

                <div className="flex items-center gap-3 p-2 rounded-lg bg-slate-50 dark:bg-slate-800">
                    <img src={user.avatarUrl} alt={user.fullName} className="w-10 h-10 rounded-full object-cover" />
                    <div>
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{user.fullName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                    </div>
                </div>
            </div>
        </nav>
    );
};