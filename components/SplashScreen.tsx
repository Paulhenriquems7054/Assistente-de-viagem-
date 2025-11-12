import React, { useState, useEffect } from 'react';
import { PlaneIcon } from './icons';

interface SplashScreenProps {
    onLoaded: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onLoaded }) => {
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        const timer = setInterval(() => {
            setProgress(prev => {
                if (prev >= 100) {
                    clearInterval(timer);
                    // Adiciona um pequeno atraso após o carregamento estar completo antes de transicionar
                    setTimeout(onLoaded, 500); 
                    return 100;
                }
                return prev + 1;
            });
        }, 30); // 3 segundos para carregar

        return () => clearInterval(timer);
    }, [onLoaded]);

    return (
        <div className="flex flex-col items-center justify-center h-screen w-screen bg-slate-50 dark:bg-slate-900 text-center p-8 transition-opacity duration-500 ease-in-out">
            <div className="relative mb-8 animate-pulse-slow">
                <div className="w-28 h-28 bg-sky-500/10 dark:bg-sky-500/20 rounded-full flex items-center justify-center mx-auto ring-8 ring-sky-500/5 dark:ring-sky-500/10">
                    <PlaneIcon className="w-14 h-14 text-sky-500" />
                </div>
            </div>
            
            <h1 className="text-4xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight animate-fade-in-up">
                Assistente.IA de Viagens
            </h1>
            <p className="mt-2 text-slate-600 dark:text-slate-400 animate-fade-in-up [animation-delay:200ms]">
                Preparando sua próxima aventura...
            </p>

            <div className="w-full max-w-xs mt-12">
                <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                    <div 
                        className="bg-sky-500 h-2 rounded-full transition-all duration-150 ease-linear"
                        style={{ width: `${progress}%` }}
                    ></div>
                </div>
            </div>

            <style>{`
                @keyframes pulse-slow {
                    0%, 100% {
                        transform: scale(1);
                        opacity: 1;
                    }
                    50% {
                        transform: scale(1.05);
                        opacity: 0.8;
                    }
                }
                .animate-pulse-slow {
                    animation: pulse-slow 2.5s cubic-bezier(0.4, 0, 0.6, 1) infinite;
                }
                @keyframes fade-in-up {
                    from {
                        opacity: 0;
                        transform: translateY(20px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
                .animate-fade-in-up {
                    animation: fade-in-up 0.8s ease-out both;
                }
            `}</style>
        </div>
    );
};