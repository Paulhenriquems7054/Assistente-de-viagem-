import React, { useState, useEffect } from 'react';
import { useTheme } from './hooks/useTheme';
import { useTripStore } from './store/tripStore';
import type { PlannerData, ItineraryData, TravelStory, View, MapSearchResult, Activity, TravelSuggestion } from './types';
import { generateTravelStory } from './services/geminiService';
import { useOnlineStatus } from './hooks/useOnlineStatus';

import { Login } from './components/Login';
import { LandingPage } from './components/LandingPage';
import { PlannerForm } from './components/PlannerForm';
import { ItineraryDisplay } from './components/ItineraryDisplay';
import { Settings } from './components/Settings';
import { BudgetTracker } from './components/BudgetTracker';
import { SavedTrips } from './components/SavedTrips';
import { PhotoGallery } from './components/PhotoGallery';
import { OfflineIndicator } from './components/OfflineIndicator';
import { DestinationFinder } from './components/DestinationFinder';
import { TravelStoryView } from './components/TravelStoryView';
import { Sidebar } from './components/Sidebar';
import { DiaryManager } from './components/DiaryManager';
import { GeminiLens } from './components/GeminiLens';
import { MapExplorer } from './components/MapExplorer';
import { LiveAudioView } from './components/LiveAudioView';
import { Toast } from './components/Toast';
import { FeedbackWidget } from './components/FeedbackWidget';
import { SplashScreen } from './components/SplashScreen';


import { XCircleIcon } from './components/icons';

const ALL_VIEWS: View[] = ['landing', 'planner', 'itinerary', 'budget', 'saved', 'gallery', 'settings', 'destinationFinder', 'travelStory', 'diary', 'geminiLens', 'mapExplorer', 'liveAudio'];

