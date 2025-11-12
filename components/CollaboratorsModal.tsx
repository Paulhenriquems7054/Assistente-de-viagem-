import React, { useState, useEffect } from 'react';
import type { Trip, Profile } from '../types';
import { useTripStore } from '../store/tripStore';
import { UserPlusIcon, XCircleIcon, TrashIcon, ShareIcon, TwitterIcon, FacebookIcon, WhatsAppIcon } from './icons';

interface ShareModalProps {
    show: boolean;
    onClose: () => void;
    shareUrl: string;
    shareTitle: string;
    shareText: string;
    trip?: Trip;
    onAddCollaborator?: () => void;
    onRemoveCollaborator?: (collaboratorId: string) => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({
    show,
    onClose,
    shareUrl,
    shareTitle,
    shareText,
    trip,
    onAddCollaborator,
    onRemoveCollaborator
}) => {
    const { user: currentUser } = useTripStore();
    const [isRendered, setIsRendered] = useState(show);
    const [copied, setCopied] = useState(false);
    const canCollaborate = !!trip && !!currentUser && !!onAddCollaborator && !!onRemoveCollaborator;
    const [activeTab, setActiveTab] = useState(canCollaborate ? 'collaborators' : 'social');

    useEffect(() => {
        if (show) {
            setIsRendered(true);
            // Reset to default tab when opened
            setActiveTab(canCollaborate ? 'collaborators' : 'social');
        }
    }, [show, canCollaborate]);

    const onAnimationEnd = () => {
        if (!show) setIsRendered(false);
    };

    const handleCopyLink = () => {
        navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleNativeShare = () => {
        if (navigator.share) {
            navigator.share({
                title: shareTitle,
                text: shareText,
                url: shareUrl,
            }).catch(console.error);
        }
    };

    if (!isRendered) {
        return null;
    }
    
    const isOwner = trip && currentUser ? currentUser.id === trip.ownerId : false;

    return (
        <div 
            className={`fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 ${show ? 'animate-fade-in' : 'animate-fade-out'}`}
            onAnimationEnd={onAnimationEnd}
        >
            <div className={`bg-white dark:bg-slate-800 rounded-lg shadow-xl p-6 sm:p-8 w-full max-w-lg m-4 transform flex flex-col max-h-[90vh] ${show ? 'animate-scale-in' : 'animate-scale-out'}`}>
                <div className="flex-shrink-0">
                    <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                        <XCircleIcon className="w-7 h-7" />
                    </button>
                    <div className="flex items-center gap-4">
                        <div className="flex-shrink-0 mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-sky-100 dark:bg-sky-900/50 sm:mx-0">
                            <ShareIcon className="h-6 w-6 text-sky-600 dark:text-sky-400" />
                        </div>
                        <div className="flex-grow">
                             <h3 className="text-lg leading-6 font-bold text-slate-900 dark:text-slate-100" id="modal-title">
                                Compartilhar
                            </h3>
                             <p className="text-sm text-slate-500 dark:text-slate-400">Convide pessoas ou compartilhe nas redes sociais.</p>
                        </div>
                    </div>
                </div>

                {canCollaborate && (
                    <div className="mt-6 border-b border-slate-200 dark:border-slate-700">
                        <nav className="-mb-px flex space-x-6" aria-label="Tabs">
                            <button onClick={() => setActiveTab('collaborators')} className={`whitespace-nowrap pb-3 px-1 border-b-2 font-medium text-sm ${activeTab === 'collaborators' ? 'border-sky-500 text-sky-600 dark:text-sky-400' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700'}`}>
                                Colaboradores
                            </button>
                             <button onClick={() => setActiveTab('social')} className={`whitespace-nowrap pb-3 px-1 border-b-2 font-medium text-sm ${activeTab === 'social' ? 'border-sky-500 text-sky-600 dark:text-sky-400' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700'}`}>
                                Redes Sociais
                            </button>
                        </nav>
                    </div>
                )}
                
                <div className="mt-6 flex-grow overflow-y-auto pr-2 space-y-6">
                    {activeTab === 'collaborators' && canCollaborate && trip && currentUser && onRemoveCollaborator && onAddCollaborator && (
                        <div className="animate-fade-in">
                            <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">Participantes ({trip.collaborators.length})</h4>
                            <ul className="space-y-2">
                               {trip.collaborators.map(c => (
                                <li key={c.id} className="flex items-center justify-between p-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700/50">
                                   <div className="flex items-center gap-3">
                                       <img src={c.avatarUrl} alt={c.fullName} className="w-8 h-8 rounded-full" />
                                       <span className="font-medium text-slate-800 dark:text-slate-100">{c.fullName}</span>
                                       {c.id === trip.ownerId && <span className="text-xs font-semibold bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300 px-2 py-0.5 rounded-full">Dono</span>}
                                   </div>
                                   {isOwner && c.id !== currentUser.id && (
                                       <button onClick={() => onRemoveCollaborator(c.id)} title="Remover" className="text-slate-400 hover:text-red-500 dark:hover:text-red-400">
                                           <TrashIcon className="w-5 h-5"/>
                                       </button>
                                   )}
                                </li>
                               ))}
                            </ul>
                             {isOwner && (
                                <button
                                    type="button"
                                    onClick={onAddCollaborator}
                                    className="w-full mt-4 inline-flex justify-center items-center gap-2 rounded-md border border-transparent shadow-sm px-4 py-2 bg-sky-600 text-base font-medium text-white hover:bg-sky-700 sm:text-sm"
                                >
                                    <UserPlusIcon className="w-5 h-5"/>
                                    Convidar (Copiar Link)
                                </button>
                            )}
                        </div>
                    )}
                    
                    {activeTab === 'social' && (
                        <div className="animate-fade-in">
                            <div>
                                <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">Compartilhe um link</label>
                                <div className="mt-2 flex rounded-md shadow-sm">
                                    <input type="text" readOnly value={shareUrl} className="block w-full flex-1 rounded-none rounded-l-md border-slate-300 bg-slate-50 dark:border-slate-600 dark:bg-slate-700 px-3 py-2 focus:border-sky-500 focus:ring-sky-500 sm:text-sm" />
                                    <button onClick={handleCopyLink} className="relative -ml-px inline-flex items-center space-x-2 rounded-r-md border border-slate-300 bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-600 dark:text-slate-200 dark:hover:bg-slate-500">
                                        <span>{copied ? 'Copiado!' : 'Copiar'}</span>
                                    </button>
                                </div>
                            </div>
                            
                            <div className="mt-6">
                                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">Ou compartilhe diretamente</p>
                                <div className="flex items-center gap-3">
                                    <a href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer" className="social-btn text-black dark:text-white"><TwitterIcon className="w-5 h-5" /></a>
                                    <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer" className="social-btn text-[#1877F2]"><FacebookIcon className="w-5 h-5" /></a>
                                    <a href={`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText + ' ' + shareUrl)}`} data-action="share/whatsapp/share" target="_blank" rel="noopener noreferrer" className="social-btn text-[#25D366]"><WhatsAppIcon className="w-5 h-5" /></a>
                                </div>
                            </div>

                            {typeof navigator.share !== 'undefined' && (
                                <button onClick={handleNativeShare} className="mt-6 w-full flex justify-center items-center gap-2 py-2.5 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-slate-600 hover:bg-slate-700">
                                    <ShareIcon className="w-5 h-5" />
                                    Mais opções...
                                </button>
                            )}
                        </div>
                    )}
                </div>

                <div className="mt-6 flex flex-col sm:flex-row-reverse gap-3 flex-shrink-0">
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full sm:w-auto inline-flex justify-center rounded-md border border-slate-300 dark:border-slate-600 shadow-sm px-6 py-2 bg-white dark:bg-slate-700 text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 sm:text-sm"
                    >
                        Fechar
                    </button>
                </div>
                
                <style>{`
                    .social-btn { @apply flex-1 flex items-center justify-center p-3 bg-slate-100 dark:bg-slate-700 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors; }
                    @keyframes scale-in { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
                    @keyframes scale-out { from { transform: scale(1); opacity: 1; } to { transform: scale(0.95); opacity: 0; } }
                    @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
                    @keyframes fade-out { from { opacity: 1; } to { opacity: 0; } }
                    .animate-scale-in { animation: scale-in 0.2s ease-out forwards; }
                    .animate-scale-out { animation: scale-out 0.2s ease-in forwards; }
                    .animate-fade-in { animation: fade-in 0.2s ease-out forwards; }
                    .animate-fade-out { animation: fade-out 0.2s ease-in forwards; }
                `}</style>
            </div>
        </div>
    );
};