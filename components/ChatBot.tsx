import React, { useState, useRef, useEffect } from 'react';
import { startChat } from '../services/geminiService';
import type { Chat } from '@google/genai';
import type { ChatMessage, ItineraryDay } from '../types';
import { SendIcon, WifiOffIcon } from './icons';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface ChatBotProps {
    itinerary: ItineraryDay[];
}

export const ChatBot: React.FC<ChatBotProps> = ({ itinerary }) => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [chat, setChat] = useState<Chat | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const isOnline = useOnlineStatus();

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }

    useEffect(() => {
        scrollToBottom();
    }, [messages]);
    
    useEffect(()=> {
        // Reinicia o chat com o novo contexto de roteiro sempre que ele mudar.
        setChat(startChat(itinerary));
        
        const initialMessage = itinerary && itinerary.length > 0
            ? 'Olá! Analisei seu roteiro. Como posso ajudar com os detalhes da sua viagem?'
            : 'Olá! Como posso ajudar com sua viagem hoje?';

        setMessages([{
            role: 'model',
            text: initialMessage
        }]);
    },[itinerary]);

    const handleSend = async () => {
        if (input.trim() === '' || isLoading || !chat || !isOnline) return;

        const userMessage: ChatMessage = { role: 'user', text: input };
        setMessages(prev => [...prev, userMessage]);
        const messageToSend = input;
        setInput('');
        setIsLoading(true);

        try {
            // Fix: The message parameter for sendMessage should be an object with a 'message' property.
            const response = await chat.sendMessage({ message: messageToSend });
            const modelMessage: ChatMessage = { role: 'model', text: response.text };
            setMessages(prev => [...prev, modelMessage]);
        } catch (error) {
            const errorMessage: ChatMessage = { role: 'model', text: 'Desculpe, ocorreu um erro. Tente novamente.' };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="h-full flex flex-col p-4 bg-slate-50 dark:bg-slate-900">
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-4 px-4">Chat Assistente</h2>
            <div className="flex-1 overflow-y-auto space-y-4 p-4 bg-slate-100 dark:bg-slate-800 rounded-lg relative">
                {!isOnline && (
                    <div className="absolute inset-0 bg-slate-100/80 dark:bg-slate-800/80 z-10 flex flex-col items-center justify-center text-center p-4 rounded-lg">
                        <WifiOffIcon className="w-10 h-10 text-slate-400 mb-2" />
                        <p className="font-semibold text-slate-600 dark:text-slate-300">Chat indisponível offline</p>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Conecte-se à internet para conversar com o assistente.</p>
                    </div>
                )}
                {messages.map((msg, index) => (
                    <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-xs md:max-w-md lg:max-w-lg px-4 py-2 rounded-2xl ${
                            msg.role === 'user' ? 'bg-sky-500 text-white' : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 shadow-sm'
                        }`}>
                           <p className="whitespace-pre-wrap">{msg.text}</p>
                        </div>
                    </div>
                ))}
                {isLoading && (
                    <div className="flex justify-start">
                        <div className="max-w-xs px-4 py-3 rounded-2xl bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 shadow-sm flex items-center gap-2">
                           <span className="h-2 w-2 bg-sky-500 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                           <span className="h-2 w-2 bg-sky-500 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                           <span className="h-2 w-2 bg-sky-500 rounded-full animate-bounce"></span>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>
            <div className="mt-4 flex items-center">
                <input
                    type="text"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyPress={e => e.key === 'Enter' && handleSend()}
                    placeholder={isOnline ? "Pergunte sobre sua viagem..." : "Chat indisponível offline"}
                    disabled={!isOnline}
                    className="flex-1 w-full px-4 py-3 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-full shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent text-slate-800 dark:text-slate-200 disabled:opacity-50"
                />
                <button
                    onClick={handleSend}
                    disabled={isLoading || !isOnline}
                    className="ml-3 p-3 bg-sky-600 text-white rounded-full hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 disabled:bg-slate-400 dark:disabled:bg-slate-500"
                >
                    <SendIcon className="w-6 h-6" />
                </button>
            </div>
        </div>
    );
};