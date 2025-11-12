import React, { useState, useEffect, useRef } from 'react';
import type { Trip, MapSearchResult } from '../types';
import { useTripStore } from '../store/tripStore';
import { searchPlacesOnMap } from '../services/geminiService';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { AddToItineraryModal } from './AddToItineraryModal';
import { MagnifyingGlassIcon, SpinnerIcon, XCircleIcon, PlusIcon } from './icons';

declare const L: any; // Declare Leaflet global

const createMarkerIcon = () => {
    return new L.Icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
    });
};


interface MapExplorerProps {
    onAddToItinerary: (place: MapSearchResult, dayIndex: number, time: string) => void;
    onBack: () => void;
}

export const MapExplorer: React.FC<MapExplorerProps> = ({ onAddToItinerary, onBack }) => {
    const { currentTrip: trip } = useTripStore();
    const isOnline = useOnlineStatus();
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<MapSearchResult[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [selectedPlace, setSelectedPlace] = useState<MapSearchResult | null>(null);

    const mapContainerRef = useRef<HTMLDivElement>(null);
    const mapInstanceRef = useRef<any>(null);
    const markersRef = useRef<any[]>([]);

    useEffect(() => {
        if (!mapContainerRef.current || typeof L === 'undefined' || !trip) return;
        
        if (!mapInstanceRef.current) {
            const { destinationCoordinates } = trip.itineraryData;
            const map = L.map(mapContainerRef.current).setView([destinationCoordinates.lat, destinationCoordinates.lng], 13);
            mapInstanceRef.current = map;

            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            }).addTo(map);
        }

        return () => {
            if (mapInstanceRef.current) {
                mapInstanceRef.current.remove();
                mapInstanceRef.current = null;
            }
        };
    }, [trip]);

    if (!trip) return null;

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchQuery || !isOnline) return;
        
        setIsLoading(true);
        setError(null);
        setSearchResults([]);

        try {
            const results = await searchPlacesOnMap(searchQuery, trip.itineraryData.destinationCoordinates);
            setSearchResults(results);
            if (results.length === 0) {
                setError("Nenhum resultado encontrado para sua busca.");
            }
        } catch (err) {
            setError("Falha ao buscar locais. Tente novamente.");
        } finally {
            setIsLoading(false);
        }
    };
    
    useEffect(() => {
        if (!mapInstanceRef.current) return;
        // Clear old markers
        markersRef.current.forEach(marker => mapInstanceRef.current.removeLayer(marker));
        markersRef.current = [];

        if (searchResults.length > 0) {
            const newMarkers = searchResults.map(place => {
                const marker = L.marker([place.latitude, place.longitude], { icon: createMarkerIcon() })
                    .addTo(mapInstanceRef.current)
                    .bindPopup(`<b>${place.name}</b><br>${place.address}`);
                return marker;
            });
            markersRef.current = newMarkers;

            const group = L.featureGroup(newMarkers);
            mapInstanceRef.current.fitBounds(group.getBounds().pad(0.3));
        }
    }, [searchResults]);

    return (
        <div className="h-full flex flex-col relative">
            <button onClick={onBack} className="absolute top-4 left-4 z-[1001] p-2 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-full shadow-lg hover:bg-slate-100 dark:hover:bg-slate-700">
                &larr; Voltar
            </button>
            <div className="absolute top-4 right-4 lg:left-1/3 lg:right-auto z-[1000] w-full max-w-sm px-4 lg:px-0">
                <form onSubmit={handleSearch} className="flex gap-2 p-2 bg-white dark:bg-slate-800 rounded-full shadow-lg">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        placeholder={isOnline ? "Buscar por museus, restaurantes..." : "Busca indisponível offline"}
                        disabled={!isOnline}
                        className="w-full bg-transparent border-none focus:ring-0 text-slate-800 dark:text-slate-100 px-3 disabled:opacity-50"
                    />
                    <button type="submit" disabled={!isOnline} className="p-2 bg-sky-600 rounded-full text-white hover:bg-sky-700 disabled:bg-slate-400">
                        <MagnifyingGlassIcon className="w-5 h-5" />
                    </button>
                </form>
            </div>
            
            <div className="flex-grow flex">
                <div className="hidden lg:block w-1/3 h-full overflow-y-auto bg-white dark:bg-slate-800 p-4 border-r border-slate-200 dark:border-slate-700">
                    <h2 className="text-lg font-bold mb-4">Resultados da Busca</h2>
                    {!isOnline && <div className="text-center p-4 text-slate-500">A busca de locais está indisponível offline.</div>}
                    {isLoading && <div className="text-center p-4"><SpinnerIcon className="w-8 h-8 mx-auto animate-spin text-sky-500" /></div>}
                    {error && <div className="text-center p-4 text-red-500">{error}</div>}
                    <ul className="space-y-2">
                        {searchResults.map((place, index) => (
                            <li key={index} className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-md">
                                <h3 className="font-semibold">{place.name}</h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">{place.address}</p>
                                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{place.description}</p>
                                <button onClick={() => setSelectedPlace(place)} className="mt-2 text-sm font-semibold text-sky-600 hover:text-sky-500 flex items-center gap-1">
                                    <PlusIcon className="w-4 h-4" /> Adicionar ao Roteiro
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
                <div ref={mapContainerRef} className="w-full lg:w-2/3 h-full" />
            </div>

            {selectedPlace && (
                <AddToItineraryModal
                    show={!!selectedPlace}
                    onClose={() => setSelectedPlace(null)}
                    place={selectedPlace}
                    onAdd={(dayIndex, time) => {
                        onAddToItinerary(selectedPlace, dayIndex, time);
                        setSelectedPlace(null);
                    }}
                />
            )}
        </div>
    );
};