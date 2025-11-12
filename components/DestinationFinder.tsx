import React, { useState } from 'react';
import { findDestinations, generateDestinationImage } from '../services/geminiService';
import type { TravelPreference, BudgetOption, SuggestedDestination } from '../types';
import { SparklesIcon, XCircleIcon, WifiOffIcon } from './icons';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface DestinationFinderProps {
    onDestinationSelected: (destinationName: string) => void;
}

const experienceOptions: { id: TravelPreference, label: string }[] = [
    { id: 'aventura', label: 'Aventura' },
    { id: 'relaxamento', label: 'Relaxamento' },
    { id: 'cultura', label: 'Cultura' },
    { id: 'gastronomia', label: 'Gastronomia' },
    { id: 'praias', label: 'Praias' },
    { id: 'montanhas', label: 'Montanhas' },
];

const budgetOptions: BudgetOption[] = ['Econômico', 'Moderado', 'Luxo'];

const months = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

export const DestinationFinder: React.FC<DestinationFinderProps> = ({ onDestinationSelected }) => {
    const [experience, setExperience] = useState<TravelPreference>('cultura');
    const [budget, setBudget] = useState<BudgetOption>('Moderado');
    const [month, setMonth] = useState(months[new Date().getMonth()]);
    
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [suggestions, setSuggestions] = useState<SuggestedDestination[]>([]);
    const isOnline = useOnlineStatus();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);
        setSuggestions([]);

        try {
            const destinationSuggestions = await findDestinations({ experience, budget, month });
            
            // Generate images for each destination suggestion
            const suggestionsWithImages = await Promise.all(
                destinationSuggestions.map(async (dest) => {
                    try {
                        const imageUrl = await generateDestinationImage(dest.destinationName, experience, budget);
                        return { ...dest, imageUrl };
                    } catch (imgError) {
                        console.error(`Failed to generate image for ${dest.destinationName}:`, imgError);
                        // Return with a placeholder or no image if generation fails
                        return { ...dest, imageUrl: undefined };
                    }
                })
            );

            setSuggestions(suggestionsWithImages);
        } catch (err: any) {
            setError(err.message || 'Ocorreu um erro ao buscar sugestões.');
        } finally {
            setIsLoading(false);
        }
    };
    
    const renderContent = () => {
        if (isLoading) {
            return (
                 <div className="text-center p-8">
                    <div className="inline-block animate-spin-slow">
                        <SparklesIcon className="w-16 h-16 text-sky-500" />
                    </div>
                    <h2 className="text-2xl font-semibold text-slate-700 dark:text-slate-200 mt-4">Buscando inspiração...</h2>
                    <p className="text-slate-500 dark:text-slate-400 mt-2 max-w-md mx-auto">
                        Nossa IA está viajando pelo mundo (virtualmente) para encontrar os destinos perfeitos para você.
                    </p>
                     <style>{` @keyframes spin-slow { 0% { transform: rotate(0deg) scale(1); } 50% { transform: rotate(180deg) scale(1.1); } 100% { transform: rotate(360deg) scale(1); } } .animate-spin-slow { animation: spin-slow 2.5s linear infinite; } `}</style>
                </div>
            );
        }
        
        if (error) {
            return (
                <div className="text-center p-8 bg-red-50 dark:bg-red-900/20 rounded-lg">
                    <XCircleIcon className="w-12 h-12 text-red-500 mx-auto mb-4" />
                    <h2 className="text-xl font-bold text-red-700 dark:text-red-400">Ocorreu um Erro</h2>
                    <p className="mt-2 text-red-600 dark:text-red-400 max-w-md mx-auto">{error}</p>
                    <button onClick={() => setError(null)} className="mt-6 px-6 py-2 bg-red-600 text-white font-semibold rounded-lg shadow-md hover:bg-red-700">
                        Tentar Novamente
                    </button>
                </div>
            )
        }
        
        if (suggestions.length > 0) {
            return (
                <div className="space-y-8">
                    <div className="text-center">
                        <h2 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Aqui estão suas sugestões!</h2>
                        <p className="text-slate-500 dark:text-slate-400 mt-1">Baseado nas suas preferências, estes 3 destinos podem ser perfeitos.</p>
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {suggestions.map((dest, index) => (
                            <div key={index} className="bg-white dark:bg-slate-800 rounded-xl shadow-lg overflow-hidden border border-slate-200 dark:border-slate-700 flex flex-col">
                                <div className="aspect-video bg-slate-200 dark:bg-slate-700">
                                   {dest.imageUrl ? 
                                     <img src={dest.imageUrl} alt={dest.destinationName} className="w-full h-full object-cover" />
                                     : <div className="w-full h-full flex items-center justify-center text-slate-400">Preview indisponível</div>
                                   }
                                </div>
                                <div className="p-5 flex flex-col flex-grow">
                                    <h3 className="text-xl font-bold text-slate-900 dark:text-slate-50">{dest.destinationName}</h3>
                                    <p className="text-sm text-slate-500 dark:text-slate-400 font-semibold mb-2">{dest.estimatedCost}</p>
                                    <p className="text-slate-600 dark:text-slate-300 text-sm mb-3 flex-grow">{dest.description}</p>
                                    <div className="mt-auto">
                                        <p className="text-sm bg-sky-100 dark:bg-sky-900/50 text-sky-800 dark:text-sky-300 p-2 rounded-md">
                                            <span className="font-semibold">Por que ir?</span> {dest.reason}
                                        </p>
                                        <button onClick={() => onDestinationSelected(dest.destinationName)} className="mt-4 w-full py-2 px-4 bg-sky-600 text-white rounded-md text-sm font-semibold hover:bg-sky-700 transition-colors">
                                            Planejar Viagem
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )
        }
        
        return null; // Initial state before submission
    }

    return (
        <div className="flex flex-col items-center justify-center min-h-full bg-slate-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
            <div className="max-w-4xl w-full">
                <div className="max-w-2xl w-full bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 mx-auto relative">
                    {!isOnline && (
                        <div className="absolute inset-0 bg-slate-50/80 dark:bg-slate-900/80 z-10 flex flex-col items-center justify-center text-center p-4 rounded-2xl">
                            <WifiOffIcon className="w-12 h-12 text-slate-400 mb-4" />
                            <h3 className="text-lg font-semibold">Modo Offline</h3>
                            <p className="text-slate-500">É necessário estar online para buscar inspiração.</p>
                        </div>
                    )}
                    <div className={!isOnline ? 'opacity-50 pointer-events-none' : ''}>
                        <div className="text-center mb-8">
                            <SparklesIcon className="w-12 h-12 mx-auto text-sky-500" />
                            <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100 mt-2">Encontre seu Destino</h1>
                            <p className="text-slate-500 dark:text-slate-400 mt-1">Não sabe para onde ir? Responda algumas perguntas e deixe a IA te inspirar.</p>
                        </div>
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Que tipo de experiência você procura?</label>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                    {experienceOptions.map(({ id, label }) => (
                                        <button
                                            key={id}
                                            type="button"
                                            onClick={() => setExperience(id)}
                                            className={`px-4 py-2 text-sm font-medium rounded-md border transition-colors ${experience === id ? 'bg-sky-500 border-sky-500 text-white' : 'bg-transparent border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Qual o seu orçamento?</label>
                                <div className="mt-2 flex space-x-2 rounded-lg bg-slate-100 dark:bg-slate-700 p-1">
                                    {budgetOptions.map(option => (
                                        <button
                                            key={option}
                                            type="button"
                                            onClick={() => setBudget(option)}
                                            className={`w-full py-2 text-sm font-medium rounded-md transition-colors ${budget === option ? 'bg-white dark:bg-slate-800 text-sky-600 shadow-sm' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'}`}
                                        >
                                            {option}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label htmlFor="month" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Em que mês pretende viajar?</label>
                                <select
                                    id="month"
                                    value={month}
                                    onChange={e => setMonth(e.target.value)}
                                    className="mt-1 block w-full px-4 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent text-slate-800 dark:text-slate-200"
                                >
                                    {months.map(m => <option key={m} value={m}>{m}</option>)}
                                </select>
                            </div>
                            
                            <button
                                type="submit"
                                disabled={isLoading || !isOnline}
                                className="w-full flex justify-center items-center gap-2 py-3 px-4 border border-transparent rounded-md shadow-sm text-base font-medium text-white bg-sky-600 hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 disabled:opacity-75"
                            >
                                {isLoading ? 'Buscando...' : 'Encontrar Destinos'}
                            </button>
                        </form>
                    </div>
                </div>
                
                <div className="mt-12">
                    {renderContent()}
                </div>
            </div>
        </div>
    );
};