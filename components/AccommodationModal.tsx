import React, { useState, useEffect } from 'react';
import type { AccommodationOption } from '../types';
import { BedIcon, XCircleIcon, SpinnerIcon } from './icons';

interface AccommodationModalProps {
    show: boolean;
    onClose: () => void;
    isLoading: boolean;
    suggestions: AccommodationOption[];
    destination: string;
}

export const AccommodationModal: React.FC<AccommodationModalProps> = ({ show, onClose, isLoading, suggestions, destination }) => {
    const [isRendered, setIsRendered] = useState(show);

    useEffect(() => {
        if (show) setIsRendered(true);
    }, [show]);

    const onAnimationEnd = () => {
        if (!show) setIsRendered(false);
    };

    if (!isRendered) {
        return null;
    }

    const renderContent = () => {
        if (isLoading) {
             return (
                <div className="flex flex-col items-center justify-center h-64 text-center">
                    <SpinnerIcon className="w-8 h-8 text-sky-500 animate-spin" />
                    <h4 className="mt-4 text-lg font-semibold text-slate-700 dark:text-slate-200">Buscando hospedagens...</h4>
                    <p className="text-slate-500 dark:text-slate-400">A IA está procurando as melhores opções econômicas para você.</p>
                </div>
            );
        }

        if (suggestions.length === 0) {
            return (
                <div className="flex flex-col items-center justify-center h-64 text-center">
                     <XCircleIcon className="w-10 h-10 text-slate-400" />
                    <h4 className="mt-4 text-lg font-semibold text-slate-700 dark:text-slate-200">Nenhuma sugestão encontrada</h4>
                    <p className="text-slate-500 dark:text-slate-400">Não foi possível encontrar hospedagens. Tente novamente mais tarde.</p>
                </div>
            );
        }

        return (
            <div className="space-y-4">
                {suggestions.map((sug, index) => (
                    <a key={index} href={sug.url} target="_blank" rel="noopener noreferrer" className="block p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-sky-500 dark:hover:border-sky-500 hover:shadow-md transition-all">
                        <div className="flex justify-between items-start">
                             <h5 className="font-bold text-sky-600 dark:text-sky-400">{sug.name}</h5>
                             <p className="text-sm font-bold text-slate-800 dark:text-slate-100 flex-shrink-0 ml-2">{sug.price}</p>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{sug.description}</p>
                    </a>
                ))}
            </div>
        );
    };

    return (
        <div 
            className={`fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 ${show ? 'animate-fade-in' : 'animate-fade-out'}`}
            onAnimationEnd={onAnimationEnd}
        >
            <div className={`bg-white dark:bg-slate-800 rounded-lg shadow-xl p-6 sm:p-8 w-full max-w-2xl m-4 transform flex flex-col max-h-[90vh] ${show ? 'animate-scale-in' : 'animate-scale-out'}`}>
                <div className="flex-shrink-0">
                    <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                        <XCircleIcon className="w-7 h-7" />
                    </button>
                    <div className="flex items-center gap-4">
                        <div className="flex-shrink-0 mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-sky-100 dark:bg-sky-900/50 sm:mx-0">
                            <BedIcon className="h-6 w-6 text-sky-600 dark:text-sky-400" />
                        </div>
                        <div className="flex-grow">
                             <h3 className="text-lg leading-6 font-bold text-slate-900 dark:text-slate-100" id="modal-title">
                                Hospedagem Econômica em {destination}
                            </h3>
                             <p className="text-sm text-slate-500 dark:text-slate-400">Sugestões da IA para sua estadia.</p>
                        </div>
                    </div>
                </div>

                <div className="mt-5 flex-grow overflow-y-auto pr-2">
                    {renderContent()}
                </div>

                <div className="mt-6 flex-shrink-0">
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full inline-flex justify-center rounded-md border border-slate-300 dark:border-slate-600 shadow-sm px-4 py-2 bg-white dark:bg-slate-700 text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 sm:text-sm"
                    >
                        Fechar
                    </button>
                </div>
                 <style>{`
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