import React, { useState, useEffect } from 'react';
import type { Trip, MapSearchResult } from '../types';
import { useTripStore } from '../store/tripStore';
import { XCircleIcon } from './icons';

interface AddToItineraryModalProps {
    show: boolean;
    onClose: () => void;
    place: MapSearchResult;
    onAdd: (dayIndex: number, time: string) => void;
}

export const AddToItineraryModal: React.FC<AddToItineraryModalProps> = ({ show, onClose, place, onAdd }) => {
    const { currentTrip: trip } = useTripStore();
    const [selectedDay, setSelectedDay] = useState(0);
    const [time, setTime] = useState('10:00');
    const [isRendered, setIsRendered] = useState(show);

    useEffect(() => {
        if (show) setIsRendered(true);
    }, [show]);

    const onAnimationEnd = () => {
        if (!show) setIsRendered(false);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onAdd(selectedDay, time);
    };

    if (!isRendered || !trip) return null;

    return (
        <div 
            className={`fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[1002] ${show ? 'animate-fade-in' : 'animate-fade-out'}`}
            onAnimationEnd={onAnimationEnd}
        >
            <div className={`bg-white dark:bg-slate-800 rounded-lg shadow-xl p-6 sm:p-8 w-full max-w-md m-4 transform ${show ? 'animate-scale-in' : 'animate-scale-out'}`}>
                <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                    <XCircleIcon className="w-7 h-7" />
                </button>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Adicionar ao Roteiro</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Adicionando: <strong>{place.name}</strong></p>
                
                <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                    <div>
                        <label htmlFor="day" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Dia</label>
                        <select
                            id="day"
                            value={selectedDay}
                            onChange={(e) => setSelectedDay(Number(e.target.value))}
                            className="mt-1 block w-full input-field"
                        >
                            {trip.itineraryData.itinerary.map((day, index) => (
                                <option key={day.day} value={index}>
                                    Dia {day.day} - {day.title}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="time" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Horário</label>
                        <input
                            type="time"
                            id="time"
                            value={time}
                            onChange={(e) => setTime(e.target.value)}
                            className="mt-1 block w-full input-field"
                            required
                        />
                    </div>
                    <div className="pt-2 flex gap-3">
                        <button type="button" onClick={onClose} className="flex-1 py-2 px-4 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600">
                            Cancelar
                        </button>
                        <button type="submit" className="flex-1 py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-sky-600 hover:bg-sky-700">
                            Adicionar Atividade
                        </button>
                    </div>
                </form>
            </div>
            <style>{`
                .input-field { @apply block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm; }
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
    );
};