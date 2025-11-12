import React, { useState, useEffect } from 'react';
import type { Trip, PackingListCategory, DiaryEntry, Profile, Activity, BookingInfo, ItinerarySuggestion, Reminder, GalleryPhoto, BookingSuggestions, View, TransportStatus, AccommodationOption, MapSearchResult } from '../types';
import { useTripStore } from '../store/tripStore';
import { generatePackingList, generateDiarySummary, findBookingInfo, optimizeItinerary, findBookingSuggestions, getTransportStatus, findBudgetAccommodations } from '../services/geminiService';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

import { downloadICSFile } from '../utils/calendarExport';
// Import Components
import { MapView } from './MapView';
import { DayMapView } from './DayMapView';
import { PackingListModal } from './PackingListModal';
import { ShareModal } from './CollaboratorsModal';
import { DiaryModal } from './DiaryModal';
import { Toast } from './Toast';
import { BookingInfoModal } from './BookingInfoModal';
import { LiveCompanionView } from './LiveCompanionView';
import { OptimizationModal } from './OptimizationModal';
import { BookingSuggestionsModal } from './BookingSuggestionsModal';
import { LogisticsStatusModal } from './LogisticsStatusModal';
import { ReminderModal } from './ReminderModal';
import { AccommodationModal } from './AccommodationModal';
import { ChatBot } from './ChatBot';
import { TravelSuggestionsDisplay } from './TravelSuggestionsDisplay';


// Import Icons
import { BriefcaseIcon, ShareIcon, BookOpenIcon, ClockIcon, MapPinIcon, SunIcon, WalletIcon, SparklesIcon, PlaneIcon, TicketIcon, CompassIcon, SpinnerIcon, XCircleIcon, MapIcon, BellIcon, BuildingOffice2Icon, SparklesCameraIcon, BedIcon, CalendarDaysIcon, ChatIcon, LightbulbIcon } from './icons';

const iconMap: { [key: string]: React.FC<React.SVGProps<SVGSVGElement>> } = {
    Food: WalletIcon,
    Tour: MapPinIcon,
    Culture: BookOpenIcon,
    Transport: PlaneIcon,
    Lodging: BriefcaseIcon,
    'Free Time': SunIcon,
};


