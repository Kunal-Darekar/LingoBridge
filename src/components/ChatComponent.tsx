'use client';

import { useState, useEffect, useRef } from 'react';
import { Message, MessageReaction, TypingIndicator } from '@/types';
import { getLanguageName } from '@/lib/lingo-service';

interface ChatComponentProps {
  messages: Message[];
  username: string;
  preferredLanguage: string;
  onSendMessage: (text: string) => void;
  roomId: string;
}

const REACTION_EMOJIS = ['👍', '❤️', '😂', '🎉', '🔥', '👏'];

export default function ChatComponent({
  messages,
  username,
  preferredLanguage,
  onSendMessage,
  roomId,
}: ChatComponentProps) {
  const [inputText, setInputText] = useState('');
  const [showOriginal, setShowOriginal] = useState(false);
  const [typingUsers, setTypingUsers] = useState<TypingIndicator[]>([]);
  const [showReactions, setShowReactions] = useState<string | null>(null);
  const [translationPreview, setTranslationPreview] = useState<string>('');
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [showReactionPicker, setShowReactionPicker] = useState<string | null>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const previewTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Setup typing indicator listener
  useEffect(() => {
    const channel = new BroadcastChannel(`room_${roomId}`);
    
    channel.onmessage = (event) => {
      if (event.data.type === 'TYPING') {
        const { username: typingUser, isTyping } = event.data;
        
        if (typingUser === username) return; // Ignore own typing
        
        if (isTyping) {
          setTypingUsers(prev => {
            const exists = prev.some(u => u.username === typingUser);
            if (exists) return prev;
            return [...prev, { username: typingUser, timestamp: Date.now() }];
          });
        } else {
          setTypingUsers(prev => prev.filter(u => u.username !== typingUser));
        }
      }
    };

    // Cleanup old typing indicators every 3 seconds
    const interval = setInterval(() => {
      setTypingUsers(prev => prev.filter(u => Date.now() - u.timestamp < 5000));
    }, 3000);

    return () => {
      channel.close();
      clearInterval(interval);
    };
  }, [roomId, username]);

  // Broadcast typing status + Show live translation preview
  const handleInputChange = (text: string) => {
    setInputText(text);
    
    // Clear previous timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Broadcast typing
    const channel = new BroadcastChannel(`room_${roomId}`);
    channel.postMessage({ type: 'TYPING', username, isTyping: true });

    // Stop typing after 2 seconds
    typingTimeoutRef.current = setTimeout(() => {
      channel.postMessage({ type: 'TYPING', username, isTyping: false });
      channel.close();
    }, 2000);

    // Real-time translation preview (debounced)
    if (previewTimeoutRef.current) {
      clearTimeout(previewTimeoutRef.current);
    }

    if (text.trim().length > 0) {
      setIsPreviewLoading(true);
      
      previewTimeoutRef.current = setTimeout(async () => {
        try {
          const response = await fetch('/api/translate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text,
              sourceLang: preferredLanguage,
              targetLang: preferredLanguage === 'en' ? 'es' : 'en', // Show preview in alternate language
            }),
          });
          
          if (response.ok) {
            const data = await response.json();
            setTranslationPreview(data.translated);
          }
        } catch (error) {
          console.error('Preview translation failed:', error);
        } finally {
          setIsPreviewLoading(false);
        }
      }, 500); // 500ms debounce
    } else {
      setTranslationPreview('');
      setIsPreviewLoading(false);
    }
  };

  const handleSend = () => {
    if (inputText.trim()) {
      onSendMessage(inputText);
      setInputText('');
      setTranslationPreview(''); // Clear preview
      
      // Stop typing indicator
      const channel = new BroadcastChannel(`room_${roomId}`);
      channel.postMessage({ type: 'TYPING', username, isTyping: false });
      channel.close();
    }
  };



  const handleReaction = (messageId: string, emoji: string) => {
    // Update message reactions in localStorage and broadcast
    const roomKey = `room_${roomId}_messages`;
    const savedMessages = localStorage.getItem(roomKey);
    
    if (savedMessages) {
      const parsedMessages = JSON.parse(savedMessages);
      const updatedMessages = parsedMessages.map((msg: Message) => {
        if (msg.id === messageId) {
          const reactions = msg.reactions || [];
          const existingReaction = reactions.find(r => r.emoji === emoji);
          
          if (existingReaction) {
            // Toggle reaction
            if (existingReaction.users.includes(username)) {
              existingReaction.users = existingReaction.users.filter(u => u !== username);
              existingReaction.count = existingReaction.users.length;
              
              // Remove if no users left
              if (existingReaction.count === 0) {
                return { ...msg, reactions: reactions.filter(r => r.emoji !== emoji) };
              }
            } else {
              existingReaction.users.push(username);
              existingReaction.count = existingReaction.users.length;
            }
          } else {
            // Add new reaction
            reactions.push({ emoji, users: [username], count: 1 });
          }
          
          return { ...msg, reactions };
        }
        return msg;
      });
      
      localStorage.setItem(roomKey, JSON.stringify(updatedMessages));
      
      // Broadcast update
      const channel = new BroadcastChannel(`room_${roomId}`);
      channel.postMessage({ 
        type: 'MESSAGE_REACTION', 
        messageId,
        emoji,
        username 
      });
      channel.close();
      
      // Force re-render (parent component will update)
      window.location.reload();
    }
    
    setShowReactions(null);
  };

  const getDisplayText = (msg: Message): { text: string; isTranslated: boolean; isLoading: boolean } => {
    // If "Show Original" toggle is ON, show original text for ALL messages
    if (showOriginal) {
      return { text: msg.originalText, isTranslated: false, isLoading: false };
    }

    // Check if message source language matches user's preferred language
    // If so, show original (it's already in the right language)
    if (msg.sourceLang === preferredLanguage) {
      return { text: msg.originalText, isTranslated: false, isLoading: false };
    }

    // Try to show translation in user's preferred language
    // This works for BOTH: messages from others AND user's own messages
    if (msg.translations && msg.translations[preferredLanguage]) {
      return {
        text: msg.translations[preferredLanguage].text,
        isTranslated: true,
        isLoading: false,
      };
    }

    // Translation not ready yet - show original with loading indicator
    if (!msg.translations || Object.keys(msg.translations).length === 0) {
      return { text: msg.originalText, isTranslated: false, isLoading: true };
    }

    // Translation missing for this specific language - show original
    return { text: msg.originalText, isTranslated: false, isLoading: false };
  };

  return (
    <div className="flex flex-col h-[600px]">
      {/* Header */}
      <div className="border-b border-gray-200 p-4 bg-gradient-to-r from-indigo-50 to-purple-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Chat Room</h3>
              <p className="text-xs text-gray-600 flex items-center gap-1">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
                </svg>
                Viewing in: {getLanguageName(preferredLanguage)}
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowOriginal(!showOriginal)}
            className={`text-xs px-3 py-2 rounded-lg transition-all flex items-center gap-1.5 font-medium ${
              showOriginal
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200'
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={showOriginal ? "M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" : "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"} />
            </svg>
            {showOriginal ? 'Show Translations' : 'Show Original'}
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-400">
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <p className="font-medium text-gray-600">No messages yet</p>
              <p className="text-sm text-gray-500 mt-2">
                Start the conversation - messages will auto-translate
              </p>
              <p className="text-xs text-gray-400 mt-1">
                to {getLanguageName(preferredLanguage)}
              </p>
            </div>
          </div>
        ) : (
          messages.map(msg => {
            const { text, isTranslated, isLoading } = getDisplayText(msg);
            const isOwnMessage = msg.author === username;

            return (
              <div
                key={msg.id}
                className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[70%] px-4 py-3 rounded-2xl shadow-sm ${
                    isOwnMessage
                      ? 'bg-blue-600 text-white rounded-br-sm'
                      : 'bg-white border border-gray-200 text-gray-800 rounded-bl-sm'
                  }`}
                >
                  {/* Author name */}
                  {!isOwnMessage && (
                    <div className="text-xs font-semibold text-gray-600 mb-1">
                      {msg.author}
                    </div>
                  )}

                  {/* Message text */}
                  <div className="text-base leading-relaxed break-words">
                    {text}
                    {isLoading && (
                      <span className={`ml-2 text-xs ${isOwnMessage ? 'text-blue-200' : 'text-gray-400'}`}>
                        <svg className="w-3 h-3 inline animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                      </span>
                    )}
                  </div>

                  {/* Message actions */}
                  <div className="flex items-center justify-between mt-2 pt-2 gap-2">
                    <div className="flex items-center gap-2">
                      {/* Translation indicator */}
                      {isTranslated && (
                        <span className={`text-xs ${isOwnMessage ? 'text-blue-100' : 'text-gray-500'}`}>
                          <svg className="w-3 h-3 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
                          </svg>
                          {msg.sourceLang.toUpperCase()} → {preferredLanguage.toUpperCase()}
                        </span>
                      )}
                      {isLoading && (
                        <span className={`text-xs ${isOwnMessage ? 'text-blue-200' : 'text-gray-400'}`}>
                          Translating...
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      {/* Reaction button */}
                      <button
                        onClick={() => setShowReactions(showReactions === msg.id ? null : msg.id)}
                        className={`text-xs px-2 py-1 rounded hover:bg-opacity-80 transition-all ${
                          isOwnMessage ? 'bg-blue-700 text-white' : 'bg-gray-100 text-gray-600'
                        }`}
                        title="Add reaction"
                      >
                        {showReactions === msg.id ? '✕' : '😊+'}
                      </button>
                    </div>
                  </div>

                  {/* Reaction picker */}
                  {showReactions === msg.id && (
                    <div className="mt-2 p-2 bg-white border border-gray-200 rounded-lg shadow-lg flex gap-2 flex-wrap">
                      {REACTION_EMOJIS.map(emoji => (
                        <button
                          key={emoji}
                          onClick={() => handleReaction(msg.id, emoji)}
                          className="text-2xl hover:scale-125 transition-transform"
                          title={`React with ${emoji}`}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Display reactions */}
                  {msg.reactions && msg.reactions.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {msg.reactions.map(reaction => (
                        <button
                          key={reaction.emoji}
                          onClick={() => handleReaction(msg.id, reaction.emoji)}
                          className={`px-2 py-1 rounded-full text-xs flex items-center gap-1 transition-all ${
                            reaction.users.includes(username)
                              ? 'bg-blue-500 text-white'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                          title={`Reacted by: ${reaction.users.join(', ')}`}
                        >
                          <span>{reaction.emoji}</span>
                          <span className="font-semibold">{reaction.count}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Loading indicator */}
                  {isLoading && (
                    <div className={`text-xs mt-2 pt-2 border-t ${
                      isOwnMessage ? 'border-blue-400' : 'border-gray-200'
                    }`}>
                      <span className={isOwnMessage ? 'text-blue-100' : 'text-gray-500'}>
                        ⏳ Translating...
                      </span>
                    </div>
                  )}

                  {/* Timestamp */}
                  <div className={`text-xs mt-1 ${
                    isOwnMessage ? 'text-blue-100' : 'text-gray-400'
                  }`}>
                    {new Date(msg.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            );
          })
        )}
        
        {/* Typing indicator */}
        {typingUsers.length > 0 && (
          <div className="flex items-center gap-2 px-4 py-2 text-gray-500 text-sm">
            <div className="flex gap-1">
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
            <span className="italic">
              {typingUsers.map(u => u.username).join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...
            </span>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-200 p-4 bg-white">
        {/* Live Translation Preview Bubble */}
        {translationPreview && inputText.trim() && (
          <div className="mb-3 p-3 bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-xl shadow-sm animate-fadeIn">
            <div className="flex items-start gap-2">
              <svg className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
              </svg>
              <div className="flex-1">
                <p className="text-xs font-semibold text-purple-700 mb-1">
                  Live Preview {isPreviewLoading && '(updating...)'}
                </p>
                <p className="text-sm text-gray-700 leading-relaxed">
                  {isPreviewLoading ? (
                    <span className="text-gray-400 italic">Translating...</span>
                  ) : (
                    translationPreview
                  )}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="flex gap-2 items-end">
          <div className="flex-1 relative">
            <input
              type="text"
              value={inputText}
              onChange={e => handleInputChange(e.target.value)}
              onKeyPress={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
              placeholder="Type a message..."
              className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow"
            />
          </div>
          
          <button
            onClick={handleSend}
            disabled={!inputText.trim()}
            className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 flex-shrink-0"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
            Send
          </button>
        </div>
        <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
          Messages auto-translate to 19 languages instantly • React with emojis • Live preview • {messages.length} messages
        </p>
      </div>
    </div>
  );
}
