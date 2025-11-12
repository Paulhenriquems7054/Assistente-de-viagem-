import React, { useState, useEffect } from 'react';
import type { FinancialAnalysis } from '../types';
import { XCircleIcon, SpinnerIcon, CheckCircleIcon, ChartPieIcon } from './icons';

interface FinancialAdvisorModalProps {
    show: boolean;
    onClose: () => void;
    isLoading: boolean;
    analysis: FinancialAnalysis | null;
}

const statusMap = {
    'Dentro do Orçamento': {
        color: 'text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/50 border-green-300 dark:border-green-700',
        text: 'Dentro do Orçamento'
    },
    'Acima do Orçamento': {
        color: 'text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/50 border-red-300 dark:border-red-700',
        text: 'Acima do Orçamento'
    },
    'Abaixo do Orçamento': {
        color: 'text-sky-600 dark:text-sky-400 bg-sky-100 dark:bg-sky-900/50 border-sky-300 dark:border-sky-700',
        text: 'Abaixo do Orçamento'
    }
}

export const FinancialAdvisorModal: React.FC<FinancialAdvisorModalProps> = ({ show, onClose, isLoading, analysis }) => {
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
                    <h4 className="mt-4 text-lg font-semibold text-slate-700 dark:text-slate-200">Analisando suas finanças...</h4>
                    <p className="text-slate-500 dark:text-slate-400">A IA está processando seus gastos para te dar conselhos personalizados.</p>
                </div>
            );
        }
        
        if (!analysis) {
             return (
                <div className="flex flex-col items-center justify-center h-64 text-center">
                    <XCircleIcon className="w-10 h-10 text-red-400" />
                    <h4 className="mt-4 text-lg font-semibold text-slate-700 dark:text-slate-200">Erro na Análise</h4>
                    <p className="text-slate-500 dark:text-slate-400">Não foi possível obter a análise. Tente novamente mais tarde.</p>
                </div>
            );
        }
        
        const statusInfo = statusMap[analysis.budgetStatus] || statusMap['Dentro do Orçamento'];
        
        return (
            <div className="space-y-6">
                <div className="text-center">
                    <div className={`inline-block px-4 py-1.5 rounded-full text-lg font-bold border ${statusInfo.color}`}>
                        {statusInfo.text}
                    </div>
                </div>
                <div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-2">Resumo Inteligente</h4>
                    <p className="text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-700/50 p-4 rounded-md">{analysis.summary}</p>
                </div>
                 <div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-2">Recomendações Práticas</h4>
                    <ul className="space-y-3">
                        {analysis.recommendations.map((rec, index) => (
                            <li key={index} className="flex items-start gap-3">
                                <CheckCircleIcon className="w-5 h-5 text-green-500 flex-shrink-0 mt-1" />
                                <span className="text-slate-600 dark:text-slate-300">{rec}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        );
    }

    return (
        <div 
            className={`fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[60] ${show ? 'animate-fade-in' : 'animate-fade-out'}`}
            onAnimationEnd={onAnimationEnd}
        >
            <div className={`bg-white dark:bg-slate-800 rounded-lg shadow-xl p-6 sm:p-8 w-full max-w-2xl m-4 transform flex flex-col max-h-[90vh] ${show ? 'animate-scale-in' : 'animate-scale-out'}`}>
                 <div className="flex-shrink-0">
                    <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                        <XCircleIcon className="w-7 h-7" />
                    </button>
                     <div className="flex items-center gap-4">
                        <div className="flex-shrink-0 mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-sky-100 dark:bg-sky-900/50 sm:mx-0">
                            <ChartPieIcon className="h-6 w-6 text-sky-600 dark:text-sky-400" />
                        </div>
                        <div>
                            <h3 className="text-lg leading-6 font-bold text-slate-900 dark:text-slate-100">
                                Consultor Financeiro de Viagem
                            </h3>
                             <p className="text-sm text-slate-500 dark:text-slate-400">Análise e recomendações da IA.</p>
                        </div>
                    </div>
                </div>
                <div className="mt-5 flex-grow overflow-y-auto pr-2">
                    {renderContent()}
                </div>
                <div className="mt-6 flex-shrink-0">
                    <button type="button" onClick={onClose} className="w-full inline-flex justify-center rounded-md border border-slate-300 dark:border-slate-600 shadow-sm px-4 py-2 bg-white dark:bg-slate-700 text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 sm:text-sm">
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
