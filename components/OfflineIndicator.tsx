import React from 'react';
import { WifiOffIcon } from './icons';

export const OfflineIndicator: React.FC = () => {
    return (
        <div className="fixed bottom-0 left-16 right-0 bg-yellow-500 text-yellow-900 p-2 text-center text-sm font-semibold z-50 flex items-center justify-center gap-2">
            <WifiOffIcon className="w-5 h-5" />
            <span>Você está offline. Algumas funcionalidades podem estar limitadas.</span>
        </div>
    );
};
