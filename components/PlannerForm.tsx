import React, { useState, useEffect } from 'react';
import type { PlannerData, TravelPreference, BudgetOption, ItineraryData, TransportMethod, TripType, TravelSuggestion } from '../types';
import { generateItinerary, getRouteInfo, findTravelSuggestions } from '../services/geminiService';
import { PlaneIcon, LocationMarkerIcon, SpinnerIcon, SparklesIcon, WifiOffIcon } from './icons';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface PlannerFormProps {
    onItineraryGenerated: (data: PlannerData, itinerary: ItineraryData, suggestions: TravelSuggestion[]) => void;
    setIsLoading: (loading: boolean, message?: string) => void;
    setError: (error: string | null) => void;
    initialDestination?: string;
}

const preferencesOptions: { id: TravelPreference, label: string }[] = [
    { id: 'praias', label: 'Praias' },
    { id: 'montanhas', label: 'Montanhas' },
    { id: 'cultura', label: 'Cultura' },
    { id: 'gastronomia', label: 'Gastronomia' },
    { id: 'aventura', label: 'Aventura' },
    { id: 'relaxamento', label: 'Relaxamento' },
];

const budgetOptions: BudgetOption[] = ['Econômico', 'Moderado', 'Luxo'];
const transportOptions: TransportMethod[] = ['Avião', 'Carro Próprio', 'Carro Alugado'];
const tripTypeOptions: { id: TripType, label: string }[] = [
    { id: 'lazer', label: 'Lazer' },
    { id: 'negócios', label: 'Negócios' },
    { id: 'família', label: 'Família' },
    { id: 'romântico', label: 'Romântico' },
];

