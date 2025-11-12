import React, { useState, useMemo, useEffect } from 'react';
import type { Trip, Expense, ExpenseCategory, Profile, ScannedExpense, FinancialAnalysis } from '../types';
import { useTripStore } from '../store/tripStore';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { analyzeExpenses } from '../services/geminiService';
import { WalletPlusIcon, FoodIcon, PlaneIcon, BedIcon, TourIcon, ShoppingBagIcon, WalletIcon, PencilIcon, ScaleIcon, UserPlusIcon, XCircleIcon, SparklesCameraIcon, ChartPieIcon, ArrowLeftIcon } from './icons';
import { ReceiptScannerModal } from './ReceiptScannerModal';
import { FinancialAdvisorModal } from './FinancialAdvisorModal';

const categories: { name: ExpenseCategory, icon: React.FC<React.SVGProps<SVGSVGElement>>, color: string }[] = [
    { name: 'Alimentação', icon: FoodIcon, color: '#ef4444' }, // red-500
    { name: 'Transporte', icon: PlaneIcon, color: '#3b82f6' }, // blue-500
    { name: 'Hospedagem', icon: BedIcon, color: '#a855f7' }, // purple-500
    { name: 'Passeios', icon: TourIcon, color: '#f97316' }, // orange-500
    { name: 'Compras', icon: ShoppingBagIcon, color: '#14b8a6' }, // teal-500
    { name: 'Outros', icon: WalletIcon, color: '#64748b' }, // slate-500
];

interface AddExpenseFormProps {
    onAddExpense: (expense: Omit<Expense, 'id'>) => void;
    collaborators: Profile[];
    trip: Trip;
    initialData?: Partial<ScannedExpense> | null;
}

