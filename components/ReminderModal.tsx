import React, { useState, useEffect } from 'react';
import { BellIcon, CalendarDaysIcon, XCircleIcon, SpinnerIcon } from './icons';

interface ReminderModalProps {
    show: boolean;
    onClose: () => void;
    onSet: (dateTime: string) => void;
    isSetting: boolean;
    tripDetails: {
        destination: string;
        startDate: string;
    };
}

export const ReminderModal: React.FC<ReminderModalProps> = ({ show, onClose, onSet, isSetting, tripDetails }) => {
    const [step, setStep] = useState<'confirm' | 'set-time'>('confirm');
    const [reminderDate, setReminderDate] = useState('');
    const [reminderTime, setReminderTime] = useState('09:00');
    
    const [isRendered, setIsRendered] = useState(show);

    useEffect(() => {
        if (show) setIsRendered(true);
    }, [show]);


    useEffect(() => {
        if (tripDetails.startDate) {
            const tripStartDate = new Date(tripDetails.startDate + 'T00:00:00Z');
            const oneDayBefore = new Date(tripStartDate.getTime() - (24 * 60 * 60 * 1000));
            setReminderDate(oneDayBefore.toISOString().split('T')[0]);
        }
        if (show) {
            setStep('confirm');
        }
    }, [show, tripDetails.startDate]);

    const handleSetReminder = () => {
        if (reminderDate && reminderTime) {
            const combinedDateTime = new Date(`${reminderDate}T${reminderTime}`);
            onSet(combinedDateTime.toISOString());
        }
    };

    const onAnimationEnd = () => {
        if (!show) setIsRendered(false);
    };

    if (!isRendered) {
        return null;
    }

    return (
        <div 
            className={`fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 ${show ? 'animate-fade-in' : 'animate-fade-out'}`} 
            aria-labelledby="modal-title" 
            role="dialog" 
            aria-modal="true"
            onAnimationEnd={onAnimationEnd}
        >
            <div className={`bg-white dark:bg-slate-800 rounded-lg shadow-xl p-6 sm:p-8 w-full max-w-md m-4 transform ${show ? 'animate-scale-in' : 'animate-scale-out'}`}>
                <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                    <XCircleIcon className="w-6 h-6" />
                </button>

                <div className="text-center">
                    <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-sky-100 dark:bg-sky-900/50">
                        <BellIcon className="h-6 w-6 text-sky-600 dark:text-sky-400" />
                    </div>
                    <h3 className="mt-3 text-lg leading-6 font-medium text-slate-900 dark:text-slate-100" id="modal-title">
                        {step === 'confirm' ? `Lembrete para ${tripDetails.destination}?` : 'Quando devemos te lembrar?'}
                    </h3>
                </div>

                {step === 'confirm' && (
                    <div className="mt-5 text-center">
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            Seu roteiro está pronto! Gostaria de agendar um lembrete para sua viagem?
                        </p>
                        <div className="mt-6 flex flex-col sm:flex-row-reverse gap-3">
                            <button
                                type="button"
                                onClick={() => setStep('set-time')}
                                className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-sky-600 text-base font-medium text-white hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 sm:text-sm"
                            >
                                Sim, agendar
                            </button>
                            <button
                                type="button"
                                onClick={onClose}
                                className="w-full inline-flex justify-center rounded-md border border-slate-300 dark:border-slate-600 shadow-sm px-4 py-2 bg-white dark:bg-slate-700 text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:text-sm"
                            >
                                Não, obrigado
                            </button>
                        </div>
                    </div>
                )}

                {step === 'set-time' && (
                    <div className="mt-5 space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="reminderDate" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Data</label>
                                <input
                                    type="date"
                                    id="reminderDate"
                                    value={reminderDate}
                                    onChange={(e) => setReminderDate(e.target.value)}
                                    className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm"
                                />
                            </div>
                            <div>
                                <label htmlFor="reminderTime" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Hora</label>
                                <input
                                    type="time"
                                    id="reminderTime"
                                    value={reminderTime}
                                    onChange={(e) => setReminderTime(e.target.value)}
                                    className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm"
                                />
                            </div>
                        </div>
                        <div className="flex flex-col sm:flex-row-reverse gap-3 pt-2">
                            <button
                                type="button"
                                onClick={handleSetReminder}
                                disabled={isSetting}
                                className="w-full inline-flex justify-center items-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-sky-600 text-base font-medium text-white hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 sm:text-sm disabled:bg-slate-400"
                            >
                                {isSetting ? <SpinnerIcon className="w-5 h-5 mr-2" /> : <CalendarDaysIcon className="w-5 h-5 mr-2" />}
                                {isSetting ? 'Agendando...' : 'Agendar Lembrete'}
                            </button>
                            <button
                                type="button"
                                onClick={() => setStep('confirm')}
                                className="w-full inline-flex justify-center rounded-md border border-slate-300 dark:border-slate-600 shadow-sm px-4 py-2 bg-white dark:bg-slate-700 text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:text-sm"
                            >
                                Voltar
                            </button>
                        </div>
                    </div>
                )}
                <style>{`
                    @keyframes scale-in { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
                    @keyframes scale-out { from { transform: scale(1); opacity: 1; } to { transform: scale(0.95); opacity: 0; } }
                    @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
                    @keyframes fade-out { from { opacity: 1; } to { opacity: 0; } }
                    .animate-scale-in { animation: scale-in 0.2s ease-out forwards; }
                    .animate-scale-out { animation: scale-out 0.2s ease-in forwards; }
                    .animate-fade-in { animation: fade-in 0.2s ease-out forwards; }
                    .animate-fade-out { animation: fade-out 0.2s ease-in forwards; }
                `}</style>
            </div>
        </div>
    );
};