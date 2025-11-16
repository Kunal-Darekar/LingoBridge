// Lingo.dev SDK Integration - Client-side wrapper for API calls
import { TranslationRequest, TranslationResponse, QualityAnalysisRequest, QualityAnalysisResponse } from '@/types';
import { TranslationCache } from './translation-cache';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '';

/**
 * Call the translation API endpoint with caching
 * Server-side API key is kept secret in /api/translate
 */
export async function translateText(req: TranslationRequest): Promise<TranslationResponse> {
  // Check cache first
  const cached = TranslationCache.get(req.text, req.sourceLang, req.targetLang);
  if (cached) {
    return {
      original: req.text,
      translated: cached,
      sourceLang: req.sourceLang,
      targetLang: req.targetLang,
      provider: 'cache',
      metadata: { fromCache: true },
    };
  }

  try {
    const response = await fetch(`${API_BASE}/api/translate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(req),
    });

    if (!response.ok) {
      throw new Error(`Translation API error: ${response.statusText}`);
    }

    const result = await response.json();
    
    // Cache the translation
    if (result.translated) {
      TranslationCache.set(req.text, result.translated, req.sourceLang, req.targetLang);
    }

    return result;
  } catch (error) {
    console.error('Translation service error:', error);
    throw error;
  }
}

/**
 * Call the quality analysis API endpoint
 */
export async function analyzeTranslationQuality(
  req: QualityAnalysisRequest
): Promise<QualityAnalysisResponse> {
  try {
    const response = await fetch(`${API_BASE}/api/quality`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(req),
    });

    if (!response.ok) {
      throw new Error(`Quality Analysis API error: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Quality analysis error:', error);
    throw error;
  }
}

/**
 * Batch translate multiple texts (optimized for documents)
 */
export async function batchTranslate(
  texts: string[],
  sourceLang: string,
  targetLang: string
): Promise<TranslationResponse[]> {
  try {
    const results = await Promise.all(
      texts.map(text =>
        translateText({
          text,
          sourceLang,
          targetLang,
        })
      )
    );
    return results;
  } catch (error) {
    console.error('Batch translation error:', error);
    throw error;
  }
}

// Supported languages - 18 languages matching Podcastify
export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'es', name: 'Español', flag: '🇪🇸' },
  { code: 'fr', name: 'Français', flag: '🇫🇷' },
  { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
  { code: 'it', name: 'Italiano', flag: '🇮🇹' },
  { code: 'pt', name: 'Português', flag: '🇵🇹' },
  { code: 'nl', name: 'Nederlands', flag: '🇳🇱' },
  { code: 'pl', name: 'Polski', flag: '🇵🇱' },
  { code: 'ru', name: 'Русский', flag: '🇷🇺' },
  { code: 'ja', name: '日本語', flag: '🇯🇵' },
  { code: 'ko', name: '한국어', flag: '🇰🇷' },
  { code: 'zh', name: '中文', flag: '🇨🇳' },
  { code: 'ar', name: 'العربية', flag: '🇸🇦' },
  { code: 'hi', name: 'हिन्दी', flag: '🇮🇳' },
  { code: 'tr', name: 'Türkçe', flag: '🇹🇷' },
  { code: 'sv', name: 'Svenska', flag: '🇸🇪' },
  { code: 'no', name: 'Norsk', flag: '🇳🇴' },
  { code: 'da', name: 'Dansk', flag: '🇩🇰' },
  { code: 'fi', name: 'Suomi', flag: '🇫🇮' },
];

export const getLanguageName = (code: string): string => {
  const lang = SUPPORTED_LANGUAGES.find(l => l.code === code);
  return lang?.name || code;
};
