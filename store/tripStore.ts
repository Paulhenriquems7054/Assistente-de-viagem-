import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { indexedDBStorage } from '../utils/indexedDBStorage';
import type { Trip, Profile, PlannerData, ItineraryData, TravelStory, TravelSuggestion } from '../types';

interface TripState {
  user: Profile | null;
  currentTrip: Trip | null;
  savedTrips: Trip[];
  login: (user: Profile) => void;
  logout: () => void;
  setCurrentTrip: (trip: Trip | null) => void;
  createNewTrip: (plannerData: PlannerData, itineraryData: ItineraryData, travelSuggestions: TravelSuggestion[]) => Trip;
  updateCurrentTrip: (updates: Partial<Trip>) => void;
  loadTrip: (tripId: string) => void;
  deleteTrip: (tripId: string) => void;
  saveAndExit: () => void;
}

export const useTripStore = create<TripState>()(
  persist(
    (set, get) => ({
      user: null,
      currentTrip: null,
      savedTrips: [],

      login: (user) => set({ user }),
      logout: () => set({ user: null, currentTrip: null }),

      setCurrentTrip: (trip) => set({ currentTrip: trip }),

      createNewTrip: (plannerData, itineraryData, travelSuggestions) => {
        const user = get().user;
        if (!user) throw new Error("Usuário não autenticado para criar viagem.");

        const newTrip: Trip = {
          id: `trip_${Date.now()}`,
          name: `${plannerData.destination} - ${new Date(plannerData.startDate).getFullYear()}`,
          createdAt: new Date().toISOString(),
          plannerData,
          itineraryData,
          expenses: [],
          totalBudget: 0,
          packingList: [],
          diaryEntries: [],
          galleryPhotos: [],
          reminders: [],
          travelSuggestions,
          ownerId: user.id,
          collaborators: [user],
        };
        
        set(state => ({
            savedTrips: [...state.savedTrips, newTrip],
            currentTrip: newTrip,
        }));
        
        return newTrip;
      },

      updateCurrentTrip: (updates) => {
        set(state => {
          if (!state.currentTrip) return {};
          const updatedTrip = { ...state.currentTrip, ...updates };
          return { currentTrip: updatedTrip };
        });
      },

      loadTrip: (tripId) => {
        const tripToLoad = get().savedTrips.find(t => t.id === tripId);
        if (tripToLoad) {
            set({ currentTrip: tripToLoad });
        }
      },

      deleteTrip: (tripId: string) => {
        set(state => {
            const newSavedTrips = state.savedTrips.filter(t => t.id !== tripId);
            const newCurrentTrip = state.currentTrip?.id === tripId ? null : state.currentTrip;
            return {
                savedTrips: newSavedTrips,
                currentTrip: newCurrentTrip
            }
        });
      },

      saveAndExit: () => {
        const { currentTrip, savedTrips } = get();
        if (currentTrip) {
            const existingIndex = savedTrips.findIndex(t => t.id === currentTrip.id);
            if (existingIndex > -1) {
                const updatedTrips = [...savedTrips];
                updatedTrips[existingIndex] = currentTrip;
                set({ savedTrips: updatedTrips, currentTrip: null });
            } else {
                // Trip was new and already added on creation, so just save it
                 set(state => ({
                    savedTrips: state.savedTrips.map(t => t.id === currentTrip.id ? currentTrip : t),
                    currentTrip: null
                }));
            }
        } else {
            set({ currentTrip: null });
        }
      },
    }),
    {
      name: 'gemini-travel-store', 
      storage: indexedDBStorage,
      partialize: (state) => ({
        user: state.user,
        currentTrip: state.currentTrip,
        savedTrips: state.savedTrips,
      }),
    }
  )
);