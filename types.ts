

export type TravelPreference = 'praias' | 'montanhas' | 'cultura' | 'gastronomia' | 'aventura' | 'relaxamento';
export type BudgetOption = 'Econômico' | 'Moderado' | 'Luxo';
export type TransportMethod = 'Avião' | 'Carro Próprio' | 'Carro Alugado';
export type TripType = 'lazer' | 'negócios' | 'família' | 'romântico';

export interface PlannerData {
    destination: string;
    destinationDetails: string;
    startDate: string;
    endDate: string;
    budget: BudgetOption;
    preferences: TravelPreference[];
    transport: TransportMethod;
    routeDetails: string;
    originCity: string;
    userLocation?: { lat: number; lng: number };
    departureTime: string;
    numberOfPeople: number;
    tripType: TripType;
}

export interface Activity {
    time: string;
    description: string;
    type: 'Food' | 'Tour' | 'Culture' | 'Transport' | 'Lodging' | 'Free Time';
    latitude?: number;
    longitude?: number;
    cost?: number;
}

export interface ItineraryDay {
    day: number;
    date: string;
    title: string;
    summary: string;
    activities: Activity[];
}

export interface ItineraryData {
    itinerary: ItineraryDay[];
    destinationCoordinates: {
        lat: number;
        lng: number;
    };
    totalCost: number;
}

export interface ChatMessage {
    role: 'user' | 'model';
    text: string;
}

export type ExpenseCategory = 'Alimentação' | 'Transporte' | 'Hospedagem' | 'Passeios' | 'Compras' | 'Outros';

export interface Expense {
    id: string;
    amount: number;
    category: ExpenseCategory;
    date: string;
    activity: string;
    split?: boolean;
    payerId?: string;
    participants?: string[];
}

export interface Profile {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string;
}

export interface PackingListItem {
    item: string;
    packed: boolean;
}

export interface PackingListCategory {
    category: string;
    items: PackingListItem[];
}

export interface DiaryPhoto {
    id: string;
    dataUrl: string;
}

export interface DiaryEntry {
    date: string; // YYYY-MM-DD
    notes: string;
    photos: DiaryPhoto[];
}

export interface GalleryPhoto {
    id: string;
    dataUrl: string;
}

export interface StoryBlock {
    type: 'text' | 'image';
    content: string; // For text, this is the paragraph. For image, this is the photoId.
}

export interface TravelStory {
    title: string;
    suggestedTitles: string[];
    content: StoryBlock[];
}

export interface BookingInfo {
    provider: string;
    url: string;
    description: string;
}

export type SuggestionType = 'lunch' | 'culture' | 'tip';

export interface LiveSuggestion {
    title: string;
    description: string;
}

export interface ItinerarySuggestion {
    day: number;
    suggestion: string;
    reason: string;
}

export interface FlightOption {
    airline: string;
    departureTime: string;
    arrivalTime: string;
    duration: string;
    price: number;
    stops: number;
    bookingUrl: string;
}

export interface HotelOption {
    hotelName: string;
    rating: number;
    pricePerNight: number;
    amenities: string[];
    bookingUrl: string;
}

export interface BookingSuggestions {
    flights: FlightOption[];
    hotels: HotelOption[];
}

export interface TravelSuggestion {
    name: string;
    address: string;
    rating?: number;
    category: 'Acomodação' | 'Restaurante';
    url?: string;
    latitude?: number;
    longitude?: number;
}

export interface Trip {
    id: string;
    name: string;
    createdAt: string;
    plannerData: PlannerData;
    itineraryData: ItineraryData;
    expenses: Expense[];
    totalBudget: number;
    packingList: PackingListCategory[];
    diaryEntries?: DiaryEntry[];
    galleryPhotos?: GalleryPhoto[];
    story?: TravelStory;
    bookingSuggestions?: BookingSuggestions;
    travelSuggestions?: TravelSuggestion[];
    reminders?: Reminder[];
    ownerId: string;
    collaborators: Profile[];
}

export interface SuggestedDestination {
    destinationName: string;
    description: string;
    reason: string;
    estimatedCost: string;
    imageUrl?: string;
}

export interface Reminder {
    activityDescription: string;
    dateTime: string;
}

export interface MapSearchResult {
    name: string;
    address: string;
    description: string;
    latitude: number;
    longitude: number;
}

export interface TransportStatus {
    status: 'No Horário' | 'Atrasado' | 'Cancelado' | 'Portão Alterado' | 'Informação';
    details: string;
}

export interface HiddenGem {
    name: string;
    description: string;
    url?: string;
}

export interface SafetyTip {
    title: string;
    description: string;
}

export interface AccommodationOption {
    name: string;
    description: string;
    price: string;
    url: string;
}

export interface ScannedExpense {
    totalAmount: number;
    merchantName: string;
    transactionDate: string; // YYYY-MM-DD
    category: ExpenseCategory;
}

export interface FeedbackData {
    rating: number;
    liked: string[];
    improvements: string[];
    comments: string;
}

export interface FinancialAnalysis {
    budgetStatus: 'Dentro do Orçamento' | 'Acima do Orçamento' | 'Abaixo do Orçamento';
    summary: string;
    recommendations: string[];
}


export type View = 'landing' | 'planner' | 'itinerary' | 'budget' | 'saved' | 'gallery' | 'settings' | 'destinationFinder' | 'travelStory' | 'diary' | 'geminiLens' | 'mapExplorer' | 'liveAudio';