const getViewFromHash = (): View => {
    const hash = window.location.hash.replace(/^#\//, '');
    if (ALL_VIEWS.includes(hash as View)) {
        return hash as View;
    }
    return 'landing';
};

const App: React.FC = () => {
    const { user, currentTrip, createNewTrip, loadTrip, deleteTrip, saveAndExit, logout } = useTripStore();
    const [view, setView] = useState<View>(getViewFromHash);
    
    const [isLoading, setIsLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('Gerando seu roteiro...');
    const [error, setError] = useState<string | null>(null);
    const isOnline = useOnlineStatus();
    const [initialDestination, setInitialDestination] = useState<string | undefined>(undefined);
    const [toastMessage, setToastMessage] = useState<string | null>(null);
    const [isAppReady, setIsAppReady] = useState(false);

    useTheme(); // Initialize theme
    
    useEffect(() => {
        const handleHashChange = () => {
            setView(getViewFromHash());
        };

        window.addEventListener('hashchange', handleHashChange);
        
        // Ensure initial view is set correctly after login/logout or trip changes might affect the desired page
        if (user) {
            const currentView = getViewFromHash();
            if (currentView === 'landing' && currentTrip) {
                window.location.hash = '/itinerary';
            }
        } else {
             window.location.hash = '/landing';
        }

        return () => {
            window.removeEventListener('hashchange', handleHashChange);
        };
    }, [user, currentTrip]);

    const navigate = (targetView: View) => {
        window.location.hash = `/${targetView}`;
    }

    const handleItineraryGenerated = (plannerData: PlannerData, itineraryData: ItineraryData, travelSuggestions: TravelSuggestion[]) => {
        createNewTrip(plannerData, itineraryData, travelSuggestions);
        navigate('itinerary');
    };
    
    const handleNewPlan = () => {
        useTripStore.getState().setCurrentTrip(null);
        setInitialDestination(undefined);
        navigate('planner');
    }

    const handleLoadTrip = (id: string) => {
        loadTrip(id);
        navigate('itinerary');
    };

    const handleDeleteTrip = (id: string) => {
        deleteTrip(id);
        if (currentTrip?.id === id) {
            navigate('landing');
        }
    };

    const handleFindInspiration = () => {
        navigate('destinationFinder');
    };

    const handleDestinationSelected = (destinationName: string) => {
        setInitialDestination(destinationName);
        navigate('planner');
    };
    
    const handleGenerateStory = async () => {
        if (!currentTrip || !currentTrip.diaryEntries || !currentTrip.galleryPhotos) return;
        
        setIsLoading(true);
        setLoadingMessage("Tecendo suas memórias em uma bela história...");
        setError(null);
        
        try {
            const story = await generateTravelStory(currentTrip.diaryEntries, currentTrip.galleryPhotos);
            useTripStore.getState().updateCurrentTrip({ story });
            navigate('travelStory');
        } catch (error: any) {
             setError(error.message || "Ocorreu um erro ao criar sua história.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleAddToItinerary = (place: MapSearchResult, dayIndex: number, time: string) => {
        const trip = useTripStore.getState().currentTrip;
        if (!trip) return;
    
        const newActivity: Activity = {
            time,
            description: place.name,
            type: 'Tour', // Defaulting to 'Tour', could be smarter in the future
            latitude: place.latitude,
            longitude: place.longitude,
            cost: 0 // Defaulting to 0
        };
    
        const updatedItinerary = [...trip.itineraryData.itinerary];
        const dayToUpdate = updatedItinerary[dayIndex];
        
        if (dayToUpdate) {
            const updatedActivities = [...dayToUpdate.activities, newActivity];
            updatedActivities.sort((a, b) => a.time.localeCompare(b.time));
            dayToUpdate.activities = updatedActivities;
            
            useTripStore.getState().updateCurrentTrip({
                itineraryData: {
                    ...trip.itineraryData,
                    itinerary: updatedItinerary
                }
            });
            setToastMessage(`${place.name} adicionado ao Dia ${dayIndex + 1}!`);
        }
    };

    const handleNavigation = (targetView: View) => {
        if (targetView === 'landing') {
            saveAndExit();
        }
        navigate(targetView);
    };

    const handleBackToMain = () => {
        navigate(currentTrip ? 'itinerary' : 'landing');
    };
    
    const handleFeedbackSubmit = (message: string) => {
        setToastMessage(message);
    };

    if (!isAppReady) {
        return <SplashScreen onLoaded={() => setIsAppReady(true)} />;
    }

    if (!user) {
        return <Login />;
    }
    
    const mainContent = () => {
        if (isLoading) {
            return (
                <div className="flex flex-col items-center justify-center h-full text-center p-4">
                    <div className="relative w-32 h-32">
                        <div className="absolute inset-0 rounded-full border-8 border-slate-200 dark:border-slate-700"></div>
                        <div className="absolute inset-0 rounded-full border-8 border-t-sky-500 animate-spin"></div>
                        <div className="w-full h-full flex items-center justify-center">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-12 h-12 text-sky-500 animate-pulse-plane" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                            </svg>
                        </div>
                    </div>
                    <h2 className="text-2xl font-semibold text-slate-700 dark:text-slate-200 mt-8">{loadingMessage}</h2>
                    <p className="w-full max-w-md text-center text-slate-500 dark:text-slate-400 mt-2">
                        Aguarde um momento enquanto a IA prepara os detalhes. Isso pode levar alguns segundos.
                    </p>
                    <style>{`
                        @keyframes pulse-plane {
                            0%, 100% { transform: scale(1); opacity: 1; }
                            50% { transform: scale(1.1); opacity: 0.8; }
                        }
                        .animate-pulse-plane {
                            animation: pulse-plane 2s ease-in-out infinite;
                        }
                    `}</style>
                </div>
            )
        }
        
        if (error) {
            return (
                <div className="flex flex-col items-center justify-center h-full text-center bg-red-50 dark:bg-red-900/20 p-8">
                    <XCircleIcon className="w-16 h-16 text-red-500 mb-4" />
                    <h2 className="text-2xl font-bold text-red-700 dark:text-red-400">Ocorreu um Erro</h2>
                    <p className="mt-2 text-red-600 dark:text-red-400 max-w-md">{error}</p>
                    <button onClick={() => { setError(null); navigate('planner'); }} className="mt-6 px-6 py-2 bg-red-600 text-white font-semibold rounded-lg shadow-md hover:bg-red-700">
                        Tentar Novamente
                    </button>
                </div>
            )
        }

        switch(view) {
            case 'landing':
                return <LandingPage onStartPlanning={handleNewPlan} onFindInspiration={handleFindInspiration} />;
            case 'planner':
                return <PlannerForm onItineraryGenerated={handleItineraryGenerated} setIsLoading={(l, m) => { setIsLoading(l); if (m) setLoadingMessage(m); }} setError={setError} initialDestination={initialDestination} />;
            case 'destinationFinder':
                return <DestinationFinder onDestinationSelected={handleDestinationSelected} />;
            case 'itinerary':
                return currentTrip ? <ItineraryDisplay onGenerateStory={handleGenerateStory} onNavigate={handleNavigation} onAddToItinerary={handleAddToItinerary} /> : <div className="p-8 text-center">Nenhum roteiro carregado. <button onClick={handleNewPlan} className="text-sky-600 font-semibold">Crie um novo</button>.</div>;
            case 'budget':
                return currentTrip ? <BudgetTracker onBack={() => navigate('itinerary')} /> : <div className="p-8 text-center">Carregue um roteiro para ver o orçamento.</div>;
            case 'saved':
                return <SavedTrips onLoadTrip={handleLoadTrip} onDeleteTrip={handleDeleteTrip} onNewPlan={handleNewPlan} />;
            case 'gallery':
                return currentTrip ? <PhotoGallery onBack={handleBackToMain} /> : <div className="p-8 text-center">Carregue um roteiro para ver a galeria.</div>;
             case 'diary':
                return currentTrip ? <DiaryManager onBack={handleBackToMain} /> : <div className="p-8 text-center">Carregue um roteiro para ver o diário.</div>;
            case 'settings':
                return <Settings />;
            case 'travelStory':
                return (currentTrip && currentTrip.story) ? <TravelStoryView onBack={() => navigate('itinerary')} /> : <div className="p-8 text-center">Nenhuma história gerada.</div>;
            case 'geminiLens':
                return <GeminiLens onBack={() => navigate(currentTrip ? 'itinerary' : 'landing')} />;
            case 'mapExplorer':
                 return currentTrip ? <MapExplorer 
                    onAddToItinerary={handleAddToItinerary}
                    onBack={() => navigate('itinerary')}
                /> : <div className="p-8 text-center">Carregue um roteiro para explorar o mapa.</div>;
            case 'liveAudio':
                return <LiveAudioView onBack={() => navigate(currentTrip ? 'itinerary' : 'landing')} />;
            default:
                return <LandingPage onStartPlanning={handleNewPlan} onFindInspiration={handleFindInspiration} />;
        }
    };

    return (
        <div className="h-screen w-screen bg-slate-100 dark:bg-slate-950 flex font-sans text-slate-800 dark:text-slate-200">
            <div className="hidden lg:flex">
                <Sidebar
                    view={view}
                    onNavigate={handleNavigation}
                    onNewPlan={handleNewPlan}
                    onLogout={logout}
                />
            </div>
            
            <main className="flex-1 flex flex-col overflow-hidden relative">
                <div className="flex-1 overflow-y-auto">
                    {mainContent()}
                </div>

                {currentTrip && view !== 'planner' && view !== 'landing' && (
                    <FeedbackWidget onSubmit={handleFeedbackSubmit} />
                )}
                
                {!isOnline && <OfflineIndicator />}
                {toastMessage && <Toast message={toastMessage} onDone={() => setToastMessage(null)} />}
            </main>
        </div>
    );
};

export default App;