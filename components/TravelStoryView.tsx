import React, { useState, useEffect } from 'react';
import type { TravelStory } from '../types';
import { useTripStore } from '../store/tripStore';
import { SparklesIcon, ShareIcon, PencilIcon } from './icons';
import { Toast } from './Toast';
import { ShareModal } from './CollaboratorsModal';

interface TravelStoryViewProps {
    onBack: () => void;
}

export const TravelStoryView: React.FC<TravelStoryViewProps> = ({ onBack }) => {
    const { currentTrip: trip, updateCurrentTrip } = useTripStore();
    const [story, setStory] = useState(trip?.story!);
    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [toastMessage, setToastMessage] = useState<string | null>(null);
    const [showShareModal, setShowShareModal] = useState(false);

    useEffect(() => {
        if (trip?.story) {
            setStory(trip.story);
        }
    }, [trip?.story]);

    if (!trip || !story) return null;

    const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setStory({ ...story, title: e.target.value });
    };

    const handleSave = () => {
        updateCurrentTrip({ story });
        setToastMessage("Sua história foi salva!");
    };

    const handleShare = () => {
        setShowShareModal(true);
    };
    
    const getPhotoUrl = (photoId: string): string => {
        const photo = trip.galleryPhotos?.find(p => p.id === photoId);
        return photo?.dataUrl || 'https://via.placeholder.com/600x400.png?text=Imagem+N%C3%A3o+Encontrada';
    };

    return (
        <div className="bg-white dark:bg-slate-900 h-full overflow-y-auto">
            <header className="sticky top-0 z-10 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 p-4">
                <div className="max-w-4xl mx-auto flex justify-between items-center">
                    <button onClick={onBack} className="text-sm font-semibold text-sky-600 hover:text-sky-500 dark:text-sky-400">
                        &larr; Voltar ao Roteiro
                    </button>
                    <div className="flex items-center gap-2">
                        <button onClick={handleShare} className="btn-secondary">
                            <ShareIcon className="w-4 h-4" /> Compartilhar
                        </button>
                        <button onClick={handleSave} className="btn-primary">
                            Salvar História
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-3xl mx-auto p-6 sm:p-10">
                <div className="text-center mb-10">
                    <div className="relative group">
                        {isEditingTitle ? (
                             <input 
                                type="text"
                                value={story.title}
                                onChange={handleTitleChange}
                                onBlur={() => setIsEditingTitle(false)}
                                autoFocus
                                className="text-3xl md:text-5xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight text-center bg-transparent border-b-2 border-sky-500 focus:outline-none w-full"
                            />
                        ) : (
                            <h1 className="text-3xl md:text-5xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight cursor-pointer" onClick={() => setIsEditingTitle(true)}>
                                {story.title}
                                <PencilIcon className="inline-block w-6 h-6 ml-2 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </h1>
                        )}
                    </div>
                    <p className="mt-2 text-slate-500 dark:text-slate-400">Uma história gerada pela IA de Viagens</p>
                     <div className="mt-4 text-xs text-slate-400 dark:text-slate-500">
                        <p>Outras sugestões de título:</p>
                        <div className="flex justify-center gap-2 mt-1">
                            {story.suggestedTitles.filter(t => t !== story.title).map(t => (
                                <button key={t} onClick={() => setStory({...story, title: t})} className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded-md hover:bg-sky-100 dark:hover:bg-sky-900/50">
                                    "{t}"
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
                
                <article className="prose prose-lg dark:prose-invert max-w-none">
                    {story.content.map((block, index) => {
                        if (block.type === 'text') {
                            return <p key={index}>{block.content}</p>;
                        }
                        if (block.type === 'image') {
                            return (
                                <figure key={index} className="my-8">
                                    <img src={getPhotoUrl(block.content)} alt={`Memória da viagem ${index}`} className="w-full h-auto rounded-lg shadow-lg"/>
                                    <figcaption className="text-center text-sm italic mt-2">
                                        Um momento capturado durante a viagem.
                                    </figcaption>
                                </figure>
                            );
                        }
                        return null;
                    })}
                </article>
            </main>
            {toastMessage && <Toast message={toastMessage} onDone={() => setToastMessage(null)} />}
            <ShareModal
                show={showShareModal}
                onClose={() => setShowShareModal(false)}
                shareUrl={`${window.location.origin}/story/${trip.id}`}
                shareTitle={story.title}
                shareText={`Leia minha história de viagem: "${story.title}", criada com o Gemini Travel Assistant!`}
            />
            <style>{`
                .btn-primary { @apply px-4 py-2 bg-sky-600 text-white font-semibold rounded-lg text-sm hover:bg-sky-700 transition-colors flex items-center gap-2; }
                .btn-secondary { @apply px-4 py-2 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold rounded-lg text-sm border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center gap-2; }
            `}</style>
        </div>
    );
};