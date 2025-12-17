// src/hooks/useVoiceInput.tsx (FINAL, DEBUGGED VERSION)

import { useState, useRef, useCallback } from 'react';
import { 
  createClient, 
  LiveTranscriptionEvents, 
  ListenLiveClient 
} from '@deepgram/sdk';

// Get environment key and initialize Deepgram
const API_KEY = import.meta.env.VITE_DEEPGRAM_KEY;
const deepgram = createClient(API_KEY);

interface AudioProcessorNode extends ScriptProcessorNode {
    onaudioprocess: (event: AudioProcessingEvent) => void;
}

type Status = 'IDLE' | 'CONNECTING' | 'LISTENING' | 'PROCESSING' | 'ERROR';

export function useVoiceInput() {
  // --- START HOOKS BLOCK (Order Must Not Change) ---
  // 1. STATE Hooks
  const [text, setText] = useState<string>('');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [status, setStatus] = useState<Status>('IDLE');
  const [error, setError] = useState<string | null>(null);
  
  // 2. REF Hooks
  const socketRef = useRef<ListenLiveClient | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorNodeRef = useRef<AudioProcessorNode | null>(null);
  // --- END HOOKS BLOCK ---

  // Cleanup is now purely for side effects (no state manipulation)
  const cleanup = useCallback(() => {
    // 1. Close Deepgram Socket first
    if (socketRef.current) {
      socketRef.current.finish();
      socketRef.current = null;
    }

    // 2. Stop the media stream tracks (turns off mic light)
    if (sourceNodeRef.current) {
      sourceNodeRef.current.mediaStream.getTracks().forEach(track => track.stop());
      sourceNodeRef.current = null;
    }
    
    // 3. Disconnect nodes and close context
    if (processorNodeRef.current) {
        processorNodeRef.current.disconnect();
        processorNodeRef.current = null;
    }
    if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
    }
  }, []); // <--- EMPTY DEPENDENCY ARRAY IS CRITICAL HERE

  const stopRecording = useCallback(() => {
    // 1. Set States immediately
    setIsListening(false);
    
    // Only transition to processing if not already in an error state
    setStatus(prev => (prev === 'ERROR' ? 'ERROR' : 'PROCESSING'));

    // 2. Call the stateless cleanup function
    cleanup();

    // 3. Transition to IDLE after a short delay (for final results)
    setTimeout(() => {
        setStatus(prev => (prev === 'PROCESSING' ? 'IDLE' : prev));
    }, 500);

  }, [cleanup]); // Depends ONLY on cleanup

  const startRecording = useCallback(async () => {
    // 🛑 SAFETY GUARD
    if (socketRef.current) return;
    setError(null); // Clear previous errors
    
    if (!API_KEY) { 
        setError("API Key is missing. Please check .env file.");
        setStatus('ERROR');
        return; 
    }

    setIsListening(true);
    setStatus('CONNECTING');
    setText('');

    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

        const audioContext = new (window.AudioContext)();
        audioContextRef.current = audioContext;
        
        const source = audioContext.createMediaStreamSource(stream);
        sourceNodeRef.current = source;
        
        const processor: AudioProcessorNode = audioContext.createScriptProcessor(4096, 1, 1) as AudioProcessorNode;
        processorNodeRef.current = processor;

        const dgSocket = deepgram.listen.live({
            model: "nova-2",
            language: "en-US",
            smart_format: true,
            interim_results: true,
            encoding: 'linear16', 
            sample_rate: audioContext.sampleRate,
        });
        socketRef.current = dgSocket;

        processor.onaudioprocess = (e) => {
            if (dgSocket.getReadyState() === 1) {
                const input = e.inputBuffer.getChannelData(0);
                const buffer = new Int16Array(input.length);
                for (let i = 0; i < input.length; i++) {
                    buffer[i] = Math.min(1, input[i]) * 0x7FFF; 
                }
                dgSocket.send(buffer.buffer);
            }
        };

        source.connect(processor);
        processor.connect(audioContext.destination);

        // --- Deepgram Event Listeners ---
        dgSocket.addListener(LiveTranscriptionEvents.Open, () => {
          setStatus('LISTENING');
        });

        dgSocket.addListener(LiveTranscriptionEvents.Transcript, (data) => {
          const transcript = data.channel?.alternatives?.[0]?.transcript;
          if (transcript && data.is_final) {
             setText((prev) => (prev + " " + transcript).trim());
          }
        });
        
        // Handle API Errors (e.g., 401 Unauthorized, Network issues)
        dgSocket.addListener(LiveTranscriptionEvents.Error, (err) => {
          console.error("🔴 Deepgram Error:", err);
          setError(`API/Network Error: ${err.message || 'Check console for details.'}`);
          setStatus('ERROR');
          stopRecording(); // Use stopRecording to initiate clean teardown
        });

        dgSocket.addListener(LiveTranscriptionEvents.Close, () => {
          // If the socket closes and we're not in an ERROR state, 
          // ensure the final state is IDLE/PROCESSING
          setStatus(prev => (prev === 'LISTENING' || prev === 'PROCESSING') ? 'PROCESSING' : prev);
        });

    } catch (error: any) {
        // Handle Permission Denials (Microphone Access) or other setup failures
        console.error("❌ Setup Error:", error);
        if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
             setError("Microphone access denied. Please check system permissions.");
        } else {
             setError(`Setup Failed: ${error.message}`);
        }
        setStatus('ERROR');
        cleanup(); 
        setIsListening(false);
    }
  }, [cleanup, stopRecording]); // Dependencies are clean

  const toggleRecording = useCallback(() => {
    if (isListening) {
        stopRecording();
    } else {
        startRecording();
    }
  }, [isListening, startRecording, stopRecording]);


return { text, isListening, status, error, setText, toggleRecording };
}