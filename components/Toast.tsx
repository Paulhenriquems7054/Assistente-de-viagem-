import React, { useEffect, useState } from 'react';
import { CheckCircleIcon } from './icons';

interface ToastProps {
    message: string;
    onDone: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, onDone }) => {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        // Animação de entrada
        setVisible(true);

        const timer = setTimeout(() => {
            // Animação de saída
            setVisible(false);
            // Informa ao componente pai para removê-lo após a animação
            setTimeout(onDone, 500); // A duração deve corresponder à transição
        }, 3000); // O toast fica visível por 3 segundos

        return () => clearTimeout(timer);
    }, [onDone]);

    return (
        <div
            className={`fixed top-5 right-5 z-[100] transition-all duration-500 ease-in-out ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-5'}`}
        >
            <div className="flex items-center gap-3 bg-white dark:bg-slate-800 p-4 rounded-lg shadow-2xl border border-slate-200 dark:border-slate-600">
                <CheckCircleIcon className="w-6 h-6 text-green-500" />
                <span className="font-medium text-slate-800 dark:text-slate-100">{message}</span>
            </div>
        </div>
    );
};
