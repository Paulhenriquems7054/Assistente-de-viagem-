import React, { useState, useEffect } from 'react';
import type { FeedbackData } from '../types';
import { FaceSmileIcon, XCircleIcon, StarIcon } from './icons';

interface FeedbackWidgetProps {
    onSubmit: (message: string) => void;
}

const likedOptions = ["Roteiro da IA", "Chat Assistente", "Painel de Orçamento", "Facilidade de Uso", "Design do App"];
const improvementOptions = ["Sugestões da IA", "Performance/Velocidade", "Mais customização", "Interface confusa", "Outro"];

export const FeedbackWidget: React.FC<FeedbackWidgetProps> = ({ onSubmit }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [isRendered, setIsRendered] = useState(false);
    
    // Form state
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [liked, setLiked] = useState<string[]>([]);
    const [improvements, setImprovements] = useState<string[]>([]);
    const [comments, setComments] = useState('');

    const resetForm = () => {
        setRating(0);
        setHoverRating(0);
        setLiked([]);
        setImprovements([]);
        setComments('');
    };
    
    useEffect(() => {
        if (isOpen) {
            setIsRendered(true);
        }
    }, [isOpen]);
    
    const onAnimationEnd = () => {
        if (!isOpen) {
            setIsRendered(false);
            resetForm();
        }
    };
    
    const handleLikedToggle = (option: string) => {
        setLiked(prev => prev.includes(option) ? prev.filter(o => o !== option) : [...prev, option]);
    };
    
    const handleImprovementToggle = (option: string) => {
        setImprovements(prev => prev.includes(option) ? prev.filter(o => o !== option) : [...prev, option]);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (rating === 0) return;
        const feedback: FeedbackData = { rating, liked, improvements, comments };
        console.log("Feedback submetido:", feedback); // Simulate sending to backend
        onSubmit("Obrigado pelo seu feedback!");
        setIsOpen(false);
    };

    return (
        <>
            <div className="fixed bottom-4 right-4 z-40 lg:bottom-6 lg:right-[calc(24rem+1.5rem)]">
                 <button
                    onClick={() => setIsOpen(true)}
                    className="p-3 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-200 rounded-full shadow-lg border border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-600 focus:outline-none focus:ring-2 ring-sky-500 flex items-center gap-2"
                 >
                     <FaceSmileIcon className="w-6 h-6" />
                     <span className="hidden sm:inline text-sm font-medium">Feedback</span>
                 </button>
            </div>
        
            {isRendered && (
                <div 
                    className={`fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 ${isOpen ? 'animate-fade-in' : 'animate-fade-out'}`}
                    onAnimationEnd={onAnimationEnd}
                >
                    <div className={`bg-white dark:bg-slate-800 rounded-lg shadow-xl w-full max-w-lg m-4 transform flex flex-col max-h-[90vh] ${isOpen ? 'animate-scale-in' : 'animate-scale-out'}`}>
                        <div className="flex-shrink-0 p-5 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
                            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Deixe seu feedback</h3>
                            <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                                <XCircleIcon className="w-7 h-7" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="flex-grow overflow-y-auto p-6 space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Qual sua nota para o app?</label>
                                <div className="flex items-center gap-1">
                                    {[1, 2, 3, 4, 5].map(star => (
                                        <button
                                            type="button"
                                            key={star}
                                            onMouseEnter={() => setHoverRating(star)}
                                            onMouseLeave={() => setHoverRating(0)}
                                            onClick={() => setRating(star)}
                                            className="focus:outline-none"
                                        >
                                            <StarIcon className={`w-8 h-8 transition-colors ${(hoverRating || rating) >= star ? 'text-yellow-400' : 'text-slate-300 dark:text-slate-600'}`} />
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">O que você mais gostou?</label>
                                <div className="flex flex-wrap gap-2">
                                    {likedOptions.map(option => (
                                        <button
                                            type="button"
                                            key={option}
                                            onClick={() => handleLikedToggle(option)}
                                            className={`px-3 py-1.5 text-sm font-medium rounded-full border transition-colors ${liked.includes(option) ? 'bg-sky-100 border-sky-300 text-sky-800 dark:bg-sky-900/50 dark:border-sky-700 dark:text-sky-300' : 'bg-white border-slate-300 text-slate-700 dark:bg-slate-700 dark:border-slate-600 dark:text-slate-200'}`}
                                        >
                                            {option}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">O que podemos melhorar?</label>
                                <div className="flex flex-wrap gap-2">
                                    {improvementOptions.map(option => (
                                        <button
                                            type="button"
                                            key={option}
                                            onClick={() => handleImprovementToggle(option)}
                                            className={`px-3 py-1.5 text-sm font-medium rounded-full border transition-colors ${improvements.includes(option) ? 'bg-sky-100 border-sky-300 text-sky-800 dark:bg-sky-900/50 dark:border-sky-700 dark:text-sky-300' : 'bg-white border-slate-300 text-slate-700 dark:bg-slate-700 dark:border-slate-600 dark:text-slate-200'}`}
                                        >
                                            {option}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label htmlFor="comments" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Comentários (opcional)</label>
                                <textarea
                                    id="comments"
                                    value={comments}
                                    onChange={e => setComments(e.target.value)}
                                    rows={3}
                                    placeholder="Nos conte mais sobre sua experiência..."
                                    className="block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm"
                                />
                            </div>
                        </form>
                        
                        <div className="flex-shrink-0 p-5 border-t border-slate-200 dark:border-slate-700">
                            <button type="submit" onClick={handleSubmit} disabled={rating === 0} className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-sky-600 text-base font-medium text-white hover:bg-sky-700 disabled:bg-slate-400 dark:disabled:bg-slate-500">
                                Enviar Feedback
                            </button>
                        </div>
                    </div>
                </div>
            )}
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
        </>
    );
};
