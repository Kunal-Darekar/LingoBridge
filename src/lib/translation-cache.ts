/**
 * Translation Memory & Cache System
 * Stores previous translations to avoid redundant API calls
 * Implements smart fuzzy matching for similar phrases
 */

import { TranslationCacheEntry } from '@/types';

const CACHE_KEY_PREFIX = 'translation_cache_';
const MAX_CACHE_SIZE = 1000;
const CACHE_EXPIRY_DAYS = 30;

export class TranslationCache {
  private static getCacheKey(sourceLang: string, targetLang: string): string {
    return `${CACHE_KEY_PREFIX}${sourceLang}_${targetLang}`;
  }

  /**
   * Get cached translation if exists
   */
  static get(text: string, sourceLang: string, targetLang: string): string | null {
    const cacheKey = this.getCacheKey(sourceLang, targetLang);
    const cached = localStorage.getItem(cacheKey);

    if (!cached) return null;

    try {
      const entries: TranslationCacheEntry[] = JSON.parse(cached);
      
      // Exact match
      const exactMatch = entries.find(entry => 
        entry.sourceText.toLowerCase() === text.toLowerCase()
      );

      if (exactMatch) {
        // Update usage count and timestamp
        exactMatch.usageCount++;
        exactMatch.timestamp = new Date();
        localStorage.setItem(cacheKey, JSON.stringify(entries));
        
        console.log('✅ Translation cache HIT:', text.substring(0, 50));
        return exactMatch.targetText;
      }

      // Fuzzy match for similar text (e.g., punctuation differences)
      const fuzzyMatch = entries.find(entry => {
        const normalizedEntry = entry.sourceText.toLowerCase().replace(/[^\w\s]/g, '');
        const normalizedText = text.toLowerCase().replace(/[^\w\s]/g, '');
        return normalizedEntry === normalizedText;
      });

      if (fuzzyMatch) {
        fuzzyMatch.usageCount++;
        fuzzyMatch.timestamp = new Date();
        localStorage.setItem(cacheKey, JSON.stringify(entries));
        
        console.log('✅ Translation cache FUZZY HIT:', text.substring(0, 50));
        return fuzzyMatch.targetText;
      }

      console.log('❌ Translation cache MISS:', text.substring(0, 50));
      return null;
    } catch (error) {
      console.error('Cache read error:', error);
      return null;
    }
  }

  /**
   * Store translation in cache
   */
  static set(sourceText: string, targetText: string, sourceLang: string, targetLang: string): void {
    const cacheKey = this.getCacheKey(sourceLang, targetLang);
    let entries: TranslationCacheEntry[] = [];

    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        entries = JSON.parse(cached);
      }

      // Check if entry already exists
      const existingIndex = entries.findIndex(e => 
        e.sourceText.toLowerCase() === sourceText.toLowerCase()
      );

      if (existingIndex >= 0) {
        // Update existing entry
        entries[existingIndex].targetText = targetText;
        entries[existingIndex].usageCount++;
        entries[existingIndex].timestamp = new Date();
      } else {
        // Add new entry
        entries.push({
          sourceText,
          targetText,
          sourceLang,
          targetLang,
          timestamp: new Date(),
          usageCount: 1,
        });

        // Limit cache size - remove least used entries
        if (entries.length > MAX_CACHE_SIZE) {
          entries.sort((a, b) => a.usageCount - b.usageCount);
          entries = entries.slice(-MAX_CACHE_SIZE);
        }
      }

      localStorage.setItem(cacheKey, JSON.stringify(entries));
      console.log('💾 Translation cached:', sourceText.substring(0, 50));
    } catch (error) {
      console.error('Cache write error:', error);
    }
  }

  /**
   * Clear expired cache entries
   */
  static cleanup(): void {
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() - CACHE_EXPIRY_DAYS);

    Object.keys(localStorage).forEach(key => {
      if (key.startsWith(CACHE_KEY_PREFIX)) {
        try {
          const entries: TranslationCacheEntry[] = JSON.parse(localStorage.getItem(key) || '[]');
          const filtered = entries.filter(entry => 
            new Date(entry.timestamp) > expiryDate
          );

          if (filtered.length === 0) {
            localStorage.removeItem(key);
          } else if (filtered.length < entries.length) {
            localStorage.setItem(key, JSON.stringify(filtered));
          }
        } catch (error) {
          console.error('Cache cleanup error:', error);
        }
      }
    });

    console.log('🧹 Translation cache cleaned up');
  }

  /**
   * Get cache statistics
   */
  static getStats(): { totalEntries: number; totalSize: number; languages: string[] } {
    let totalEntries = 0;
    let totalSize = 0;
    const languages = new Set<string>();

    Object.keys(localStorage).forEach(key => {
      if (key.startsWith(CACHE_KEY_PREFIX)) {
        const data = localStorage.getItem(key);
        if (data) {
          totalSize += data.length;
          try {
            const entries: TranslationCacheEntry[] = JSON.parse(data);
            totalEntries += entries.length;
            
            const [_, langPair] = key.split(CACHE_KEY_PREFIX);
            if (langPair) {
              languages.add(langPair);
            }
          } catch (e) {
            // ignore
          }
        }
      }
    });

    return {
      totalEntries,
      totalSize,
      languages: Array.from(languages),
    };
  }

  /**
   * Clear all cache
   */
  static clear(): void {
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith(CACHE_KEY_PREFIX)) {
        localStorage.removeItem(key);
      }
    });
    console.log('🗑️ Translation cache cleared');
  }
}

// Run cleanup on initialization
if (typeof window !== 'undefined') {
  TranslationCache.cleanup();
}
