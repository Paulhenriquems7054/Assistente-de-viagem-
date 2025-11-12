import React, { useState, useMemo } from 'react';
import type { Trip } from '../types';
import { useTripStore } from '../store/tripStore';
import { FolderIcon, PlaneIcon, FilterIcon, XCircleIcon } from './icons';

interface SavedTripsProps {
    onLoadTrip: (id: string) => void;
    onDeleteTrip: (id: string) => void;
    onNewPlan: () => void;
}

export const SavedTrips: React.FC<SavedTripsProps> = ({ onLoadTrip, onDeleteTrip, onNewPlan }) => {
    const { savedTrips: trips } = useTripStore();
    const [filterStartDate, setFilterStartDate] = useState('');
    const [filterEndDate, setFilterEndDate] = useState('');

    const filteredTrips = useMemo(() => {
        if (!filterStartDate && !filterEndDate) {
            return trips;
        }
        return trips.filter(trip => {
            const tripStartDate = new Date(trip.plannerData.startDate + 'T00:00:00');
            const startFilter = filterStartDate ? new Date(filterStartDate + 'T00:00:00') : null;
            const endFilter = filterEndDate ? new Date(filterEndDate + 'T23:59:59') : null;

            if (startFilter && endFilter) {
                return tripStartDate >= startFilter && tripStartDate <= endFilter;
            }
            if (startFilter) {
                return tripStartDate >= startFilter;
            }
            if (endFilter) {
                return tripStartDate <= endFilter;
            }
            return true;
        });
    }, [trips, filterStartDate, filterEndDate]);
    
    const handleClearFilters = () => {
        setFilterStartDate('');
        setFilterEndDate('');
    };

    return (
        <div className="p-4 sm:p-8 h-full overflow-y-auto">
            <div className="max-w-4xl mx-auto">
                <div className="flex items-center gap-3 mb-8">
                    <div className="w-12 h-12 bg-sky-500 rounded-full flex items-center justify-center">
                        <FolderIcon className="h-7 w-7 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Meus Roteiros</h1>
                        <p className="text-slate-500 dark:text-slate-400">Carregue ou gerencie seus roteiros salvos.</p>
                    </div>
                </div>

                <div className="mb-6 bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-2 mb-3">
                        <FilterIcon className="w-5 h-5 text-slate-500" />
                        <h3 className="text-md font-semibold text-slate-700 dark:text-slate-200">Filtrar por Data de Início</h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="filterStartDate" className="block text-sm font-medium text-slate-700 dark:text-slate-300">De</label>
                            <input
                                id="filterStartDate"
                                type="date"
                                value={filterStartDate}
                                onChange={(e) => setFilterStartDate(e.target.value)}
                                className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent text-slate-800 dark:text-slate-200"
                            />
                        </div>
                        <div>
                            <label htmlFor="filterEndDate" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Até</label>
                            <input
                                id="filterEndDate"
                                type="date"
                                value={filterEndDate}
                                onChange={(e) => setFilterEndDate(e.target.value)}
                                className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent text-slate-800 dark:text-slate-200"
                            />
                        </div>
                    </div>
                    {(filterStartDate || filterEndDate) && (
                        <button onClick={handleClearFilters} className="mt-4 flex items-center gap-2 text-sm text-sky-600 hover:text-sky-500 dark:text-sky-400 dark:hover:text-sky-300 font-medium">
                            <XCircleIcon className="w-5 h-5"/>
                            Limpar Filtros
                        </button>
                    )}
                </div>

                {filteredTrips.length === 0 ? (
                    <div className="text-center py-16 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg">
                        <PlaneIcon className="w-12 h-12 mx-auto text-slate-400 dark:text-slate-500" />
                        <h3 className="mt-4 text-lg font-semibold text-slate-800 dark:text-slate-100">
                           {trips.length > 0 ? 'Nenhum roteiro encontrado' : 'Nenhum roteiro salvo'}
                        </h3>
                        <p className="mt-1 text-slate-500 dark:text-slate-400">
                           {trips.length > 0 ? 'Tente ajustar os filtros de data ou limpe-os.' : 'Crie um novo roteiro para começar a planejar!'}
                        </p>
                        <button
                            onClick={trips.length > 0 ? handleClearFilters : onNewPlan}
                            className="mt-6 px-5 py-2.5 bg-sky-600 text-white rounded-lg text-sm font-semibold hover:bg-sky-700 transition"
                        >
                            {trips.length > 0 ? 'Limpar Filtros' : 'Criar Novo Roteiro'}
                        </button>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {filteredTrips.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map(trip => (
                            <div key={trip.id} className="bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                <div>
                                    <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">{trip.name}</h3>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        {new Date(trip.plannerData.startDate).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', timeZone: 'UTC' })} - {new Date(trip.plannerData.endDate).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2 flex-shrink-0 w-full sm:w-auto">
                                    <button onClick={() => onLoadTrip(trip.id)} className="w-full sm:w-auto px-4 py-2 bg-sky-600 text-white rounded-md text-sm font-semibold hover:bg-sky-700 transition">
                                        Carregar
                                    </button>
                                    <button onClick={() => { if(confirm(`Tem certeza que deseja excluir o roteiro "${trip.name}"?`)) onDeleteTrip(trip.id) }} className="w-full sm:w-auto px-4 py-2 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded-md text-sm font-semibold hover:bg-red-200 dark:hover:bg-red-900/50 transition">
                                        Excluir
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