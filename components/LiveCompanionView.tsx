import React, { useState, useEffect, useRef } from 'react';
import type { Trip, LiveSuggestion, HiddenGem, SafetyTip } from '../types';
import { getLiveSuggestions, getHiddenGems, getSafetyTips } from '../services/geminiService';
import { SpinnerIcon, XCircleIcon, SparklesIcon, ShieldCheckIcon } from './icons';

// Declara a variável global L do Leaflet para o TypeScript
declare const L: any;

interface LiveCompanionViewProps {
    userLocation: { lat: number; lng: number };
    trip: Trip;
}

export const LiveCompanionView: React.FC<LiveCompanionViewProps> = ({ userLocation, trip }) => {
    const [suggestions, setSuggestions] = useState<LiveSuggestion[]>([]);
    const [hiddenGems, setHiddenGems] = useState<HiddenGem[]>([]);
    const [safetyTip, setSafetyTip] = useState<SafetyTip | null>(null);
    
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [activeRequest, setActiveRequest] = useState<'suggestions' | 'gems' | 'safety' | null>(null);

    const mapContainerRef = useRef<HTMLDivElement>(null);
    const mapInstanceRef = useRef<any>(null);

    useEffect(() => {
        if (!mapContainerRef.current || typeof L === 'undefined') return;

        if (mapInstanceRef.current) {
            mapInstanceRef.current.remove();
        }
        
        const map = L.map(mapContainerRef.current, {
            scrollWheelZoom: false,
        }).setView([userLocation.lat, userLocation.lng], 15);
        mapInstanceRef.current = map;

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(map);

        const userIcon = new L.Icon({
            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
        });

        L.marker([userLocation.lat, userLocation.lng], { icon: userIcon }).addTo(map)
            .bindPopup('<b>Você está aqui</b>')
            .openPopup();

        return () => {
            if (mapInstanceRef.current) {
                mapInstanceRef.current.remove();
                mapInstanceRef.current = null;
            }
        };
    }, [userLocation]);

    const handleGetSuggestions = async (type: 'lunch' | 'culture' | 'tip') => {
        setIsLoading(true);
        setError(null);
        setSuggestions([]);
        setHiddenGems([]);
        setSafetyTip(null);
        setActiveRequest('suggestions');

        try {
            const results = await getLiveSuggestions(
                { lat: userLocation.lat, lng: userLocation.lng },
                trip.plannerData.preferences,
                type
            );
            if (results.length === 0) {
                 setError('Nenhuma sugestão encontrada para esta categoria na sua área.');
            }
            setSuggestions(results);
        } catch (e: any) {
            setError(e.message || "Não foi possível buscar sugestões. Tente novamente.");
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleGetHiddenGems = async () => {
        setIsLoading(true);
        setError(null);
        setSuggestions([]);
        setHiddenGems([]);
        setSafetyTip(null);
        setActiveRequest('gems');
        try {
            const results = await getHiddenGems({ lat: userLocation.lat, lng: userLocation.lng }, trip.plannerData.preferences);
            if (results.length === 0) {
                 setError('Nenhuma joia local encontrada agora. Explore um pouco e tente novamente!');
            }
            setHiddenGems(results);
        } catch (e: any) {
            setError(e.message || "Não foi possível buscar as joias locais. Tente novamente.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleGetSafetyTip = async () => {
        setIsLoading(true);
        setError(null);
        setSuggestions([]);
        setHiddenGems([]);
        setSafetyTip(null);
        setActiveRequest('safety');
        try {
            const result = await getSafetyTips({ lat: userLocation.lat, lng: userLocation.lng });
            setSafetyTip(result);
        } catch (e: any) {
            setError(e.message || "Não foi possível obter uma dica de segurança. Tente novamente.");
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <div className="p-4 sm:p-6 h-full flex flex-col bg-slate-50 dark:bg-slate-950">
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-4 flex-shrink-0">Companheiro Ao Vivo</h2>
            <div ref={mapContainerRef} className="w-full h-64 rounded-lg shadow-md mb-6 border border-slate-200 dark:border-slate-700 flex-shrink-0"></div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6 flex-shrink-0">
                <button onClick={() => handleGetSuggestions('lunch')} disabled={isLoading} className="btn-action-live">Onde almoçar?</button>
                <button onClick={() => handleGetSuggestions('culture')} disabled={isLoading} className="btn-action-live">Cultura por perto</button>
                <button onClick={handleGetHiddenGems} disabled={isLoading} className="btn-action-live-special"><SparklesIcon className="w-4 h-4"/> Descobrir Joias Locais</button>
                <button onClick={handleGetSafetyTip} disabled={isLoading} className="btn-action-live-special"><ShieldCheckIcon className="w-4 h-4"/> Dicas de Segurança</button>
            </div>

            <div className="flex-1 overflow-y-auto">
                {isLoading && (
                    <div className="text-center p-8">
                        <SpinnerIcon className="w-8 h-8 mx-auto animate-spin text-sky-500" />
                        <p className="mt-2 text-slate-500 dark:text-slate-400">Buscando...</p>
                    </div>
                )}
                {error && !isLoading && (
                    <div className="text-center p-8 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                        <p className="font-semibold text-yellow-800 dark:text-yellow-300">{error}</p>
                    </div>
                )}
                
                {/* --- Render Results --- */}
                {!isLoading && !error && (
                     <div className="space-y-4">
                        {activeRequest === 'suggestions' && suggestions.map((s, i) => (
                             <div key={i} className="p-4 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 animate-fade-in">
                                <h3 className="font-bold text-sky-600 dark:text-sky-400">{s.title}</h3>
                                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{s.description}</p>
                            </div>
                        ))}
                        {activeRequest === 'gems' && hiddenGems.map((gem, i) => (
                            <div key={i} className="p-4 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 animate-fade-in">
                                <h3 className="font-bold text-teal-600 dark:text-teal-400">{gem.name}</h3>
                                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{gem.description}</p>
                                {gem.url && <a href={gem.url} target="_blank" rel="noopener noreferrer" className="text-xs text-sky-500 hover:underline">Saber mais &rarr;</a>}
                            </div>
                        ))}
                        {activeRequest === 'safety' && safetyTip && (
                            <div className="p-4 bg-amber-50 dark:bg-amber-900/30 rounded-lg border border-amber-200 dark:border-amber-800 animate-fade-in">
                                <h3 className="font-bold text-amber-800 dark:text-amber-300 flex items-center gap-2">
                                    <ShieldCheckIcon className="w-5 h-5"/>
                                    {safetyTip.title}
                                </h3>
                                <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">{safetyTip.description}</p>
                            </div>
                        )}
                    </div>
                )}
            </div>
             <style>{`
                .btn-action-live { 
                    @apply w-full text-center px-4 py-3 bg-white dark:bg-slate-800 text-sky-600 dark:text-sky-400 font-semibold rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed; 
                }
                .btn-action-live-special {
                     @apply w-full text-center px-4 py-3 flex items-center justify-center gap-2 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed; 
                }
                @keyframes fade-in {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in {
                    animation: fade-in 0.5s ease-out forwards;
                }
             `}</style>
        </div>
    );
};