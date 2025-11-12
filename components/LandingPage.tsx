import React from 'react';
import { PlaneIcon, SparklesIcon } from './icons';

interface LandingPageProps {
    onStartPlanning: () => void;
    onFindInspiration: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onStartPlanning, onFindInspiration }) => {
    return (
        <div className="flex flex-col items-center justify-center h-full text-center bg-slate-50 dark:bg-slate-900 p-8">
            <div className="absolute top-0 left-0 w-full h-full bg-grid-slate-200/[0.6] dark:bg-grid-slate-700/[0.2] [mask-image:linear-gradient(to_bottom,white_20%,transparent_100%)]"></div>
            <div className="relative z-10">
                <div className="w-24 h-24 bg-sky-500/10 dark:bg-sky-500/20 rounded-full flex items-center justify-center mx-auto mb-6 ring-8 ring-sky-500/5 dark:ring-sky-500/10">
                    <PlaneIcon className="w-12 h-12 text-sky-500" />
                </div>
                <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">
                    Assistente.IA de Viagens
                </h1>
                <p className="mt-4 max-w-2xl mx-auto text-lg text-slate-600 dark:text-slate-400">
                    Sua viagem dos sonhos, planejada em segundos. Deixe nossa inteligência artificial criar um roteiro personalizado,
                    gerenciar seus gastos e ser seu assistente de viagem pessoal.
                </p>
                <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
                    <button
                        onClick={onStartPlanning}
                        className="px-8 py-4 bg-sky-600 text-white font-semibold rounded-full shadow-lg hover:bg-sky-700 transform hover:scale-105 transition-all duration-300 ease-in-out focus:outline-none focus:ring-4 focus:ring-sky-300 dark:focus:ring-sky-800"
                    >
                        Começar a Planejar
                    </button>
                     <button
                        onClick={onFindInspiration}
                        className="flex items-center gap-2 px-6 py-3 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold rounded-full shadow-md hover:bg-slate-100 dark:hover:bg-slate-700 transform hover:scale-105 transition-all duration-300 ease-in-out focus:outline-none focus:ring-4 focus:ring-slate-200 dark:focus:ring-slate-700"
                    >
                        <SparklesIcon className="w-5 h-5 text-sky-500" />
                        Inspire-me
                    </button>
                </div>
            </div>
            <style>{`
                .bg-grid-slate-200\\[\\[0\\.6\\]] {
                    background-image: linear-gradient(rgb(226 232 240 / 0.6) 1px, transparent 1px), linear-gradient(to right, rgb(226 232 240 / 0.6) 1px, transparent 1px);
                    background-size: 2rem 2rem;
                }
                .dark .dark\\:bg-grid-slate-700\\[\\[0\\.2\\]] {
                    background-image: linear-gradient(rgb(51 65 85 / 0.5) 1px, transparent 1px), linear-gradient(to right, rgb(51 65 85 / 0.5) 1px, transparent 1px);
                    background-size: 2rem 2rem;
                }
            `}</style>
        </div>
    );
};