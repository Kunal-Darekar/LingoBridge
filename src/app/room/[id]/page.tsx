'use client';

import { useState, useEffect, use } from 'react';
import { Message } from '@/types';
import { translateText, SUPPORTED_LANGUAGES, getLanguageName } from '@/lib/lingo-service';
import ChatComponent from '@/components/ChatComponent';
import CollaborativeEditor from '@/components/CollaborativeEditor';
import QualityAnalyzer from '@/components/QualityAnalyzer';
import SettingsModal from '@/components/SettingsModal';
import AdminPanel from '@/components/AdminPanel';
import { SessionManager } from '@/lib/session-manager';

interface RoomPageProps {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    name?: string;
  }>;
}

export default function RoomPage({ params, searchParams }: RoomPageProps) {
  const resolvedParams = use(params);
  const resolvedSearchParams = use(searchParams);
  const roomId = resolvedParams.id;
  const roomName = resolvedSearchParams.name || 'Untitled Room';
  
  const [username, setUsername] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('en');
  const [messages, setMessages] = useState<Message[]>([]);
  const [activeTab, setActiveTab] = useState<'chat' | 'editor' | 'quality'>('chat');
  const [showSettings, setShowSettings] = useState(false);
  const [broadcastChannel, setBroadcastChannel] = useState<BroadcastChannel | null>(null);

  // Load user data and setup real-time messaging
  useEffect(() => {
    // Try to restore session first
    const session = SessionManager.loadSession();
    if (session && session.roomId === roomId) {
      console.log('✅ Restoring session...');
      setUsername(session.username || 'Guest');
      setPreferredLanguage(session.preferredLanguage || 'en');
      if (session.messages) {
        setMessages(session.messages.map(m => ({ ...m, timestamp: new Date(m.timestamp) })));
      }
    } else {
      const storedUsername = sessionStorage.getItem('username') || 'Guest';
      const storedLang = sessionStorage.getItem('preferredLanguage') || 'en';
      setUsername(storedUsername);
      setPreferredLanguage(storedLang);
    }

    // Load existing messages from this room
    const roomKey = `room_${roomId}_messages`;
    const savedMessages = localStorage.getItem(roomKey);
    if (savedMessages) {
      try {
        const parsed = JSON.parse(savedMessages);
        console.log(`[Load Messages] Found ${parsed.length} messages in localStorage`);
        
        // Filter out old messages that don't have proper translation structure
        const validMessages = parsed.filter((msg: any) => {
          const hasTranslations = msg.translations && typeof msg.translations === 'object';
          const isRecent = Date.now() - new Date(msg.timestamp).getTime() < 60000;
          if (!hasTranslations && !isRecent) {
            console.log(`[Load Messages] Filtering out old message without translations: ${msg.id}`);
          }
          return hasTranslations || isRecent;
        });
        
        console.log(`[Load Messages] Loaded ${validMessages.length} valid messages`);
        validMessages.forEach((msg: any) => {
          if (msg.translations) {
            console.log(`[Load Messages] Message ${msg.id} has translations for:`, Object.keys(msg.translations));
          }
        });
        
        setMessages(validMessages.map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp)
        })));
        
        // Save cleaned messages back
        if (validMessages.length !== parsed.length) {
          localStorage.setItem(roomKey, JSON.stringify(validMessages));
          console.log(`[Load Messages] Cleaned up ${parsed.length - validMessages.length} old messages`);
        }
      } catch (e) {
        console.error('[Load Messages] Failed to load messages:', e);
      }
    } else {
      console.log(`[Load Messages] No saved messages found for room ${roomId}`);
    }

    // Create BroadcastChannel for instant cross-tab communication
    const channel = new BroadcastChannel(`room_${roomId}`);
    setBroadcastChannel(channel);

    // Listen for messages from other tabs/windows
    channel.onmessage = (event) => {
      const { type, message: newMessage } = event.data;
      
      if (type === 'NEW_MESSAGE') {
        setMessages(prev => {
          // Avoid duplicates by checking message ID
          if (prev.some(m => m.id === newMessage.id)) {
            return prev;
          }
          
          // Add new message with proper date parsing
          const updated = [...prev, {
            ...newMessage,
            timestamp: new Date(newMessage.timestamp)
          }];
          
          // Save to localStorage
          localStorage.setItem(roomKey, JSON.stringify(updated));
          return updated;
        });
      } else if (type === 'UPDATE_MESSAGE') {
        setMessages(prev => {
          // Update existing message (translations added)
          const updated = prev.map(m => 
            m.id === newMessage.id ? {
              ...newMessage,
              timestamp: new Date(newMessage.timestamp)
            } : m
          );
          
          // Save to localStorage
          localStorage.setItem(roomKey, JSON.stringify(updated));
          return updated;
        });
      } else if (type === 'LANGUAGE_CHANGE') {
        // Another user changed language - we might want to re-render
        console.log('User language changed:', newMessage);
      }
    };

    // Cleanup
    return () => {
      channel.close();
    };
  }, [roomId]);

  // Enhanced language detection based on character sets and patterns
  const detectLanguage = (text: string): string => {
    const trimmed = text.trim();
    const lowerText = trimmed.toLowerCase();
    
    // Priority 1: Non-Latin scripts (most distinctive)
    
    // Chinese detection (CJK Unified Ideographs)
    if (/[\u4e00-\u9fff]/.test(trimmed)) {
      return 'zh';
    }
    
    // Japanese detection (Hiragana, Katakana)
    if (/[\u3040-\u309f\u30a0-\u30ff]/.test(trimmed)) {
      return 'ja';
    }
    
    // Korean detection (Hangul)
    if (/[\uac00-\ud7af]/.test(trimmed)) {
      return 'ko';
    }
    
    // Arabic detection (Arabic script + Arabic presentation forms)
    if (/[\u0600-\u06ff\u0750-\u077f\ufb50-\ufdff\ufe70-\ufeff]/.test(trimmed)) {
      return 'ar';
    }
    
    // Hindi detection (Devanagari script)
    if (/[\u0900-\u097f]/.test(trimmed)) {
      return 'hi';
    }
    
    // Russian detection (Cyrillic)
    if (/[\u0400-\u04ff]/.test(trimmed)) {
      return 'ru';
    }
    
    // Priority 2: Latin scripts with distinctive characters
    
    // French detection (French accents and common words)
    if (/[àâäéèêëïîôùûüÿç]/.test(trimmed) || 
        /\b(je|tu|il|elle|nous|vous|ils|elles|le|la|les|un|une|des|de|du|au|est|sont|être|avoir|bonjour|merci|oui|non|comment|où|quoi|pourquoi|français|avec|pour|dans|sur|sous|mais|ou|et|donc|car)\b/.test(lowerText)) {
      return 'fr';
    }
    
    // German detection (German umlauts and common words)
    if (/[äöüßÄÖÜ]/.test(trimmed) || 
        /\b(ich|du|er|sie|wir|ihr|der|die|das|ein|eine|und|oder|aber|nicht|ist|sind|haben|sein|werden|guten|danke|bitte|ja|nein|wie|was|wo|wann|warum|deutsch|mit|von|zu|auf|für|über|unter)\b/.test(lowerText)) {
      return 'de';
    }
    
    // Portuguese detection (Portuguese accents and common words)
    if (/[ãõáàâéêíóôõúüçÃÕ]/.test(trimmed) || 
        /\b(eu|tu|ele|ela|nós|vós|eles|elas|o|a|os|as|um|uma|de|do|da|no|na|é|são|está|estão|ser|estar|ter|olá|obrigado|obrigada|sim|não|como|onde|quando|por que|português|com|para|em|por|sobre)\b/.test(lowerText)) {
      return 'pt';
    }
    
    // Spanish detection (Spanish accents and common words)
    if (/[áéíóúüñ¿¡]/.test(trimmed) || 
        /\b(yo|tú|él|ella|nosotros|vosotros|ellos|ellas|el|la|los|las|un|una|y|o|pero|no|es|son|estar|ser|tener|hola|buenos|días|gracias|por favor|sí|cómo|qué|dónde|cuándo|por qué|español|con|para|en|de|sobre)\b/.test(lowerText)) {
      return 'es';
    }
    
    // Priority 3: English detection (common English words and patterns)
    // More comprehensive word list for better accuracy
    if (/\b(i|you|he|she|we|they|it|me|him|her|us|them|am|is|are|was|were|be|been|being|have|has|had|do|does|did|will|would|could|should|can|may|might|the|a|an|this|that|these|those|my|your|his|her|its|our|their|hello|hi|hey|how|what|where|when|why|who|which|yes|no|not|and|or|but|if|so|because|for|with|about|from|to|in|on|at|by|thank|thanks|please|sorry)\b/.test(lowerText)) {
      return 'en';
    }
    
    // Priority 4: Fallback for short/ambiguous text
    // Default to English for neutral/unclear text
    return 'en';
  };

  const handleSendMessage = async (text: string) => {
    if (!text.trim()) return;

    const messageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const roomKey = `room_${roomId}_messages`;

    // Auto-detect source language from the text content
    const detectedSourceLang = detectLanguage(text);
    console.log(`[Language Detection] ${detectedSourceLang.toUpperCase()}: "${text.substring(0, 30)}..."`);

    // Create base message with original text
    const message: Message = {
      id: messageId,
      author: username,
      originalText: text,
      sourceLang: detectedSourceLang, // Auto-detected from text
      targetLang: detectedSourceLang,
      timestamp: new Date(),
      translatedText: undefined, // No translation yet
    };

    // Add to local state immediately for instant feedback
    setMessages(prev => {
      const updated = [...prev, message];
      // Save to localStorage with updated state
      localStorage.setItem(roomKey, JSON.stringify(updated));
      return updated;
    });
    
    // Broadcast to other tabs/windows INSTANTLY
    if (broadcastChannel) {
      broadcastChannel.postMessage({
        type: 'NEW_MESSAGE',
        message: message
      });
    }

    // Translate for ALL supported languages in background
    // This allows each user to see message in their preferred language
    try {
      const translationPromises = SUPPORTED_LANGUAGES.map(async (langObj) => {
        // For source language, just return the original text
        if (langObj.code === detectedSourceLang) {
          return {
            lang: langObj.code,
            translation: text, // Original text for source language
            provider: 'original',
            quality: 1.0,
          };
        }
        
        try {
          const result = await translateText({
            text,
            sourceLang: detectedSourceLang,
            targetLang: langObj.code,
          });
          
          return {
            lang: langObj.code,
            translation: result.translated,
            provider: result.provider || 'lingo.dev',
            quality: result.quality || 0.95,
          };
        } catch (err) {
          console.error(`[Translation Error] ${langObj.code}:`, err);
          // Return original text as fallback instead of null
          return {
            lang: langObj.code,
            translation: text, // Fallback to original text
            provider: 'fallback',
            quality: 0.0,
          };
        }
      });

      const translations = await Promise.all(translationPromises);
      const translationMap: Record<string, any> = {};
      
      // Ensure ALL languages are in the map (no nulls)
      translations.forEach(t => {
        if (t && t.lang) {
          translationMap[t.lang] = {
            text: t.translation,
            provider: t.provider,
            quality: t.quality,
          };
        }
      });
      
      console.log(`[Translation] Completed for ${Object.keys(translationMap).length}/${SUPPORTED_LANGUAGES.length} languages`);

      // Update message with all translations
      const updatedMessage: Message = {
        ...message,
        translations: translationMap, // Store all translations
      };

      // Update state - use callback to get latest state
      setMessages(prev => {
        const updated = prev.map(m => m.id === messageId ? updatedMessage : m);
        // Also update localStorage with the updated state
        localStorage.setItem(roomKey, JSON.stringify(updated));
        return updated;
      });

      // Broadcast update
      if (broadcastChannel) {
        broadcastChannel.postMessage({
          type: 'UPDATE_MESSAGE',
          message: updatedMessage
        });
      }
    } catch (error) {
      console.error('Translation batch failed:', error);
    }
  };

  const handleLanguageChange = (lang: string) => {
    setPreferredLanguage(lang);
    sessionStorage.setItem('preferredLanguage', lang);
  };

  const copyRoomCode = () => {
    navigator.clipboard.writeText(roomId);
    alert('Room code copied! Share it with others.');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-lg border-b border-gray-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-blue-600 rounded-xl flex items-center justify-center shadow-md">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
                </svg>
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-900">LingoBridge</h1>
                <p className="text-xs text-gray-600">{roomName}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={copyRoomCode}
                className="px-3 py-2 bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 text-sm font-medium border border-purple-200 flex items-center gap-2 transition-all"
                title="Copy room code"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                <span className="font-mono">{roomId}</span>
              </button>
              
              <div className="relative">
                <button
                  onClick={() => {
                    const { ChatExporter } = require('@/lib/chat-exporter');
                    ChatExporter.exportChat(messages, 'html', roomName);
                  }}
                  className="px-3 py-2 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 text-sm font-medium border border-green-200 flex items-center gap-2 transition-all"
                  title="Export chat history"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  <span className="hidden sm:inline">Export</span>
                </button>
              </div>
              
              <span className="text-sm text-gray-600 hidden md:flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                {username} • {getLanguageName(preferredLanguage)}
              </span>
              <button
                onClick={() => setShowSettings(true)}
                className="px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm font-medium transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Settings
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* Tab Navigation */}
        <div className="flex gap-2 mb-6 border-b border-gray-200 bg-white rounded-t-xl">
          <button
            onClick={() => setActiveTab('chat')}
            className={`px-6 py-3 font-medium transition-all flex items-center gap-2 ${
              activeTab === 'chat'
                ? 'border-b-2 border-indigo-600 text-indigo-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            Chat Room
          </button>
          <button
            onClick={() => setActiveTab('editor')}
            className={`px-6 py-3 font-medium transition-all flex items-center gap-2 ${
              activeTab === 'editor'
                ? 'border-b-2 border-indigo-600 text-indigo-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Collaborative Editor
          </button>
          <button
            onClick={() => setActiveTab('quality')}
            className={`px-6 py-3 font-medium transition-all flex items-center gap-2 ${
              activeTab === 'quality'
                ? 'border-b-2 border-indigo-600 text-indigo-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            Quality Analyzer
          </button>
        </div>

        {/* Tab Content */}
        <div className="bg-white rounded-xl shadow-md">
          {activeTab === 'chat' && (
            <ChatComponent
              messages={messages}
              username={username}
              preferredLanguage={preferredLanguage}
              onSendMessage={handleSendMessage}
              roomId={roomId}
            />
          )}

          {activeTab === 'editor' && (
            <CollaborativeEditor
              roomId={roomId}
              username={username}
              preferredLanguage={preferredLanguage}
            />
          )}

          {activeTab === 'quality' && (
            <QualityAnalyzer />
          )}
        </div>
      </main>

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal
          username={username}
          preferredLanguage={preferredLanguage}
          onLanguageChange={handleLanguageChange}
          onClose={() => setShowSettings(false)}
          roomId={roomId}
        />
      )}

      {/* Admin Panel - Floating Button */}
      <AdminPanel roomId={roomId} />
    </div>
  );
}