const AddExpenseForm: React.FC<AddExpenseFormProps> = ({ onAddExpense, collaborators, trip, initialData }) => {
    const [amount, setAmount] = useState(initialData?.totalAmount?.toString() || '');
    const [category, setCategory] = useState<ExpenseCategory>(initialData?.category ||'Alimentação');
    const [date, setDate] = useState(initialData?.transactionDate || new Date().toISOString().split('T')[0]);
    const [selectedActivityId, setSelectedActivityId] = useState(initialData ? 'manual' : 'manual');
    const [manualActivity, setManualActivity] = useState(initialData?.merchantName || '');
    const [isSplit, setIsSplit] = useState(false);
    const [payerId, setPayerId] = useState<string>(collaborators[0]?.id || '');
    const [participants, setParticipants] = useState<string[]>([collaborators[0]?.id || '']);

    useEffect(() => {
        if (collaborators.length > 0) {
            setPayerId(collaborators[0].id);
            setParticipants([collaborators[0].id]);
        }
    }, [collaborators]);
    
    const allActivities = useMemo(() => {
        return trip.itineraryData.itinerary.flatMap(day => 
            day.activities.map((act, index) => ({
                id: `${day.date}-${index}`,
                date: day.date,
                description: act.description,
                type: act.type,
            }))
        )
    }, [trip.itineraryData.itinerary]);

    const handleActivityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newId = e.target.value;
        setSelectedActivityId(newId);

        if (newId === 'manual') {
            setCategory('Alimentação');
            setDate(new Date().toISOString().split('T')[0]);
            setManualActivity('');
        } else {
            const selectedAct = allActivities.find(act => act.id === newId);
            if (selectedAct) {
                setDate(selectedAct.date);
                const categoryMap: { [key: string]: ExpenseCategory } = {
                    'Food': 'Alimentação',
                    'Transport': 'Transporte',
                    'Lodging': 'Hospedagem',
                    'Tour': 'Passeios',
                    'Culture': 'Passeios',
                };
                setCategory(categoryMap[selectedAct.type] || 'Outros');
            }
        }
    };

    const handleParticipantChange = (id: string) => {
        setParticipants(prev =>
            prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]
        );
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const parsedAmount = parseFloat(amount);
        if (!parsedAmount || parsedAmount <= 0) {
            alert('Por favor, insira um valor válido.');
            return;
        }

        const activityDescription = selectedActivityId === 'manual'
            ? manualActivity
            : allActivities.find(act => act.id === selectedActivityId)?.description || '';

        const expenseData: Omit<Expense, 'id'> = {
            amount: parsedAmount,
            category,
            date,
            activity: activityDescription,
            split: isSplit,
        };

        if (isSplit) {
            if (participants.length === 0) {
                alert('Selecione pelo menos um participante para dividir a despesa.');
                return;
            }
            expenseData.payerId = payerId;
            expenseData.participants = participants;
        }

        onAddExpense(expenseData);
        setAmount('');
        setManualActivity('');
        setSelectedActivityId('manual');
        setCategory('Alimentação');
        setDate(new Date().toISOString().split('T')[0]);
        setIsSplit(false);
         if (collaborators.length > 0) {
            setPayerId(collaborators[0].id);
            setParticipants([collaborators[0].id]);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label htmlFor="amount" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Valor (R$)</label>
                    <input type="number" id="amount" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" className="mt-1 input-field" required />
                </div>
                 <div>
                    <label htmlFor="date" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Data</label>
                    <input type="date" id="date" value={date} onChange={e => setDate(e.target.value)} className="mt-1 input-field" required />
                </div>
            </div>
            <div>
                <label htmlFor="activity-select" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Atividade</label>
                <select
                    id="activity-select"
                    value={selectedActivityId}
                    onChange={handleActivityChange}
                    className="mt-1 input-field"
                >
                    <option value="manual">-- Outra Despesa (Manual) --</option>
                    {trip.itineraryData.itinerary.map((day) => (
                        <optgroup key={day.day} label={`Dia ${day.day} - ${new Date(day.date + 'T00:00:00').toLocaleDateString('pt-BR', {weekday: 'short', day: '2-digit', month: '2-digit'})}`}>
                            {day.activities.map((act, actIndex) => {
                                const actId = `${day.date}-${actIndex}`;
                                return (
                                    <option key={actId} value={actId}>
                                        {act.time} - {act.description}
                                    </option>
                                );
                            })}
                        </optgroup>
                    ))}
                </select>
            </div>
             {selectedActivityId === 'manual' && (
                <div>
                    <label htmlFor="activity-manual" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Descrição Manual (Opcional)</label>
                    <input
                        type="text"
                        id="activity-manual"
                        value={manualActivity}
                        onChange={e => setManualActivity(e.target.value)}
                        placeholder="Ex: Jantar no restaurante X"
                        className="mt-1 input-field"
                    />
                </div>
            )}
             <div>
                <label htmlFor="category" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Categoria</label>
                <select id="category" value={category} onChange={e => setCategory(e.target.value as ExpenseCategory)} className="mt-1 input-field">
                    {categories.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                </select>
            </div>
             <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                 <label className="flex items-center gap-2 cursor-pointer">
                     <input type="checkbox" checked={isSplit} onChange={() => setIsSplit(!isSplit)} className="h-4 w-4 rounded border-gray-300 text-sky-600 focus:ring-sky-500" />
                     <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Dividir Despesa</span>
                 </label>
             </div>
             {isSplit && (
                 <div className="space-y-4 p-4 bg-slate-50 dark:bg-slate-900/50 rounded-md">
                    <div>
                        <label htmlFor="payer" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Quem Pagou?</label>
                        <select id="payer" value={payerId} onChange={e => setPayerId(e.target.value)} className="mt-1 input-field">
                            {collaborators.map(c => <option key={c.id} value={c.id}>{c.fullName}</option>)}
                        </select>
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Participantes</label>
                        <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {collaborators.map(c => (
                                <label key={c.id} className={`flex items-center gap-2 p-2 rounded-md border text-sm transition-colors ${participants.includes(c.id) ? 'bg-sky-100 dark:bg-sky-900 border-sky-300 dark:border-sky-700' : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600'}`}>
                                    <input type="checkbox" checked={participants.includes(c.id)} onChange={() => handleParticipantChange(c.id)} className="h-4 w-4 rounded border-gray-300 text-sky-600 focus:ring-sky-500" />
                                    <span>{c.fullName}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                 </div>
             )}
            <button type="submit" className="w-full flex justify-center items-center gap-2 py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-sky-600 hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500">
                <WalletPlusIcon className="w-5 h-5"/>
                Adicionar Despesa
            </button>
            <style>{`.input-field { @apply block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm; }`}</style>
        </form>
    );
};

const DonutChart: React.FC<{ data: { name: string, total: number, color: string }[], totalSpent: number, hoveredCategory: string | null }> = ({ data, totalSpent, hoveredCategory }) => {
    const radius = 45;
    const circumference = 2 * Math.PI * radius;
    let accumulatedPercentage = 0;

    if (totalSpent === 0) {
        return (
            <div className="relative w-48 h-48">
                 <svg viewBox="0 0 100 100" className="w-full h-full">
                    <circle cx="50" cy="50" r={radius} className="stroke-slate-200 dark:stroke-slate-700" strokeWidth="10" fill="none" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Gasto Total</span>
                    <span className="text-2xl font-bold text-slate-800 dark:text-slate-100 leading-tight">
                        R$0,00
                    </span>
                </div>
            </div>
        );
    }
    
    const segments = data.map(d => {
        const percentage = d.total / totalSpent;
        const offset = circumference * (1 - accumulatedPercentage);
        accumulatedPercentage += percentage;
        return {
            ...d,
            percentage,
            strokeDasharray: `${percentage * circumference} ${circumference}`,
            strokeDashoffset: offset
        };
    });

    return (
        <div className="relative w-48 h-48">
            <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
                <circle cx="50" cy="50" r={radius} className="stroke-slate-200 dark:stroke-slate-700" strokeWidth="10" fill="none" />
                {segments.map(s => (
                    <circle
                        key={s.name}
                        cx="50"
                        cy="50"
                        r={radius}
                        fill="none"
                        stroke={s.color}
                        strokeWidth="10"
                        strokeDasharray={s.strokeDasharray}
                        strokeDashoffset={s.strokeDashoffset}
                        className={`transition-all duration-300 ease-in-out ${hoveredCategory === s.name ? 'transform scale-105 origin-center' : ''}`}
                    />
                ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Gasto Total</span>
                <span className="text-2xl font-bold text-slate-800 dark:text-slate-100 leading-tight">
                    R${totalSpent.toFixed(2).replace('.', ',')}
                </span>
            </div>
        </div>
    );
};

const ExpenseSplitSummary: React.FC<{ trip: Trip }> = ({ trip }) => {
    const settlements = useMemo(() => {
        const balances = new Map<string, number>();
        trip.collaborators.forEach(c => balances.set(c.id, 0));
        trip.expenses.filter(e => e.split && e.payerId && e.participants && e.participants.length > 0).forEach(expense => {
            const { payerId, participants, amount } = expense;
            const share = amount / participants!.length;
            balances.set(payerId!, (balances.get(payerId!) || 0) + amount);
            participants!.forEach(pId => {
                balances.set(pId, (balances.get(pId) || 0) - share);
            });
        });
        const owes = Array.from(balances.entries()).filter(([, balance]) => balance < -0.01).map(([userId, amount]) => ({ userId, amount }));
        const owed = Array.from(balances.entries()).filter(([, balance]) => balance > 0.01).map(([userId, amount]) => ({ userId, amount }));
        const txs: { from: string, to: string, amount: number }[] = [];
        while (owes.length > 0 && owed.length > 0) {
            const debtor = owes[0];
            const creditor = owed[0];
            const amountToTransfer = Math.min(-debtor.amount, creditor.amount);
            txs.push({ from: debtor.userId, to: creditor.userId, amount: amountToTransfer });
            debtor.amount += amountToTransfer;
            creditor.amount -= amountToTransfer;
            if (Math.abs(debtor.amount) < 0.01) owes.shift();
            if (Math.abs(creditor.amount) < 0.01) owed.shift();
        }
        return txs;
    }, [trip.expenses, trip.collaborators]);

    if (settlements.length === 0) { return null; }
    const collaboratorMap = new Map(trip.collaborators.map(c => [c.id, c.fullName]));

    return (
        <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-md border border-slate-200 dark:border-slate-700">
            <h2 className="text-lg font-semibold mb-4 text-slate-700 dark:text-slate-200 flex items-center gap-2"><ScaleIcon className="w-5 h-5"/> Balanço do Grupo</h2>
            <ul className="space-y-2">
                {settlements.map((tx, index) => (
                    <li key={index} className="flex items-center justify-between text-sm p-2 bg-slate-50 dark:bg-slate-900/50 rounded-md">
                        <div className="flex items-center gap-2">
                            <span className="font-semibold text-red-600 dark:text-red-400">{collaboratorMap.get(tx.from) || 'Desconhecido'}</span>
                            <span>&rarr;</span>
                            <span className="font-semibold text-green-600 dark:text-green-400">{collaboratorMap.get(tx.to) || 'Desconhecido'}</span>
                        </div>
                        <span className="font-bold text-slate-800 dark:text-slate-100">R$ {tx.amount.toFixed(2).replace('.', ',')}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
};

interface BudgetTrackerProps {
    onBack: () => void;
}

export const BudgetTracker: React.FC<BudgetTrackerProps> = ({ onBack }) => {
    const { currentTrip: trip, updateCurrentTrip } = useTripStore();
    const isOnline = useOnlineStatus();

    const [isEditingBudget, setIsEditingBudget] = useState(false);
    const [budgetInput, setBudgetInput] = useState(trip?.totalBudget.toString() ?? '');
    const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
    const collaboratorMap = useMemo(() => new Map(trip?.collaborators.map(c => [c.id, c.fullName])), [trip?.collaborators]);

    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [scannedData, setScannedData] = useState<Partial<ScannedExpense> | null>(null);

    // Financial Advisor State
    const [isFinancialAdvisorOpen, setIsFinancialAdvisorOpen] = useState(false);
    const [financialAnalysis, setFinancialAnalysis] = useState<FinancialAnalysis | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    useEffect(() => {
        setBudgetInput(trip?.totalBudget && trip.totalBudget > 0 ? trip.totalBudget.toString() : '');
    }, [trip?.totalBudget]);
    
    if (!trip) return null; // or a loading/error state
    const { expenses, totalBudget, collaborators } = trip;

    const handleAddExpense = (expenseData: Omit<Expense, 'id'>) => {
        const newExpense: Expense = { ...expenseData, id: `exp_${Date.now()}` };
        updateCurrentTrip({ expenses: [newExpense, ...expenses] });
        if (scannedData) {
            setScannedData(null); 
        }
    };
    
    const handleAnalyzeExpenses = async () => {
        if (!trip) return;
        setIsFinancialAdvisorOpen(true);
        setIsAnalyzing(true);
        setFinancialAnalysis(null);
        try {
            const analysis = await analyzeExpenses(trip.expenses, trip.totalBudget, trip.plannerData.startDate, trip.plannerData.endDate);
            setFinancialAnalysis(analysis);
        } catch (error) {
            console.error("Error analyzing expenses:", error);
            // The modal will show an error state if `financialAnalysis` is null
        } finally {
            setIsAnalyzing(false);
        }
    };

    const totalSpent = useMemo(() => expenses.reduce((sum, expense) => sum + expense.amount, 0), [expenses]);
    
    const expensesByCategory = useMemo(() => {
        return categories.map(category => {
            const categoryExpenses = expenses.filter(e => e.category === category.name);
            const total = categoryExpenses.reduce((sum, e) => sum + e.amount, 0);
            return { ...category, total, count: categoryExpenses.length };
        }).filter(c => c.count > 0);
    }, [expenses]);

    const handleBudgetSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const newBudget = parseFloat(budgetInput);
        if (!isNaN(newBudget) && newBudget >= 0) {
            updateCurrentTrip({ totalBudget: newBudget });
            setIsEditingBudget(false);
        }
    };
    
    const progress = totalBudget > 0 ? Math.min((totalSpent / totalBudget) * 100, 100) : 0;
    const progressColor = progress > 90 ? 'bg-red-500' : progress > 75 ? 'bg-yellow-500' : 'bg-green-500';


    return (
        <div className="p-4 sm:p-8 h-full overflow-y-auto">
             <ReceiptScannerModal
                show={isScannerOpen}
                onClose={() => setIsScannerOpen(false)}
                onScanSuccess={(data) => {
                    setScannedData(data);
                    setIsScannerOpen(false);
                }}
            />
            <FinancialAdvisorModal
                show={isFinancialAdvisorOpen}
                onClose={() => setIsFinancialAdvisorOpen(false)}
                isLoading={isAnalyzing}
                analysis={financialAnalysis}
            />
            <div className="max-w-7xl mx-auto">
                <div className="flex items-center gap-4 mb-8">
                    <button onClick={onBack} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors -ml-2">
                        <ArrowLeftIcon className="w-6 h-6 text-slate-500 dark:text-slate-400" />
                    </button>
                    <div className="flex items-center gap-3">
                         <div className="flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-sky-100 dark:bg-sky-900/50">
                            <WalletIcon className="h-6 w-6 text-sky-600 dark:text-sky-400" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">
                                Painel de Orçamento
                            </h1>
                            <p className="text-sm text-slate-500 dark:text-slate-400">Acompanhe seus gastos e divida os custos.</p>
                        </div>
                    </div>
                </div>

                <div className="space-y-8">
                    <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-md border border-slate-200 dark:border-slate-700">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                            <div>
                                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Gasto</p>
                                <p className="text-4xl font-bold text-sky-600 dark:text-sky-400">R$ {totalSpent.toFixed(2).replace('.', ',')}</p>
                            </div>
                            <div>
                                <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">Orçamento Total</p>
                                {isEditingBudget ? (
                                    <form onSubmit={handleBudgetSubmit} className="flex items-center gap-2">
                                        <input type="number" value={budgetInput} onChange={e => setBudgetInput(e.target.value)} placeholder="Ex: 5000" className="px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-lg w-full" autoFocus />
                                        <button type="submit" className="px-3 py-2 bg-sky-600 text-white rounded-md hover:bg-sky-700">Salvar</button>
                                    </form>
                                ) : (
                                    <div className="flex items-center gap-3">
                                        <p className="text-3xl font-bold text-slate-800 dark:text-slate-100">R$ {(totalBudget || 0).toFixed(2).replace('.', ',')}</p>
                                        <button onClick={() => setIsEditingBudget(true)} className="text-slate-500 hover:text-sky-600 dark:hover:text-sky-400"><PencilIcon className="w-5 h-5"/></button>
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="mt-4">
                            <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-3">
                                <div className={`h-3 rounded-full ${progressColor}`} style={{ width: `${progress}%`, transition: 'width 0.5s ease-in-out' }}></div>
                            </div>
                            <p className="text-right text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">{progress.toFixed(0)}% do orçamento utilizado</p>
                        </div>
                        <div className="mt-6 border-t border-slate-200 dark:border-slate-700 pt-6">
                            <button
                                onClick={handleAnalyzeExpenses}
                                disabled={!isOnline || trip.expenses.length === 0}
                                className="w-full flex justify-center items-center gap-2 py-2 px-4 border border-sky-600 rounded-md shadow-sm text-sm font-medium text-sky-600 bg-sky-50 dark:bg-sky-900/50 hover:bg-sky-100 dark:hover:bg-sky-900 disabled:opacity-50 disabled:cursor-not-allowed"
                                title={!isOnline ? "Funcionalidade indisponível offline" : trip.expenses.length === 0 ? "Adicione despesas para analisar" : "Analisar gastos com IA"}
                            >
                                <ChartPieIcon className="w-5 h-5"/>
                                Analisar Meus Gastos com IA
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
                        <div className="lg:col-span-2 space-y-8">
                            <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-md border border-slate-200 dark:border-slate-700">
                                <h2 className="text-lg font-semibold mb-4 text-slate-700 dark:text-slate-200">Gastos por Categoria</h2>
                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center mt-4">
                                    <DonutChart data={expensesByCategory} totalSpent={totalSpent} hoveredCategory={hoveredCategory} />
                                    <div className="w-full space-y-3">
                                        {expensesByCategory.sort((a,b) => b.total - a.total).map(c => (
                                            <div 
                                                key={c.name} 
                                                className="flex items-center justify-between text-sm p-2 rounded-md transition-colors hover:bg-slate-100 dark:hover:bg-slate-700/50"
                                                onMouseEnter={() => setHoveredCategory(c.name)}
                                                onMouseLeave={() => setHoveredCategory(null)}
                                            >
                                                <div className="flex items-center gap-2">
                                                    <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: c.color }}></span>
                                                    <span className="text-slate-600 dark:text-slate-300">{c.name}</span>
                                                </div>
                                                <div className="text-right">
                                                    <span className="font-semibold text-slate-800 dark:text-slate-100">R$ {c.total.toFixed(2).replace('.',',')}</span>
                                                    {totalSpent > 0 && (
                                                        <span className="ml-2 text-xs text-slate-400 dark:text-slate-500">
                                                            ({(c.total / totalSpent * 100).toFixed(0)}%)
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                            <ExpenseSplitSummary trip={trip} />
                        </div>
                        <div className="lg:col-span-3 space-y-8">
                             <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-md border border-slate-200 dark:border-slate-700">
                                <div className="flex justify-between items-center mb-4">
                                    <h2 className="text-lg font-semibold text-slate-700 dark:text-slate-200">Adicionar Nova Despesa</h2>
                                    <button
                                        onClick={() => { setScannedData(null); setIsScannerOpen(true); }}
                                        disabled={!isOnline}
                                        title={!isOnline ? "Funcionalidade indisponível offline" : "Escanear recibo com IA"}
                                        className="flex items-center gap-2 px-3 py-1.5 bg-sky-100 dark:bg-sky-900/50 text-sky-600 dark:text-sky-300 text-xs sm:text-sm font-medium rounded-md border border-sky-200 dark:border-sky-800 hover:bg-sky-200/70 dark:hover:bg-sky-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <SparklesCameraIcon className="w-5 h-5" />
                                        <span>Escanear</span>
                                    </button>
                                </div>
                                <AddExpenseForm
                                    key={scannedData ? JSON.stringify(scannedData) : 'manual-form'}
                                    onAddExpense={handleAddExpense}
                                    collaborators={collaborators}
                                    trip={trip}
                                    initialData={scannedData}
                                />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold mb-4 text-slate-700 dark:text-slate-200">Histórico de Despesas</h2>
                                <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 max-h-96 overflow-y-auto">
                                <ul className="divide-y divide-slate-200 dark:divide-slate-700">
                                        {expenses.map(expense => {
                                            const CategoryIcon = categories.find(c => c.name === expense.category)?.icon || WalletIcon;
                                            return (
                                            <li key={expense.id} className="p-4 flex items-start justify-between">
                                                <div className="flex items-center gap-4">
                                                    <CategoryIcon className="w-6 h-6 text-slate-500 mt-1" />
                                                    <div>
                                                        <p className="font-semibold text-slate-700 dark:text-slate-200">{expense.activity || expense.category}</p>
                                                        <div className="text-sm text-slate-500 dark:text-slate-400">
                                                            <span>{new Date(expense.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</span>
                                                            {expense.split && expense.payerId && (
                                                                <span className="ml-2 pl-2 border-l border-slate-300 dark:border-slate-600">
                                                                    Pago por: <strong>{collaboratorMap.get(expense.payerId) || '...'}</strong>
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                                <p className="font-bold text-slate-800 dark:text-slate-100 flex-shrink-0">R$ {expense.amount.toFixed(2).replace('.', ',')}</p>
                                            </li>
                                            );
                                        })}
                                </ul>
                                {expenses.length === 0 && <p className="text-center p-6 text-slate-500 dark:text-slate-400">Nenhuma despesa registrada.</p>}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};