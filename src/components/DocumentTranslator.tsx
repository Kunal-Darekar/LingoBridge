'use client';

import { useState, useRef } from 'react';
import { getLanguageName } from '@/lib/lingo-service';

interface TranslatedSection {
  id: string;
  original: string;
  translated: string;
  sourceLang: string;
  targetLang: string;
  quality: number;
  provider: string;
}

interface DocumentTranslatorProps {
  className?: string;
}

export default function DocumentTranslator({ className = '' }: DocumentTranslatorProps) {
  const [documentText, setDocumentText] = useState('');
  const [sourceLang, setSourceLang] = useState('en');
  const [targetLang, setTargetLang] = useState('es');
  const [sections, setSections] = useState<TranslatedSection[]>([]);
  const [isTranslating, setIsTranslating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const languages = [
    { code: 'en', name: 'English' },
    { code: 'es', name: 'Spanish' },
    { code: 'fr', name: 'French' },
    { code: 'de', name: 'German' },
    { code: 'hi', name: 'Hindi' },
    { code: 'ja', name: 'Japanese' },
    { code: 'pt', name: 'Portuguese' },
    { code: 'ru', name: 'Russian' },
    { code: 'zh', name: 'Chinese' },
    { code: 'ar', name: 'Arabic' },
  ];

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      setDocumentText(text);
      setError(null);
    };
    reader.onerror = () => {
      setError('Failed to read file');
    };
    reader.readAsText(file);
  };

  const splitIntoSections = (text: string): string[] => {
    // Split by paragraphs (double newline) or single newline if no paragraphs
    const paragraphs = text.split(/\n\n+/).filter(p => p.trim());
    
    if (paragraphs.length > 1) {
      return paragraphs;
    }
    
    // Split by single newline
    const lines = text.split('\n').filter(l => l.trim());
    
    if (lines.length > 1) {
      return lines;
    }
    
    // Split by sentences if no newlines
    return text.match(/[^.!?]+[.!?]+/g) || [text];
  };

  const translateDocument = async () => {
    if (!documentText.trim()) {
      setError('Please enter or upload document text');
      return;
    }

    setIsTranslating(true);
    setError(null);
    setProgress(0);
    setSections([]);

    try {
      const textSections = splitIntoSections(documentText);
      const totalSections = textSections.length;
      const translatedSections: TranslatedSection[] = [];

      for (let i = 0; i < textSections.length; i++) {
        const section = textSections[i];
        
        try {
          const response = await fetch('/api/translate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text: section,
              sourceLang,
              targetLang,
            }),
          });

          if (!response.ok) {
            throw new Error('Translation failed');
          }

          const data = await response.json();
          
          translatedSections.push({
            id: `section_${i}`,
            original: section,
            translated: data.translated,
            sourceLang,
            targetLang,
            quality: data.quality || 0.9,
            provider: data.provider || 'lingo.dev',
          });

          setProgress(Math.round(((i + 1) / totalSections) * 100));
          setSections([...translatedSections]);
        } catch (err) {
          console.error(`Section ${i} translation failed:`, err);
          translatedSections.push({
            id: `section_${i}`,
            original: section,
            translated: `[Translation failed: ${section}]`,
            sourceLang,
            targetLang,
            quality: 0,
            provider: 'error',
          });
        }

        // Small delay between requests
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      setProgress(100);
    } catch (err) {
      console.error('Document translation failed:', err);
      setError('Translation failed. Please try again.');
    } finally {
      setIsTranslating(false);
    }
  };

  const exportAsText = () => {
    const content = sections.map(s => s.translated).join('\n\n');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `translated_${targetLang}_${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportAsHTML = () => {
    const html = `
<!DOCTYPE html>
<html lang="${targetLang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Translated Document</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 800px; margin: 40px auto; padding: 20px; line-height: 1.6; }
    h1 { color: #333; border-bottom: 2px solid #6366f1; padding-bottom: 10px; }
    .meta { color: #666; font-size: 0.9em; margin-bottom: 30px; }
    .section { margin-bottom: 20px; padding: 15px; background: #f9fafb; border-left: 4px solid #6366f1; }
    .quality { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 0.85em; background: #10b981; color: white; }
    .quality.low { background: #ef4444; }
    .quality.medium { background: #f59e0b; }
  </style>
</head>
<body>
  <h1>Translated Document</h1>
  <div class="meta">
    <strong>Source:</strong> ${getLanguageName(sourceLang)} → <strong>Target:</strong> ${getLanguageName(targetLang)}<br>
    <strong>Sections:</strong> ${sections.length} | <strong>Date:</strong> ${new Date().toLocaleString()}
  </div>
  ${sections.map(s => `
    <div class="section">
      <p>${s.translated}</p>
      <span class="quality ${s.quality > 0.8 ? '' : s.quality > 0.5 ? 'medium' : 'low'}">
        Quality: ${Math.round(s.quality * 100)}%
      </span>
    </div>
  `).join('')}
</body>
</html>
    `;
    
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `translated_${targetLang}_${Date.now()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const averageQuality = sections.length > 0
    ? sections.reduce((sum, s) => sum + s.quality, 0) / sections.length
    : 0;

  return (
    <div className={`bg-white rounded-2xl shadow-lg border border-gray-200 p-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-xl flex items-center justify-center">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Document Translator</h2>
            <p className="text-sm text-gray-600">Translate entire documents with quality scores</p>
          </div>
        </div>
      </div>

      {/* Language Selection */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Source Language</label>
          <select
            value={sourceLang}
            onChange={(e) => setSourceLang(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
          >
            {languages.map(lang => (
              <option key={lang.code} value={lang.code}>{lang.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Target Language</label>
          <select
            value={targetLang}
            onChange={(e) => setTargetLang(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
          >
            {languages.map(lang => (
              <option key={lang.code} value={lang.code}>{lang.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* File Upload */}
      <div className="mb-4">
        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.md"
          onChange={handleFileUpload}
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-xl hover:border-indigo-500 hover:bg-indigo-50 transition-all flex items-center justify-center gap-2 text-gray-700 font-medium"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          Upload Document (.txt, .md)
        </button>
      </div>

      {/* Text Area */}
      <textarea
        value={documentText}
        onChange={(e) => setDocumentText(e.target.value)}
        placeholder="Paste or upload your document here..."
        className="w-full h-48 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 resize-none mb-4"
      />

      {/* Error */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Translate Button */}
      <button
        onClick={translateDocument}
        disabled={isTranslating || !documentText.trim()}
        className="w-full px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold rounded-xl hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 mb-4"
      >
        {isTranslating ? (
          <>
            <svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Translating... {progress}%
          </>
        ) : (
          <>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
            </svg>
            Translate Document
          </>
        )}
      </button>

      {/* Progress Bar */}
      {isTranslating && (
        <div className="mb-4">
          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple-600 to-indigo-600 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Results */}
      {sections.length > 0 && (
        <div>
          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="p-3 bg-gradient-to-br from-purple-50 to-indigo-50 rounded-lg border border-purple-200">
              <div className="text-2xl font-bold text-purple-700">{sections.length}</div>
              <div className="text-xs text-gray-600">Sections</div>
            </div>
            <div className="p-3 bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg border border-green-200">
              <div className="text-2xl font-bold text-green-700">{Math.round(averageQuality * 100)}%</div>
              <div className="text-xs text-gray-600">Avg Quality</div>
            </div>
            <div className="p-3 bg-gradient-to-br from-blue-50 to-cyan-50 rounded-lg border border-blue-200">
              <div className="text-2xl font-bold text-blue-700">{documentText.length}</div>
              <div className="text-xs text-gray-600">Characters</div>
            </div>
          </div>

          {/* Export Buttons */}
          <div className="flex gap-2 mb-4">
            <button
              onClick={exportAsText}
              className="flex-1 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Export TXT
            </button>
            <button
              onClick={exportAsHTML}
              className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
              </svg>
              Export HTML
            </button>
          </div>

          {/* Translated Sections */}
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {sections.map((section) => (
              <div
                key={section.id}
                className="p-4 bg-gray-50 border border-gray-200 rounded-lg"
              >
                <div className="flex items-start justify-between mb-2">
                  <span className="text-xs font-semibold text-gray-500">Section {section.id.split('_')[1]}</span>
                  <span className={`text-xs font-semibold px-2 py-1 rounded ${
                    section.quality > 0.8
                      ? 'bg-green-100 text-green-700'
                      : section.quality > 0.5
                      ? 'bg-yellow-100 text-yellow-700'
                      : 'bg-red-100 text-red-700'
                  }`}>
                    {Math.round(section.quality * 100)}% Quality
                  </span>
                </div>
                <p className="text-gray-800 leading-relaxed">{section.translated}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
