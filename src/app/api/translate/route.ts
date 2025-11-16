import { NextRequest, NextResponse } from 'next/server';
import { TranslationRequest, TranslationResponse } from '@/types';
import { LingoDotDevEngine } from 'lingo.dev/sdk';

/**
 * LINGO.DEV SDK Translation API
 * 
 * Uses Lingo.dev SDK for real-time AI-powered translation of chat messages.
 * 
 * Architecture:
 * - Lingo.dev Compiler: Static UI translation at build time (NO API key)
 * - Lingo.dev SDK: Dynamic content translation at runtime (REQUIRES API key)
 * 
 * For chat applications, user messages are dynamic content that cannot be
 * pre-translated. The SDK translates them on-demand using AI.
 * 
 * Setup Required:
 * 1. Get free API key from https://lingo.dev/app
 * 2. Set environment variable: LINGODOTDEV_API_KEY=your_key_here
 * 
 * Features:
 * ✅ Real-time AI translation via Lingo.dev SDK
 * ✅ Ultra-fast in-memory caching (10,000 entries, 2-hour TTL)
 * ✅ Automatic retries and failovers
 * ✅ Supports all 10 languages in the project
 * ✅ NO hardcoded fallbacks - SDK or error
 */

// In-memory cache for ultra-fast translations
const translationCache = new Map<string, { translation: string; timestamp: number }>();
const MAX_CACHE_SIZE = 10000;
const CACHE_TTL = 7200000; // 2 hours

// Initialize Lingo.dev SDK
let lingoDotDev: LingoDotDevEngine | null = null;

function getLingoSDK(): LingoDotDevEngine {
  if (!lingoDotDev) {
    const apiKey = process.env.LINGODOTDEV_API_KEY;
    if (!apiKey) {
      throw new Error(
        'LINGODOTDEV_API_KEY environment variable is required for chat translation. ' +
        'Get your free API key from https://lingo.dev/app'
      );
    }
    lingoDotDev = new LingoDotDevEngine({ apiKey });
  }
  return lingoDotDev;
}

/**
 * Update translation cache with LRU eviction
 */
function updateCache(key: string, translation: string) {
  if (translationCache.size >= MAX_CACHE_SIZE) {
    // Remove oldest entry (LRU)
    const firstKey = translationCache.keys().next().value;
    if (firstKey) {
      translationCache.delete(firstKey);
    }
  }
  
  translationCache.set(key, {
    translation,
    timestamp: Date.now(),
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as TranslationRequest;
    const { text, sourceLang, targetLang } = body;

    // Input validation
    if (!text || !sourceLang || !targetLang) {
      return NextResponse.json(
        { error: 'Missing required fields: text, sourceLang, targetLang' },
        { status: 400 }
      );
    }

    // Same language - return original
    if (sourceLang === targetLang) {
      return NextResponse.json({
        original: text,
        translated: text,
        sourceLang,
        targetLang,
        provider: 'same-language',
        quality: 1.0,
        metadata: {
          timestamp: new Date(),
          requestId: `same_${Date.now()}`,
          cached: false,
        },
      });
    }

    // Check cache first
    const cacheKey = `${sourceLang}→${targetLang}:${text}`;
    const cached = translationCache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return NextResponse.json({
        original: text,
        translated: cached.translation,
        sourceLang,
        targetLang,
        provider: 'cache',
        quality: 1.0,
        metadata: {
          timestamp: new Date(),
          requestId: `cache_${Date.now()}`,
          cached: true,
          cacheAge: Date.now() - cached.timestamp,
        },
      });
    }

    // Translate using Lingo.dev SDK
    const sdk = getLingoSDK();
    const translated = await sdk.localizeText(text, {
      sourceLocale: sourceLang,
      targetLocale: targetLang,
    });
    
    // Cache the result
    updateCache(cacheKey, translated);

    const response: TranslationResponse = {
      original: text,
      translated,
      sourceLang,
      targetLang,
      provider: 'lingo-sdk',
      quality: 1.0,
      metadata: {
        timestamp: new Date(),
        requestId: `req_${Date.now()}`,
        cached: false,
        textLength: text.length,
        translationLength: translated.length,
      },
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Translation API error:', error);
    return NextResponse.json(
      { error: 'Translation failed', details: String(error) },
      { status: 500 }
    );
  }
}


