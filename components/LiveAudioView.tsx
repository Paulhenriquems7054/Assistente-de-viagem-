import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, LiveSession, LiveServerMessage, Modality, Blob } from '@google/genai';
import { MicIcon, MicOffIcon, ArrowLeftIcon, AudioWaveIcon, WifiOffIcon } from './icons';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

// --- AUDIO HELPER FUNCTIONS ---

function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

function createBlob(data: Float32Array): Blob {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: 'audio/pcm;rate=16000',
  };
}

// --- COMPONENT ---

type Status = 'idle' | 'connecting' | 'listening' | 'speaking' | 'error';
type TranscriptionPart = { speaker: 'user' | 'model'; text: string; isFinal: boolean };

export const LiveAudioView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const [status, setStatus] = useState<Status>('idle');
    const [transcript, setTranscript] = useState<TranscriptionPart[]>([]);
    const [error, setError] = useState<string | null>(null);
    const isOnline = useOnlineStatus();

    const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
    const outputSourcesRef = useRef(new Set<AudioBufferSourceNode>());
    const nextStartTimeRef = useRef(0);

    const stopConversation = async () => {
        setStatus('idle');
        if (sessionPromiseRef.current) {
            sessionPromiseRef.current.then(session => session.close());
            sessionPromiseRef.current = null;
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (scriptProcessorRef.current) {
            scriptProcessorRef.current.disconnect();
            scriptProcessorRef.current = null;
        }
         if (sourceNodeRef.current) {
            sourceNodeRef.current.disconnect();
            sourceNodeRef.current = null;
        }
        if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
            await inputAudioContextRef.current.close();
        }
        if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
             outputSourcesRef.current.forEach(source => source.stop());
             outputSourcesRef.current.clear();
             await outputAudioContextRef.current.close();
        }
    };

    useEffect(() => {
        return () => {
            stopConversation();
        };
    }, []);

    const startConversation = async () => {
        setStatus('connecting');
        setError(null);
        setTranscript([]);

        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
            inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            nextStartTimeRef.current = 0;

            sessionPromiseRef.current = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                callbacks: {
                    onopen: async () => {
                        setStatus('listening');
                        streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
                        sourceNodeRef.current = inputAudioContextRef.current!.createMediaStreamSource(streamRef.current);
                        scriptProcessorRef.current = inputAudioContextRef.current!.createScriptProcessor(4096, 1, 1);
                        
                        scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const pcmBlob = createBlob(inputData);
                            sessionPromiseRef.current?.then((session) => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        };
                        
                        sourceNodeRef.current.connect(scriptProcessorRef.current);
                        scriptProcessorRef.current.connect(inputAudioContextRef.current!.destination);
                    },
                    onmessage: async (message: LiveServerMessage) => {
                        // Handle transcription
                        if (message.serverContent?.inputTranscription) {
                            const { text, isFinal } = message.serverContent.inputTranscription;
                            setTranscript(prev => {
                                const last = prev[prev.length - 1];
                                if (last?.speaker === 'user' && !last.isFinal) {
                                    const newLast = { ...last, text: last.text + text, isFinal };
                                    return [...prev.slice(0, -1), newLast];
                                }
                                return [...prev, { speaker: 'user', text, isFinal }];
                            });
                        }
                        if (message.serverContent?.outputTranscription) {
                            setStatus('speaking');
                            const { text, isFinal } = message.serverContent.outputTranscription;
                            setTranscript(prev => {
                                const last = prev[prev.length - 1];
                                if (last?.speaker === 'model' && !last.isFinal) {
                                    const newLast = { ...last, text: last.text + text, isFinal };
                                    return [...prev.slice(0, -1), newLast];
                                }
                                return [...prev, { speaker: 'model', text, isFinal }];
                            });
                        }
                        if (message.serverContent?.turnComplete) {
                           setStatus('listening');
                        }
                        
                        // Handle audio playback
                        const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                        if (base64Audio && outputAudioContextRef.current) {
                            const outputCtx = outputAudioContextRef.current;
                            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
                            const audioBuffer = await decodeAudioData(decode(base64Audio), outputCtx, 24000, 1);
                            const source = outputCtx.createBufferSource();
                            source.buffer = audioBuffer;
                            source.connect(outputCtx.destination);
                            
                            source.addEventListener('ended', () => {
                                outputSourcesRef.current.delete(source);
                                if (outputSourcesRef.current.size === 0) {
                                    setStatus('listening');
                                }
                            });
                            
                            source.start(nextStartTimeRef.current);
                            nextStartTimeRef.current += audioBuffer.duration;
                            outputSourcesRef.current.add(source);
                        }
                    },
                    onerror: (e: ErrorEvent) => {
                        console.error('Live API Error:', e);
                        setError("Ocorreu um erro na conexão. Por favor, tente novamente.");
                        stopConversation();
                    },
                    onclose: (e: CloseEvent) => {
                       console.log("Sessão fechada.");
                    },
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
                    inputAudioTranscription: {},
                    outputAudioTranscription: {},
                },
            });

        } catch (err) {
            console.error("Falha ao iniciar a conversa:", err);
            setError("Não foi possível iniciar a conversa. Verifique as permissões do microfone.");
            setStatus('error');
        }
    };

    if (!isOnline) {
        return (
            <div className="w-full h-full bg-slate-900 flex flex-col items-center justify-center text-center p-8 text-white">
                <WifiOffIcon className="w-16 h-16 text-slate-500 mb-4" />
                <h2 className="text-2xl font-bold">Funcionalidade Offline</h2>
                <p className="mt-2 text-slate-400 max-w-md">A conversa por voz requer uma conexão com a internet.</p>
                <button onClick={onBack} className="mt-6 px-6 py-2 bg-sky-600 font-semibold rounded-lg shadow-md hover:bg-sky-700">
                    Voltar
                </button>
            </div>
        );
    }

    const statusMap = {
        idle: { text: "Toque para iniciar a conversa", color: "text-slate-400" },
        connecting: { text: "Conectando...", color: "text-yellow-400" },
        listening: { text: "Ouvindo...", color: "text-green-400" },
        speaking: { text: "Falando...", color: "text-sky-400" },
        error: { text: "Erro na conexão", color: "text-red-400" },
    };

    return (
        <div className="w-full h-full bg-slate-900 flex flex-col items-center justify-between p-4 relative text-white">
            <header className="w-full flex justify-between items-center absolute top-0 left-0 p-4">
                 <button onClick={onBack} className="p-2 rounded-full hover:bg-slate-800 transition-colors">
                    <ArrowLeftIcon className="w-6 h-6" />
                </button>
                <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${statusMap[status].color.replace('text', 'bg')}`}></div>
                    <span className={`font-medium ${statusMap[status].color}`}>{statusMap[status].text}</span>
                </div>
            </header>
            
            <main className="w-full max-w-3xl flex-1 flex flex-col justify-end pt-20 pb-40">
                <div className="overflow-y-auto pr-4 space-y-4">
                    {transcript.map((part, index) => (
                        <div key={index} className={`flex ${part.speaker === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-xs md:max-w-md lg:max-w-lg px-4 py-2 rounded-2xl ${
                                part.speaker === 'user' ? 'bg-sky-600' : 'bg-slate-700'
                            }`}>
                               <p>{part.text}</p>
                            </div>
                        </div>
                    ))}
                     {(status === 'speaking' || status === 'listening') && (
                        <div className="flex justify-start">
                            <AudioWaveIcon className={`w-16 h-8 ${statusMap[status].color}`} />
                        </div>
                     )}
                </div>
            </main>

            <footer className="absolute bottom-8 z-10">
                <button
                    onClick={status === 'idle' || status === 'error' ? startConversation : stopConversation}
                    className={`w-20 h-20 rounded-full flex items-center justify-center ring-4 transition-all ${
                        status === 'idle' || status === 'error'
                            ? 'bg-sky-600 ring-sky-600/30 hover:bg-sky-500'
                            : 'bg-red-600 ring-red-600/30 hover:bg-red-500'
                    }`}
                >
                    {status === 'idle' || status === 'error' || status === 'connecting'
                        ? <MicIcon className="w-10 h-10" />
                        : <MicOffIcon className="w-10 h-10" />
                    }
                </button>
            </footer>
            {error && <p className="absolute bottom-32 text-red-400 text-sm">{error}</p>}
        </div>
    );
};