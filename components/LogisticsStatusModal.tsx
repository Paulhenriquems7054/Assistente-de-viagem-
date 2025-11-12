import React, { useState, useEffect } from 'react';
import type { Activity, TransportStatus } from '../types';
import { ClockIcon, XCircleIcon, SpinnerIcon } from './icons';

interface LogisticsStatusModalProps {
    show: boolean;
    onClose: () => void;
    isLoading: boolean;
    activity: Activity | null;
    status: TransportStatus | null;
}

export const LogisticsStatusModal: React.FC<LogisticsStatusModalProps> = ({ show, onClose, isLoading, activity, status }) => {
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
    
    const getStatusColor = (statusText: TransportStatus['status'] | undefined) => {
        switch (statusText) {
            case 'No Horário': return 'text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/50';
            case 'Atrasado': return 'text-yellow-600 dark:text-yellow-400 bg-yellow-100 dark:bg-yellow-900/50';
            case 'Portão Alterado': return 'text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/50';
            case 'Cancelado': return 'text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/50';
            default: return 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-700';
        }
    };


    const renderContent = () => {
        if (isLoading) {
            return (
                <div className="flex flex-col items-center justify-center h-48 text-center">
                    <SpinnerIcon className="w-8 h-8 text-sky-500 animate-spin" />
                    <h4 className="mt-4 text-lg font-semibold text-slate-700 dark:text-slate-200">Verificando status...</h4>
                    <p className="text-slate-500 dark:text-slate-400">A IA está buscando as informações mais recentes.</p>
                </div>
            );
        }

        if (!status) {
            return (
                <div className="flex flex-col items-center justify-center h-48 text-center">
                     <XCircleIcon className="w-10 h-10 text-slate-400" />
                    <h4 className="mt-4 text-lg font-semibold text-slate-700 dark:text-slate-200">Não foi possível verificar</h4>
                    <p className="text-slate-500 dark:text-slate-400">Não conseguimos obter o status para esta atividade. Tente novamente mais tarde.</p>
                </div>
            );
        }

        return (
            <div className="text-center">
                <div className={`inline-block px-4 py-1.5 rounded-full text-lg font-bold ${getStatusColor(status.status)}`}>
                    {status.status}
                </div>
                <p className="mt-4 text-slate-700 dark:text-slate-200 text-xl">
                    {status.details}
                </p>
                 <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
                    Última verificação: {new Date().toLocaleTimeString('pt-BR')}
                </p>
            </div>
        );
    };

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
                            <ClockIcon className="h-6 w-6 text-sky-600 dark:text-sky-400" />
                        </div>
                        <div className="flex-grow">
                             <h3 className="text-lg leading-6 font-bold text-slate-900 dark:text-slate-100" id="modal-title">
                                Status da Logística
                            </h3>
                             <p className="text-sm text-slate-500 dark:text-slate-400 truncate">Para: {activity?.description}</p>
                        </div>
                    </div>
                </div>

                <div className="mt-5 flex-grow overflow-y-auto pr-2 flex items-center justify-center">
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