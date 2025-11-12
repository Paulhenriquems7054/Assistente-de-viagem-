import React, { useState } from 'react';
import type { TravelSuggestion, MapSearchResult } from '../types';
import { AddToItineraryModal } from './AddToItineraryModal';
import { BuildingOffice2Icon, FoodIcon, StarIcon, MapPinIcon, PlusIcon } from './icons';

interface TravelSuggestionsDisplayProps {
    suggestions: TravelSuggestion[];
    onAddToItinerary: (place: MapSearchResult, dayIndex: number, time: string) => void;
}

const SuggestionCard: React.FC<{ suggestion: TravelSuggestion; onAdd: () => void }> = ({ suggestion, onAdd }) => {
    const mapUrl = suggestion.latitude && suggestion.longitude
        ? `https://www.google.com/maps/search/?api=1&query=${suggestion.latitude},${suggestion.longitude}`
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(suggestion.name + ', ' + suggestion.address)}`;

    return (
        <div className="bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col">
            <div className="flex-grow">
                <h4 className="font-bold text-slate-800 dark:text-slate-100">{suggestion.name}</h4>
                {suggestion.rating && (
                    <div className="flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 mt-1">
                        <StarIcon className="w-4 h-4 text-yellow-400" />
                        <span>{suggestion.rating.toFixed(1)}</span>
                    </div>
                )}
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{suggestion.address}</p>
            </div>
            <div className="mt-4 flex flex-col sm:flex-row gap-2">
                <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-600 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
                    <MapPinIcon className="w-4 h-4"/> Ver no Mapa
                </a>
                <button onClick={onAdd} className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-sky-100 dark:bg-sky-900/50 text-sky-600 dark:text-sky-300 text-xs font-medium rounded-md border border-sky-200 dark:border-sky-800 hover:bg-sky-200/70 dark:hover:bg-sky-900 transition-colors">
                    <PlusIcon className="w-4 h-4"/> Salvar no Roteiro
                </button>
            </div>
        </div>
    );
};

export const TravelSuggestionsDisplay: React.FC<TravelSuggestionsDisplayProps> = ({ suggestions, onAddToItinerary }) => {
    const [selectedPlace, setSelectedPlace] = useState<TravelSuggestion | null>(null);

    const accommodations = suggestions.filter(s => s.category === 'Acomodação');
    const restaurants = suggestions.filter(s => s.category === 'Restaurante');
    
    const handleAdd = (place: TravelSuggestion, dayIndex: number, time: string) => {
        const placeToAdd: MapSearchResult = {
            name: place.name,
            address: place.address,
            description: `Avaliação: ${place.rating || 'N/A'}`,
            latitude: place.latitude || 0,
            longitude: place.longitude || 0,
        };
        onAddToItinerary(placeToAdd, dayIndex, time);
        setSelectedPlace(null);
    };

    return (
        <div className="p-4 sm:p-6 bg-slate-50 dark:bg-slate-950">
            <div className="space-y-8 max-w-7xl mx-auto">
                {accommodations.length > 0 && (
                    <section>
                        <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-3 mb-4">
                            <BuildingOffice2Icon className="w-7 h-7 text-sky-500" />
                            Acomodações
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {accommodations.map((sug, index) => (
                                <SuggestionCard key={`acc-${index}`} suggestion={sug} onAdd={() => setSelectedPlace(sug)} />
                            ))}
                        </div>
                    </section>
                )}

                {restaurants.length > 0 && (
                    <section>
                         <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-3 mb-4">
                            <FoodIcon className="w-7 h-7 text-sky-500" />
                            Restaurantes e Lanchonetes
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {restaurants.map((sug, index) => (
                                <SuggestionCard key={`res-${index}`} suggestion={sug} onAdd={() => setSelectedPlace(sug)} />
                            ))}
                        </div>
                    </section>
                )}
            </div>
            
            {selectedPlace && (
                 <AddToItineraryModal
                    show={!!selectedPlace}
                    onClose={() => setSelectedPlace(null)}
                    place={{
                        name: selectedPlace.name,
                        address: selectedPlace.address,
                        description: `Avaliação: ${selectedPlace.rating || 'N/A'}`,
                        latitude: selectedPlace.latitude || 0,
                        longitude: selectedPlace.longitude || 0,
                    }}
                    onAdd={(dayIndex, time) => handleAdd(selectedPlace, dayIndex, time)}
                />
            )}
        </div>
    );
};