export const PlannerForm: React.FC<PlannerFormProps> = ({ onItineraryGenerated, setIsLoading, setError, initialDestination }) => {
    const [destination, setDestination] = useState(initialDestination || '');
    const [destinationDetails, setDestinationDetails] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [departureTime, setDepartureTime] = useState('09:00');
    const [numberOfPeople, setNumberOfPeople] = useState('2');
    const [tripType, setTripType] = useState<TripType>('lazer');
    const [budget, setBudget] = useState<BudgetOption>('Moderado');
    const [preferences, setPreferences] = useState<TravelPreference[]>([]);
    const [transport, setTransport] = useState<TransportMethod>('Avião');
    const [routeDetails, setRouteDetails] = useState('');
    const [originCity, setOriginCity] = useState('');
    const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
    const [locationError, setLocationError] = useState<string | null>(null);
    const [isFetchingLocation, setIsFetchingLocation] = useState(false);
    const isOnline = useOnlineStatus();

    // Fuel Calculator State
    const [vehicleConsumption, setVehicleConsumption] = useState('');
    const [fuelPrice, setFuelPrice] = useState('');
    const [isCalculatingFuel, setIsCalculatingFuel] = useState(false);
    const [fuelCalcResult, setFuelCalcResult] = useState<{ distance: number; cost: number; roundTripCost: number } | null>(null);
    const [fuelCalcError, setFuelCalcError] = useState<string | null>(null);

    useEffect(() => {
        if (initialDestination) {
            setDestination(initialDestination);
        }
    }, [initialDestination]);

    const handlePreferenceChange = (preference: TravelPreference) => {
        setPreferences(prev =>
            prev.includes(preference)
                ? prev.filter(p => p !== preference)
                : [...prev, preference]
        );
    };

    const handleGetUserLocation = () => {
        if (!navigator.geolocation) {
            setLocationError("Geolocalização não é suportada por este navegador.");
            return;
        }

        setIsFetchingLocation(true);
        setLocationError(null);

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                setUserLocation({ lat: latitude, lng: longitude });
                setIsFetchingLocation(false);
            },
            (error) => {
                switch (error.code) {
                    case error.PERMISSION_DENIED:
                        setLocationError("Permissão para geolocalização negada.");
                        break;
                    case error.POSITION_UNAVAILABLE:
                        setLocationError("Informação de localização indisponível.");
                        break;
                    case error.TIMEOUT:
                        setLocationError("A requisição de geolocalização expirou.");
                        break;
                    default:
                        setLocationError("Ocorreu um erro desconhecido ao obter a localização.");
                        break;
                }
                setIsFetchingLocation(false);
            }
        );
    };

    const handleCalculateFuel = async () => {
        const consumption = parseFloat(vehicleConsumption);
        const price = parseFloat(fuelPrice);
        const startPoint = originCity || (userLocation ? `${userLocation.lat},${userLocation.lng}` : '');

        if (!startPoint || !destination) {
            setFuelCalcError("Por favor, preencha o destino e um ponto de partida (cidade ou localização).");
            return;
        }
        if (!consumption || consumption <= 0 || !price || price <= 0) {
            setFuelCalcError("Por favor, insira valores válidos para consumo e preço.");
            return;
        }

        setIsCalculatingFuel(true);
        setFuelCalcError(null);
        setFuelCalcResult(null);

        try {
            const routeInfo = await getRouteInfo(startPoint, destination);
            const distance = routeInfo.distanceKm;
            const oneWayCost = (distance / consumption) * price;
            setFuelCalcResult({
                distance,
                cost: oneWayCost,
                roundTripCost: oneWayCost * 2
            });
        } catch (error: any) {
            setFuelCalcError(error.message || "Não foi possível calcular a rota.");
        } finally {
            setIsCalculatingFuel(false);
        }
    };


    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!destination || !startDate || !endDate || !departureTime) {
            alert("Por favor, preencha todos os campos obrigatórios.");
            return;
        }

        const plannerData: PlannerData = {
            destination,
            startDate,
            endDate,
            budget,
            preferences,
            transport,
            routeDetails,
            destinationDetails,
            originCity,
            userLocation: userLocation ?? undefined,
            departureTime,
            numberOfPeople: parseInt(numberOfPeople, 10),
            tripType,
        };
        
        setIsLoading(true, "Buscando as melhores opções para você...");
        setError(null);
        try {
            const [itinerary, travelSuggestions] = await Promise.all([
                generateItinerary(plannerData),
                findTravelSuggestions(plannerData)
            ]);

            if (!itinerary.itinerary || itinerary.itinerary.length === 0) {
                throw new Error("A IA não conseguiu gerar um roteiro com os dados fornecidos. Tente ser mais específico.");
            }
            onItineraryGenerated(plannerData, itinerary, travelSuggestions);
        } catch (error: any) {
            setError(error.message || "Ocorreu um erro ao gerar o roteiro.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-full bg-slate-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
            <div className="max-w-2xl w-full bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 relative">
                 {!isOnline && (
                    <div className="absolute inset-0 bg-slate-50/80 dark:bg-slate-900/80 z-10 flex flex-col items-center justify-center text-center p-4 rounded-2xl">
                        <WifiOffIcon className="w-12 h-12 text-slate-400 mb-4" />
                        <h3 className="text-lg font-semibold">Modo Offline</h3>
                        <p className="text-slate-500">É necessário estar online para planejar um novo roteiro.</p>
                    </div>
                )}
                <div className={`${!isOnline ? 'opacity-50 pointer-events-none' : ''}`}>
                    <div className="text-center mb-8">
                        <PlaneIcon className="w-12 h-12 mx-auto text-sky-500" />
                        <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100 mt-2">Planeje sua Próxima Viagem</h1>
                        <p className="text-slate-500 dark:text-slate-400 mt-1">Deixe a IA criar o roteiro perfeito para você.</p>
                    </div>
                    <form onSubmit={handleSubmit} className="space-y-8">
                        {/* Destination and Dates Section */}
                        <fieldset className="border border-slate-200 dark:border-slate-700 rounded-lg p-6 space-y-6">
                            <legend className="text-base font-semibold text-slate-700 dark:text-slate-200 px-2 -ml-2">Destino e Detalhes</legend>
                            <div>
                                <label htmlFor="destination" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Qual o seu destino?</label>
                                <input
                                    id="destination"
                                    type="text"
                                    value={destination}
                                    onChange={(e) => setDestination(e.target.value)}
                                    placeholder="Ex: Paris, França"
                                    required
                                    className="mt-1 block w-full px-4 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent text-slate-800 dark:text-slate-200"
                                />
                            </div>
                             <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                <div>
                                    <label htmlFor="originCity" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Cidade de Partida</label>
                                    <input
                                        id="originCity"
                                        type="text"
                                        value={originCity}
                                        onChange={(e) => setOriginCity(e.target.value)}
                                        placeholder="Ex: São Paulo, Brasil"
                                        className="mt-1 block w-full px-4 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent text-slate-800 dark:text-slate-200"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="departureTime" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Horário de partida</label>
                                    <input
                                        id="departureTime"
                                        type="time"
                                        value={departureTime}
                                        onChange={(e) => setDepartureTime(e.target.value)}
                                        required
                                        className="mt-1 block w-full px-4 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent text-slate-800 dark:text-slate-200"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Ponto de Partida Exato (Opcional)</label>
                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Ajuda a IA a sugerir rotas e tempos de viagem mais precisos.</p>
                                <div className="mt-2 flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={handleGetUserLocation}
                                        disabled={isFetchingLocation}
                                        className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:opacity-50"
                                    >
                                        {isFetchingLocation ? <SpinnerIcon className="w-4 h-4 animate-spin" /> : <LocationMarkerIcon className="w-4 h-4" />}
                                        <span>{isFetchingLocation ? 'Obtendo...' : 'Usar Localização Atual'}</span>
                                    </button>
                                    {userLocation && (
                                        <div className="text-sm text-green-600 dark:text-green-400 font-medium">
                                            Localização obtida!
                                        </div>
                                    )}
                                </div>
                                {locationError && <p className="mt-1 text-sm text-red-500 dark:text-red-400">{locationError}</p>}
                            </div>

                            <div>
                                <label htmlFor="destinationDetails" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Detalhes Adicionais (Opcional)</label>
                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Ex: Clima esperado, interesses específicos (arte, história).</p>
                                <textarea
                                    id="destinationDetails"
                                    value={destinationDetails}
                                    onChange={(e) => setDestinationDetails(e.target.value)}
                                    placeholder="Quanto mais detalhes, mais personalizado será seu roteiro."
                                    rows={2}
                                    className="mt-2 block w-full px-4 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent text-slate-800 dark:text-slate-200"
                                />
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                <div>
                                    <label htmlFor="startDate" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Data de Início</label>
                                    <input
                                        id="startDate"
                                        type="date"
                                        value={startDate}
                                        onChange={(e) => setStartDate(e.target.value)}
                                        required
                                        className="mt-1 block w-full px-4 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent text-slate-800 dark:text-slate-200"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="endDate" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Data de Fim</label>
                                    <input
                                        id="endDate"
                                        type="date"
                                        value={endDate}
                                        onChange={(e) => setEndDate(e.target.value)}
                                        required
                                        className="mt-1 block w-full px-4 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent text-slate-800 dark:text-slate-200"
                                    />
                                </div>
                            </div>
                             <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                <div>
                                    <label htmlFor="numberOfPeople" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Número de Pessoas</label>
                                    <input
                                        id="numberOfPeople"
                                        type="number"
                                        value={numberOfPeople}
                                        onChange={(e) => setNumberOfPeople(e.target.value)}
                                        min="1"
                                        required
                                        className="mt-1 block w-full px-4 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent text-slate-800 dark:text-slate-200"
                                    />
                                </div>
                                 <div>
                                    <label htmlFor="tripType" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Tipo de Viagem</label>
                                    <select
                                        id="tripType"
                                        value={tripType}
                                        onChange={(e) => setTripType(e.target.value as TripType)}
                                        className="mt-1 block w-full px-4 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent text-slate-800 dark:text-slate-200"
                                    >
                                        {tripTypeOptions.map(opt => <option key={opt.id} value={opt.id}>{opt.label}</option>)}
                                    </select>
                                </div>
                            </div>
                        </fieldset>

                        {/* Transportation Section */}
                        <fieldset className="border border-slate-200 dark:border-slate-700 rounded-lg p-6 space-y-6">
                            <legend className="text-base font-semibold text-slate-700 dark:text-slate-200 px-2 -ml-2">Transporte</legend>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Como você vai se locomover no destino?</label>
                                <div className="mt-2 flex space-x-2 rounded-lg bg-slate-100 dark:bg-slate-700 p-1">
                                    {transportOptions.map(option => (
                                        <button
                                            key={option}
                                            type="button"
                                            onClick={() => setTransport(option)}
                                            className={`w-full py-2 text-sm font-medium rounded-md transition-colors ${transport === option ? 'bg-white dark:bg-slate-800 text-sky-600 shadow-sm' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'}`}
                                        >
                                            {option}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            {(transport === 'Carro Próprio' || transport === 'Carro Alugado') && (
                                <>
                                    <div className="transition-all duration-300 ease-in-out">
                                        <label htmlFor="routeDetails" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Detalhes da Rota (Opcional)</label>
                                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Ex: Prefiro estradas cênicas, evitar pedágios, paradas planejadas.</p>
                                        <input
                                            id="routeDetails"
                                            type="text"
                                            value={routeDetails}
                                            onChange={(e) => setRouteDetails(e.target.value)}
                                            placeholder="Alguma preferência para o caminho?"
                                            className="mt-2 block w-full px-4 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent text-slate-800 dark:text-slate-200"
                                        />
                                    </div>
                                    <div className="border-t border-slate-200 dark:border-slate-700 pt-6">
                                        <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Calculadora de Combustível (Opcional)</h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                                            <div>
                                                <label htmlFor="consumption" className="block text-xs font-medium text-slate-600 dark:text-slate-400">Consumo (km/l)</label>
                                                <input type="number" step="0.1" id="consumption" value={vehicleConsumption} onChange={e => setVehicleConsumption(e.target.value)} placeholder="Ex: 12" className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm text-sm" />
                                            </div>
                                            <div>
                                                <label htmlFor="fuelPrice" className="block text-xs font-medium text-slate-600 dark:text-slate-400">Preço (R$/l)</label>
                                                <input type="number" step="0.01" id="fuelPrice" value={fuelPrice} onChange={e => setFuelPrice(e.target.value)} placeholder="Ex: 5.50" className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm text-sm" />
                                            </div>
                                        </div>
                                        <button type="button" onClick={handleCalculateFuel} disabled={isCalculatingFuel} className="mt-4 w-full flex justify-center items-center gap-2 py-2 px-4 border border-sky-600 rounded-md shadow-sm text-sm font-medium text-sky-600 bg-sky-50 dark:bg-sky-900/50 hover:bg-sky-100 dark:hover:bg-sky-900 disabled:opacity-50">
                                            {isCalculatingFuel ? <SpinnerIcon className="w-5 h-5 animate-spin" /> : 'Calcular Gasto com Combustível'}
                                        </button>
                                        {fuelCalcError && <p className="mt-2 text-sm text-red-500 text-center">{fuelCalcError}</p>}
                                        {fuelCalcResult && (
                                            <div className="mt-4 p-4 bg-sky-50 dark:bg-sky-900/50 rounded-md text-sm text-slate-700 dark:text-slate-200 space-y-1">
                                                <p><strong>Distância:</strong> {fuelCalcResult.distance.toFixed(0)} km (só ida)</p>
                                                <p><strong>Custo (Ida):</strong> R$ {fuelCalcResult.cost.toFixed(2).replace('.', ',')}</p>
                                                <p><strong>Custo (Ida e Volta):</strong> R$ {fuelCalcResult.roundTripCost.toFixed(2).replace('.', ',')}</p>
                                            </div>
                                        )}
                                    </div>
                                </>
                            )}
                        </fieldset>
                        
                        {/* Preferences Section */}
                        <fieldset className="border border-slate-200 dark:border-slate-700 rounded-lg p-6 space-y-6">
                            <legend className="text-base font-semibold text-slate-700 dark:text-slate-200 px-2 -ml-2">Suas Preferências</legend>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Qual o seu orçamento?</label>
                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Econômico foca em custo-benefício, Luxo em experiências premium.</p>
                                <div className="mt-2 flex space-x-2 rounded-lg bg-slate-100 dark:bg-slate-700 p-1">
                                    {budgetOptions.map(option => (
                                        <button
                                            key={option}
                                            type="button"
                                            onClick={() => setBudget(option)}
                                            className={`w-full py-2 text-sm font-medium rounded-md transition-colors ${budget === option ? 'bg-white dark:bg-slate-800 text-sky-600 shadow-sm' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'}`}
                                        >
                                            {option}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Quais são seus interesses?</label>
                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Selecione um ou mais para um roteiro que é a sua cara.</p>
                                <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
                                    {preferencesOptions.map(({ id, label }) => (
                                        <button
                                            key={id}
                                            type="button"
                                            onClick={() => handlePreferenceChange(id)}
                                            className={`px-4 py-2 text-sm font-medium rounded-md border transition-colors ${preferences.includes(id) ? 'bg-sky-500 border-sky-500 text-white' : 'bg-transparent border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </fieldset>

                        <button
                            type="submit"
                            className="w-full flex justify-center items-center gap-3 py-3 px-4 border border-transparent rounded-full shadow-lg text-base font-semibold text-white bg-sky-600 hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 transition-transform hover:scale-105"
                        >
                            <SparklesIcon className="w-5 h-5" />
                            Gerar Roteiro e Sugestões
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};