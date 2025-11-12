import React, { useState, useEffect, useMemo, useRef } from 'react';
import type { Trip, DiaryEntry, DiaryPhoto, GalleryPhoto } from '../types';
import { BookOpenIcon, XCircleIcon, CameraIcon, SparklesIcon, SpinnerIcon, PlusIcon } from './icons';
import RichTextEditor from './RichTextEditor';

const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });
};

interface DiaryModalProps {
    show: boolean;
    onClose: () => void;
    trip: Trip;
    onUpdateEntry: (entry: DiaryEntry, newPhotos?: GalleryPhoto[]) => void;
    onGenerateSummary: () => void;
    isGeneratingSummary: boolean;
    summary: string | null;
    onClearSummary: () => void;
}

export const DiaryModal: React.FC<DiaryModalProps> = ({ show, onClose, trip, onUpdateEntry, onGenerateSummary, isGeneratingSummary, summary, onClearSummary }) => {
    const [isRendered, setIsRendered] = useState(show);
    const [activeTab, setActiveTab] = useState(0); // Index of the active day
    const photoInputRef = useRef<HTMLInputElement>(null);

    const tripDays = useMemo(() => {
        const start = new Date(trip.plannerData.startDate + 'T00:00:00');
        const end = new Date(trip.plannerData.endDate + 'T00:00:00');
        const days = [];
        for (let d = start; d <= end; d.setDate(d.getDate() + 1)) {
            days.push(new Date(d));
        }
        return days;
    }, [trip.plannerData.startDate, trip.plannerData.endDate]);

    useEffect(() => {
        if (show) setIsRendered(true);
    }, [show]);

    const onAnimationEnd = () => {
        if (!show) setIsRendered(false);
    };

    const handleNotesChange = (date: Date, notesHtml: string) => {
        const dateString = date.toISOString().split('T')[0];
        const currentEntry = trip.diaryEntries?.find(e => e.date === dateString) || { date: dateString, notes: '', photos: [] };
        onUpdateEntry({ ...currentEntry, notes: notesHtml });
    };

    const handlePhotoUpload = async (date: Date, files: FileList | null) => {
        if (!files || files.length === 0) return;
        const dateString = date.toISOString().split('T')[0];
        const currentEntry = trip.diaryEntries?.find(e => e.date === dateString) || { date: dateString, notes: '', photos: [] };
        
        const newPhotos: GalleryPhoto[] = await Promise.all(
            Array.from(files).map(async (file) => ({
                id: `${Date.now()}-${file.name}`,
                dataUrl: await fileToBase64(file)
            }))
        );

        const updatedEntry = { ...currentEntry, photos: [...currentEntry.photos, ...newPhotos] };
        onUpdateEntry(updatedEntry, newPhotos);
    };
    
    const handleRemovePhoto = (date: Date, photoId: string) => {
         const dateString = date.toISOString().split('T')[0];
         const currentEntry = trip.diaryEntries?.find(e => e.date === dateString);
         if (!currentEntry) return;

         const updatedPhotos = currentEntry.photos.filter(p => p.id !== photoId);
         onUpdateEntry({ ...currentEntry, photos: updatedPhotos });
    };

    const handleSelectFromGallery = (date: Date, photo: GalleryPhoto) => {
        const dateString = date.toISOString().split('T')[0];
        const currentEntry = trip.diaryEntries?.find(e => e.date === dateString) || { date: dateString, notes: '', photos: [] };
        
        if (currentEntry.photos.some(p => p.id === photo.id)) return;

        const updatedEntry = { ...currentEntry, photos: [...currentEntry.photos, photo] };
        onUpdateEntry(updatedEntry);
    };


    if (!isRendered) return null;

    const renderContent = () => {
        if (summary || isGeneratingSummary) {
            return (
                <div className="p-4 space-y-4">
                    <h4 className="text-lg font-bold text-center text-slate-800 dark:text-slate-100">Resumo da Sua Viagem</h4>
                    {isGeneratingSummary ? (
                        <div className="flex flex-col items-center justify-center min-h-[200px]">
                            <SpinnerIcon className="w-8 h-8 text-sky-500" />
                            <p className="mt-2 text-slate-500 dark:text-slate-400">Criando sua história...</p>
                        </div>
                    ) : (
                        <div className="prose prose-sm dark:prose-invert max-w-none bg-slate-50 dark:bg-slate-700/50 p-4 rounded-md">
                            <p className="whitespace-pre-wrap">{summary}</p>
                        </div>
                    )}
                </div>
            );
        }

        const activeDate = tripDays[activeTab];
        const activeDateString = activeDate.toISOString().split('T')[0];
        const activeEntry = trip.diaryEntries?.find(e => e.date === activeDateString);

        const galleryPhotos = trip.galleryPhotos || [];
        const entryPhotoIds = new Set((activeEntry?.photos || []).map(p => p.id));
        const availableGalleryPhotos = galleryPhotos.filter(p => !entryPhotoIds.has(p.id));
        
        return (
            <>
                 <div className="border-b border-slate-200 dark:border-slate-700 px-2 sm:px-4">
                    <nav className="-mb-px flex space-x-4 overflow-x-auto" aria-label="Tabs">
                        {tripDays.map((day, index) => (
                            <button
                                key={index}
                                onClick={() => setActiveTab(index)}
                                className={`${
                                    activeTab === index
                                        ? 'border-sky-500 text-sky-600 dark:text-sky-400'
                                        : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300 dark:hover:text-slate-300 dark:hover:border-slate-600'
                                } whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm`}
                            >
                                Dia {index + 1}
                            </button>
                        ))}
                    </nav>
                </div>
                <div className="p-4 space-y-6">
                    <h4 className="font-semibold text-slate-800 dark:text-slate-100">{activeDate.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</h4>
                    
                    <RichTextEditor
                        value={activeEntry?.notes || ''}
                        onChange={(html) => handleNotesChange(activeDate, html)}
                        placeholder="Escreva sobre seu dia..."
                    />

                    <div>
                        <h5 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">Fotos do dia</h5>
                         <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                             {activeEntry?.photos.map(photo => (
                                 <div key={photo.id} className="relative group">
                                     <img src={photo.dataUrl} alt="Entrada do diário" className="w-full h-24 object-cover rounded-md" />
                                     <button onClick={() => handleRemovePhoto(activeDate, photo.id)} className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                         <XCircleIcon className="w-4 h-4"/>
                                     </button>
                                 </div>
                             ))}
                            <button
                                onClick={() => photoInputRef.current?.click()}
                                className="w-full h-24 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-md flex flex-col items-center justify-center text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                            >
                                <CameraIcon className="w-6 h-6"/>
                                <span className="text-xs mt-1">Carregar Nova</span>
                            </button>
                            <input
                                type="file"
                                ref={photoInputRef}
                                multiple
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => handlePhotoUpload(activeDate, e.target.files)}
                            />
                         </div>
                    </div>

                    {availableGalleryPhotos.length > 0 && (
                        <div>
                             <h5 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">Adicionar da galeria</h5>
                             <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2 max-h-32 overflow-y-auto p-2 bg-slate-50 dark:bg-slate-700/50 rounded-md">
                                {availableGalleryPhotos.map(photo => (
                                    <button key={photo.id} onClick={() => handleSelectFromGallery(activeDate, photo)} className="relative group aspect-square">
                                        <img src={photo.dataUrl} alt="Foto da galeria" className="w-full h-full object-cover rounded-md"/>
                                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity rounded-md flex items-center justify-center">
                                            <PlusIcon className="w-6 h-6 text-white"/>
                                        </div>
                                    </button>
                                ))}
                             </div>
                        </div>
                    )}
                </div>
            </>
        )
    };


    return (
        <div
            className={`fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 ${show ? 'animate-fade-in' : 'animate-fade-out'}`}
            onAnimationEnd={onAnimationEnd}
        >
            <div className={`bg-white dark:bg-slate-800 rounded-lg shadow-xl p-4 sm:p-6 w-full max-w-3xl m-4 transform flex flex-col max-h-[90vh] ${show ? 'animate-scale-in' : 'animate-scale-out'}`}>
                <div className="flex-shrink-0 flex justify-between items-start">
                    <div className="flex items-center gap-4">
                         <div className="flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-sky-100 dark:bg-sky-900/50">
                            <BookOpenIcon className="h-6 w-6 text-sky-600 dark:text-sky-400" />
                        </div>
                        <div>
                             <h3 className="text-lg leading-6 font-bold text-slate-900 dark:text-slate-100" id="modal-title">
                                Diário de Viagem
                            </h3>
                             <p className="text-sm text-slate-500 dark:text-slate-400">Registre suas memórias e gere um resumo com IA.</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                        <XCircleIcon className="w-7 h-7" />
                    </button>
                </div>
                
                <div className="mt-4 flex-grow overflow-y-auto">
                   {renderContent()}
                </div>

                <div className="mt-4 flex-shrink-0 flex flex-col sm:flex-row-reverse gap-3">
                     <button
                        type="button"
                        onClick={onGenerateSummary}
                        disabled={isGeneratingSummary}
                        className="w-full sm:w-auto inline-flex justify-center items-center gap-2 rounded-md border border-transparent shadow-sm px-4 py-2 bg-sky-600 text-base font-medium text-white hover:bg-sky-700 sm:text-sm disabled:bg-slate-400"
                    >
                        {isGeneratingSummary ? <SpinnerIcon className="w-5 h-5"/> : <SparklesIcon className="w-5 h-5" />}
                        {summary || isGeneratingSummary ? 'Gerar Novamente' : 'Gerar Resumo com IA'}
                    </button>
                    {summary && !isGeneratingSummary && (
                        <button
                            type="button"
                            onClick={onClearSummary}
                            className="w-full sm:w-auto inline-flex justify-center rounded-md border border-slate-300 dark:border-slate-600 shadow-sm px-4 py-2 bg-white dark:bg-slate-700 text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 sm:text-sm"
                        >
                            Voltar ao Diário
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full sm:w-auto inline-flex justify-center rounded-md border border-slate-300 dark:border-slate-600 shadow-sm px-6 py-2 bg-white dark:bg-slate-700 text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 sm:text-sm"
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
                    [contentEditable=true]:empty:before {
                      content: attr(data-placeholder);
                      pointer-events: none;
                      display: block;
                      color: #9ca3af;
                    }
                `}</style>
            </div>
        </div>
    );
};