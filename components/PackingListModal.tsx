import React, { useState, useEffect } from 'react';
import type { PackingListCategory } from '../types';
import { BriefcaseIcon, XCircleIcon, TrashIcon, PlusIcon } from './icons';

interface PackingListModalProps {
    show: boolean;
    onClose: () => void;
    isLoading: boolean;
    packingList: PackingListCategory[];
    onToggleItem: (categoryIndex: number, itemIndex: number) => void;
    onAddItem: (categoryIndex: number, itemName: string) => void;
    onRemoveItem: (categoryIndex: number, itemIndex: number) => void;
}

export const PackingListModal: React.FC<PackingListModalProps> = ({ show, onClose, isLoading, packingList, onToggleItem, onAddItem, onRemoveItem }) => {
    const [isRendered, setIsRendered] = useState(show);
    const [newItemInputs, setNewItemInputs] = useState<{ [key: number]: string }>({});

    useEffect(() => {
        if (show) setIsRendered(true);
    }, [show]);

    const handleNewItemChange = (catIndex: number, value: string) => {
        setNewItemInputs(prev => ({ ...prev, [catIndex]: value }));
    };

    const handleAddNewItem = (catIndex: number) => {
        const itemName = newItemInputs[catIndex]?.trim();
        if (itemName) {
            onAddItem(catIndex, itemName);
            handleNewItemChange(catIndex, ''); // Clear input
        }
    };

    const onAnimationEnd = () => {
        if (!show) setIsRendered(false);
    };

    if (!isRendered) {
        return null;
    }
    
    const totalItems = packingList.reduce((acc, category) => acc + category.items.length, 0);
    const packedItems = packingList.reduce((acc, category) => acc + category.items.filter(item => item.packed).length, 0);
    const progress = totalItems > 0 ? (packedItems / totalItems) * 100 : 0;

    return (
        <div 
            className={`fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 ${show ? 'animate-fade-in' : 'animate-fade-out'}`} 
            aria-labelledby="modal-title" 
            role="dialog" 
            aria-modal="true"
            onAnimationEnd={onAnimationEnd}
        >
            <div className={`bg-white dark:bg-slate-800 rounded-lg shadow-xl p-6 sm:p-8 w-full max-w-2xl m-4 transform flex flex-col max-h-[90vh] ${show ? 'animate-scale-in' : 'animate-scale-out'}`}>
                <div className="flex-shrink-0">
                    <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                        <XCircleIcon className="w-7 h-7" />
                    </button>

                    <div className="flex items-center gap-4">
                        <div className="flex-shrink-0 mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-sky-100 dark:bg-sky-900/50 sm:mx-0">
                            <BriefcaseIcon className="h-6 w-6 text-sky-600 dark:text-sky-400" />
                        </div>
                        <div className="flex-grow">
                             <h3 className="text-lg leading-6 font-bold text-slate-900 dark:text-slate-100" id="modal-title">
                                Lista de Bagagem Sugerida
                            </h3>
                             <p className="text-sm text-slate-500 dark:text-slate-400">Marque, adicione ou remova itens conforme arruma sua mala.</p>
                        </div>
                    </div>
                </div>

                <div className="mt-5 flex-grow overflow-y-auto pr-2">
                    {isLoading ? (
                         <div className="flex flex-col items-center justify-center h-full text-center">
                            <div className="loader ease-linear rounded-full border-4 border-t-4 border-gray-200 h-12 w-12 mb-4"></div>
                            <h4 className="text-lg font-semibold text-slate-700 dark:text-slate-200">Gerando sua lista...</h4>
                            <p className="text-slate-500 dark:text-slate-400">A IA está preparando a lista de bagagem perfeita para sua viagem.</p>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {packingList.map((category, catIndex) => (
                                <div key={catIndex}>
                                    <h4 className="font-semibold text-md text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-700 pb-2 mb-3">{category.category}</h4>
                                    <div className="space-y-1">
                                        {category.items.map((item, itemIndex) => (
                                            <div key={itemIndex} className="flex items-center group p-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700/50">
                                                <label className="flex items-center flex-grow cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={item.packed}
                                                        onChange={() => onToggleItem(catIndex, itemIndex)}
                                                        className="h-5 w-5 rounded border-gray-300 text-sky-600 focus:ring-sky-500"
                                                    />
                                                    <span className={`ml-3 text-slate-700 dark:text-slate-300 ${item.packed ? 'line-through text-slate-400 dark:text-slate-500' : ''}`}>
                                                        {item.item}
                                                    </span>
                                                </label>
                                                <button
                                                    onClick={() => onRemoveItem(catIndex, itemIndex)}
                                                    className="text-slate-400 hover:text-red-500 dark:hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity p-1"
                                                    aria-label="Remover item"
                                                >
                                                    <TrashIcon className="w-4 h-4" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="mt-3 flex gap-2">
                                        <input
                                            type="text"
                                            placeholder="Adicionar item..."
                                            value={newItemInputs[catIndex] || ''}
                                            onChange={(e) => handleNewItemChange(catIndex, e.target.value)}
                                            onKeyPress={(e) => { if (e.key === 'Enter') handleAddNewItem(catIndex) }}
                                            className="flex-grow px-3 py-1.5 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm"
                                        />
                                        <button 
                                            onClick={() => handleAddNewItem(catIndex)}
                                            className="px-3 py-1.5 bg-sky-600 text-white rounded-md hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 text-sm font-semibold flex items-center gap-1"
                                            aria-label={`Adicionar item à categoria ${category.category}`}
                                        >
                                            <PlusIcon className="w-4 h-4" />
                                            <span className="hidden sm:inline">Adicionar</span>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {!isLoading && totalItems > 0 && (
                     <div className="flex-shrink-0 pt-5">
                         <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Progresso</span>
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{packedItems} / {totalItems} itens</span>
                        </div>
                        <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2.5">
                            <div className="bg-sky-600 h-2.5 rounded-full" style={{ width: `${progress}%`, transition: 'width 0.3s ease-in-out' }}></div>
                        </div>
                    </div>
                )}
                 <div className="mt-6 flex-shrink-0">
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full inline-flex justify-center rounded-md border border-slate-300 dark:border-slate-600 shadow-sm px-4 py-2 bg-white dark:bg-slate-700 text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 sm:text-sm"
                    >
                        Fechar
                    </button>
                </div>
                 <style>{`
                    @keyframes scale-in { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
                    @keyframes scale-out { from { transform: scale(1); opacity: 1; } to { transform: scale(0.95); opacity: 0; } }
                    @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
                    @keyframes fade-out { from { opacity: 1; } to { opacity: 0; } }
                    .animate-scale-in { animation: scale-in 0.2s ease-out forwards; }
                    .animate-scale-out { animation: scale-out 0.2s ease-in forwards; }
                    .animate-fade-in { animation: fade-in 0.2s ease-out forwards; }
                    .animate-fade-out { animation: fade-out 0.2s ease-in forwards; }
                    .loader {
                        border-top-color: #0ea5e9;
                        animation: spinner 1.5s linear infinite;
                    }
                    @keyframes spinner {
                        0% { transform: rotate(0deg); }
                        100% { transform: rotate(360deg); }
                    }
                `}</style>
            </div>
        </div>
    );
};