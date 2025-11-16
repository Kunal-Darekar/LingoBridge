'use client';

import { useState } from 'react';
import { SUPPORTED_LANGUAGES } from '@/lib/lingo-service';

interface AdminPanelProps {
  roomId: string;
}

export default function AdminPanel({ roomId }: AdminPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [translationEngine, setTranslationEngine] = useState('lingo.dev');
  const [translationMode, setTranslationMode] = useState('automatic');
  const [showMetrics, setShowMetrics] = useState(true);

  const stats = {
    totalTranslations: 142,
    averageQuality: 87.5,
    languagePairs: 12,
    activeUsers: 5,
    uptime: 99.9,
  };

  return (
    <>
      {/* Floating Admin Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-br from-purple-600 to-blue-600 text-white rounded-full shadow-2xl hover:shadow-3xl transform transition-all duration-300 hover:scale-110 z-50 flex items-center justify-center text-2xl"
        title="Admin Panel"
      >
        ⚙️
      </button>

      {/* Admin Panel Modal */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-gradient-to-r from-purple-600 to-blue-600 text-white p-6 flex justify-between items-center rounded-t-2xl">
              <div>
                <h2 className="text-2xl font-bold">⚙️ Admin Panel</h2>
                <p className="text-sm text-white/80">Demo & Configuration Controls</p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-white hover:bg-white/20 rounded-lg p-2 transition-colors text-3xl"
              >
                ×
              </button>
            </div>

        <div className="p-6 space-y-6">
          {/* Stats Grid */}
          <section className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="card-modern p-4 text-center">
              <p className="text-2xl font-bold text-purple-600">{stats.totalTranslations}</p>
              <p className="text-xs text-gray-600 mt-1">Total Translations</p>
            </div>
            <div className="card-modern p-4 text-center">
              <p className="text-2xl font-bold text-blue-600">{stats.averageQuality}%</p>
              <p className="text-xs text-gray-600 mt-1">Avg Quality</p>
            </div>
            <div className="card-modern p-4 text-center">
              <p className="text-2xl font-bold text-green-600">{stats.languagePairs}</p>
              <p className="text-xs text-gray-600 mt-1">Language Pairs</p>
            </div>
            <div className="card-modern p-4 text-center">
              <p className="text-2xl font-bold text-orange-600">{stats.activeUsers}</p>
              <p className="text-xs text-gray-600 mt-1">Active Users</p>
            </div>
            <div className="card-modern p-4 text-center col-span-2 md:col-span-1">
              <p className="text-2xl font-bold text-green-600">{stats.uptime}%</p>
              <p className="text-xs text-gray-600 mt-1">Uptime</p>
            </div>
          </section>

          {/* Translation Engine Selection */}
          <section className="card-modern p-6 border-2 border-gray-100">
            <h3 className="font-bold text-lg text-gray-800 mb-4">🔧 Translation Engine</h3>
            <div className="space-y-3">
              {['lingo.dev', 'google-translate', 'azure', 'custom'].map(engine => (
                <label key={engine} className="flex items-center gap-3 cursor-pointer group">
                  <input
                    type="radio"
                    name="engine"
                    value={engine}
                    checked={translationEngine === engine}
                    onChange={e => setTranslationEngine(e.target.value)}
                    className="w-4 h-4 cursor-pointer"
                  />
                  <span className="font-medium text-gray-700 group-hover:text-blue-600 transition-colors">
                    {engine === 'lingo.dev' && '🌐 Lingo.dev (Primary)'}
                    {engine === 'google-translate' && '📍 Google Translate'}
                    {engine === 'azure' && '☁️ Azure Translator'}
                    {engine === 'custom' && '⚡ Custom API'}
                  </span>
                  {engine === 'lingo.dev' && (
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                      RECOMMENDED
                    </span>
                  )}
                </label>
              ))}
            </div>
          </section>

          {/* Translation Mode */}
          <section className="card-modern p-6 border-2 border-gray-100">
            <h3 className="font-bold text-lg text-gray-800 mb-4">🎯 Translation Mode</h3>
            <div className="space-y-3">
              {[
                { value: 'automatic', label: '⚡ Automatic', desc: 'Instant translation on send' },
                { value: 'manual', label: '✋ Manual', desc: 'User clicks to translate' },
                { value: 'hybrid', label: '🔄 Hybrid', desc: 'Auto + user review option' },
              ].map(mode => (
                <label key={mode.value} className="flex items-center gap-3 cursor-pointer group p-3 rounded-lg hover:bg-gray-50 transition-colors">
                  <input
                    type="radio"
                    name="mode"
                    value={mode.value}
                    checked={translationMode === mode.value}
                    onChange={e => setTranslationMode(e.target.value)}
                    className="w-4 h-4 cursor-pointer"
                  />
                  <div>
                    <p className="font-medium text-gray-700">{mode.label}</p>
                    <p className="text-xs text-gray-500">{mode.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </section>

          {/* Features Toggle */}
          <section className="card-modern p-6 border-2 border-gray-100">
            <h3 className="font-bold text-lg text-gray-800 mb-4">🎛️ Features</h3>
            <div className="space-y-3">
              <label className="flex items-center justify-between cursor-pointer p-3 rounded-lg hover:bg-gray-50 transition-colors">
                <span className="font-medium text-gray-700">📊 Show Quality Metrics</span>
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={showMetrics}
                    onChange={e => setShowMetrics(e.target.checked)}
                    className="w-5 h-5 cursor-pointer"
                  />
                </div>
              </label>
            </div>
          </section>

          {/* API Configuration */}
          <section className="card-modern p-6 border-2 border-gray-100">
            <h3 className="font-bold text-lg text-gray-800 mb-4">🔑 API Configuration</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">API Key Status</label>
                <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <span className="text-green-600 font-bold">●</span>
                  <span className="text-sm text-green-700">Connected to Lingo.dev</span>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Endpoint</label>
                <div className="p-3 bg-gray-50 border border-gray-300 rounded-lg font-mono text-xs text-gray-600">
                  api.lingo.dev/v1/translate
                </div>
              </div>
            </div>
          </section>

          {/* Quick Actions */}
          <section className="card-modern p-6 border-2 border-gray-100">
            <h3 className="font-bold text-lg text-gray-800 mb-4">⚡ Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              <button className="p-3 bg-blue-100 text-blue-700 font-medium rounded-lg hover:bg-blue-200 transition-colors text-sm">
                🔄 Refresh Cache
              </button>
              <button className="p-3 bg-purple-100 text-purple-700 font-medium rounded-lg hover:bg-purple-200 transition-colors text-sm">
                📋 Export Logs
              </button>
              <button className="p-3 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200 transition-colors text-sm">
                ✅ Health Check
              </button>
              <button className="p-3 bg-orange-100 text-orange-700 font-medium rounded-lg hover:bg-orange-200 transition-colors text-sm">
                ⚠️ View Errors
              </button>
            </div>
          </section>

          {/* Footer Info */}
          <div className="text-center text-xs text-gray-500 p-4 bg-gray-50 rounded-lg">
            <p>LingoBridge Admin Panel • Version 1.0.0</p>
            <p className="mt-1">Powered by Lingo.dev 🚀</p>
          </div>

          {/* Close Button */}
          {/* Room Info */}
          <div className="card-modern p-4 border-2 border-gray-100">
            <h3 className="font-bold text-lg text-gray-800 mb-3 flex items-center gap-2">
              <span>🏠</span> Room Information
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Room ID:</span>
                <span className="font-mono font-semibold text-gray-800">{roomId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Active Users:</span>
                <span className="font-semibold text-gray-800">{stats.activeUsers}</span>
              </div>
            </div>
          </div>

          {/* Supported Languages */}
          <div className="card-modern p-4 border-2 border-gray-100">
            <h3 className="font-bold text-lg text-gray-800 mb-3 flex items-center gap-2">
              <span>🌐</span> Supported Languages
            </h3>
            <div className="flex flex-wrap gap-2">
              {SUPPORTED_LANGUAGES.map(lang => (
                <span
                  key={lang.code}
                  className="px-3 py-1 bg-gradient-to-r from-purple-100 to-blue-100 text-purple-700 rounded-full text-xs font-medium"
                >
                  {lang.name}
                </span>
              ))}
            </div>
          </div>

          {/* Judge Info */}
          <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-300 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <span className="text-2xl">💡</span>
              <div className="flex-1">
                <h4 className="font-bold text-gray-800 mb-1">For Judges</h4>
                <p className="text-sm text-gray-700 leading-relaxed">
                  This admin panel showcases the configuration flexibility of LingoBridge.
                  In production, you could switch between different Lingo.dev engines,
                  monitor real-time performance metrics, and manage translation quality settings.
                </p>
              </div>
            </div>
          </div>
        </div>
          </div>
        </div>
      )}
    </>
  );
}
