'use client';

import { useState } from 'react';
import { analyzeTranslationQuality } from '@/lib/lingo-service';
import { QualityAnalysisResponse } from '@/types';

export default function QualityAnalyzer() {
  const [originalText, setOriginalText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [analysis, setAnalysis] = useState<QualityAnalysisResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeTab, setActiveTab] = useState<'input' | 'results'>('input');

  const handleAnalyze = async () => {
    if (!originalText.trim() || !translatedText.trim()) {
      alert('Please enter both original and translated text');
      return;
    }

    setIsAnalyzing(true);
    try {
      const result = await analyzeTranslationQuality({
        original: originalText,
        lingoTranslation: translatedText,
      });
      setAnalysis(result);
      setActiveTab('results');
    } catch (error) {
      console.error('Analysis failed:', error);
      alert('Analysis failed. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getScoreLevelColor = (level: string): string => {
    switch (level) {
      case 'excellent':
        return 'from-green-400 to-green-600';
      case 'good':
        return 'from-blue-400 to-blue-600';
      case 'fair':
        return 'from-yellow-400 to-yellow-600';
      case 'poor':
        return 'from-red-400 to-red-600';
      default:
        return 'from-gray-400 to-gray-600';
    }
  };

  const getSeverityIcon = (severity: string): string => {
    switch (severity) {
      case 'critical':
        return '🔴';
      case 'warning':
        return '🟡';
      case 'info':
        return '🔵';
      default:
        return '⚪';
    }
  };

  return (
    <div className="w-full h-full flex flex-col">
      {/* Tab Navigation */}
      <div className="flex gap-2 mb-6 border-b border-gray-200 px-6 pt-6">
        <button
          onClick={() => setActiveTab('input')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'input'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-600 hover:text-gray-800'
          }`}
        >
          📝 Input Texts
        </button>
        <button
          onClick={() => setActiveTab('results')}
          disabled={!analysis}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'results'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : !analysis
              ? 'text-gray-300 cursor-not-allowed'
              : 'text-gray-600 hover:text-gray-800'
          }`}
        >
          📊 Analysis Results
        </button>
      </div>

      {/* Input Tab */}
      {activeTab === 'input' && (
        <div className="flex-1 overflow-y-auto px-6 pb-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Original Text */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Original Text
              </label>
              <textarea
                value={originalText}
                onChange={e => setOriginalText(e.target.value)}
                placeholder="Paste the original text here (e.g., English)..."
                className="w-full h-64 p-4 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm resize-none input-modern"
              />
              <p className="text-xs text-gray-500 mt-2">
                {originalText.length} characters
              </p>
            </div>

            {/* Translated Text */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Translated Text
              </label>
              <textarea
                value={translatedText}
                onChange={e => setTranslatedText(e.target.value)}
                placeholder="Paste the translated text here (e.g., Spanish, French)..."
                className="w-full h-64 p-4 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm resize-none input-modern"
              />
              <p className="text-xs text-gray-500 mt-2">
                {translatedText.length} characters
              </p>
            </div>
          </div>

          {/* Action Button */}
          <div className="mt-6 flex gap-3">
            <button
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className="px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold rounded-lg hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed animate-fade-in"
            >
              {isAnalyzing ? '⏳ Analyzing...' : '🔍 Analyze Quality'}
            </button>

            <button
              onClick={() => {
                setOriginalText('');
                setTranslatedText('');
                setAnalysis(null);
              }}
              className="px-6 py-3 bg-gray-200 text-gray-800 font-medium rounded-lg hover:bg-gray-300 transition-colors"
            >
              Clear
            </button>
          </div>

          {/* Tips */}
          <div className="mt-8 p-4 bg-blue-50 border-l-4 border-blue-500 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>💡 Tips for best results:</strong>
            </p>
            <ul className="text-xs text-blue-700 mt-2 space-y-1">
              <li>• Paste complete sentences for accurate analysis</li>
              <li>• Use real translations (from Lingo.dev or other providers)</li>
              <li>• Quality scores: 85%+ = Excellent, 70%+ = Good, 50%+ = Fair</li>
              <li>• We analyze: n-gram overlap (BLEU), common subsequence (ROUGE), length ratio</li>
            </ul>
          </div>
        </div>
      )}

      {/* Results Tab */}
      {activeTab === 'results' && analysis && (
        <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-6">
          {/* Overall Score Card */}
          <div className="card-modern p-8 animate-fade-in">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-gray-800">Overall Quality Score</h3>
              <div
                className={`text-5xl font-bold bg-gradient-to-r ${getScoreLevelColor(
                  analysis.scores[0]?.level || 'fair'
                )} bg-clip-text text-transparent`}
              >
                {analysis.overallScore}%
              </div>
            </div>

            {/* Score Level Indicator */}
            <div className="flex items-center gap-3">
              <div className="flex-1 bg-gray-200 rounded-full h-3 overflow-hidden">
                <div
                  className={`h-full bg-gradient-to-r ${getScoreLevelColor(
                    analysis.scores[0]?.level || 'fair'
                  )} transition-all duration-500`}
                  style={{ width: `${analysis.overallScore}%` }}
                />
              </div>
              <span className="text-sm font-semibold text-gray-700">
                {analysis.scores[0]?.level?.toUpperCase() || 'FAIR'}
              </span>
            </div>

            <p className="text-sm text-gray-600 mt-4">
              {analysis.overallScore >= 85
                ? '✨ Excellent translation quality'
                : analysis.overallScore >= 70
                ? '✓ Good translation quality'
                : analysis.overallScore >= 50
                ? '⚠️ Fair translation quality - some issues detected'
                : '❌ Poor translation quality - significant issues'}
            </p>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {analysis.scores.map((score, idx) => (
              <div key={idx} className="card-modern p-6 animate-slide-in-left">
                <div className="flex justify-between items-start mb-3">
                  <h4 className="font-semibold text-gray-800">{score.metric}</h4>
                  <span className="badge badge-primary">{score.score}%</span>
                </div>
                <div className="bg-gray-100 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full bg-gradient-to-r ${getScoreLevelColor(score.level)} transition-all duration-500`}
                    style={{ width: `${score.score}%` }}
                  />
                </div>
                <p className="text-xs text-gray-600 mt-2">{score.level.toUpperCase()}</p>
              </div>
            ))}
          </div>

          {/* Sentence-Level Scores */}
          {analysis.sentenceScores.length > 0 && (
            <div className="card-modern p-6 animate-slide-in-right">
              <h3 className="text-lg font-bold text-gray-800 mb-4">📊 Sentence-Level Analysis</h3>
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {analysis.sentenceScores.map((item, idx) => (
                  <div key={idx} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <div className="flex justify-between items-start mb-2">
                      <p className="text-sm text-gray-700 font-medium">
                        Sentence {idx + 1}
                      </p>
                      <span
                        className={`badge ${
                          item.score >= 80
                            ? 'badge-success'
                            : item.score >= 60
                            ? 'badge-warning'
                            : 'badge-danger'
                        }`}
                      >
                        {item.score}%
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 italic">
                      "{item.sentence.substring(0, 100)}{item.sentence.length > 100 ? '...' : ''}"
                    </p>
                    <div className="mt-2 bg-white rounded h-1.5 overflow-hidden">
                      <div
                        className={`h-full bg-gradient-to-r ${getScoreLevelColor(
                          item.score >= 80 ? 'excellent' : item.score >= 60 ? 'good' : 'poor'
                        )}`}
                        style={{ width: `${item.score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Issues Detection */}
          {analysis.issues.length > 0 && (
            <div className="card-modern p-6 animate-bounce-in border-l-4 border-yellow-500">
              <h3 className="text-lg font-bold text-gray-800 mb-4">⚠️ Detected Issues</h3>
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {analysis.issues.map((issue, idx) => (
                  <div key={idx} className="p-4 bg-gray-50 rounded-lg border-l-4 border-yellow-400">
                    <div className="flex gap-3">
                      <span className="text-2xl">{getSeverityIcon(issue.severity)}</span>
                      <div className="flex-1">
                        <div className="flex justify-between items-start mb-1">
                          <h4 className="font-semibold text-gray-800">{issue.type}</h4>
                          <span
                            className={`badge ${
                              issue.severity === 'critical'
                                ? 'badge-danger'
                                : issue.severity === 'warning'
                                ? 'badge-warning'
                                : 'badge-primary'
                            }`}
                          >
                            {issue.severity}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mb-2">{issue.segment}</p>
                        {issue.suggestion && (
                          <p className="text-xs text-blue-700 bg-blue-50 p-2 rounded">
                            💡 <strong>Suggestion:</strong> {issue.suggestion}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {analysis.issues.length === 0 && (
            <div className="card-modern p-8 text-center bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200">
              <div className="text-5xl mb-3">✨</div>
              <h3 className="text-xl font-bold text-green-800">No Issues Detected!</h3>
              <p className="text-sm text-green-700 mt-2">
                This translation appears to be of high quality with no major issues.
              </p>
            </div>
          )}

          {/* New Analysis Button */}
          <button
            onClick={() => {
              setActiveTab('input');
              setOriginalText('');
              setTranslatedText('');
              setAnalysis(null);
            }}
            className="w-full py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
          >
            ← Analyze Another Text
          </button>
        </div>
      )}

      {/* Empty State */}
      {activeTab === 'results' && !analysis && (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="text-5xl mb-4">📊</div>
            <p className="text-gray-600">Analyze texts to see results here</p>
          </div>
        </div>
      )}
    </div>
  );
}
