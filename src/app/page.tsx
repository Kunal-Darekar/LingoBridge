'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const Logo = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="16" cy="16" r="14" fill="url(#grad1)" />
    <path d="M12 10h8M12 16h8M12 22h6" stroke="white" strokeWidth="2" strokeLinecap="round" />
    <circle cx="20" cy="8" r="3" fill="#60A5FA" />
    <circle cx="24" cy="12" r="2" fill="#A78BFA" />
    <defs>
      <linearGradient id="grad1" x1="0" y1="0" x2="32" y2="32">
        <stop offset="0%" stopColor="#8B5CF6" />
        <stop offset="100%" stopColor="#3B82F6" />
      </linearGradient>
    </defs>
  </svg>
);

export default function LandingPage() {
  const router = useRouter();
  const [roomName, setRoomName] = useState('');
  const [username, setUsername] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [mode, setMode] = useState<'home' | 'create' | 'join'>('home');
  const [errors, setErrors] = useState({ roomName: '', username: '', joinCode: '' });

  // Auto-detect user's language from browser
  const detectLanguage = (): string => {
    if (typeof window !== 'undefined') {
      // Check localStorage first (persisted preference)
      const storedLang = localStorage.getItem('preferredLanguage');
      if (storedLang) return storedLang;

      // Detect from browser language
      const browserLang = navigator.language.split('-')[0]; // 'en-US' → 'en'
      
      // Map browser language to supported languages
      const supportedLanguages = ['en', 'es', 'fr', 'de', 'hi', 'ja', 'pt', 'ru', 'zh', 'ar'];
      
      if (supportedLanguages.includes(browserLang)) {
        console.log('✅ Auto-detected language:', browserLang);
        return browserLang;
      }
      
      return 'en';
    }
    return 'en';
  };

  const handleCreateRoom = () => {
    const newErrors = { roomName: '', username: '', joinCode: '' };
    
    if (!roomName.trim()) newErrors.roomName = 'Room name is required';
    if (!username.trim()) newErrors.username = 'Username is required';
    
    setErrors(newErrors);
    
    if (newErrors.roomName || newErrors.username) return;

    const roomId = Math.random().toString(36).substring(2, 9).toUpperCase();
    const detectedLang = detectLanguage();
    
    sessionStorage.setItem('username', username);
    sessionStorage.setItem('preferredLanguage', detectedLang);
    localStorage.setItem('preferredLanguage', detectedLang); // Persist preference

    console.log('🌍 User language set to:', detectedLang);
    router.push(`/room/${roomId}?name=${encodeURIComponent(roomName)}`);
  };

  const handleJoinRoom = () => {
    const newErrors = { roomName: '', username: '', joinCode: '' };
    
    if (!joinCode.trim()) newErrors.joinCode = 'Room code is required';
    if (!username.trim()) newErrors.username = 'Username is required';
    
    setErrors(newErrors);
    
    if (newErrors.joinCode || newErrors.username) return;

    const detectedLang = detectLanguage();
    
    sessionStorage.setItem('username', username);
    sessionStorage.setItem('preferredLanguage', detectedLang);
    localStorage.setItem('preferredLanguage', detectedLang); // Persist preference

    console.log('🌍 User language set to:', detectedLang);
    router.push(`/room/${joinCode.toUpperCase()}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-950 relative overflow-hidden">
      {/* Subtle animated gradient overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(120,119,198,0.3),rgba(255,255,255,0))]" />
      
      {/* Grid pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:72px_72px]" />

      {/* Header */}
      <header className="relative border-b border-white/10 backdrop-blur-md bg-black/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Logo />
              <div>
                <h1 className="text-2xl font-bold text-white tracking-tight">LingoBridge</h1>
                <p className="text-xs text-indigo-200">Real-time multilingual collaboration</p>
              </div>
            </div>
            <a 
              href="https://lingo.dev" 
              target="_blank" 
              rel="noopener noreferrer"
              className="hidden sm:flex items-center gap-2 text-sm text-white/80 hover:text-white transition-colors px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10"
            >
              <span>Powered by</span>
              <span className="font-semibold">Lingo.dev</span>
            </a>
          </div>
        </div>
      </header>

      <main className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
        {mode === 'home' && (
          <>
            {/* Hero Section */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-12 lg:gap-16 items-center mb-24">
              {/* Left: Hero Content */}
              <div className="lg:col-span-3 text-white">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/5 backdrop-blur-sm border border-white/10 rounded-full text-sm text-indigo-200 font-medium mb-6">
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                  Real-Time Translation Platform
                </div>
                
                <h2 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
                  Break Language
                  <br />
                  <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                    Barriers Instantly
                  </span>
                </h2>
                <p className="text-lg text-indigo-100/80 mb-10 leading-relaxed max-w-2xl">
                  Communicate seamlessly across languages. Real-time translation powered by AI. Perfect for global teams, international meetings, and multilingual collaboration.
                </p>

                <div className="flex flex-col sm:flex-row gap-4 mb-12">
                  <button
                    onClick={() => setMode('create')}
                    className="group px-8 py-4 bg-white text-indigo-950 font-semibold rounded-xl hover:shadow-lg hover:shadow-indigo-500/50 transition-all duration-300 hover:scale-105"
                  >
                    <span className="flex items-center gap-2 justify-center">
                      <span>Create New Room</span>
                      <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                      </svg>
                    </span>
                  </button>
                  <button
                    onClick={() => setMode('join')}
                    className="px-8 py-4 bg-white/5 hover:bg-white/10 border border-white/20 hover:border-white/40 text-white font-semibold rounded-xl backdrop-blur-sm transition-all duration-300"
                  >
                    <span className="flex items-center gap-2 justify-center">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      <span>Join Existing Room</span>
                    </span>
                  </button>
                </div>

                {/* Stats/Features */}
                <div className="grid grid-cols-3 gap-6 pt-8 border-t border-white/10">
                  <div>
                    <div className="text-3xl font-bold text-white mb-1">10+</div>
                    <div className="text-sm text-indigo-200">Languages</div>
                  </div>
                  <div>
                    <div className="text-3xl font-bold text-white mb-1">&lt;50ms</div>
                    <div className="text-sm text-indigo-200">Latency</div>
                  </div>
                  <div>
                    <div className="text-3xl font-bold text-white mb-1">100%</div>
                    <div className="text-sm text-indigo-200">Real-time</div>
                  </div>
                </div>
              </div>

              {/* Right: Feature Preview Card */}
              <div className="lg:col-span-2">
                <div className="relative">
                  {/* Main card */}
                  <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-8 shadow-2xl">
                    <div className="space-y-6">
                      {/* Feature 1 */}
                      <div className="flex items-start gap-4 p-4 bg-white/5 rounded-xl border border-white/10">
                        <div className="flex-shrink-0 w-10 h-10 bg-indigo-500/20 rounded-lg flex items-center justify-center">
                          <svg className="w-5 h-5 text-indigo-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                          </svg>
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-white mb-1">Real-time Chat</h3>
                          <p className="text-sm text-indigo-200">Instant messaging with automatic translation</p>
                        </div>
                      </div>

                      {/* Feature 2 */}
                      <div className="flex items-start gap-4 p-4 bg-white/5 rounded-xl border border-white/10">
                        <div className="flex-shrink-0 w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
                          <svg className="w-5 h-5 text-purple-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-white mb-1">Document Translation</h3>
                          <p className="text-sm text-indigo-200">Translate entire documents with quality scores</p>
                        </div>
                      </div>

                      {/* Feature 3 */}
                      <div className="flex items-start gap-4 p-4 bg-white/5 rounded-xl border border-white/10">
                        <div className="flex-shrink-0 w-10 h-10 bg-pink-500/20 rounded-lg flex items-center justify-center">
                          <svg className="w-5 h-5 text-pink-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                          </svg>
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-white mb-1">Quality Analysis</h3>
                          <p className="text-sm text-indigo-200">AI-powered translation quality metrics</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Decorative elements */}
                  <div className="absolute -top-4 -right-4 w-24 h-24 bg-purple-500/20 rounded-full blur-3xl" />
                  <div className="absolute -bottom-4 -left-4 w-32 h-32 bg-blue-500/20 rounded-full blur-3xl" />
                </div>
              </div>
            </div>
          </>
        )}

        {mode === 'create' && (
          <div className="max-w-lg mx-auto">
            <button
              onClick={() => {
                setMode('home');
                setErrors({ roomName: '', username: '', joinCode: '' });
              }}
              className="mb-6 text-white/80 hover:text-white flex items-center gap-2 text-sm font-medium transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to Home
            </button>
            
            <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-8 shadow-2xl">
              <div className="mb-8">
                <h2 className="text-3xl font-bold text-white mb-2">Create New Room</h2>
                <p className="text-indigo-200">Start a multilingual conversation in seconds</p>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-white mb-2">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={e => {
                      setUsername(e.target.value);
                      setErrors(prev => ({ ...prev, username: '' }));
                    }}
                    placeholder="e.g., John Smith"
                    className={`w-full px-4 py-3 rounded-xl bg-white/5 border ${
                      errors.username ? 'border-red-400' : 'border-white/20'
                    } text-white placeholder-indigo-300/50 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/20 transition-all`}
                  />
                  {errors.username && (
                    <p className="mt-2 text-sm text-red-300 flex items-center gap-1">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      {errors.username}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-white mb-2">
                    Room Name
                  </label>
                  <input
                    type="text"
                    value={roomName}
                    onChange={e => {
                      setRoomName(e.target.value);
                      setErrors(prev => ({ ...prev, roomName: '' }));
                    }}
                    placeholder="e.g., Project Discussion"
                    className={`w-full px-4 py-3 rounded-xl bg-white/5 border ${
                      errors.roomName ? 'border-red-400' : 'border-white/20'
                    } text-white placeholder-indigo-300/50 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/20 transition-all`}
                  />
                  {errors.roomName && (
                    <p className="mt-2 text-sm text-red-300 flex items-center gap-1">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      {errors.roomName}
                    </p>
                  )}
                </div>

                <button
                  onClick={handleCreateRoom}
                  className="w-full py-4 bg-white text-indigo-950 font-semibold rounded-xl hover:shadow-lg hover:shadow-indigo-500/50 transition-all duration-300 hover:scale-[1.02] mt-4 flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Create Room & Get Code
                </button>
              </div>

              <div className="mt-6 pt-6 border-t border-white/10">
                <p className="text-sm text-indigo-200 text-center">
                  A unique room code will be generated for sharing
                </p>
              </div>
            </div>
          </div>
        )}

        {mode === 'join' && (
          <div className="max-w-lg mx-auto">
            <button
              onClick={() => {
                setMode('home');
                setErrors({ roomName: '', username: '', joinCode: '' });
              }}
              className="mb-6 text-white/80 hover:text-white flex items-center gap-2 text-sm font-medium transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to Home
            </button>
            
            <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-8 shadow-2xl">
              <div className="mb-8">
                <h2 className="text-3xl font-bold text-white mb-2">Join Existing Room</h2>
                <p className="text-indigo-200">Enter the room code shared with you</p>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-white mb-2">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={e => {
                      setUsername(e.target.value);
                      setErrors(prev => ({ ...prev, username: '' }));
                    }}
                    placeholder="e.g., Jane Doe"
                    className={`w-full px-4 py-3 rounded-xl bg-white/5 border ${
                      errors.username ? 'border-red-400' : 'border-white/20'
                    } text-white placeholder-indigo-300/50 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/20 transition-all`}
                  />
                  {errors.username && (
                    <p className="mt-2 text-sm text-red-300 flex items-center gap-1">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      {errors.username}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-white mb-2">
                    Room Code
                  </label>
                  <input
                    type="text"
                    value={joinCode}
                    onChange={e => {
                      setJoinCode(e.target.value.toUpperCase());
                      setErrors(prev => ({ ...prev, joinCode: '' }));
                    }}
                    placeholder="e.g., ABC123"
                    maxLength={7}
                    className={`w-full px-4 py-3 rounded-xl bg-white/5 border ${
                      errors.joinCode ? 'border-red-400' : 'border-white/20'
                    } text-white placeholder-indigo-300/50 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/20 transition-all uppercase tracking-wider font-mono text-lg text-center`}
                  />
                  {errors.joinCode && (
                    <p className="mt-2 text-sm text-red-300 flex items-center gap-1">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      {errors.joinCode}
                    </p>
                  )}
                </div>

                <button
                  onClick={handleJoinRoom}
                  className="w-full py-4 bg-white text-indigo-950 font-semibold rounded-xl hover:shadow-lg hover:shadow-indigo-500/50 transition-all duration-300 hover:scale-[1.02] mt-4 flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                  </svg>
                  Join Room
                </button>
              </div>

              <div className="mt-6 pt-6 border-t border-white/10">
                <p className="text-sm text-indigo-200 text-center">
                  Ask the room creator for the room code
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-black/30 backdrop-blur-xl mt-24">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Logo />
                <span className="text-xl font-bold text-white">Lingo.dev</span>
              </div>
              <p className="text-indigo-200 text-sm">
                Real-time multilingual collaboration powered by AI
              </p>
            </div>
            
            <div>
              <h3 className="text-white font-semibold mb-3">Features</h3>
              <ul className="space-y-2 text-sm text-indigo-200">
                <li>Instant Translation</li>
                <li>Real-time Chat</li>
                <li>Collaborative Editor</li>
                <li>Quality Analytics</li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-white font-semibold mb-3">Built With</h3>
              <ul className="space-y-2 text-sm text-indigo-200">
                <li>Next.js 16 + React 19</li>
                <li>Lingo.dev Compiler</li>
                <li>Lingo.dev SDK</li>
                <li>TypeScript + Tailwind CSS</li>
              </ul>
            </div>
          </div>
          
          <div className="pt-8 border-t border-white/10 text-center">
            <p className="text-indigo-200 text-sm mb-2">
              Built for <span className="font-semibold text-white">LingoHack25</span> by WeMakeDevs
            </p>
            <p className="text-indigo-300/60 text-xs">
              © 2025 LingoBridge. Powered by Lingo.dev
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
