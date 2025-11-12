

import React, { useState, useRef, useEffect } from 'react';
import { analyzeReceipt } from '../services/geminiService';
import type { ScannedExpense } from '../types';
import { CameraIcon, SparklesIcon, SpinnerIcon, XCircleIcon, ArrowLeftIcon } from './icons';

interface ReceiptScannerModalProps {
    show: boolean;
    onClose: () => void;
    onScanSuccess: (data: ScannedExpense) => void;
}

type ScannerState = 'camera' | 'preview' | 'loading' | 'error';

export const ReceiptScannerModal: React.FC<ReceiptScannerModalProps> = ({ show, onClose, onScanSuccess }) => {
    const [isRendered, setIsRendered] = useState(show);
    const [state, setState] = useState<ScannerState>('camera');
    const [stream, setStream] = useState<MediaStream | null>(null);
    const [capturedImage, setCapturedImage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (show) setIsRendered(true);
    }, [show]);

    const onAnimationEnd = () => {
        if (!show) setIsRendered(false);
    };

    const stopCamera = () => {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            setStream(null);
        }
    };

    useEffect(() => {
        const startCamera = async () => {
            stopCamera(); // Stop any existing stream
            setError(null);
            try {
                // Use 'ideal' to prefer the rear camera for scanning, allowing fallback to any camera.
                const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } });
                setStream(mediaStream);
                if (videoRef.current) {
                    videoRef.current.srcObject = mediaStream;
                }
            } catch (err) {
                console.error("Erro ao acessar a câmera:", err);
                let errorMessage = "Não foi possível acessar a câmera. Verifique as permissões do seu navegador.";
                if (err instanceof DOMException) {
                    switch (err.name) {
                        case "NotFoundError":
                        case "DevicesNotFoundError":
                            errorMessage = "Nenhuma câmera encontrada. Verifique se o dispositivo possui uma câmera e se ela está habilitada.";
                            break;
                        case "NotAllowedError":
                        case "PermissionDeniedError":
                            errorMessage = "Permissão para usar a câmera negada. Habilite o acesso nas configurações do navegador.";
                            break;
                        case "OverconstrainedError":
                             errorMessage = "Nenhuma câmera atende aos requisitos. A câmera pode estar sendo usada por outro aplicativo.";
                             break;
                    }
                }
                setError(errorMessage);
                setState('error');
            }
        };

        if (show && state === 'camera') {
            startCamera();
        }

        return () => {
            stopCamera();
        };
    }, [show, state]);

    const handleCapture = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (video && canvas) {
            const context = canvas.getContext('2d');
            if (context) {
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                context.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
                const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
                setCapturedImage(dataUrl);
                setState('preview');
                stopCamera();
            }
        }
    };

    const handleAnalyze = async () => {
        if (!capturedImage) return;
        setState('loading');
        setError(null);
        try {
            const result = await analyzeReceipt(capturedImage);
            onScanSuccess(result);
        } catch (err: any) {
            setError(err.message || "Falha ao analisar o recibo. Tente uma foto mais nítida.");
            setState('preview'); // Return to preview on error
        }
    };

    const handleReset = () => {
        setState('camera');
        setCapturedImage(null);
        setError(null);
    };

    if (!isRendered) return null;

    return (
        <div 
            className={`fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-[60] ${show ? 'animate-fade-in' : 'animate-fade-out'}`}
            onAnimationEnd={onAnimationEnd}
        >
            <div className={`bg-slate-900 rounded-lg shadow-xl w-full max-w-lg m-4 transform flex flex-col h-[90vh] max-h-[700px] text-white ${show ? 'animate-scale-in' : 'animate-scale-out'}`}>
                <div className="flex-shrink-0 p-4 flex justify-between items-center">
                    <button onClick={state === 'camera' ? onClose : handleReset} className="p-2 rounded-full hover:bg-slate-800 transition-colors">
                        {state === 'camera' ? <XCircleIcon className="w-6 h-6" /> : <ArrowLeftIcon className="w-6 h-6" />}
                    </button>
                    <h3 className="text-lg font-bold">Escanear Recibo</h3>
                    <div className="w-10"></div> {/* Spacer */}
                </div>
                
                <div className="flex-grow bg-black relative flex items-center justify-center overflow-hidden">
                    {state === 'error' && (
                        <div className="p-8 text-center">
                            <XCircleIcon className="w-12 h-12 text-red-500 mx-auto" />
                            <p className="mt-4 text-red-400">{error}</p>
                            <button onClick={onClose} className="mt-4 px-4 py-2 bg-red-600 rounded-md">Fechar</button>
                        </div>
                    )}
                    {state === 'camera' && (
                         <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                    )}
                    {(state === 'preview' || state === 'loading') && capturedImage && (
                        <img src={capturedImage} alt="Recibo capturado" className="max-w-full max-h-full object-contain" />
                    )}
                    {state === 'loading' && (
                         <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center">
                             <SpinnerIcon className="w-12 h-12 animate-spin text-sky-400" />
                             <p className="mt-4 font-semibold">Analisando com IA...</p>
                         </div>
                    )}
                </div>
                
                <div className="flex-shrink-0 p-4 flex flex-col items-center justify-center gap-4">
                     {error && state === 'preview' && <p className="text-sm text-red-400 text-center">{error}</p>}
                    {state === 'camera' && (
                        <>
                            <canvas ref={canvasRef} className="hidden" />
                            <button onClick={handleCapture} className="w-16 h-16 bg-white rounded-full flex items-center justify-center ring-4 ring-white/30 hover:ring-white/50 transition-all" aria-label="Tirar Foto">
                                <div className="w-14 h-14 bg-white rounded-full border-4 border-slate-900"></div>
                            </button>
                        </>
                    )}
                     {state === 'preview' && (
                        <div className="w-full flex gap-4">
                            <button onClick={handleReset} className="flex-1 py-3 bg-slate-600 text-white rounded-lg font-semibold hover:bg-slate-500 transition-colors">
                                Tirar Outra
                            </button>
                            <button onClick={handleAnalyze} className="flex-1 py-3 bg-sky-600 text-white rounded-lg font-semibold hover:bg-sky-500 transition-colors flex items-center justify-center gap-2">
                                <SparklesIcon className="w-5 h-5"/>
                                Analisar
                            </button>
                        </div>
                    )}
                </div>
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
            `}</style>
        </div>
    );
};
