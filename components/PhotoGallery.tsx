import React, { useRef } from 'react';
import type { GalleryPhoto } from '../types';
import { useTripStore } from '../store/tripStore';
import { PhotographIcon, TrashIcon, CameraIcon, ArrowLeftIcon } from './icons';

interface PhotoGalleryProps {
    onBack: () => void;
}

const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });
};

export const PhotoGallery: React.FC<PhotoGalleryProps> = ({ onBack }) => {
    const { currentTrip, updateCurrentTrip } = useTripStore();
    const photos = currentTrip?.galleryPhotos || [];
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };
    
    const onAddPhotos = (newPhotos: GalleryPhoto[]) => {
        if (currentTrip) {
            updateCurrentTrip({ galleryPhotos: [...(currentTrip.galleryPhotos || []), ...newPhotos] });
        }
    };
    
    const onDeletePhoto = (photoId: string) => {
        if (currentTrip) {
             updateCurrentTrip({ galleryPhotos: (currentTrip.galleryPhotos || []).filter(p => p.id !== photoId) });
        }
    };

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = event.target.files;
        if (!files || files.length === 0) return;

        const newPhotos: GalleryPhoto[] = await Promise.all(
            Array.from(files).map(async (file: File) => ({
                id: `${Date.now()}-${file.name}`,
                dataUrl: await fileToBase64(file),
            }))
        );
        onAddPhotos(newPhotos);
    };

    return (
        <div className="p-4 sm:p-8 h-full overflow-y-auto">
            <div className="max-w-6xl mx-auto">
                 <div className="flex items-center gap-4 mb-8">
                    <button onClick={onBack} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors -ml-2">
                        <ArrowLeftIcon className="w-6 h-6 text-slate-500 dark:text-slate-400" />
                    </button>
                    <div className="flex-grow flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-sky-500 rounded-full flex items-center justify-center">
                                <PhotographIcon className="h-7 w-7 text-white" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Galeria de Fotos</h1>
                                <p className="text-slate-500 dark:text-slate-400">Suas memórias da viagem em um só lugar.</p>
                            </div>
                        </div>
                        <button
                            onClick={handleUploadClick}
                            className="w-full sm:w-auto flex justify-center items-center gap-2 py-2.5 px-5 border border-transparent rounded-lg shadow-sm text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500"
                        >
                            <CameraIcon className="w-5 h-5" />
                            Carregar Fotos
                        </button>
                        <input
                            type="file"
                            multiple
                            accept="image/*"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            className="hidden"
                        />
                    </div>
                </div>


                {photos.length === 0 ? (
                    <div className="text-center py-20 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg">
                        <PhotographIcon className="w-16 h-16 mx-auto text-slate-400 dark:text-slate-500" />
                        <h3 className="mt-4 text-lg font-semibold text-slate-800 dark:text-slate-100">
                           Sua galeria está vazia
                        </h3>
                        <p className="mt-1 text-slate-500 dark:text-slate-400">
                           Comece a adicionar fotos para registrar suas memórias!
                        </p>
                        <button
                            onClick={handleUploadClick}
                            className="mt-6 px-5 py-2.5 bg-sky-600 text-white rounded-lg text-sm font-semibold hover:bg-sky-700 transition"
                        >
                            Carregar Primeiras Fotos
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                        {photos.map(photo => (
                            <div key={photo.id} className="relative group aspect-square">
                                <img src={photo.dataUrl} alt="Memória da viagem" className="w-full h-full object-cover rounded-lg shadow-sm" />
                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                                     <button 
                                        onClick={() => {
                                            if (window.confirm('Tem certeza que deseja excluir esta foto?')) {
                                                onDeletePhoto(photo.id)
                                            }
                                        }} 
                                        className="text-white bg-red-600 hover:bg-red-700 rounded-full p-2"
                                        aria-label="Excluir foto"
                                    >
                                        <TrashIcon className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};