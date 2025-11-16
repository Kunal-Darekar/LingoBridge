'use client';

import { useState } from 'react';
import { translateText, batchTranslate } from '@/lib/lingo-service';
import { analyzeTranslationQuality } from '@/lib/lingo-service';

interface CollaborativeEditorProps {
  roomId: string;
  username: string;
  preferredLanguage: string;
}

export default function CollaborativeEditor({
  roomId,
  username,
  preferredLanguage,
}: CollaborativeEditorProps) {
  const [content, setContent] = useState('');
  const [translatedContent, setTranslatedContent] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [showSideBySide, setShowSideBySide] = useState(false);
  const [qualityScore, setQualityScore] = useState<number | null>(null);

  const handleTranslateDocument = async () => {
    if (!content.trim()) {
      alert('Please enter some content to translate');
      return;
    }

    setIsTranslating(true);
    try {
      // Split by sentences for better translation
      const sentences = content.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [content];

      const translations = await batchTranslate(
        sentences,
        'en',
        preferredLanguage
      );

      const translated = translations.map(t => t.translated).join(' ');
      setTranslatedContent(translated);

      // Analyze quality
      const quality = await analyzeTranslationQuality({
        original: content,
        lingoTranslation: translated,
      });
      setQualityScore(quality.overallScore);

      setShowSideBySide(true);
    } catch (error) {
      console.error('Translation failed:', error);
      alert('Translation failed. Please try again.');
    } finally {
      setIsTranslating(false);
    }
  };

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">
        Collaborative Document Editor
      </h2>

      <div className="flex gap-6">
        {/* Original Content */}
        <div className="flex-1">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Original Content
          </label>
          <textarea
            value={content}
            onChange={e => setContent(e.target.value)}
            placeholder="Enter content to translate..."
            className="w-full h-80 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
          />

          <div className="mt-4 flex gap-2">
            <button
              onClick={handleTranslateDocument}
              disabled={isTranslating}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:bg-gray-400"
            >
              {isTranslating ? '⏳ Translating...' : '🌐 Translate Document'}
            </button>
            <button
              onClick={() => setContent('')}
              className="px-6 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors font-medium"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Translated Content */}
        {showSideBySide && (
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Translated Content
              {qualityScore !== null && (
                <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                  Quality: {qualityScore}%
                </span>
              )}
            </label>
            <textarea
              value={translatedContent}
              readOnly
              className="w-full h-80 p-4 border border-gray-300 rounded-lg bg-gray-50 font-mono text-sm"
            />
          </div>
        )}
      </div>

      {/* Editing Tools */}
      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <p className="text-sm text-gray-600">
          💡 <strong>Tip:</strong> Use the translate button to convert entire documents. Real-time collaboration coming soon!
        </p>
      </div>
    </div>
  );
}
