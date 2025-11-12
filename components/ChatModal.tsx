import React, { useState, useEffect } from 'react';
import { ChatBot } from './ChatBot';
import type { ItineraryDay } from '../types';
import { XCircleIcon } from './icons';

interface ChatModalProps {
    show: boolean;
    onClose: () => void;
    itinerary: ItineraryDay[];
}

export const ChatModal: React.FC<ChatModalProps> = ({ show, onClose, itinerary }) => {
    const [isRendered, setIsRendered] = useState(show);

    useEffect(() => {
        if (show) setIsRendered(true);
    }, [show]);

    const onAnimationEnd = () => {
        if (!show) setIsRendered(false);
    };

    if (!isRendered) {
        return null;
    }

    return (
        <div
            className={`fixed inset-0 bg-black bg-opacity-50 z-50 lg:hidden ${show ? 'animate-fade-in' : 'animate-fade-out'}`}
            onAnimationEnd={onAnimationEnd}
            onClick={onClose}
        >
            <div
                className={`fixed bottom-0 left-0 right-0 bg-slate-50 dark:bg-slate-900 rounded-t-2xl shadow-xl h-[85%] transform ${show ? 'animate-slide-in' : 'animate-slide-out'}`}
                onClick={(e) => e.stopPropagation()}
            >
                <button onClick={onClose} className="absolute top-4 right-4 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 z-10">
                    <XCircleIcon className="w-7 h-7" />
                </button>
                <div className="h-full pt-4">
                    <ChatBot itinerary={itinerary} />
                </div>
            </div>
             <style>{`
                @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
                @keyframes fade-out { from { opacity: 1; } to { opacity: 0; } }
                @keyframes slide-in { from { transform: translateY(100%); } to { transform: translateY(0); } }
                @keyframes slide-out { from { transform: translateY(0); } to { transform: translateY(100%); } }
                .animate-fade-in { animation: fade-in 0.3s ease-out forwards; }
                .animate-fade-out { animation: fade-out 0.3s ease-in forwards; }
                .animate-slide-in { animation: slide-in 0.3s ease-out forwards; }
                .animate-slide-out { animation: slide-out 0.3s ease-in forwards; }
            `}</style>
        </div>
    );
};