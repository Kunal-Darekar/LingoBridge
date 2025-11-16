'use client';

import { useState, useRef, useEffect } from 'react';

interface VoiceChatProps {
  onTranscription: (text: string, language: string) => void;
  targetLanguage: string;
  className?: string;
}

export default function VoiceChat({ onTranscription, targetLanguage, className = '' }: VoiceChatProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  
  const recognitionRef = useRef<any>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);

  useEffect(() => {
    // Check if browser supports Web Speech API
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = getLanguageCode(targetLanguage);
        
        recognition.onresult = (event: any) => {
          let finalTranscript = '';
          let interimTranscript = '';
          
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcriptText = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += transcriptText + ' ';
            } else {
              interimTranscript += transcriptText;
            }
          }
          
          setTranscript(finalTranscript || interimTranscript);
          
          if (finalTranscript) {
            onTranscription(finalTranscript.trim(), targetLanguage);
            setTranscript('');
          }
        };
        
        recognition.onerror = (event: any) => {
          console.error('Speech recognition error:', event.error);
          setError(`Error: ${event.error}`);
          setIsListening(false);
          setIsRecording(false);
        };
        
        recognition.onend = () => {
          if (isRecording) {
            // Restart if still recording
            try {
              recognition.start();
            } catch (e) {
              console.error('Failed to restart recognition:', e);
            }
          } else {
            setIsListening(false);
          }
        };
        
        recognitionRef.current = recognition;
      }
      
      // Text-to-speech
      if (window.speechSynthesis) {
        synthRef.current = window.speechSynthesis;
      }
    }
    
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          // Ignore
        }
      }
      if (synthRef.current) {
        synthRef.current.cancel();
      }
    };
  }, [targetLanguage, isRecording, onTranscription]);

  const getLanguageCode = (lang: string): string => {
    const langMap: Record<string, string> = {
      'en': 'en-US',
      'es': 'es-ES',
      'fr': 'fr-FR',
      'de': 'de-DE',
      'hi': 'hi-IN',
      'ja': 'ja-JP',
      'pt': 'pt-BR',
      'ru': 'ru-RU',
      'zh': 'zh-CN',
      'ar': 'ar-SA',
    };
    return langMap[lang] || 'en-US';
  };

  const startRecording = () => {
    setError(null);
    
    if (!recognitionRef.current) {
      setError('Speech recognition not supported in this browser');
      return;
    }
    
    try {
      recognitionRef.current.lang = getLanguageCode(targetLanguage);
      recognitionRef.current.start();
      setIsRecording(true);
      setIsListening(true);
    } catch (error) {
      console.error('Failed to start recording:', error);
      setError('Failed to start recording');
    }
  };

  const stopRecording = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
        setIsRecording(false);
        setIsListening(false);
      } catch (error) {
        console.error('Failed to stop recording:', error);
      }
    }
  };

  const speakText = async (text: string, language: string) => {
    if (!synthRef.current) {
      setError('Text-to-speech not supported');
      return;
    }
    
    // Cancel any ongoing speech
    synthRef.current.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = getLanguageCode(language);
    utterance.rate = 0.95;
    utterance.pitch = 1.0;
    
    // Find appropriate voice for language
    const voices = synthRef.current.getVoices();
    const languageVoice = voices.find(voice => voice.lang.startsWith(language));
    if (languageVoice) {
      utterance.voice = languageVoice;
    }
    
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => {
      setIsSpeaking(false);
      setError('Speech synthesis failed');
    };
    
    synthRef.current.speak(utterance);
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {/* Voice Input Button */}
      <button
        onClick={toggleRecording}
        disabled={!recognitionRef.current}
        className={`relative p-3 rounded-xl transition-all duration-300 flex items-center justify-center ${
          isRecording
            ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/50 animate-pulse'
            : 'bg-gradient-to-br from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600 text-white shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed'
        }`}
        title={isRecording ? 'Stop recording' : 'Start voice input'}
      >
        {isRecording ? (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
          </svg>
        ) : (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
          </svg>
        )}
        
        {/* Recording indicator */}
        {isRecording && (
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-400 rounded-full animate-ping" />
        )}
      </button>
      
      {/* Live transcript bubble */}
      {transcript && (
        <div className="absolute bottom-full left-0 mb-2 px-4 py-2 bg-purple-600 text-white text-sm rounded-lg shadow-lg max-w-xs animate-fadeIn">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
            <span>{transcript}</span>
          </div>
        </div>
      )}
      
      {/* Error display */}
      {error && (
        <div className="absolute bottom-full left-0 mb-2 px-3 py-2 bg-red-500 text-white text-xs rounded-lg shadow-lg animate-fadeIn">
          {error}
        </div>
      )}
      
      {/* Status indicator */}
      {isListening && !transcript && (
        <span className="text-xs text-gray-500 flex items-center gap-1">
          <span className="w-2 h-2 bg-purple-500 rounded-full animate-pulse" />
          Listening...
        </span>
      )}
    </div>
  );
}

// Hook for text-to-speech in messages
export function useTextToSpeech() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  
  useEffect(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      synthRef.current = window.speechSynthesis;
    }
  }, []);
  
  const speak = (text: string, language: string) => {
    if (!synthRef.current) return;
    
    synthRef.current.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    const langMap: Record<string, string> = {
      'en': 'en-US', 'es': 'es-ES', 'fr': 'fr-FR', 'de': 'de-DE',
      'hi': 'hi-IN', 'ja': 'ja-JP', 'pt': 'pt-BR', 'ru': 'ru-RU',
      'zh': 'zh-CN', 'ar': 'ar-SA',
    };
    utterance.lang = langMap[language] || 'en-US';
    utterance.rate = 0.95;
    
    const voices = synthRef.current.getVoices();
    const voice = voices.find(v => v.lang.startsWith(language));
    if (voice) utterance.voice = voice;
    
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    
    synthRef.current.speak(utterance);
  };
  
  const stop = () => {
    if (synthRef.current) {
      synthRef.current.cancel();
      setIsSpeaking(false);
    }
  };
  
  return { speak, stop, isSpeaking };
}
