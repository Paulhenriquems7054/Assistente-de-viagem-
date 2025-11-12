import React, { useState, useMemo, useRef } from 'react';
import type { Trip, DiaryEntry, GalleryPhoto } from '../types';
import { useTripStore } from '../store/tripStore';
import { BookOpenIcon, CameraIcon, PlusIcon, XCircleIcon, ArrowLeftIcon } from './icons';
import RichTextEditor from './RichTextEditor';

const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });
};


interface DiaryManagerProps {
    onBack: () => void;
}

export const DiaryManager: React.FC<DiaryManagerProps> = ({ onBack }) => {
    const { currentTrip: trip, updateCurrentTrip } = useTripStore();
    const [activeTab, setActiveTab] = useState(0);
    const photoInputRef = useRef<HTMLInputElement>(null);

    const tripDays = useMemo(() => {
        if (!trip) return [];
        const start = new Date(trip.plannerData.startDate + 'T00:00:00');
        const end = new Date(trip.plannerData.endDate + 'T00:00:00');
        const days = [];
        for (let d = start; d <= end; d.setDate(d.getDate() + 1)) {
            days.push(new Date(d));
        }
        return days;
    }, [trip?.plannerData.startDate, trip?.plannerData.endDate]);
    
    if (!trip) return null;
    
    const onUpdateEntry = (entry: DiaryEntry, newPhotos: GalleryPhoto[] = []) => {
        let newGalleryPhotos = trip.galleryPhotos || [];
        if (newPhotos.length > 0) {
            const currentGalleryIds = new Set(newGalleryPhotos.map(p => p.id));
            const photosToAdd = newPhotos.filter(p => !currentGalleryIds.has(p.id));
             if (photosToAdd.length > 0) {
                newGalleryPhotos = [...newGalleryPhotos, ...photosToAdd];
            }
        }

        const newEntries = [...(trip.diaryEntries || [])];
        const existingIndex = newEntries.findIndex(e => e.date === entry.date);
        
        if (existingIndex > -1) {
            newEntries[existingIndex] = entry;
        } else {
            newEntries.push(entry);
        }

        updateCurrentTrip({ diaryEntries: newEntries, galleryPhotos: newGalleryPhotos });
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

    const activeDate = tripDays[activeTab];
    const activeDateString = activeDate.toISOString().split('T')[0];
    const activeEntry = trip.diaryEntries?.find(e => e.date === activeDateString);
    const galleryPhotos = trip.galleryPhotos || [];
    const entryPhotoIds = new Set((activeEntry?.photos || []).map(p => p.id));
    const availableGalleryPhotos = galleryPhotos.filter(p => !entryPhotoIds.has(p.id));

    return (
         <div className="p-4 sm:p-8 h-full overflow-y-auto">
            <div className="max-w-6xl mx-auto">
                <div className="flex items-center gap-4 mb-8">
                     <button onClick={onBack} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors -ml-2">
                        <ArrowLeftIcon className="w-6 h-6 text-slate-500 dark:text-slate-400" />
                    </button>
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-sky-500 rounded-full flex items-center justify-center">
                            <BookOpenIcon className="h-7 w-7 text-white" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Diário de Viagem</h1>
                            <p className="text-slate-500 dark:text-slate-400">Registre suas memórias e fotos, dia a dia.</p>
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-800 rounded-lg shadow-md border border-slate-200 dark:border-slate-700">
                    <div className="border-b border-slate-200 dark:border-slate-700 px-2 sm:px-6">
                        <nav className="-mb-px flex space-x-4 sm:space-x-8 overflow-x-auto" aria-label="Tabs">
                            {tripDays.map((day, index) => (
                                <button
                                    key={index}
                                    onClick={() => setActiveTab(index)}
                                    className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${
                                        activeTab === index
                                            ? 'border-sky-500 text-sky-600 dark:text-sky-400'
                                            : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300 dark:hover:text-slate-300 dark:hover:border-slate-600'
                                    }`}
                                >
                                    Dia {index + 1} ({day.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })})
                                </button>
                            ))}
                        </nav>
                    </div>

                    <div className="p-6 space-y-6">
                        <h4 className="font-bold text-lg text-slate-800 dark:text-slate-100">{activeDate.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</h4>
                        
                        <div>
                             <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Suas anotações</label>
                             <RichTextEditor
                                value={activeEntry?.notes || ''}
                                onChange={(html) => handleNotesChange(activeDate, html)}
                                placeholder="Descreva os melhores momentos, comidas e sentimentos do seu dia..."
                            />
                        </div>

                        <div>
                            <h5 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Fotos do dia</h5>
                            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                                {activeEntry?.photos.map(photo => (
                                    <div key={photo.id} className="relative group aspect-square">
                                        <img src={photo.dataUrl} alt="Entrada do diário" className="w-full h-full object-cover rounded-md" />
                                        <button onClick={() => handleRemovePhoto(activeDate, photo.id)} className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <XCircleIcon className="w-5 h-5"/>
                                        </button>
                                    </div>
                                ))}
                                <button
                                    onClick={() => photoInputRef.current?.click()}
                                    className="w-full aspect-square border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-md flex flex-col items-center justify-center text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                                >
                                    <CameraIcon className="w-6 h-6"/>
                                    <span className="text-xs mt-1 text-center">Carregar Nova</span>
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
                                <h5 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Adicionar da galeria</h5>
                                <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2 max-h-40 overflow-y-auto p-2 bg-slate-50 dark:bg-slate-900/50 rounded-md">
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
                </div>
            </div>
             <style>{`
                [contentEditable=true]:empty:before {
                  content: attr(data-placeholder);
                  pointer-events: none;
                  display: block;
                  color: #9ca3af; /* slate-400 */
                }
            `}</style>
        </div>
    );
};