export const ItineraryDisplay: React.FC<{ onGenerateStory: () => void, onNavigate: (view: View) => void, onAddToItinerary: (place: MapSearchResult, dayIndex: number, time: string) => void }> = ({ onGenerateStory, onNavigate, onAddToItinerary }) => {
    const { currentTrip: trip, updateCurrentTrip } = useTripStore();
    const isOnline = useOnlineStatus();
    
    const [activeDay, setActiveDay] = useState(0);
    const [viewMode, setViewMode] = useState<'list' | 'map' | 'live' | 'chat' | 'suggestions'>('list');
    const [desktopRightPanel, setDesktopRightPanel] = useState<'dayMap' | 'chat'>('dayMap');
    
    // Live mode state
    const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
    const [isGettingLocation, setIsGettingLocation] = useState(false);
    const [locationError, setLocationError] = useState<string | null>(null);

    // Modal states
    const [showPackingList, setShowPackingList] = useState(false);
    const [showShareModal, setShowShareModal] = useState(false);
    const [showDiary, setShowDiary] = useState(false);
    const [showBookingInfo, setShowBookingInfo] = useState(false);
    const [showOptimizationModal, setShowOptimizationModal] = useState(false);
    const [showBookingSuggestions, setShowBookingSuggestions] = useState(false);
    const [showLogisticsStatus, setShowLogisticsStatus] = useState(false);
    const [showReminderModal, setShowReminderModal] = useState(false);
    const [showAccommodationModal, setShowAccommodationModal] = useState(false);

    // Data and loading states
    const [isPackingListLoading, setIsPackingListLoading] = useState(false);
    const [isDiarySummaryLoading, setIsDiarySummaryLoading] = useState(false);
    const [diarySummary, setDiarySummary] = useState<string | null>(null);
    const [toastMessage, setToastMessage] = useState<string | null>(null);
    const [optimizations, setOptimizations] = useState<ItinerarySuggestion[]>([]);
    const [isOptimizing, setIsOptimizing] = useState(false);
    const [isSettingReminder, setIsSettingReminder] = useState(false);
    const [accommodations, setAccommodations] = useState<AccommodationOption[]>([]);
    const [isAccommodationsLoading, setIsAccommodationsLoading] = useState(false);
    
    // Booking info state
    const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);
    const [bookingInfo, setBookingInfo] = useState<BookingInfo[]>([]);
    const [isBookingLoading, setIsBookingLoading] = useState(false);
    const [isBookingSuggestionsLoading, setIsBookingSuggestionsLoading] = useState(false);

    // Logistics state
    const [logisticsStatus, setLogisticsStatus] = useState<TransportStatus | null>(null);
    const [isLogisticsLoading, setIsLogisticsLoading] = useState(false);
    
    if (!trip) {
        // Render a loading state or a message if there's no trip
        return <div className="p-8 text-center">Carregando roteiro...</div>;
    }
    
    const isTripFinished = new Date(trip.plannerData.endDate) < new Date();

    const handleFetchPackingList = async () => {
        if (trip.packingList && trip.packingList.length > 0) {
            setShowPackingList(true);
            return;
        }
        setIsPackingListLoading(true);
        setShowPackingList(true);
        try {
            const list = await generatePackingList(trip.plannerData);
            updateCurrentTrip({ packingList: list });
        } catch (error) {
            console.error("Failed to generate packing list:", error);
            alert("Não foi possível gerar a lista de bagagem. Tente novamente mais tarde.");
            setShowPackingList(false); // Close modal on error
        } finally {
            setIsPackingListLoading(false);
        }
    };

    const handleSwitchToLive = () => {
        if (userLocation) {
            setViewMode('live');
            return;
        }

        setIsGettingLocation(true);
        setLocationError(null);
        setViewMode('live'); // Switch view immediately to show loading state

        navigator.geolocation.getCurrentPosition(
            (position) => {
                setUserLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
                setIsGettingLocation(false);
            },
            (error) => {
                setLocationError("Não foi possível obter sua localização. Verifique as permissões do navegador e tente novamente.");
                setIsGettingLocation(false);
            },
            { timeout: 10000 }
        );
    };
    
    const handleTogglePackingItem = (categoryIndex: number, itemIndex: number) => {
        const newList = [...trip.packingList];
        newList[categoryIndex].items[itemIndex].packed = !newList[categoryIndex].items[itemIndex].packed;
        updateCurrentTrip({ packingList: newList });
    };

    const handleAddPackingItem = (categoryIndex: number, itemName: string) => {
        const newList = [...trip.packingList];
        newList[categoryIndex].items.push({ item: itemName, packed: false });
        updateCurrentTrip({ packingList: newList });
    };

    const handleRemovePackingItem = (categoryIndex: number, itemIndex: number) => {
        const newList = [...trip.packingList];
        newList[categoryIndex].items.splice(itemIndex, 1);
        updateCurrentTrip({ packingList: newList });
    };

    const handleUpdateDiaryEntry = (entry: DiaryEntry, newPhotos: GalleryPhoto[] = []) => {
        let galleryUpdated = false;
        let newGalleryPhotos = trip.galleryPhotos || [];

        if (newPhotos.length > 0) {
            const currentGalleryIds = new Set(newGalleryPhotos.map(p => p.id));
            const photosToAdd = newPhotos.filter(p => !currentGalleryIds.has(p.id));
            if (photosToAdd.length > 0) {
                newGalleryPhotos = [...newGalleryPhotos, ...photosToAdd];
                galleryUpdated = true;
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

        if (galleryUpdated) {
            setToastMessage("Fotos adicionadas à galeria principal!");
        }
    };
    
    const handleGenerateDiarySummary = async () => {
        if (!trip.diaryEntries || trip.diaryEntries.length === 0) {
            alert("Escreva algumas anotações no diário antes de gerar um resumo!");
            return;
        }
        setIsDiarySummaryLoading(true);
        try {
            const summary = await generateDiarySummary(trip.diaryEntries);
            setDiarySummary(summary);
        } catch (error) {
            console.error("Failed to generate diary summary:", error);
            alert("Não foi possível gerar o resumo. Tente novamente.");
        } finally {
            setIsDiarySummaryLoading(false);
        }
    };

    const handleFindBookingInfo = async (activity: Activity) => {
        setSelectedActivity(activity);
        setShowBookingInfo(true);
        setIsBookingLoading(true);
        setBookingInfo([]); 
        try {
            const results = await findBookingInfo(activity.description);
            setBookingInfo(results);
        } catch (error) {
            console.error("Failed to find booking info:", error);
        } finally {
            setIsBookingLoading(false);
        }
    };

    const handleOptimizeItinerary = async () => {
        setShowOptimizationModal(true);
        setIsOptimizing(true);
        setOptimizations([]);
        try {
            const results = await optimizeItinerary(trip.itineraryData);
            setOptimizations(results);
        } catch (error) {
            console.error("Failed to optimize itinerary:", error);
        } finally {
            setIsOptimizing(false);
        }
    };

    const handleFindBookings = async () => {
        setShowBookingSuggestions(true);
        if (trip.bookingSuggestions) {
            return;
        }
        setIsBookingSuggestionsLoading(true);
        try {
            const suggestions = await findBookingSuggestions(trip.plannerData);
            updateCurrentTrip({ bookingSuggestions: suggestions });
        } catch (error) {
            console.error("Failed to find booking suggestions:", error);
        } finally {
            setIsBookingSuggestionsLoading(false);
        }
    };

    const handleCheckLogistics = async (activity: Activity) => {
        setSelectedActivity(activity);
        setShowLogisticsStatus(true);
        setIsLogisticsLoading(true);
        setLogisticsStatus(null);
        try {
            const status = await getTransportStatus(activity);
            setLogisticsStatus(status);
        } catch (error) {
             console.error("Failed to check logistics:", error);
        } finally {
            setIsLogisticsLoading(false);
        }
    };

    const handleSetReminder = async (dateTime: string) => {
        setIsSettingReminder(true);
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const newReminder: Reminder = {
            activityDescription: `Início da sua viagem para ${trip.plannerData.destination}`,
            dateTime: dateTime,
        };

        const updatedReminders = [...(trip.reminders || []), newReminder];
        updateCurrentTrip({ reminders: updatedReminders });

        setIsSettingReminder(false);
        setShowReminderModal(false);
        setToastMessage("Lembrete agendado com sucesso!");
    };

    const handleFindAccommodations = async () => {
        setShowAccommodationModal(true);
        setIsAccommodationsLoading(true);
        setAccommodations([]);
        try {
            const results = await findBudgetAccommodations(trip.plannerData.destination, trip.plannerData.budget);
            setAccommodations(results);
        } catch (error) {
            console.error("Failed to find accommodations:", error);
        } finally {
            setIsAccommodationsLoading(false);
        }
    };

    const handleExportToCalendar = () => {
        downloadICSFile(trip);
        setToastMessage("Roteiro exportado! Importe o arquivo .ics em seu calendário.");
    };

    const renderMainContent = () => {
        if (viewMode === 'live') {
            if (isGettingLocation) {
                return (
                    <div className="flex flex-col items-center justify-center h-full text-center p-8">
                        <SpinnerIcon className="w-10 h-10 animate-spin text-sky-500" />
                        <p className="mt-4 text-lg font-semibold text-slate-700 dark:text-slate-200">Obtendo sua localização...</p>
                        <p className="text-slate-500 dark:text-slate-400">Precisamos da sua permissão para continuar.</p>
                    </div>
                );
            }
            if (locationError) {
                return (
                     <div className="flex flex-col items-center justify-center h-full text-center p-8 bg-red-50 dark:bg-red-900/20">
                        <XCircleIcon className="w-12 h-12 text-red-500 mb-4" />
                        <h2 className="text-xl font-bold text-red-700 dark:text-red-400">Erro de Localização</h2>
                        <p className="mt-2 text-red-600 dark:text-red-400 max-w-md">{locationError}</p>
                        <button onClick={handleSwitchToLive} className="mt-6 px-6 py-2 bg-red-600 text-white font-semibold rounded-lg shadow-md hover:bg-red-700">
                            Tentar Novamente
                        </button>
                    </div>
                );
            }
            if (userLocation) {
                return <LiveCompanionView userLocation={userLocation} trip={trip} />;
            }
            return null;
        }
        
        if (viewMode === 'map') {
            return (
                <div className="flex-1 h-full">
                    <MapView itineraryData={trip.itineraryData} />
                </div>
            );
        }

        if (viewMode === 'suggestions') {
            return <TravelSuggestionsDisplay suggestions={trip.travelSuggestions || []} onAddToItinerary={onAddToItinerary} />;
        }

        // Default to 'list' view or 'chat' view
        return (
            <div className="flex-1 p-4 sm:p-6 bg-slate-50 dark:bg-slate-950 lg:grid lg:grid-cols-2 lg:gap-6">
                {/* Itinerary List (Left Panel) */}
                <div className={`${viewMode === 'list' ? 'block' : 'hidden'} lg:block bg-white dark:bg-slate-900 rounded-xl shadow-md border border-slate-200 dark:border-slate-800 p-4 sm:p-6 self-start`}>
                    <div className="border-b border-slate-200 dark:border-slate-700">
                         <nav className="-mb-px flex space-x-4 sm:space-x-8 overflow-x-auto" aria-label="Tabs">
                            {trip.itineraryData.itinerary.map((day, index) => (
                                <button
                                    key={day.day}
                                    onClick={() => setActiveDay(index)}
                                    className={`${
                                        activeDay === index
                                            ? 'border-sky-500 text-sky-600 dark:text-sky-400'
                                            : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300 dark:hover:text-slate-300 dark:hover:border-slate-600'
                                    } whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm sm:text-base`}
                                >
                                    Dia {day.day}
                                </button>
                            ))}
                        </nav>
                    </div>
                    <div className="mt-6">
                        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">{trip.itineraryData.itinerary[activeDay].title}</h2>
                        <p className="text-slate-600 dark:text-slate-400 mt-1">{trip.itineraryData.itinerary[activeDay].summary}</p>
                        
                        <div className="mt-6 space-y-6">
                            {trip.itineraryData.itinerary[activeDay].activities.map((activity, index) => {
                                const ActivityIcon = iconMap[activity.type] || ClockIcon;
                                const isBookable = activity.type === 'Tour' || activity.type === 'Culture';
                                const isTransport = activity.type === 'Transport';
                                return (
                                    <div key={index} className="flex gap-4">
                                        <div className="flex flex-col items-center">
                                            <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                                                <ActivityIcon className="w-5 h-5 text-slate-500" />
                                            </div>
                                            {index < trip.itineraryData.itinerary[activeDay].activities.length - 1 &&
                                                <div className="w-px flex-1 bg-slate-200 dark:bg-slate-700"></div>
                                            }
                                        </div>
                                        <div className="pb-4 flex-grow">
                                            <p className="font-semibold text-slate-500 dark:text-slate-400">{activity.time}</p>
                                            <p className="font-bold text-slate-700 dark:text-slate-200">{activity.description}</p>
                                            <div className="mt-2 flex flex-wrap gap-2">
                                                {isBookable && (
                                                    <button onClick={() => handleFindBookingInfo(activity)} disabled={!isOnline} className="btn-booking disabled:opacity-50 disabled:cursor-not-allowed" title={!isOnline ? "Funcionalidade indisponível offline" : "Ver opções de ingressos"}>
                                                        <TicketIcon className="w-4 h-4" />
                                                        Ver Ingressos
                                                    </button>
                                                )}
                                                {isTransport && (
                                                     <button onClick={() => handleCheckLogistics(activity)} disabled={!isOnline} className="btn-booking disabled:opacity-50 disabled:cursor-not-allowed" title={!isOnline ? "Funcionalidade indisponível offline" : "Verificar status do transporte"}>
                                                        <ClockIcon className="w-4 h-4" />
                                                        Verificar Status
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Mobile Chat View */}
                {viewMode === 'chat' && (
                    <div className="lg:hidden h-full">
                         <ChatBot itinerary={trip.itineraryData.itinerary} />
                    </div>
                )}
                
                {/* Desktop Right Panel (Map or Chat) */}
                <div className="hidden lg:flex flex-col sticky top-6 h-[calc(100vh-4rem)]">
                    <div className="flex-shrink-0 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-t-xl">
                         <nav className="-mb-px flex space-x-4 px-4">
                            <button
                                onClick={() => setDesktopRightPanel('dayMap')}
                                className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm ${desktopRightPanel === 'dayMap' ? 'border-sky-500 text-sky-600 dark:text-sky-400' : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-600'}`}
                            >
                                Mapa do Dia
                            </button>
                             <button
                                onClick={() => setDesktopRightPanel('chat')}
                                className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm ${desktopRightPanel === 'chat' ? 'border-sky-500 text-sky-600 dark:text-sky-400' : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-600'}`}
                            >
                                Chat Assistente
                            </button>
                        </nav>
                    </div>
                     <div className="flex-1 rounded-b-xl overflow-hidden shadow-md border border-slate-200 dark:border-slate-800 border-t-0">
                        {desktopRightPanel === 'dayMap' ? (
                            <DayMapView
                                key={activeDay}
                                activities={trip.itineraryData.itinerary[activeDay].activities}
                                center={trip.itineraryData.destinationCoordinates}
                            />
                        ) : (
                            <div className="h-full bg-white dark:bg-slate-900">
                                <ChatBot itinerary={trip.itineraryData.itinerary} />
                            </div>
                        )}
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="flex h-full">
            <div className="flex-1 flex flex-col h-full overflow-y-auto">
                <header className="p-4 sm:p-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 z-10">
                    <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 dark:text-slate-100">{trip.plannerData.destination}</h1>
                    <p className="text-slate-500 dark:text-slate-400">{new Date(trip.plannerData.startDate + 'T00:00:00').toLocaleDateString('pt-BR', { timeZone: 'UTC' })} a {new Date(trip.plannerData.endDate + 'T00:00:00').toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</p>
                     <div className="mt-4 flex flex-wrap gap-2">
                        <button onClick={handleFetchPackingList} disabled={!isOnline} className="btn-action disabled:opacity-50 disabled:cursor-not-allowed" title={!isOnline ? "Funcionalidade indisponível offline" : undefined}><BriefcaseIcon className="w-4 h-4" /> Lista de Bagagem</button>
                        <button onClick={() => setShowShareModal(true)} className="btn-action"><ShareIcon className="w-4 h-4" /> Compartilhar</button>
                        <button onClick={() => onNavigate('budget')} className="btn-action"><WalletIcon className="w-4 h-4" /> Orçamento</button>
                        <button onClick={handleOptimizeItinerary} disabled={!isOnline} className="btn-action disabled:opacity-50 disabled:cursor-not-allowed" title={!isOnline ? "Funcionalidade indisponível offline" : undefined}><SparklesIcon className="w-4 h-4" /> Otimizar Roteiro</button>
                        <button onClick={handleFindBookings} disabled={!isOnline} className="btn-action disabled:opacity-50 disabled:cursor-not-allowed" title={!isOnline ? "Funcionalidade indisponível offline" : undefined}><BuildingOffice2Icon className="w-4 h-4" /> Reservas</button>
                        <button onClick={handleFindAccommodations} disabled={!isOnline} className="btn-action disabled:opacity-50 disabled:cursor-not-allowed" title={!isOnline ? "Funcionalidade indisponível offline" : undefined}><BedIcon className="w-4 h-4" /> Hospedagem Econômica</button>
                        <button onClick={() => setShowReminderModal(true)} className="btn-action"><BellIcon className="w-4 h-4" /> Lembrete</button>
                        <button onClick={handleExportToCalendar} className="btn-action"><CalendarDaysIcon className="w-4 h-4" /> Exportar Calendário</button>
                        {isTripFinished && (
                            <button onClick={onGenerateStory} disabled={!isOnline} className="btn-action-special disabled:opacity-50 disabled:cursor-not-allowed" title={!isOnline ? "Funcionalidade indisponível offline" : undefined}><SparklesIcon className="w-4 h-4" /> Criar Minha História</button>
                        )}
                    </div>
                </header>
                
                <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 sm:px-6">
                    <nav className="flex space-x-4">
                        <button onClick={() => setViewMode('list')} className={`nav-btn ${viewMode === 'list' ? 'nav-btn-active' : ''}`}>Roteiro</button>
                        {trip.travelSuggestions && trip.travelSuggestions.length > 0 && (
                             <button onClick={() => setViewMode('suggestions')} className={`nav-btn ${viewMode === 'suggestions' ? 'nav-btn-active' : ''}`}>
                                <LightbulbIcon className="w-5 h-5 mr-1 sm:mr-2" />
                                Sugestões
                            </button>
                        )}
                        <button onClick={() => setViewMode('map')} className={`nav-btn ${viewMode === 'map' ? 'nav-btn-active' : ''}`}>
                           <MapIcon className="w-5 h-5 mr-1 sm:mr-2" />
                            Mapa
                        </button>
                        <button onClick={handleSwitchToLive} disabled={!isOnline} className={`nav-btn ${viewMode === 'live' ? 'nav-btn-active' : ''} disabled:opacity-50 disabled:cursor-not-allowed`} title={!isOnline ? "Funcionalidade indisponível offline" : undefined}>
                            <CompassIcon className="w-5 h-5 mr-1 sm:mr-2" />
                            Ao Vivo
                        </button>
                        <button onClick={() => setViewMode('chat')} className={`nav-btn lg:hidden ${viewMode === 'chat' ? 'nav-btn-active' : ''}`}>
                            <ChatIcon className="w-5 h-5 mr-1 sm:mr-2" />
                            Chat
                        </button>
                    </nav>
                </div>

                {renderMainContent()}
            </div>

            {/* Modals */}
            <PackingListModal
                show={showPackingList}
                onClose={() => setShowPackingList(false)}
                isLoading={isPackingListLoading}
                packingList={trip.packingList}
                onToggleItem={handleTogglePackingItem}
                onAddItem={handleAddPackingItem}
                onRemoveItem={handleRemovePackingItem}
            />
            
            <ShareModal
                show={showShareModal}
                onClose={() => setShowShareModal(false)}
                shareUrl={`${window.location.origin}/trip/${trip.id}`}
                shareTitle={`Confira meu roteiro para ${trip.plannerData.destination}!`}
                shareText={`Planejei uma viagem incrível para ${trip.plannerData.destination} com o Gemini. Veja os detalhes!`}
                trip={trip}
                onAddCollaborator={() => setToastMessage("Link de convite para colaborador copiado!")}
                onRemoveCollaborator={(id) => console.log("Remove:", id)}
            />
            
            <DiaryModal
                show={showDiary}
                onClose={() => setShowDiary(false)}
                trip={trip}
                onUpdateEntry={handleUpdateDiaryEntry}
                onGenerateSummary={handleGenerateDiarySummary}
                // Fix: Corrected a typo from `isGeneratingSummary` to `isDiarySummaryLoading`.
                isGeneratingSummary={isDiarySummaryLoading}
                summary={diarySummary}
                onClearSummary={() => setDiarySummary(null)}
            />
            
            <BookingInfoModal
                show={showBookingInfo}
                onClose={() => setShowBookingInfo(false)}
                isLoading={isBookingLoading}
                activity={selectedActivity}
                bookingInfo={bookingInfo}
            />

            <OptimizationModal
                show={showOptimizationModal}
                onClose={() => setShowOptimizationModal(false)}
                isLoading={isOptimizing}
                suggestions={optimizations}
            />

            <BookingSuggestionsModal
                show={showBookingSuggestions}
                onClose={() => setShowBookingSuggestions(false)}
                isLoading={isBookingSuggestionsLoading}
                suggestions={trip.bookingSuggestions}
            />

            <LogisticsStatusModal
                show={showLogisticsStatus}
                onClose={() => setShowLogisticsStatus(false)}
                isLoading={isLogisticsLoading}
                activity={selectedActivity}
                status={logisticsStatus}
            />

            <ReminderModal
                show={showReminderModal}
                onClose={() => setShowReminderModal(false)}
                onSet={handleSetReminder}
                isSetting={isSettingReminder}
                tripDetails={{
                    destination: trip.plannerData.destination,
                    startDate: trip.plannerData.startDate,
                }}
            />

            <AccommodationModal
                show={showAccommodationModal}
                onClose={() => setShowAccommodationModal(false)}
                isLoading={isAccommodationsLoading}
                suggestions={accommodations}
                destination={trip.plannerData.destination}
            />

            {toastMessage && (
                <Toast message={toastMessage} onDone={() => setToastMessage(null)} />
            )}

            <style>{`
                .btn-action {
                    @apply inline-flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs sm:text-sm font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors;
                }
                .btn-action-special {
                    @apply inline-flex items-center gap-2 px-3 py-1.5 bg-sky-100 dark:bg-sky-900/50 text-sky-600 dark:text-sky-300 text-xs sm:text-sm font-medium rounded-md border border-sky-200 dark:border-sky-800 hover:bg-sky-200/70 dark:hover:bg-sky-900 transition-colors;
                }
                .btn-booking {
                     @apply inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors;
                }
                .nav-btn { 
                    @apply flex items-center py-3 px-1 border-b-2 font-medium text-sm sm:text-base border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300 dark:hover:text-slate-300 dark:hover:border-slate-600 transition-colors; 
                }
                .nav-btn-active { 
                    @apply border-sky-500 text-sky-600 dark:text-sky-400; 
                }
            `}</style>
        </div>
    );
};