

import React, { useState, useRef, useEffect } from 'react';
import { analyzeImage } from '../services/geminiService';
import { CameraIcon, SparklesIcon, SpinnerIcon, XCircleIcon, WifiOffIcon } from './icons';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface GeminiLensProps {
    onBack: () => void;
}

type LensState = 'camera' | 'preview' | 'loading' | 'result';

export const GeminiLens: React.FC<GeminiLensProps> = ({ onBack }) => {
    const [state, setState] = useState<LensState>('camera');
    const [stream, setStream] = useState<MediaStream | null>(null);
    const [capturedImage, setCapturedImage] = useState<string | null>(null);
    const [prompt, setPrompt] = useState('');
    const [analysisResult, setAnalysisResult] = useState('');
    const [error, setError] = useState<string | null>(null);
    const isOnline = useOnlineStatus();

    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const startCamera = async () => {
            setError(null);
            try {
                // Use 'ideal' to prefer the rear camera, allowing fallback to any camera if not available.
                const mediaStream = await navigator.mediaDevices.getUserMedia({ 
                    video: { facingMode: { ideal: 'environment' } } 
                });

                setStream(mediaStream);
                if (videoRef.current) {
                    videoRef.current.srcObject = mediaStream;
                }

            } catch (finalError) {
                console.error("Erro ao acessar a câmera:", finalError);
                let errorMessage = "Não foi possível acessar a câmera. Verifique as permissões do seu navegador.";
                if (finalError instanceof DOMException) {
                    switch (finalError.name) {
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
            }
        };


        if (state === 'camera' && isOnline) {
            startCamera();
        }

        return () => {
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
        };
    }, [state, isOnline]);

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
                stream?.getTracks().forEach(track => track.stop());
            }
        }
    };

    const handleAnalyze = async () => {
        if (!capturedImage || !prompt) return;
        setState('loading');
        setError(null);
        try {
            const result = await analyzeImage(capturedImage, prompt);
            setAnalysisResult(result);
            setState('result');
        } catch (err: any) {
            setError(err.message || "Falha ao analisar a imagem. Tente novamente.");
            setState('preview'); // Return to preview on error
        }
    };

    const handleReset = () => {
        setState('camera');
        setCapturedImage(null);
        setPrompt('');
        setAnalysisResult('');
        setError(null);
    };

    if (!isOnline) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-center bg-slate-900 text-white p-8">
                <WifiOffIcon className="w-16 h-16 text-slate-500 mb-4" />
                <h2 className="text-2xl font-bold">Funcionalidade Offline</h2>
                <p className="mt-2 text-slate-400 max-w-md">O Gemini Lens requer uma conexão com a internet para analisar imagens.</p>
                <button onClick={onBack} className="mt-6 px-6 py-2 bg-sky-600 text-white font-semibold rounded-lg shadow-md hover:bg-sky-700">
                    Voltar
                </button>
            </div>
        )
    }

    if (error && state === 'camera') {
        return (
             <div className="flex flex-col items-center justify-center h-full text-center bg-red-50 dark:bg-red-900/20 p-8">
                <XCircleIcon className="w-16 h-16 text-red-500 mb-4" />
                <h2 className="text-2xl font-bold text-red-700 dark:text-red-400">Erro de Câmera</h2>
                <p className="mt-2 text-red-600 dark:text-red-400 max-w-md">{error}</p>
                <button onClick={onBack} className="mt-6 px-6 py-2 bg-red-600 text-white font-semibold rounded-lg shadow-md hover:bg-red-700">
                    Voltar
                </button>
            </div>
        )
    }

    return (
        <div className="w-full h-full bg-black flex flex-col items-center justify-center relative p-4">
            <canvas ref={canvasRef} className="hidden" />

            {state === 'camera' && (
                <>
                    <video ref={videoRef} autoPlay playsInline className="w-full h-full object-contain rounded-lg" />
                    <div className="absolute bottom-8 z-10">
                        <button onClick={handleCapture} className="w-20 h-20 bg-white rounded-full flex items-center justify-center ring-4 ring-white/30 hover:ring-white/50 transition-all">
                            <div className="w-16 h-16 bg-white rounded-full border-4 border-black"></div>
                        </button>
                    </div>
                </>
            )}

            {(state === 'preview' || state === 'loading' || state === 'result') && (
                <div className="w-full max-w-4xl h-full flex flex-col lg:flex-row gap-4">
                    <div className="flex-1 lg:flex-[2] bg-slate-900 rounded-lg overflow-hidden relative">
                         {capturedImage && <img src={capturedImage} alt="Capturado" className="w-full h-full object-contain" />}
                         {state === 'loading' && (
                             <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center text-white">
                                 <SpinnerIcon className="w-12 h-12 animate-spin text-sky-400" />
                                 <p className="mt-4 font-semibold">Analisando imagem...</p>
                             </div>
                         )}
                    </div>
                    <div className="flex-1 bg-slate-800 rounded-lg p-4 flex flex-col">
                        {state === 'preview' && (
                            <>
                                <h2 className="text-xl font-bold text-white mb-2">O que você quer saber?</h2>
                                <p className="text-slate-400 text-sm mb-4">Pergunte sobre este marco, comida ou objeto.</p>
                                <textarea
                                    value={prompt}
                                    onChange={(e) => setPrompt(e.target.value)}
                                    placeholder="Ex: Que monumento é este? Conte-me sua história."
                                    rows={4}
                                    className="w-full p-2 bg-slate-700 rounded-md text-white border border-slate-600 focus:ring-sky-500 focus:border-sky-500"
                                />
                                {error && <p className="text-sm text-red-400 mt-2">{error}</p>}
                                <div className="mt-auto flex gap-4">
                                     <button onClick={handleReset} className="flex-1 py-3 bg-slate-600 text-white rounded-lg font-semibold hover:bg-slate-500 transition-colors">
                                        Tirar outra
                                    </button>
                                    <button onClick={handleAnalyze} disabled={!prompt} className="flex-1 py-3 bg-sky-600 text-white rounded-lg font-semibold hover:bg-sky-500 transition-colors disabled:bg-slate-500 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                                        <SparklesIcon className="w-5 h-5"/>
                                        Analisar
                                    </button>
                                </div>
                            </>
                        )}
                        {state === 'result' && (
                            <>
                                <h2 className="text-xl font-bold text-sky-400 mb-2">Análise da IA:</h2>
                                <div className="flex-1 overflow-y-auto pr-2">
                                     <p className="text-slate-300 whitespace-pre-wrap">{analysisResult}</p>
                                </div>
                                <div className="mt-auto pt-4">
                                     <button onClick={handleReset} className="w-full py-3 bg-sky-600 text-white rounded-lg font-semibold hover:bg-sky-500 transition-colors">
                                        Analisar outra imagem
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
            
            <button onClick={onBack} className="absolute top-4 left-4 z-20 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            </button>
        </div>
    );
};